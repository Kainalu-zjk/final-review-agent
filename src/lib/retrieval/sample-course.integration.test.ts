import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { chunkMarkdown, type MarkdownChunk } from "@/lib/documents/chunking";
import { convertUploadedDocument } from "@/lib/documents/converters";
import { buildRaptorTree, type RaptorNodeDraft } from "@/lib/raptor/builder";

import { retrieveCourseContext } from "./service";

const sampleCourseDir =
  process.env.SAMPLE_COURSE_DIR ??
  "C:\\Users\\Administrator\\Desktop\\2026-中级宏观经济学-全英-pdf";

const describeIfSampleCourseExists = existsSync(sampleCourseDir)
  ? describe
  : describe.skip;

describeIfSampleCourseExists("sample macroeconomics retrieval pipeline", () => {
  it("retrieves both real PDF chunks and RAPTOR summaries for a GDP question", async () => {
    const fileName = readdirSync(sampleCourseDir)
      .filter((entry) => entry.toLowerCase().endsWith(".pdf"))
      .sort()
      .find((entry) => entry.includes("National Income Accounting"));

    expect(fileName).toBeDefined();

    const file = new File(
      [readFileSync(path.join(sampleCourseDir, fileName!))],
      fileName!,
      { type: "application/pdf" },
    );
    const converted = await convertUploadedDocument(file);
    const chunks = chunkMarkdown({
      documentId: "sample-macro-document",
      sourceFile: file.name,
      markdown: converted.markdown,
      maxCharacters: 900,
    }).slice(0, 16);
    const chunkEmbeddings = new Map(
      chunks.map((chunk) => [chunk.id, embedText(chunk.content)]),
    );
    const tree = await buildRaptorTree({
      ownerId: "demo-user",
      courseId: "intermediate-macro",
      documentId: "sample-macro-document",
      chunks: chunks.map((chunk) => ({
        id: chunk.id,
        title: chunk.title,
        content: chunk.content,
        embedding: chunkEmbeddings.get(chunk.id)!,
      })),
      maxClusterSize: 4,
      maxLevels: 4,
      similarityThreshold: 0.5,
      summarizeCluster: async ({ level, children }) =>
        [
          `Level ${level} macro summary: ${children.map((child) => child.title).join(" / ")}`,
          children.map((child) => child.content.slice(0, 160)).join(" "),
        ].join("\n"),
      embedTexts: async (texts) => texts.map(embedText),
    });
    const nodeEmbeddings = new Map(
      tree.nodes.map((node) => [node.tempId, embedText(node.summary)]),
    );

    const result = await retrieveCourseContext({
      ownerId: "demo-user",
      courseId: "intermediate-macro",
      question: "What is GDP in national income accounting?",
      limit: 6,
      embedTexts: async (texts) => texts.map(embedText),
      repository: createInMemoryRepository(chunks, tree.nodes, chunkEmbeddings, nodeEmbeddings),
    });

    expect(result.items.length).toBeGreaterThan(1);
    expect(result.items.some((item) => item.kind === "chunk")).toBe(true);
    expect(result.items.some((item) => item.kind === "raptor_node")).toBe(true);
    expect(
      result.items.some((item) => item.content.toLowerCase().includes("gdp")),
    ).toBe(true);
  }, 30_000);
});

function createInMemoryRepository(
  chunks: MarkdownChunk[],
  nodes: RaptorNodeDraft[],
  chunkEmbeddings: Map<string, number[]>,
  nodeEmbeddings: Map<string, number[]>,
) {
  return {
    async searchChunks(input: { queryEmbedding: number[]; limit: number }) {
      return chunks
        .map((chunk) => ({
          id: chunk.id,
          title: chunk.title,
          content: chunk.content,
          sourceFile: chunk.sourceFile,
          pageNumber: chunk.page,
          pptSlideNumber: chunk.pptSlide,
          score: cosineSimilarity(input.queryEmbedding, chunkEmbeddings.get(chunk.id)!),
        }))
        .sort((left, right) => right.score - left.score)
        .slice(0, input.limit);
    },
    async searchRaptorNodes(input: { queryEmbedding: number[]; limit: number }) {
      return nodes
        .map((node) => ({
          id: node.tempId,
          title: node.title,
          summary: node.summary,
          level: node.level,
          score: cosineSimilarity(input.queryEmbedding, nodeEmbeddings.get(node.tempId)!),
        }))
        .sort((left, right) => right.score - left.score)
        .slice(0, input.limit);
    },
  };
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

function cosineSimilarity(left: number[], right: number[]) {
  const length = Math.min(left.length, right.length);
  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  for (let index = 0; index < length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}
