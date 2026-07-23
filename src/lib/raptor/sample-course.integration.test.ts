import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { chunkMarkdown } from "@/lib/documents/chunking";
import { convertUploadedDocument } from "@/lib/documents/converters";

import { buildRaptorTree, type RaptorSummaryChild } from "./builder";

const sampleCourseDir =
  process.env.SAMPLE_COURSE_DIR ??
  "C:\\Users\\Administrator\\Desktop\\2026-中级宏观经济学-全英-pdf";

const describeIfSampleCourseExists = existsSync(sampleCourseDir)
  ? describe
  : describe.skip;

describeIfSampleCourseExists("sample macroeconomics RAPTOR pipeline", () => {
  it("builds a multi-level RAPTOR tree from a real course PDF without external APIs", async () => {
    const fileName = readdirSync(sampleCourseDir)
      .filter((entry) => entry.toLowerCase().endsWith(".pdf"))
      .sort()
      .find((entry) => entry.includes("National Income Accounting"));

    expect(fileName).toBeDefined();

    const filePath = path.join(sampleCourseDir, fileName!);
    const file = new File([readFileSync(filePath)], fileName!, {
      type: "application/pdf",
    });

    const converted = await convertUploadedDocument(file);
    const chunks = chunkMarkdown({
      documentId: "sample-macro-document",
      sourceFile: file.name,
      markdown: converted.markdown,
      maxCharacters: 900,
    }).slice(0, 16);

    const tree = await buildRaptorTree({
      ownerId: "demo-user",
      courseId: "intermediate-macro",
      documentId: "sample-macro-document",
      chunks: chunks.map((chunk) => ({
        id: chunk.id,
        title: chunk.title,
        content: chunk.content,
        embedding: embedText(chunk.content),
      })),
      maxClusterSize: 4,
      maxLevels: 4,
      similarityThreshold: 0.5,
      summarizeCluster: async ({ level, children }) =>
        summarizeCluster(level, children),
      embedTexts: async (texts) => texts.map(embedText),
    });

    expect(chunks.length).toBeGreaterThan(5);
    expect(tree.nodes.length).toBeGreaterThan(chunks.length / 4);
    expect(tree.nodes.some((node) => node.level === 1)).toBe(true);
    expect(tree.nodes.some((node) => node.level > 1)).toBe(true);
    expect(tree.nodes.some((node) => node.childChunkIds.length > 0)).toBe(true);
    expect(tree.nodes.some((node) => node.childNodeIds.length > 0)).toBe(true);
    expect(tree.nodes.every((node) => node.ownerId === "demo-user")).toBe(true);
    expect(tree.nodes.every((node) => node.courseId === "intermediate-macro")).toBe(true);
  }, 30_000);
});

function summarizeCluster(level: number, children: RaptorSummaryChild[]) {
  const titles = [...new Set(children.map((child) => child.title))].slice(0, 3);
  const evidence = children
    .map((child) => child.content.replace(/\s+/g, " ").slice(0, 140))
    .join(" ");

  return [
    `Level ${level} macro summary: ${titles.join(" / ")}`,
    `Sources: ${children.map((child) => child.id).join(", ")}`,
    evidence,
  ].join("\n");
}

function embedText(text: string) {
  const normalized = text.toLowerCase();
  const dimensions = [
    ["gdp", "income", "output", "product"],
    ["consumption", "saving", "investment"],
    ["government", "tax", "fiscal"],
    ["price", "inflation", "deflator"],
    ["export", "import", "trade"],
    ["money", "interest", "bank"],
  ];
  const vector = dimensions.map((terms) =>
    terms.reduce((score, term) => score + countOccurrences(normalized, term), 0),
  );

  if (vector.every((value) => value === 0)) {
    vector[0] = 1;
  }

  return vector;
}

function countOccurrences(text: string, term: string) {
  return text.split(term).length - 1;
}
