import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/retrieval/search", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      retrieveContext: vi.fn(),
    });

    const response = await handler(requestWithJson({}));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("retrieves context for the authenticated course", async () => {
    const retrieveContext = vi.fn().mockResolvedValue({
      items: [{ id: "chunk-1", kind: "chunk", title: "GDP" }],
    });
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      retrieveContext,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: "What shifts aggregate demand?",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      items: [{ id: "chunk-1", kind: "chunk", title: "GDP" }],
    });
    expect(retrieveContext).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      question: "What shifts aggregate demand?",
    });
  });

  it("validates the required question", async () => {
    const retrieveContext = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      retrieveContext,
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
    expect(retrieveContext).not.toHaveBeenCalled();
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}
