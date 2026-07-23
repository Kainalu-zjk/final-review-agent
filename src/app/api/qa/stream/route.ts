import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import {
  hasConfiguredQaEnvironment,
  streamSampleCourseQuestion,
} from "@/lib/qa/sample-demo";
import { streamCourseQuestionAnswer } from "@/lib/qa/service";
import { createDrizzleRetrievalRepository } from "@/lib/retrieval/repository";
import { retrieveCourseContext } from "@/lib/retrieval/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  if (!hasConfiguredQaEnvironment()) {
    return createPostHandler({
      getSession: async () => ({ user: { id: "sample-user" } }),
      streamQuestion: ({ question }) => streamSampleCourseQuestion({ question }),
    })(request);
  }

  const jina = createJinaEmbeddingClient({
    task: "retrieval.query",
  });
  const deepseek = createDeepSeekClient();
  const repository = createDrizzleRetrievalRepository(getDatabase());

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    streamQuestion: (input) =>
      streamCourseQuestionAnswer({
        ...input,
        generateAnswerStream: deepseek.streamAnswerWithContext,
        retrieveContext: (retrievalInput) =>
          retrieveCourseContext({
            ...retrievalInput,
            embedTexts: jina.embedTexts,
            repository,
          }),
      }),
  })(request);
}
