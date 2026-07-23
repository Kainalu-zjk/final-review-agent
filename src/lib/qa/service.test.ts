import { describe, expect, it, vi } from "vitest";

import type { RetrievalItem } from "@/lib/retrieval/service";

import { answerCourseQuestion } from "./service";
import { streamCourseQuestionAnswer } from "./service";

describe("answerCourseQuestion", () => {
  it("refuses to answer when course material has no supporting evidence", async () => {
    const generateAnswer = vi.fn();

    const result = await answerCourseQuestion({
      ownerId: "user-a",
      courseId: "course-a",
      question: "What shifts aggregate demand?",
      retrieveContext: vi.fn().mockResolvedValue({ items: [] }),
      generateAnswer,
    });

    expect(result).toEqual({
      answer: "我没有在课程资料中找到足够依据，暂时不能回答这个问题。",
      citations: [],
    });
    expect(generateAnswer).not.toHaveBeenCalled();
  });

  it("answers with citations derived from retrieved chunks and RAPTOR nodes", async () => {
    const context: RetrievalItem[] = [
      {
        id: "node-1",
        kind: "raptor_node",
        title: "Policy Mix",
        content: "Fiscal and monetary policies affect aggregate demand.",
        score: 0.96,
        level: 2,
      },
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
    ];
    const retrieveContext = vi.fn().mockResolvedValue({ items: context });
    const generateAnswer = vi
      .fn()
      .mockResolvedValue("Fiscal expansion raises aggregate demand. [chunk-1]");

    const result = await answerCourseQuestion({
      ownerId: "user-a",
      courseId: "course-a",
      question: "How does fiscal policy affect aggregate demand?",
      retrieveContext,
      generateAnswer,
    });

    expect(generateAnswer).toHaveBeenCalledWith({
      question: "How does fiscal policy affect aggregate demand?",
      context,
    });
    expect(result).toEqual({
      answer: "Fiscal expansion raises aggregate demand. [chunk-1]",
      citations: [
        {
          id: "node-1",
          kind: "raptor_node",
          title: "Policy Mix",
          level: 2,
        },
        {
          id: "chunk-1",
          kind: "chunk",
          title: "Fiscal Policy",
          content: "Government spending shifts aggregate demand.",
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
        },
      ],
    });
    expect(retrieveContext).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      question: "How does fiscal policy affect aggregate demand?",
    });
  });

  it("streams a refusal when retrieval returns no evidence", async () => {
    const generateAnswerStream = vi.fn();

    const result = await streamCourseQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      question: "What is not in the notes?",
      retrieveContext: vi.fn().mockResolvedValue({ items: [] }),
      generateAnswerStream,
    });

    expect(result.citations).toEqual([]);
    await expect(readStream(result.answerStream)).resolves.toBe(
      "我没有在课程资料中找到足够依据，暂时不能回答这个问题。",
    );
    expect(generateAnswerStream).not.toHaveBeenCalled();
  });

  it("streams an answer with citations when evidence exists", async () => {
    const context: RetrievalItem[] = [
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
    ];
    const generateAnswerStream = vi
      .fn()
      .mockResolvedValue(streamFromStrings(["Fiscal ", "policy."]));

    const result = await streamCourseQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      question: "How does fiscal policy work?",
      retrieveContext: vi.fn().mockResolvedValue({ items: context }),
      generateAnswerStream,
    });

    expect(result.citations).toEqual([
      {
        id: "chunk-1",
        kind: "chunk",
        title: "Fiscal Policy",
        content: "Government spending shifts aggregate demand.",
        sourceFile: "macro.pdf",
        pageNumber: 12,
        pptSlideNumber: null,
      },
    ]);
    await expect(readStream(result.answerStream)).resolves.toBe(
      "Fiscal policy.",
    );
    expect(generateAnswerStream).toHaveBeenCalledWith({
      question: "How does fiscal policy work?",
      context,
    });
  });
});

function streamFromStrings(values: string[]) {
  return new ReadableStream<string>({
    start(controller) {
      for (const value of values) {
        controller.enqueue(value);
      }

      controller.close();
    },
  });
}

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
