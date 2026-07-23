import { headers } from "next/headers";

import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleQuestionRepository } from "@/lib/questions/repository";

import { createGetHandler } from "./handler";

export async function GET(request: Request) {
  const repository = createDrizzleQuestionRepository(getDatabase());

  return createGetHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    listWrongAnswers: repository.listWrongAnswers,
  })(request);
}
