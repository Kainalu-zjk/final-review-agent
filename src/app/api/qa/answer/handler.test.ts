import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/qa/answer", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      answerQuestion: vi.fn(),
    });

    const response = await handler(requestWithJson({}));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("answers the authenticated user's course question", async () => {
    const answerQuestion = vi.fn().mockResolvedValue({
      answer: "Fiscal expansion raises aggregate demand. [chunk-1]",
      citations: [
        {
          id: "chunk-1",
          kind: "chunk",
          title: "Fiscal Policy",
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
        },
      ],
    });
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      answerQuestion,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: "How does fiscal policy affect aggregate demand?",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      answer: "Fiscal expansion raises aggregate demand. [chunk-1]",
      citations: [
        {
          id: "chunk-1",
          kind: "chunk",
          title: "Fiscal Policy",
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
        },
      ],
    });
    expect(answerQuestion).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      question: "How does fiscal policy affect aggregate demand?",
    });
  });

  it("validates the required course id", async () => {
    const answerQuestion = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      answerQuestion,
    });

    const response = await handler(
      requestWithJson({
        courseId: " ",
        question: "What is GDP?",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Course ID is required",
    });
    expect(answerQuestion).not.toHaveBeenCalled();
  });

  it("validates the required question", async () => {
    const answerQuestion = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      answerQuestion,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: " ",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Question is required",
    });
    expect(answerQuestion).not.toHaveBeenCalled();
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}
