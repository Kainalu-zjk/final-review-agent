import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleQuestionRepository } from "@/lib/questions/repository";
import { submitQuestionAnswer } from "@/lib/questions/service";
import { getUserAiKeys } from "@/lib/user-api-keys/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const db = getDatabase();
  const repository = createDrizzleQuestionRepository(db);

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    submitAnswer: async (input) => {
      const keys = await getUserAiKeys({
        db,
        ownerId: input.ownerId,
        providers: ["deepseek"],
      });
      const deepseek = createDeepSeekClient({ apiKey: keys.deepseek });

      return submitQuestionAnswer({
        ...input,
        gradeAnswer: deepseek.gradeQuestionAnswer,
        saveSubmission: repository.saveSubmission,
      });
    },
  })(request);
}
