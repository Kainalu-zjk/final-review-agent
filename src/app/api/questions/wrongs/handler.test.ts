import { describe, expect, it, vi } from "vitest";

import { createGetHandler } from "./handler";

describe("GET /api/questions/wrongs", () => {
  it("requires an authenticated user", async () => {
    const handler = createGetHandler({
      getSession: vi.fn().mockResolvedValue(null),
      listWrongAnswers: vi.fn(),
    });

    const response = await handler(requestWithUrl("http://test.local"));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("requires a course id", async () => {
    const listWrongAnswers = vi.fn();
    const handler = createGetHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      listWrongAnswers,
    });

    const response = await handler(requestWithUrl("http://test.local"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Course ID is required",
    });
    expect(listWrongAnswers).not.toHaveBeenCalled();
  });

  it("lists wrong answers for the authenticated user's course", async () => {
    const wrongAnswers = [
      {
        id: "wrong-1",
        userAnswer: "Government spending.",
        question: {
          type: "short_answer" as const,
          prompt: "Explain fiscal policy.",
          answer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on retrieved course material.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        grading: {
          score: 45,
          matchedKnowledgePoints: ["Aggregate demand"],
          missingPoints: ["Fiscal multiplier"],
          improvedAnswer:
            "Government spending shifts aggregate demand through the multiplier.",
          feedback: "Missing the mechanism.",
        },
      },
    ];
    const listWrongAnswers = vi.fn().mockResolvedValue(wrongAnswers);
    const handler = createGetHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      listWrongAnswers,
    });

    const response = await handler(
      requestWithUrl("http://test.local?courseId=course-a"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ wrongAnswers });
    expect(listWrongAnswers).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
    });
  });
});

function requestWithUrl(url: string) {
  return {
    url,
  } as Request;
}
