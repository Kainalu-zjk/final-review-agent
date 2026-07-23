import { headers } from "next/headers";

import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { createDrizzleDocumentRepository } from "@/lib/documents/repository";
import { createVercelBlobDocumentStorage } from "@/lib/documents/storage";
import { createPostHandler } from "./handler";

export async function POST(request: Request) {
  return createPostHandler({
    getSession: async () =>
      getAuth().api.getSession({
        headers: await headers(),
      }),
    storage: createVercelBlobDocumentStorage(),
    repository: createDrizzleDocumentRepository(getDatabase()),
  })(request);
}
