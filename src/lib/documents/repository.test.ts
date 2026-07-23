import { describe, expect, it, vi } from "vitest";

import { createDrizzleDocumentRepository } from "./repository";

describe("createDrizzleDocumentRepository", () => {
  it("inserts a document row and returns it", async () => {
    const returned = { id: "doc-1", name: "macro.md" };
    const db = fakeDb(returned);
    const repo = createDrizzleDocumentRepository(db);

    await expect(
      repo.createDocument({
        ownerId: "user-a",
        courseId: "course-a",
        name: "macro.md",
        storageUrl: "blob://macro.md",
        status: "parsing",
      }),
    ).resolves.toBe(returned);
    expect(db.values).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      name: "macro.md",
      storageUrl: "blob://macro.md",
      status: "parsing",
    });
  });

  it("bulk inserts chunk rows", async () => {
    const db = fakeDb(undefined);
    const repo = createDrizzleDocumentRepository(db);
    const chunks = [
      {
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        chunkIndex: 0,
        title: "GDP",
        content: "# GDP",
        sourceFile: "macro.md",
      },
    ];

    await repo.createChunks(chunks);

    expect(db.values).toHaveBeenCalledWith(chunks);
  });

  it("bulk inserts RAPTOR summary nodes", async () => {
    const db = fakeDb(undefined);
    const repo = createDrizzleDocumentRepository(db);
    const nodes = [
      {
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        level: 1,
        kind: "summary" as const,
        title: "GDP",
        summary: "GDP measures output.",
        embedding: [1, 0],
        childChunkIds: ["chunk-1"],
        childNodeIds: [],
      },
    ];

    await repo.createRaptorNodes(nodes);

    expect(db.values).toHaveBeenCalledWith(nodes);
  });

  it("lists chunks for a scoped course", async () => {
    const returned = [{ id: "chunk-1", ownerId: "user-a", courseId: "course-a" }];
    const db = fakeDb(undefined, returned);
    const repo = createDrizzleDocumentRepository(db);

    await expect(
      repo.listChunksForCourse({
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
      }),
    ).resolves.toBe(returned);
    expect(db.select).toHaveBeenCalled();
    expect(db.where).toHaveBeenCalled();
  });

  it("updates chunk embeddings one row at a time", async () => {
    const db = fakeDb(undefined);
    const repo = createDrizzleDocumentRepository(db);

    await repo.updateChunkEmbeddings([
      { id: "chunk-1", embedding: [1, 0] },
      { id: "chunk-2", embedding: [0, 1] },
    ]);

    expect(db.update).toHaveBeenCalledTimes(2);
    expect(db.set).toHaveBeenCalledWith({ embedding: [1, 0] });
    expect(db.set).toHaveBeenCalledWith({ embedding: [0, 1] });
  });
});

function fakeDb(returned: unknown, selected: unknown[] = []) {
  const chain = {
    values: vi.fn(() => chain),
    returning: vi.fn().mockResolvedValue([returned]),
    from: vi.fn(() => chain),
    where: vi.fn().mockResolvedValue(selected),
    set: vi.fn(() => chain),
  };

  return {
    values: chain.values,
    returning: chain.returning,
    from: chain.from,
    where: chain.where,
    set: chain.set,
    insert: vi.fn(() => chain),
    select: vi.fn(() => chain),
    update: vi.fn(() => chain),
  };
}
