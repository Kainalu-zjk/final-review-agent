import { describe, expect, it } from "vitest";

import { chunkMarkdown, cleanMarkdown } from "./chunking";

describe("cleanMarkdown", () => {
  it("normalizes whitespace without removing headings", () => {
    expect(cleanMarkdown("# GDP\n\n\n  Output   identity  \n")).toBe(
      "# GDP\n\nOutput identity",
    );
  });
});

describe("chunkMarkdown", () => {
  it("creates source-aware chunks from markdown sections", () => {
    const chunks = chunkMarkdown({
      documentId: "doc-1",
      sourceFile: "macro-review.md",
      markdown: [
        "# National Income Accounting",
        "GDP measures final goods and services.",
        "GNP adjusts for net factor income from abroad.",
        "",
        "## Expenditure Identity",
        "Y = C + I + G + NX.",
      ].join("\n"),
      maxCharacters: 200,
    });

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toMatchObject({
      documentId: "doc-1",
      sourceFile: "macro-review.md",
      title: "National Income Accounting",
      startLine: 1,
      page: null,
      pptSlide: null,
    });
    expect(chunks[1]).toMatchObject({
      title: "Expenditure Identity",
      content: "## Expenditure Identity\nY = C + I + G + NX.",
    });
  });

  it("keeps PDF page numbers from converted page headings", () => {
    const chunks = chunkMarkdown({
      documentId: "doc-2",
      sourceFile: "macro.pdf",
      markdown: [
        "# macro.pdf",
        "",
        "## Page 12",
        "Aggregate demand shifts with fiscal policy.",
      ].join("\n"),
    });

    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toMatchObject({
      title: "macro.pdf",
      page: null,
    });
    expect(chunks[1]).toMatchObject({
      title: "Page 12",
      page: 12,
      pptSlide: null,
    });
  });

  it("keeps PPT slide numbers from converted slide headings", () => {
    const chunks = chunkMarkdown({
      documentId: "doc-3",
      sourceFile: "macro.pptx",
      markdown: [
        "# macro.pptx",
        "",
        "## Slide 7",
        "Short-run aggregate supply.",
      ].join("\n"),
    });

    expect(chunks[1]).toMatchObject({
      title: "Slide 7",
      page: null,
      pptSlide: 7,
    });
  });
});
