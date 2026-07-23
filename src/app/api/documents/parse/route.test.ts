import { describe, expect, it, vi } from "vitest";

import { POST } from "./route";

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

describe("POST /api/documents/parse", () => {
  it("parses an uploaded markdown file into source-aware chunks", async () => {
    const formData = formDataWith({
      documentId: "doc-1",
      file: uploadedFile("macro.md", "# GDP\nGDP measures final goods and services."),
    });

    const response = await POST(requestWithFormData(formData));

    await expect(response.json()).resolves.toMatchObject({
      document: {
        fileName: "macro.md",
        fileType: "markdown",
      },
      chunks: [
        {
          documentId: "doc-1",
          sourceFile: "macro.md",
          title: "GDP",
          content: "# GDP\nGDP measures final goods and services.",
        },
      ],
    });
    expect(response.status).toBe(200);
  });

  it("rejects unsupported files before parsing", async () => {
    const formData = formDataWith({
      file: uploadedFile("notes.txt", "x"),
    });

    const response = await POST(requestWithFormData(formData));

    await expect(response.json()).resolves.toEqual({
      error: "Unsupported file type",
    });
    expect(response.status).toBe(400);
  });

  it("parses an uploaded PDF through the document converter", async () => {
    const formData = formDataWith({
      documentId: "doc-2",
      file: uploadedFile("macro.pdf", "# macro.pdf\n\n## Page 1\nGDP notes"),
    });

    const response = await POST(requestWithFormData(formData));

    await expect(response.json()).resolves.toMatchObject({
      document: {
        fileName: "macro.pdf",
        fileType: "pdf",
      },
      chunks: [
        {
          documentId: "doc-2",
          sourceFile: "macro.pdf",
          title: "macro.pdf",
        },
        {
          documentId: "doc-2",
          sourceFile: "macro.pdf",
          title: "Page 1",
        },
      ],
    });
    expect(response.status).toBe(200);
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
