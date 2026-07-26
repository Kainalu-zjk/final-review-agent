import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { generateCourseQuestions } from "@/lib/questions/service";
import { createDrizzleRetrievalRepository } from "@/lib/retrieval/repository";
import { retrieveCourseContext } from "@/lib/retrieval/service";
import { getUserAiKeys } from "@/lib/user-api-keys/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const db = getDatabase();
  const repository = createDrizzleRetrievalRepository(db);

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    generateQuestions: async (input) => {
      const keys = await getUserAiKeys({
        db,
        ownerId: input.ownerId,
        providers: ["deepseek", "jina"],
      });
      const jina = createJinaEmbeddingClient({
        apiKey: keys.jina,
        task: "retrieval.query",
      });
      const deepseek = createDeepSeekClient({ apiKey: keys.deepseek });

      return generateCourseQuestions({
        ...input,
        generateQuestions: deepseek.generateQuestionsWithContext,
        retrieveContext: (retrievalInput) =>
          retrieveCourseContext({
            ...retrievalInput,
            embedTexts: jina.embedTexts,
            repository,
          }),
      });
    },
  })(request);
}
