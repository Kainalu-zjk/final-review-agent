import { NextResponse } from "next/server";

import type { WrongAnswerReviewItem } from "@/lib/questions/repository";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type GetHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  listWrongAnswers(input: {
    ownerId: string;
    courseId: string;
  }): Promise<WrongAnswerReviewItem[]>;
};

export function createGetHandler(dependencies: GetHandlerDependencies) {
  return async function get(request: Request) {
    const session = await dependencies.getSession();
    const ownerId = session?.user?.id;

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const courseId = new URL(request.url).searchParams.get("courseId")?.trim();

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    const wrongAnswerRows = await dependencies.listWrongAnswers({
      ownerId,
      courseId,
    });

    return NextResponse.json({ wrongAnswers: wrongAnswerRows });
  };
}
