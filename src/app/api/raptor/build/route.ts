import { headers } from "next/headers";

import { createDeepSeekClient } from "@/lib/ai/deepseek";
import { createJinaEmbeddingClient } from "@/lib/ai/jina";
import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleDocumentRepository } from "@/lib/documents/repository";
import { buildCourseRaptorTree } from "@/lib/raptor/service";
import { getUserAiKeys } from "@/lib/user-api-keys/service";

import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  const db = getDatabase();
  const repository = createDrizzleDocumentRepository(db);

  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    buildTree: async (input) => {
      const keys = await getUserAiKeys({
        db,
        ownerId: input.ownerId,
        providers: ["deepseek", "jina"],
      });
      const jina = createJinaEmbeddingClient({ apiKey: keys.jina });
      const deepSeek = createDeepSeekClient({ apiKey: keys.deepseek });

      return buildCourseRaptorTree({
        ...input,
        repository,
        embedTexts: jina.embedTexts,
        summarizeCluster: deepSeek.summarizeRaptorCluster,
      });
    },
  })(request);
}
