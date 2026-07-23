import { z } from "zod";

import type {
  DocumentRow,
  NewChunkRow,
  NewDocumentRow,
} from "@/lib/db/schema";

import { chunkMarkdown, type MarkdownChunk } from "./chunking";
import { prepareChunkRows } from "./service";

const requiredId = (label: string) => z.string().trim().min(1, label);
const ownerIdSchema = requiredId("Owner ID is required");
const courseIdSchema = requiredId("Course ID is required");
const fileNameSchema = z.string().trim().min(1, "File name is required");

export type DocumentStorage = {
  put(input: {
    pathname: string;
    content: string | Blob;
    contentType: string;
  }): Promise<{ url: string }>;
};

export type DocumentRepository = {
  createDocument(
    document: Pick<
      NewDocumentRow,
      "ownerId" | "courseId" | "name" | "storageUrl" | "status"
    >,
  ): Promise<Pick<DocumentRow, "id" | "ownerId" | "courseId" | "name" | "storageUrl" | "status">>;
  createChunks(chunks: NewChunkRow[]): Promise<void>;
};

export type IngestMarkdownDocumentInput = {
  ownerId: string;
  courseId: string;
  fileName: string;
  contentType: string;
  markdown: string;
  storage: DocumentStorage;
  repository: DocumentRepository;
};

export type IngestMarkdownDocumentResult = {
  document: Awaited<ReturnType<DocumentRepository["createDocument"]>>;
  chunks: MarkdownChunk[];
};

export async function ingestMarkdownDocument(
  input: IngestMarkdownDocumentInput,
): Promise<IngestMarkdownDocumentResult> {
  const ownerId = ownerIdSchema.parse(input.ownerId);
  const courseId = courseIdSchema.parse(input.courseId);
  const fileName = fileNameSchema.parse(input.fileName);

  const stored = await input.storage.put({
    pathname: `courses/${courseId}/documents/${fileName}`,
    content: input.markdown,
    contentType: input.contentType,
  });
  const document = await input.repository.createDocument({
    ownerId,
    courseId,
    name: fileName,
    storageUrl: stored.url,
    status: "parsing",
  });
  const chunks = chunkMarkdown({
    documentId: document.id,
    sourceFile: fileName,
    markdown: input.markdown,
  });

  await input.repository.createChunks(
    prepareChunkRows({
      ownerId,
      courseId,
      documentId: document.id,
      chunks,
    }),
  );

  return {
    document,
    chunks,
  };
}
