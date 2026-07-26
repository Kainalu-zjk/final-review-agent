import { NextResponse } from "next/server";

import type {
  GenerateCourseQuestionsResult,
  QuestionType,
} from "@/lib/questions/service";
import { getUserApiKeyErrorResponse } from "@/lib/user-api-keys/service";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  generateQuestions(input: {
    ownerId: string;
    courseId: string;
    questionType: QuestionType;
    count: number;
  }): Promise<GenerateCourseQuestionsResult>;
};

const questionTypes = new Set<QuestionType>([
  "multiple_choice",
  "short_answer",
  "comprehensive",
]);

export function createPostHandler(dependencies: PostHandlerDependencies) {
  return async function post(request: Request) {
    const session = await dependencies.getSession();
    const ownerId = session?.user?.id;

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      courseId?: unknown;
      questionType?: unknown;
      count?: unknown;
    };
    const courseId = getStringValue(body.courseId);
    const questionType = getQuestionType(body.questionType);

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    if (!questionType) {
      return NextResponse.json(
        { error: "Question type is invalid" },
        { status: 400 },
      );
    }

    let result: GenerateCourseQuestionsResult;

    try {
      result = await dependencies.generateQuestions({
        ownerId,
        courseId,
        questionType,
        count: getCount(body.count),
      });
    } catch (error) {
      const response = getUserApiKeyErrorResponse(error);

      if (response) {
        return NextResponse.json(
          { error: response.error },
          { status: response.status },
        );
      }

      throw error;
    }

    return NextResponse.json(result);
  };
}

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getQuestionType(value: unknown): QuestionType | null {
  if (typeof value !== "string" || !questionTypes.has(value as QuestionType)) {
    return null;
  }

  return value as QuestionType;
}

function getCount(value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return 3;
  }

  return Math.max(1, Math.min(value, 10));
}
