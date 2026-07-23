import { describe, expect, it, vi } from "vitest";

import { buildCourseRaptorTree } from "./service";

describe("buildCourseRaptorTree", () => {
  it("embeds chunks, builds RAPTOR nodes, and persists them for one course", async () => {
    const repository = {
      listChunksForCourse: vi.fn().mockResolvedValue([
        {
          id: "chunk-1",
          ownerId: "user-a",
          courseId: "course-a",
          documentId: "doc-1",
          title: "Fiscal Policy",
          content: "Government spending shifts aggregate demand.",
        },
        {
          id: "chunk-2",
          ownerId: "user-a",
          courseId: "course-a",
          documentId: "doc-1",
          title: "Monetary Policy",
          content: "Interest rates change investment.",
        },
      ]),
      updateChunkEmbeddings: vi.fn().mockResolvedValue(undefined),
      createRaptorNodes: vi.fn().mockResolvedValue(undefined),
    };
    const embedTexts = vi.fn(async () => [
      [1, 0],
      [0.95, 0.05],
    ]);
    const summarizeCluster = vi.fn(async ({ children }) =>
      children.map((child) => child.title).join(" + "),
    );

    const result = await buildCourseRaptorTree({
      ownerId: "user-a",
      courseId: "course-a",
      documentId: "doc-1",
      repository,
      embedTexts,
      summarizeCluster,
    });

    expect(result.nodeCount).toBe(1);
    expect(embedTexts).toHaveBeenCalledWith([
      "Fiscal Policy\n\nGovernment spending shifts aggregate demand.",
      "Monetary Policy\n\nInterest rates change investment.",
    ]);
    expect(repository.updateChunkEmbeddings).toHaveBeenCalledWith([
      { id: "chunk-1", embedding: [1, 0] },
      { id: "chunk-2", embedding: [0.95, 0.05] },
    ]);
    expect(repository.createRaptorNodes).toHaveBeenCalledWith([
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        kind: "root",
        childChunkIds: ["chunk-1", "chunk-2"],
      }),
    ]);
  });

  it("rejects cross-user chunks before building the tree", async () => {
    const repository = {
      listChunksForCourse: vi.fn().mockResolvedValue([
        {
          id: "chunk-1",
          ownerId: "user-b",
          courseId: "course-a",
          documentId: "doc-1",
          title: "GDP",
          content: "GDP measures output.",
        },
      ]),
      updateChunkEmbeddings: vi.fn(),
      createRaptorNodes: vi.fn(),
    };

    await expect(
      buildCourseRaptorTree({
        ownerId: "user-a",
        courseId: "course-a",
        repository,
        embedTexts: async () => [[1, 0]],
        summarizeCluster: async ({ children }) => children[0].title,
      }),
    ).rejects.toThrow("Chunk owner mismatch");
  });
});
