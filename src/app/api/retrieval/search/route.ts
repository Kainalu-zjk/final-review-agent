import { headers } from "next/headers";

import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleRetrievalRepository } from "@/lib/retrieval/repository";
import { retrieveCourseContext } from "@/lib/retrieval/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const jina = createJinaEmbeddingClient({
    task: "retrieval.query",
  });
  const repository = createDrizzleRetrievalRepository(getDatabase());

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    retrieveContext: (input) =>
      retrieveCourseContext({
        ...input,
        embedTexts: jina.embedTexts,
        repository,
      }),
  })(request);
}
