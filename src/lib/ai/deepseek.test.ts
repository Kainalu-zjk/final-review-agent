import { describe, expect, it, vi } from "vitest";

import { createDeepSeekClient } from "./deepseek";

describe("createDeepSeekClient", () => {
  it("summarizes a RAPTOR cluster with cited source children", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "Fiscal and monetary policy both affect demand.",
            },
          },
        ],
      }),
    });
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch,
    });

    await expect(
      client.summarizeRaptorCluster({
        level: 1,
        children: [
          {
            id: "chunk-1",
            title: "Fiscal Policy",
            content: "Government spending shifts aggregate demand.",
          },
        ],
      }),
    ).resolves.toBe("Fiscal and monetary policy both affect demand.");
    expect(fetch).toHaveBeenCalledWith(
      "https://api.deepseek.com/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer deepseek-key",
        }),
      }),
    );
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      model: "deepseek-v4-flash",
      temperature: 0.2,
    });
  });

  it("fails loudly when DeepSeek rejects a request", async () => {
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch: vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => "upstream error",
      }),
    });

    await expect(
      client.summarizeRaptorCluster({
        level: 1,
        children: [{ id: "chunk-1", title: "GDP", content: "GDP." }],
      }),
    ).rejects.toThrow("DeepSeek request failed: 500 upstream error");
  });

  it("answers a question from retrieved course context", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content:
                "Government spending raises aggregate demand in the cited material. [chunk-1]",
            },
          },
        ],
      }),
    });
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch,
    });

    await expect(
      client.answerWithContext({
        question: "How does fiscal policy affect aggregate demand?",
        context: [
          {
            id: "chunk-1",
            kind: "chunk",
            title: "Fiscal Policy",
            content: "Government spending shifts aggregate demand.",
            score: 0.93,
            sourceFile: "macro.pdf",
            pageNumber: 12,
            pptSlideNumber: null,
          },
        ],
      }),
    ).resolves.toBe(
      "Government spending raises aggregate demand in the cited material. [chunk-1]",
    );

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "deepseek-v4-flash",
      temperature: 0.1,
    });
    expect(body.messages[0].content).toContain("Use only the provided course context");
    expect(body.messages[1].content).toContain("[chunk-1]");
    expect(body.messages[1].content).toContain("macro.pdf");
  });

  it("streams answer deltas from DeepSeek SSE chunks", async () => {
    const encoder = new TextEncoder();
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              'data: {"choices":[{"delta":{"content":"Fiscal "}}]}\n\n',
            ),
          );
          controller.enqueue(
            encoder.encode(
              'data: {"choices":[{"delta":{"content":"policy."}}]}\n\n',
            ),
          );
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        },
      }),
    });
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch,
    });

    const stream = await client.streamAnswerWithContext({
      question: "What is fiscal policy?",
      context: [
        {
          id: "chunk-1",
          kind: "chunk",
          title: "Fiscal Policy",
          content: "Government spending shifts aggregate demand.",
          score: 0.93,
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
        },
      ],
    });

    await expect(readStream(stream)).resolves.toBe("Fiscal policy.");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      stream: true,
      temperature: 0.1,
    });
  });

  it("generates practice questions from retrieved course context", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                questions: [
                  {
                    type: "multiple_choice",
                    prompt: "Which policy shifts aggregate demand?",
                    options: [
                      "Government spending",
                      "Weather",
                      "Population age",
                      "Calendar dates",
                    ],
                    answer: "Government spending",
                    explanation:
                      "The cited chunk says government spending shifts aggregate demand.",
                    knowledgePoints: ["Aggregate demand", "Fiscal policy"],
                    sourceIds: ["chunk-1"],
                  },
                ],
              }),
            },
          },
        ],
      }),
    });
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch,
    });

    await expect(
      client.generateQuestionsWithContext({
        questionType: "multiple_choice",
        count: 1,
        context: [
          {
            id: "chunk-1",
            kind: "chunk",
            title: "Fiscal Policy",
            content: "Government spending shifts aggregate demand.",
            score: 0.93,
            sourceFile: "macro.pdf",
            pageNumber: 12,
            pptSlideNumber: null,
          },
        ],
      }),
    ).resolves.toEqual([
      {
        type: "multiple_choice",
        prompt: "Which policy shifts aggregate demand?",
        options: [
          "Government spending",
          "Weather",
          "Population age",
          "Calendar dates",
        ],
        answer: "Government spending",
        explanation:
          "The cited chunk says government spending shifts aggregate demand.",
        knowledgePoints: ["Aggregate demand", "Fiscal policy"],
        sourceIds: ["chunk-1"],
      },
    ]);

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "deepseek-v4-flash",
      temperature: 0.2,
    });
    expect(body.messages[0].content).toContain("Generate practice questions");
    expect(body.messages[1].content).toContain("multiple_choice");
    expect(body.messages[1].content).toContain("[chunk-1]");
  });

  it("grades a submitted answer against the generated reference answer", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                score: 45,
                matchedKnowledgePoints: ["Aggregate demand"],
                missingPoints: ["Fiscal multiplier"],
                improvedAnswer:
                  "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
                feedback: "The answer identifies the policy but misses the mechanism.",
              }),
            },
          },
        ],
      }),
    });
    const client = createDeepSeekClient({
      apiKey: "deepseek-key",
      fetch,
    });

    await expect(
      client.gradeQuestionAnswer({
        ownerId: "user-a",
        courseId: "course-a",
        userAnswer: "Government spending.",
        question: {
          type: "short_answer",
          prompt: "Explain how government spending affects aggregate demand.",
          answer:
            "Government spending shifts aggregate demand and may be multiplied.",
          explanation: "Fiscal policy changes planned expenditure.",
          knowledgePoints: ["Aggregate demand", "Fiscal multiplier"],
          sourceIds: ["chunk-1"],
        },
      }),
    ).resolves.toEqual({
      score: 45,
      matchedKnowledgePoints: ["Aggregate demand"],
      missingPoints: ["Fiscal multiplier"],
      improvedAnswer:
        "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
      feedback: "The answer identifies the policy but misses the mechanism.",
    });

    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "deepseek-v4-flash",
      temperature: 0,
    });
    expect(body.messages[0].content).toContain("Grade a student answer");
    expect(body.messages[1].content).toContain("Government spending.");
    expect(body.messages[1].content).toContain("Fiscal multiplier");
  });
});

async function readStream(stream: ReadableStream<string>) {
  const reader = stream.getReader();
  let text = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      return text;
    }

    text += value;
  }
}
