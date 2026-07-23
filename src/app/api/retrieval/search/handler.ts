import { NextResponse } from "next/server";

import type { RetrievalItem } from "@/lib/retrieval/service";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  retrieveContext(input: {
    ownerId: string;
    courseId: string;
    question: string;
  }): Promise<{ items: RetrievalItem[] }>;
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
      question?: unknown;
    };
    const courseId = getStringValue(body.courseId);
    const question = getStringValue(body.question);

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    if (!question) {
      return NextResponse.json(
        { error: "Question is required" },
        { status: 400 },
      );
    }

    const result = await dependencies.retrieveContext({
      ownerId,
      courseId,
      question,
    });

    return NextResponse.json(result);
  };
}

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
