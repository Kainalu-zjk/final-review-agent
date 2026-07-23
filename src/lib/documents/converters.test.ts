import { describe, expect, it, vi } from "vitest";

import { convertUploadedDocument } from "./converters";

describe("convertUploadedDocument", () => {
  it("keeps markdown uploads as markdown", async () => {
    const result = await convertUploadedDocument(
      uploadedFile("macro.md", "# GDP\nGDP measures output."),
    );

    expect(result).toEqual({
      markdown: "# GDP\nGDP measures output.",
      fileType: "markdown",
      contentType: "text/markdown",
    });
  });

  it("converts PDF pages into page-aware markdown", async () => {
    const destroy = vi.fn().mockResolvedValue(undefined);
    const PDFParse = vi.fn(
      class {
        getText = vi.fn().mockResolvedValue({
          pages: [
            { num: 1, text: "National income accounting" },
            { num: 2, text: "Aggregate demand and supply" },
          ],
        });

        destroy = destroy;
      },
    );

    const result = await convertUploadedDocument(
      uploadedBinaryFile("macro.pdf", "application/pdf", new Uint8Array([1, 2])),
      { PDFParse },
    );

    expect(result).toEqual({
      markdown:
        "# macro.pdf\n\n## Page 1\nNational income accounting\n\n## Page 2\nAggregate demand and supply",
      fileType: "pdf",
      contentType: "application/pdf",
    });
    expect(PDFParse).toHaveBeenCalledWith({ data: new Uint8Array([1, 2]) });
    expect(destroy).toHaveBeenCalled();
  });

  it("converts DOCX document text into markdown", async () => {
    const result = await convertUploadedDocument(
      uploadedBinaryFile(
        "macro.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        new Uint8Array([1, 2]),
      ),
      {
        officeArchive: archiveWith({
          "word/document.xml":
            "<w:document><w:body><w:p><w:r><w:t>Fiscal policy</w:t></w:r></w:p><w:p><w:r><w:t>raises aggregate demand.</w:t></w:r></w:p></w:body></w:document>",
        }),
      },
    );

    expect(result).toEqual({
      markdown: "# macro.docx\n\nFiscal policy\n\nraises aggregate demand.",
      fileType: "docx",
      contentType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
  });

  it("converts PPTX slides into slide-aware markdown", async () => {
    const result = await convertUploadedDocument(
      uploadedBinaryFile(
        "macro.pptx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        new Uint8Array([1, 2]),
      ),
      {
        officeArchive: archiveWith({
          "ppt/slides/slide2.xml":
            "<p:sld><p:cSld><p:spTree><a:t>Aggregate supply</a:t></p:spTree></p:cSld></p:sld>",
          "ppt/slides/slide1.xml":
            "<p:sld><p:cSld><p:spTree><a:t>Short-run output</a:t></p:spTree></p:cSld></p:sld>",
        }),
      },
    );

    expect(result).toEqual({
      markdown:
        "# macro.pptx\n\n## Slide 1\nShort-run output\n\n## Slide 2\nAggregate supply",
      fileType: "pptx",
      contentType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
  });

  it("rejects file types without a converter", async () => {
    await expect(
      convertUploadedDocument(uploadedFile("notes.txt", "plain text")),
    ).rejects.toThrow("Unsupported file type");
  });
});

function uploadedFile(name: string, content: string, type = "text/markdown") {
  return {
    name,
    type,
    text: async () => content,
  } as File;
}

function uploadedBinaryFile(name: string, type: string, data: Uint8Array) {
  return {
    name,
    type,
    arrayBuffer: async () => data.buffer,
  } as File;
}

function archiveWith(files: Record<string, string>) {
  return {
    loadAsync: vi.fn(async () => ({
      file: (path: string | RegExp) => {
        if (typeof path === "string") {
          return xmlFile(files[path] ?? "");
        }

        return Object.entries(files)
          .filter(([fileName]) => path.test(fileName))
          .map(([name, xml]) => ({ name, ...xmlFile(xml) }));
      },
    })),
  };
}

function xmlFile(xml: string) {
  return {
    async: vi.fn(async () => xml),
  };
}
