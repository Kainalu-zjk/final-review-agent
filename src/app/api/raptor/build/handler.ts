import { NextResponse } from "next/server";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  buildTree(input: {
    ownerId: string;
    courseId: string;
    documentId?: string;
  }): Promise<{ nodeCount: number }>;
};

export function createPostHandler(dependencies: PostHandlerDependencies) {
  return async function post(request: Request) {
    const session = await dependencies.getSession();
    const ownerId = session?.user?.id;

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      courseId?: unknown;
      documentId?: unknown;
    };
    const courseId = getStringValue(body.courseId);
    const documentId = getStringValue(body.documentId);

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    const result = await dependencies.buildTree({
      ownerId,
      courseId,
      ...(documentId ? { documentId } : {}),
    });

    return NextResponse.json(result);
  };
}

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
