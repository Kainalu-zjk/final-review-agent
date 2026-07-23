import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { chunkMarkdown } from "./chunking";
import { convertUploadedDocument } from "./converters";

const sampleCourseDir =
  process.env.SAMPLE_COURSE_DIR ??
  "C:\\Users\\Administrator\\Desktop\\2026-中级宏观经济学-全英-pdf";

const describeIfSampleCourseExists = existsSync(sampleCourseDir)
  ? describe
  : describe.skip;

describeIfSampleCourseExists("sample macroeconomics PDF pipeline", () => {
  it("converts a real course PDF into page-aware markdown chunks", async () => {
    const fileName = readdirSync(sampleCourseDir)
      .filter((entry) => entry.toLowerCase().endsWith(".pdf"))
      .sort()
      .find((entry) => entry.includes("National Income Accounting"));

    expect(fileName).toBeDefined();

    const filePath = path.join(sampleCourseDir, fileName!);
    const bytes = readFileSync(filePath);
    const file = new File([bytes], fileName!, { type: "application/pdf" });

    const converted = await convertUploadedDocument(file);
    const chunks = chunkMarkdown({
      documentId: "sample-macro-document",
      sourceFile: file.name,
      markdown: converted.markdown,
    });

    expect(converted.fileType).toBe("pdf");
    expect(converted.markdown).toContain("# 2-1IPPTChap002-National Income Accounting-3.pdf");
    expect(converted.markdown).toContain("## Page ");
    expect(chunks.length).toBeGreaterThan(5);
    expect(chunks.some((chunk) => chunk.page !== null)).toBe(true);
    expect(chunks.some((chunk) => chunk.content.includes("GDP"))).toBe(true);
  }, 30_000);
});
