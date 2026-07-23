import { describe, expect, it, vi } from "vitest";

import { createDrizzleRetrievalRepository } from "./repository";

describe("createDrizzleRetrievalRepository", () => {
  it("searches chunk leaf nodes with course and owner scope", async () => {
    const db = fakeDb({
      rows: [
      {
        id: "chunk-1",
        title: "Fiscal Policy",
        content: "Government spending shifts aggregate demand.",
        source_file: "macro.pdf",
        page_number: 12,
        ppt_slide_number: null,
        score: 0.92,
      },
      ],
    });
    const repository = createDrizzleRetrievalRepository(db);

    await expect(
      repository.searchChunks({
        ownerId: "user-a",
        courseId: "course-a",
        queryEmbedding: [1, 0],
        limit: 3,
      }),
    ).resolves.toEqual([
      {
        id: "chunk-1",
        title: "Fiscal Policy",
        content: "Government spending shifts aggregate demand.",
        sourceFile: "macro.pdf",
        pageNumber: 12,
        pptSlideNumber: null,
        score: 0.92,
      },
    ]);
    expect(db.execute).toHaveBeenCalledTimes(1);
    expect(getSqlText(db.execute.mock.calls[0][0])).toContain("owner_id");
  });

  it("searches RAPTOR summary nodes with course and owner scope", async () => {
    const db = fakeDb({
      rows: [
      {
        id: "node-1",
        title: "Policy Mix",
        summary: "Fiscal and monetary policies affect demand.",
        level: 2,
        score: 0.95,
      },
      ],
    });
    const repository = createDrizzleRetrievalRepository(db);

    await expect(
      repository.searchRaptorNodes({
        ownerId: "user-a",
        courseId: "course-a",
        queryEmbedding: [1, 0],
        limit: 3,
      }),
    ).resolves.toEqual([
      {
        id: "node-1",
        title: "Policy Mix",
        summary: "Fiscal and monetary policies affect demand.",
        level: 2,
        score: 0.95,
      },
    ]);
    expect(db.execute).toHaveBeenCalledTimes(1);
    expect(getSqlText(db.execute.mock.calls[0][0])).toContain("raptor_nodes");
  });
});

function fakeDb(result: unknown) {
  return {
    execute: vi.fn().mockResolvedValue(result),
  };
}

function getSqlText(query: { queryChunks: Array<{ value?: string[] }> }) {
  return query.queryChunks
    .flatMap((chunk) => chunk.value ?? [])
    .join(" ");
}
