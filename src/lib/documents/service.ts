import { z } from "zod";

import type { NewChunkRow, NewRaptorNodeRow } from "@/lib/db/schema";
import type { RaptorNodeDraft } from "@/lib/raptor/builder";

import type { MarkdownChunk } from "./chunking";

const requiredId = (label: string) => z.string().trim().min(1, label);

const ownerIdSchema = requiredId("Owner ID is required");
const courseIdSchema = requiredId("Course ID is required");
const documentIdSchema = requiredId("Document ID is required");

export type PrepareChunkRowsInput = {
  ownerId: string;
  courseId: string;
  documentId: string;
  chunks: MarkdownChunk[];
};

export type PrepareRaptorNodeRowsInput = {
  ownerId: string;
  courseId: string;
  documentId?: string | null;
  nodes: RaptorNodeDraft[];
};

export function prepareChunkRows(input: PrepareChunkRowsInput): NewChunkRow[] {
  const ownerId = ownerIdSchema.parse(input.ownerId);
  const courseId = courseIdSchema.parse(input.courseId);
  const documentId = documentIdSchema.parse(input.documentId);

  return input.chunks.map((chunk, chunkIndex) => ({
    ownerId,
    courseId,
    documentId,
    chunkIndex,
    title: chunk.title,
    content: chunk.content,
    sourceFile: chunk.sourceFile,
    pageNumber: chunk.page,
    pptSlideNumber: chunk.pptSlide,
    startLine: chunk.startLine,
    endLine: chunk.endLine,
  }));
}

export function prepareRaptorNodeRows(
  input: PrepareRaptorNodeRowsInput,
): NewRaptorNodeRow[] {
  const ownerId = ownerIdSchema.parse(input.ownerId);
  const courseId = courseIdSchema.parse(input.courseId);
  const documentId = input.documentId
    ? documentIdSchema.parse(input.documentId)
    : null;
  const highestLevel = Math.max(...input.nodes.map((node) => node.level));

  return input.nodes.map((node) => ({
    ownerId,
    courseId,
    documentId,
    parentId: null,
    level: node.level,
    kind: node.level === highestLevel ? "root" : "summary",
    title: node.title,
    summary: node.summary,
    embedding: node.embedding,
    childChunkIds: node.childChunkIds,
    childNodeIds: node.childNodeIds,
  }));
}
