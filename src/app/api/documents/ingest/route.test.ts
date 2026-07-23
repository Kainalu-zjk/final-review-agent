import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

vi.mock("@/lib/documents/converters", () => ({
  convertUploadedDocument: vi.fn(async (file: File) => ({
    markdown: await file.text(),
    fileType: file.name.endsWith(".pdf") ? "pdf" : "markdown",
    contentType: file.type || "text/markdown",
  })),
  isSupportedDocumentFile: vi.fn(
    (fileName: string) =>
      fileName.endsWith(".md") ||
      fileName.endsWith(".markdown") ||
      fileName.endsWith(".pdf"),
  ),
}));

describe("POST /api/documents/ingest", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      storage: { put: vi.fn() },
      repository: {
        createDocument: vi.fn(),
        createChunks: vi.fn(),
      },
    });

    const response = await handler(requestWithFormData(formDataWith({})));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("ingests markdown for the authenticated user and selected course", async () => {
    const storage = {
      put: vi.fn().mockResolvedValue({ url: "blob://macro.md" }),
    };
    const repository = {
      createDocument: vi.fn().mockResolvedValue({
        id: "doc-1",
        ownerId: "user-a",
        courseId: "course-a",
        name: "macro.md",
        storageUrl: "blob://macro.md",
        status: "parsing",
      }),
      createChunks: vi.fn().mockResolvedValue(undefined),
    };
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({
        user: { id: "user-a" },
      }),
      storage,
      repository,
    });

    const response = await handler(
      requestWithFormData(
        formDataWith({
          courseId: "course-a",
          file: uploadedFile(
            "macro.md",
            "# GDP\nGDP measures final goods and services.",
          ),
        }),
      ),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      document: {
        id: "doc-1",
        fileName: "macro.md",
        chunkCount: 1,
      },
      chunks: [
        {
          sourceFile: "macro.md",
          title: "GDP",
        },
      ],
    });
    expect(repository.createDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "course-a",
      }),
    );
  });

  it("ingests PDF after converting it into markdown chunks", async () => {
    const storage = {
      put: vi.fn().mockResolvedValue({ url: "blob://macro.pdf" }),
    };
    const repository = {
      createDocument: vi.fn().mockResolvedValue({
        id: "doc-2",
        ownerId: "user-a",
        courseId: "course-a",
        name: "macro.pdf",
        storageUrl: "blob://macro.pdf",
        status: "parsing",
      }),
      createChunks: vi.fn().mockResolvedValue(undefined),
    };
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({
        user: { id: "user-a" },
      }),
      storage,
      repository,
    });

    const response = await handler(
      requestWithFormData(
        formDataWith({
          courseId: "course-a",
          file: uploadedFile("macro.pdf", "# macro.pdf\n\n## Page 1\nGDP notes"),
        }),
      ),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      document: {
        id: "doc-2",
        fileName: "macro.pdf",
        chunkCount: 2,
      },
      chunks: [
        {
          sourceFile: "macro.pdf",
          title: "macro.pdf",
        },
        {
          sourceFile: "macro.pdf",
          title: "Page 1",
        },
      ],
    });
    expect(repository.createDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "macro.pdf",
      }),
    );
  });
});

function requestWithFormData(formData: FormData) {
  return {
    formData: async () => formData,
  } as Request;
}

function formDataWith(values: Record<string, FormDataEntryValue>) {
  return {
    get: (key: string) => values[key] ?? null,
  } as FormData;
}

function uploadedFile(name: string, content: string) {
  return {
    name,
    type: name.endsWith(".pdf") ? "application/pdf" : "text/markdown",
    text: async () => content,
  } as FormDataEntryValue;
}
