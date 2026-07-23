export type RetrievedChunkRow = {
  id: string;
  title: string;
  content: string;
  sourceFile: string;
  pageNumber: number | null;
  pptSlideNumber: number | null;
  score: number;
};

export type RetrievedRaptorNodeRow = {
  id: string;
  title: string;
  summary: string;
  level: number;
  score: number;
};

export type RetrievalRepository = {
  searchChunks(input: {
    ownerId: string;
    courseId: string;
    queryEmbedding: number[];
    limit: number;
  }): Promise<RetrievedChunkRow[]>;
  searchRaptorNodes(input: {
    ownerId: string;
    courseId: string;
    queryEmbedding: number[];
    limit: number;
  }): Promise<RetrievedRaptorNodeRow[]>;
};

export type RetrievalItem =
  | {
      id: string;
      kind: "chunk";
      title: string;
      content: string;
      score: number;
      sourceFile: string;
      pageNumber: number | null;
      pptSlideNumber: number | null;
    }
  | {
      id: string;
      kind: "raptor_node";
      title: string;
      content: string;
      score: number;
      level: number;
    };

export type RetrieveCourseContextInput = {
  ownerId: string;
  courseId: string;
  question: string;
  limit?: number;
  embedTexts(texts: string[]): Promise<number[][]>;
  repository: RetrievalRepository;
};

export async function retrieveCourseContext(
  input: RetrieveCourseContextInput,
): Promise<{ items: RetrievalItem[] }> {
  const question = input.question.trim();

  if (!question) {
    return { items: [] };
  }

  const limit = input.limit ?? 8;
  const [queryEmbedding] = await input.embedTexts([question]);
  const [chunkRows, nodeRows] = await Promise.all([
    input.repository.searchChunks({
      ownerId: input.ownerId,
      courseId: input.courseId,
      queryEmbedding,
      limit,
    }),
    input.repository.searchRaptorNodes({
      ownerId: input.ownerId,
      courseId: input.courseId,
      queryEmbedding,
      limit,
    }),
  ]);

  const items: RetrievalItem[] = [
    ...nodeRows.map((node) => ({
      id: node.id,
      kind: "raptor_node" as const,
      title: node.title,
      content: node.summary,
      score: node.score,
      level: node.level,
    })),
    ...chunkRows.map((chunk) => ({
      id: chunk.id,
      kind: "chunk" as const,
      title: chunk.title,
      content: chunk.content,
      score: chunk.score,
      sourceFile: chunk.sourceFile,
      pageNumber: chunk.pageNumber,
      pptSlideNumber: chunk.pptSlideNumber,
    })),
  ]
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);

  return { items };
}
