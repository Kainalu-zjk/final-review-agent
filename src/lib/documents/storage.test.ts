import { describe, expect, it, vi } from "vitest";

import { createVercelBlobDocumentStorage } from "./storage";

describe("createVercelBlobDocumentStorage", () => {
  it("stores documents as private Vercel Blob objects", async () => {
    const put = vi.fn().mockResolvedValue({ url: "https://blob/doc.md" });
    const storage = createVercelBlobDocumentStorage({ put });

    await expect(
      storage.put({
        pathname: "courses/course-a/documents/doc.md",
        content: "# GDP",
        contentType: "text/markdown",
      }),
    ).resolves.toEqual({ url: "https://blob/doc.md" });

    expect(put).toHaveBeenCalledWith(
      "courses/course-a/documents/doc.md",
      "# GDP",
      {
        access: "private",
        contentType: "text/markdown",
        addRandomSuffix: true,
      },
    );
  });
});
