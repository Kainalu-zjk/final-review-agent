import { NextResponse } from "next/server";

import type {
  PracticeQuestion,
  SubmitQuestionAnswerResult,
} from "@/lib/questions/service";
import { getUserApiKeyErrorResponse } from "@/lib/user-api-keys/service";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  submitAnswer(input: {
    ownerId: string;
    courseId: string;
    question: PracticeQuestion;
    userAnswer: string;
  }): Promise<SubmitQuestionAnswerResult>;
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
      userAnswer?: unknown;
    };
    const courseId = getStringValue(body.courseId);
    const userAnswer = getStringValue(body.userAnswer);
    const question = getPracticeQuestion(body.question);

    if (!courseId) {
      return NextResponse.json(
        { error: "Course ID is required" },
        { status: 400 },
      );
    }

    if (!question) {
      return NextResponse.json(
        { error: "Question is invalid" },
        { status: 400 },
      );
    }

    if (!userAnswer) {
      return NextResponse.json(
        { error: "Answer is required" },
        { status: 400 },
      );
    }

    let result: SubmitQuestionAnswerResult;

    try {
      result = await dependencies.submitAnswer({
        ownerId,
        courseId,
        question,
        userAnswer,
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

function getPracticeQuestion(value: unknown): PracticeQuestion | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const question = value as Partial<PracticeQuestion>;

  if (
    !isQuestionType(question.type) ||
    !question.prompt ||
    !question.answer ||
    !question.explanation ||
    !Array.isArray(question.knowledgePoints) ||
    !Array.isArray(question.sourceIds)
  ) {
    return null;
  }

  return {
    type: question.type,
    prompt: question.prompt,
    options: Array.isArray(question.options) ? question.options : undefined,
    answer: question.answer,
    explanation: question.explanation,
    knowledgePoints: question.knowledgePoints,
    sourceIds: question.sourceIds,
  };
}

function isQuestionType(value: unknown): value is PracticeQuestion["type"] {
  return (
    value === "multiple_choice" ||
    value === "short_answer" ||
    value === "comprehensive"
  );
}
