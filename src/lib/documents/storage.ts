import { put as vercelBlobPut } from "@vercel/blob";

import type { DocumentStorage } from "./ingest";

type BlobPut = typeof vercelBlobPut;

export function createVercelBlobDocumentStorage(
  blob: { put: BlobPut } = { put: vercelBlobPut },
): DocumentStorage {
  return {
    async put(input) {
      const stored = await blob.put(input.pathname, input.content, {
        access: "private",
        contentType: input.contentType,
        addRandomSuffix: true,
      });

      return {
        url: stored.url,
      };
    },
  };
}
