import { NextResponse } from "next/server";

import { chunkMarkdown } from "@/lib/documents/chunking";
import {
  convertUploadedDocument,
  isSupportedDocumentFile,
} from "@/lib/documents/converters";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!isUploadedFile(file)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }

  if (!isSupportedDocumentFile(file.name)) {
    return NextResponse.json(
      { error: "Unsupported file type" },
      { status: 400 },
    );
  }

  const documentId =
    getStringValue(formData.get("documentId")) || crypto.randomUUID();
  const converted = await convertUploadedDocument(file);
  const chunks = chunkMarkdown({
    documentId,
    sourceFile: file.name,
    markdown: converted.markdown,
  });

  return NextResponse.json({
    document: {
      id: documentId,
      fileName: file.name,
      fileType: converted.fileType,
      chunkCount: chunks.length,
    },
    chunks,
  });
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
