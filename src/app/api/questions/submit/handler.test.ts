import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/questions/submit", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      submitAnswer: vi.fn(),
    });

    const response = await handler(requestWithJson({}));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("validates the submitted answer", async () => {
    const submitAnswer = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      submitAnswer,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: {
          type: "short_answer",
          prompt: "Explain fiscal policy.",
          answer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on the source chunk.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        userAnswer: "",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Answer is required",
    });
    expect(submitAnswer).not.toHaveBeenCalled();
  });

  it("grades a submitted answer for the authenticated user's course", async () => {
    const submitAnswer = vi.fn().mockResolvedValue({
      status: "AI 批改完成，已加入错题本。",
      shouldSaveWrongAnswer: true,
      grading: {
        score: 45,
        matchedKnowledgePoints: ["Aggregate demand"],
        missingPoints: ["Fiscal multiplier"],
        improvedAnswer:
          "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
        feedback: "The answer identifies the policy but misses the mechanism.",
      },
      savedSubmission: {
        questionId: "question-1",
        submissionId: "submission-1",
        wrongAnswerId: "wrong-1",
      },
    });
    const question = {
      type: "short_answer" as const,
      prompt: "Explain how government spending affects aggregate demand.",
      answer: "Government spending shifts aggregate demand.",
      explanation: "Fiscal policy changes planned expenditure.",
      knowledgePoints: ["Aggregate demand"],
      sourceIds: ["chunk-1"],
    };
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      submitAnswer,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question,
        userAnswer: "Government spending.",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "AI 批改完成，已加入错题本。",
      shouldSaveWrongAnswer: true,
      grading: {
        score: 45,
        matchedKnowledgePoints: ["Aggregate demand"],
        missingPoints: ["Fiscal multiplier"],
        improvedAnswer:
          "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
        feedback: "The answer identifies the policy but misses the mechanism.",
      },
      savedSubmission: {
        questionId: "question-1",
        submissionId: "submission-1",
        wrongAnswerId: "wrong-1",
      },
    });
    expect(submitAnswer).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      question,
      userAnswer: "Government spending.",
    });
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}
