import { and, eq } from "drizzle-orm";

import {
  chunks,
  documents,
  raptorNodes,
  type NewChunkRow,
  type NewRaptorNodeRow,
} from "@/lib/db/schema";

import type { Database } from "@/lib/db";
import type { RaptorRepository } from "@/lib/raptor/service";
import type { DocumentRepository } from "./ingest";

export type DrizzleDocumentRepository = DocumentRepository & RaptorRepository;

export function createDrizzleDocumentRepository(
  db: Pick<Database, "insert" | "select" | "update">,
): DrizzleDocumentRepository {
  return {
    async createDocument(document) {
      const [created] = await db.insert(documents).values(document).returning();

      return created;
    },
    async createChunks(chunkRows: NewChunkRow[]) {
      if (chunkRows.length === 0) {
        return;
      }

      await db.insert(chunks).values(chunkRows);
    },
    async createRaptorNodes(nodeRows: NewRaptorNodeRow[]) {
      if (nodeRows.length === 0) {
        return;
      }

      await db.insert(raptorNodes).values(nodeRows);
    },
    async listChunksForCourse(input) {
      const filters = [
        eq(chunks.ownerId, input.ownerId),
        eq(chunks.courseId, input.courseId),
      ];

      if (input.documentId) {
        filters.push(eq(chunks.documentId, input.documentId));
      }

      return db.select().from(chunks).where(and(...filters));
    },
    async updateChunkEmbeddings(chunkEmbeddings) {
      await Promise.all(
        chunkEmbeddings.map((chunk) =>
          db
            .update(chunks)
            .set({ embedding: chunk.embedding })
            .where(eq(chunks.id, chunk.id)),
        ),
      );
    },
  };
}
