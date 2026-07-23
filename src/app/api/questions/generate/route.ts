import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { generateCourseQuestions } from "@/lib/questions/service";
import { createDrizzleRetrievalRepository } from "@/lib/retrieval/repository";
import { retrieveCourseContext } from "@/lib/retrieval/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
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
    generateQuestions: (input) =>
      generateCourseQuestions({
        ...input,
        generateQuestions: deepseek.generateQuestionsWithContext,
        retrieveContext: (retrievalInput) =>
          retrieveCourseContext({
            ...retrievalInput,
            embedTexts: jina.embedTexts,
            repository,
          }),
      }),
  })(request);
}
