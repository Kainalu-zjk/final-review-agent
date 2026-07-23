import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleDocumentRepository } from "@/lib/documents/repository";
import { buildCourseRaptorTree } from "@/lib/raptor/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const jina = createJinaEmbeddingClient();
  const deepSeek = createDeepSeekClient();
  const repository = createDrizzleDocumentRepository(getDatabase());

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    buildTree: (input) =>
      buildCourseRaptorTree({
        ...input,
        repository,
        embedTexts: jina.embedTexts,
        summarizeCluster: deepSeek.summarizeRaptorCluster,
      }),
  })(request);
}
