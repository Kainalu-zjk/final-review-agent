import { describe, expect, it, vi } from "vitest";

import { retrieveCourseContext } from "./service";

describe("retrieveCourseContext", () => {
  it("retrieves both leaf chunks and RAPTOR summary nodes for a scoped course", async () => {
    const embedTexts = vi.fn(async () => [[1, 0]]);
    const repository = {
      searchChunks: vi.fn().mockResolvedValue([
        {
          id: "chunk-1",
          title: "Fiscal Policy",
          content: "Government spending shifts aggregate demand.",
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
          score: 0.92,
        },
      ]),
      searchRaptorNodes: vi.fn().mockResolvedValue([
        {
          id: "node-1",
          title: "Policy Mix",
          summary: "Fiscal and monetary policies affect demand.",
          level: 2,
          score: 0.95,
        },
      ]),
    };

    const result = await retrieveCourseContext({
      ownerId: "user-a",
      courseId: "course-a",
      question: "How do fiscal and monetary policy affect demand?",
      embedTexts,
      repository,
      limit: 4,
    });

    expect(embedTexts).toHaveBeenCalledWith([
      "How do fiscal and monetary policy affect demand?",
    ]);
    expect(repository.searchChunks).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      queryEmbedding: [1, 0],
      limit: 4,
    });
    expect(repository.searchRaptorNodes).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      queryEmbedding: [1, 0],
      limit: 4,
    });
    expect(result.items).toEqual([
      {
        id: "node-1",
        kind: "raptor_node",
        title: "Policy Mix",
        content: "Fiscal and monetary policies affect demand.",
        score: 0.95,
        level: 2,
      },
      {
        id: "chunk-1",
        kind: "chunk",
        title: "Fiscal Policy",
        content: "Government spending shifts aggregate demand.",
        score: 0.92,
        sourceFile: "macro.pdf",
        pageNumber: 12,
        pptSlideNumber: null,
      },
    ]);
  });

  it("returns no context for blank questions", async () => {
    const embedTexts = vi.fn();
    const repository = {
      searchChunks: vi.fn(),
      searchRaptorNodes: vi.fn(),
    };

    await expect(
      retrieveCourseContext({
        ownerId: "user-a",
        courseId: "course-a",
        question: " ",
        embedTexts,
        repository,
      }),
    ).resolves.toEqual({ items: [] });
    expect(embedTexts).not.toHaveBeenCalled();
  });
});
