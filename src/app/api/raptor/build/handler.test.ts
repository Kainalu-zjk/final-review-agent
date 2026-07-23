import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/raptor/build", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      buildTree: vi.fn(),
    });

    const response = await handler(requestWithJson({ courseId: "course-a" }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("builds a RAPTOR tree for the authenticated user's course", async () => {
    const buildTree = vi.fn().mockResolvedValue({ nodeCount: 3 });
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      buildTree,
    });

    const response = await handler(
      requestWithJson({
        courseId: "00000000-0000-4000-8000-000000000001",
        documentId: "00000000-0000-4000-8000-000000000002",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ nodeCount: 3 });
    expect(buildTree).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "00000000-0000-4000-8000-000000000001",
      documentId: "00000000-0000-4000-8000-000000000002",
    });
  });

  it("validates course id before building", async () => {
    const buildTree = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      buildTree,
    });

    const response = await handler(requestWithJson({ courseId: " " }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Course ID is required",
    });
    expect(buildTree).not.toHaveBeenCalled();
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}
