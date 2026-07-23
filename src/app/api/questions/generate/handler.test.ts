import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/questions/generate", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      generateQuestions: vi.fn(),
    });

    const response = await handler(requestWithJson({}));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("generates questions for the authenticated user's course", async () => {
    const generateQuestions = vi.fn().mockResolvedValue({
      status: "已基于课程资料生成 1 道题。",
      questions: [{ type: "short_answer", prompt: "Define GDP." }],
    });
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      generateQuestions,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        questionType: "short_answer",
        count: 1,
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "已基于课程资料生成 1 道题。",
      questions: [{ type: "short_answer", prompt: "Define GDP." }],
    });
    expect(generateQuestions).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      questionType: "short_answer",
      count: 1,
    });
  });

  it("validates the required question type", async () => {
    const generateQuestions = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      generateQuestions,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        questionType: "essay",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Question type is invalid",
    });
    expect(generateQuestions).not.toHaveBeenCalled();
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}
