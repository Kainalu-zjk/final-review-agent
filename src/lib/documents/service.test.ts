import { describe, expect, it } from "vitest";

import type { MarkdownChunk } from "./chunking";
import { prepareChunkRows, prepareRaptorNodeRows } from "./service";

const chunk: MarkdownChunk = {
  id: "doc-1-chunk-0001",
  documentId: "doc-1",
  sourceFile: "macro-review.md",
  title: "National Income Accounting",
  content: "GDP measures final goods and services.",
  startLine: 1,
  endLine: 2,
  page: null,
  pptSlide: null,
};

describe("prepareChunkRows", () => {
  it("adds user and course isolation fields to parsed chunks", () => {
    expect(
      prepareChunkRows({
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        chunks: [chunk],
      }),
    ).toEqual([
      {
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        chunkIndex: 0,
        title: "National Income Accounting",
        content: "GDP measures final goods and services.",
        sourceFile: "macro-review.md",
        pageNumber: null,
        pptSlideNumber: null,
        startLine: 1,
        endLine: 2,
      },
    ]);
  });

  it("rejects blank isolation identifiers before producing rows", () => {
    expect(() =>
      prepareChunkRows({
        ownerId: " ",
        courseId: "course-a",
        documentId: "doc-1",
        chunks: [chunk],
      }),
    ).toThrow("Owner ID is required");
  });
});

describe("prepareRaptorNodeRows", () => {
  it("maps RAPTOR node drafts into isolated database rows", () => {
    expect(
      prepareRaptorNodeRows({
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        nodes: [
          {
            tempId: "raptor-l1-0001",
            level: 1,
            title: "Fiscal + Monetary",
            summary: "Fiscal and monetary policy both shift demand.",
            embedding: [1, 0],
            childChunkIds: ["chunk-1", "chunk-2"],
            childNodeIds: [],
          },
          {
            tempId: "raptor-l2-0001",
            level: 2,
            title: "Policy Overview",
            summary: "Policy choices affect short-run output.",
            embedding: [0.5, 0.5],
            childChunkIds: [],
            childNodeIds: ["raptor-l1-0001"],
          },
        ],
      }),
    ).toEqual([
      {
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        parentId: null,
        level: 1,
        kind: "summary",
        title: "Fiscal + Monetary",
        summary: "Fiscal and monetary policy both shift demand.",
        embedding: [1, 0],
        childChunkIds: ["chunk-1", "chunk-2"],
        childNodeIds: [],
      },
      {
        ownerId: "user-a",
        courseId: "course-a",
        documentId: "doc-1",
        parentId: null,
        level: 2,
        kind: "root",
        title: "Policy Overview",
        summary: "Policy choices affect short-run output.",
        embedding: [0.5, 0.5],
        childChunkIds: [],
        childNodeIds: ["raptor-l1-0001"],
      },
    ]);
  });
});
