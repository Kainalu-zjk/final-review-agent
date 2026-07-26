import { NextResponse } from "next/server";

import type { StreamedCourseQuestionAnswer } from "@/lib/qa/service";
import { getUserApiKeyErrorResponse } from "@/lib/user-api-keys/service";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type PostHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  streamQuestion(input: {
    ownerId: string;
    courseId: string;
    question: string;
  }): Promise<StreamedCourseQuestionAnswer>;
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

    let result: StreamedCourseQuestionAnswer;

    try {
      result = await dependencies.streamQuestion({
        ownerId,
        courseId,
        question,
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

    return new Response(toNdjsonStream(result), {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
      },
    });
  };
}

function toNdjsonStream(result: StreamedCourseQuestionAnswer) {
  const encoder = new TextEncoder();
  const reader = result.answerStream.getReader();
  let sentCitations = false;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!sentCitations) {
        sentCitations = true;
        controller.enqueue(
          encoder.encode(
            `${JSON.stringify({
              type: "citations",
              citations: result.citations,
            })}\n`,
          ),
        );
        return;
      }

      const { done, value } = await reader.read();

      if (done) {
        controller.enqueue(encoder.encode(`${JSON.stringify({ type: "done" })}\n`));
        controller.close();
        return;
      }

      controller.enqueue(
        encoder.encode(
          `${JSON.stringify({
            type: "delta",
            text: value,
          })}\n`,
        ),
      );
    },
    cancel() {
      void reader.cancel();
    },
  });
}

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
