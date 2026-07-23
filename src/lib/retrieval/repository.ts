import { sql } from "drizzle-orm";

import type { Database } from "@/lib/db";

import type {
  RetrievalRepository,
  RetrievedChunkRow,
  RetrievedRaptorNodeRow,
} from "./service";

type SqlExecutor = Pick<Database, "execute">;

type ChunkResultRow = {
  id: string;
  title: string;
  content: string;
  source_file: string;
  page_number: number | null;
  ppt_slide_number: number | null;
  score: number | string;
};

type RaptorNodeResultRow = {
  id: string;
  title: string;
  summary: string;
  level: number;
  score: number | string;
};

export function createDrizzleRetrievalRepository(
  db: SqlExecutor,
): RetrievalRepository {
  return {
    async searchChunks(input) {
      const result = await db.execute<ChunkResultRow>(sql`
        SELECT
          id,
          title,
          content,
          source_file,
          page_number,
          ppt_slide_number,
          1 - (embedding <=> ${toVectorLiteral(input.queryEmbedding)}::vector) AS score
        FROM chunks
        WHERE owner_id = ${input.ownerId}
          AND course_id = ${input.courseId}
          AND embedding IS NOT NULL
        ORDER BY embedding <=> ${toVectorLiteral(input.queryEmbedding)}::vector
        LIMIT ${input.limit}
      `);

      return getRows<ChunkResultRow>(result).map(mapChunkRow);
    },
    async searchRaptorNodes(input) {
      const result = await db.execute<RaptorNodeResultRow>(sql`
        SELECT
          id,
          title,
          summary,
          level,
          1 - (embedding <=> ${toVectorLiteral(input.queryEmbedding)}::vector) AS score
        FROM raptor_nodes
        WHERE owner_id = ${input.ownerId}
          AND course_id = ${input.courseId}
        ORDER BY embedding <=> ${toVectorLiteral(input.queryEmbedding)}::vector
        LIMIT ${input.limit}
      `);

      return getRows<RaptorNodeResultRow>(result).map(mapRaptorNodeRow);
    },
  };
}

function getRows<Row>(result: Row[] | { rows: Row[] }) {
  return Array.isArray(result) ? result : result.rows;
}

function mapChunkRow(row: ChunkResultRow): RetrievedChunkRow {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    sourceFile: row.source_file,
    pageNumber: row.page_number,
    pptSlideNumber: row.ppt_slide_number,
    score: Number(row.score),
  };
}

function mapRaptorNodeRow(row: RaptorNodeResultRow): RetrievedRaptorNodeRow {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    level: row.level,
    score: Number(row.score),
  };
}

function toVectorLiteral(values: number[]) {
  return `[${values.map(normalizeVectorValue).join(",")}]`;
}

function normalizeVectorValue(value: number) {
  if (!Number.isFinite(value)) {
    throw new Error("Embedding contains a non-finite value");
  }

  return String(value);
}
