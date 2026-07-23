import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleQuestionRepository } from "@/lib/questions/repository";
import { submitQuestionAnswer } from "@/lib/questions/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const deepseek = createDeepSeekClient();
  const repository = createDrizzleQuestionRepository(getDatabase());

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    submitAnswer: (input) =>
      submitQuestionAnswer({
        ...input,
        gradeAnswer: deepseek.gradeQuestionAnswer,
        saveSubmission: repository.saveSubmission,
      }),
  })(request);
}
