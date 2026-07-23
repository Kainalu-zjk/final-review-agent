import { describe, expect, it, vi } from "vitest";

import { ingestMarkdownDocument, type DocumentRepository } from "./ingest";

describe("ingestMarkdownDocument", () => {
  it("stores a markdown file and prepares isolated document and chunk rows", async () => {
    const storage = {
      put: vi.fn().mockResolvedValue({
        url: "blob://courses/course-a/macro.md",
      }),
    };
    const repository: DocumentRepository = {
      createDocument: vi.fn().mockResolvedValue({
        id: "doc-db-1",
        ownerId: "user-a",
        courseId: "course-a",
        name: "macro.md",
        storageUrl: "blob://courses/course-a/macro.md",
        status: "parsing",
      }),
      createChunks: vi.fn().mockResolvedValue(undefined),
    };

    const result = await ingestMarkdownDocument({
      ownerId: "user-a",
      courseId: "course-a",
      fileName: "macro.md",
      contentType: "text/markdown",
      markdown: "# GDP\nGDP measures final goods and services.",
      storage,
      repository,
    });

    expect(storage.put).toHaveBeenCalledWith({
      pathname: "courses/course-a/documents/macro.md",
      content: "# GDP\nGDP measures final goods and services.",
      contentType: "text/markdown",
    });
    expect(repository.createDocument).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      name: "macro.md",
      storageUrl: "blob://courses/course-a/macro.md",
      status: "parsing",
    });
    expect(repository.createChunks).toHaveBeenCalledWith([
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-db-1",
        title: "GDP",
      }),
    ]);
    expect(result.document.id).toBe("doc-db-1");
    expect(result.chunks).toHaveLength(1);
  });

  it("rejects blank user or course isolation fields before storage", async () => {
    const storage = {
      put: vi.fn(),
    };
    const repository: DocumentRepository = {
      createDocument: vi.fn(),
      createChunks: vi.fn(),
    };

    await expect(
      ingestMarkdownDocument({
        ownerId: "",
        courseId: "course-a",
        fileName: "macro.md",
        contentType: "text/markdown",
        markdown: "# GDP",
        storage,
        repository,
      }),
    ).rejects.toThrow("Owner ID is required");
    expect(storage.put).not.toHaveBeenCalled();
  });
});
