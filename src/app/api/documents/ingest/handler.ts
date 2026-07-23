import { NextResponse } from "next/server";

import {
  convertUploadedDocument,
  isSupportedDocumentFile,
} from "@/lib/documents/converters";
import type { DocumentRepository, DocumentStorage } from "@/lib/documents/ingest";
import { ingestMarkdownDocument } from "@/lib/documents/ingest";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  storage: DocumentStorage;
  repository: DocumentRepository;
};

export function createPostHandler(dependencies: PostHandlerDependencies) {
  return async function post(request: Request) {
    const session = await dependencies.getSession();
    const ownerId = session?.user?.id;

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const courseId = getStringValue(formData.get("courseId"));
    const file = formData.get("file");

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    if (!isUploadedFile(file)) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    if (!isSupportedDocumentFile(file.name)) {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 },
      );
    }

    const converted = await convertUploadedDocument(file);
    const result = await ingestMarkdownDocument({
      ownerId,
      courseId,
      fileName: file.name,
      contentType: converted.contentType,
      markdown: converted.markdown,
      storage: dependencies.storage,
      repository: dependencies.repository,
    });

    return NextResponse.json({
      document: {
        id: result.document.id,
        fileName: result.document.name,
        status: result.document.status,
        chunkCount: result.chunks.length,
      },
      chunks: result.chunks,
    });
  };
}

function getStringValue(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "text" in value &&
    typeof value.text === "function"
  );
}
