import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { sampleCourse } from "@/lib/course-workspace/sample-course";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fileName = searchParams.get("fileName") ?? "";
  const document = sampleCourse.documents.find(
    (item) => item.fileName === fileName,
  );

  if (!document) {
    return NextResponse.json({ error: "Sample document not found" }, { status: 404 });
  }

  const filePath = path.join(sampleCourse.sourceFolder, document.fileName);
  let bytes: Buffer;

  try {
    bytes = await readFile(filePath);
  } catch {
    return NextResponse.json(
      { error: "Sample document file is not available on this machine" },
      { status: 404 },
    );
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Disposition": `inline; filename="${encodeURIComponent(document.fileName)}"`,
      "Content-Type": "application/pdf",
    },
  });
}
