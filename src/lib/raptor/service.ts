import type { NewRaptorNodeRow } from "@/lib/db/schema";
import { prepareRaptorNodeRows } from "@/lib/documents/service";

import { buildRaptorTree, type RaptorSummaryChild } from "./builder";

export type RaptorChunkRow = {
  id: string;
  ownerId: string;
  courseId: string;
  documentId: string;
  title: string;
  content: string;
};

export type RaptorRepository = {
  listChunksForCourse(input: {
    ownerId: string;
    courseId: string;
    documentId?: string;
  }): Promise<RaptorChunkRow[]>;
  updateChunkEmbeddings(
    chunks: Array<{
      id: string;
      embedding: number[];
    }>,
  ): Promise<void>;
  createRaptorNodes(nodes: NewRaptorNodeRow[]): Promise<void>;
};

export type BuildCourseRaptorTreeInput = {
  ownerId: string;
  courseId: string;
  documentId?: string;
  repository: RaptorRepository;
  embedTexts(texts: string[]): Promise<number[][]>;
  summarizeCluster(input: {
    level: number;
    children: RaptorSummaryChild[];
  }): Promise<string>;
};

export async function buildCourseRaptorTree(input: BuildCourseRaptorTreeInput) {
  const chunks = await input.repository.listChunksForCourse({
    ownerId: input.ownerId,
    courseId: input.courseId,
    documentId: input.documentId,
  });

  assertChunkIsolation(chunks, input.ownerId, input.courseId);

  const chunkEmbeddings = await input.embedTexts(
    chunks.map((chunk) => `${chunk.title}\n\n${chunk.content}`),
  );

  await input.repository.updateChunkEmbeddings(
    chunks.map((chunk, index) => ({
      id: chunk.id,
      embedding: chunkEmbeddings[index],
    })),
  );

  const tree = await buildRaptorTree({
    ownerId: input.ownerId,
    courseId: input.courseId,
    documentId: input.documentId,
    chunks: chunks.map((chunk, index) => ({
      id: chunk.id,
      title: chunk.title,
      content: chunk.content,
      embedding: chunkEmbeddings[index],
    })),
    summarizeCluster: input.summarizeCluster,
    embedTexts: input.embedTexts,
  });

  await input.repository.createRaptorNodes(
    prepareRaptorNodeRows({
      ownerId: input.ownerId,
      courseId: input.courseId,
      documentId: input.documentId,
      nodes: tree.nodes,
    }),
  );

  return {
    nodeCount: tree.nodes.length,
  };
}

function assertChunkIsolation(
  chunks: RaptorChunkRow[],
  ownerId: string,
  courseId: string,
) {
  for (const chunk of chunks) {
    if (chunk.ownerId !== ownerId) {
      throw new Error("Chunk owner mismatch");
    }

    if (chunk.courseId !== courseId) {
      throw new Error("Chunk course mismatch");
    }
  }
}
