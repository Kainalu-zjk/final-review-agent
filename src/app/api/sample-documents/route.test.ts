import { describe, expect, it } from "vitest";

import { sampleCourse } from "@/lib/course-workspace/sample-course";

import { GET } from "./route";

describe("GET /api/sample-documents", () => {
  it("serves bundled sample PDFs for production preview", async () => {
    const document = sampleCourse.documents[0];
    const response = await GET(
      new Request(
        `https://example.com/api/sample-documents?fileName=${encodeURIComponent(document.fileName)}`,
      ),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toContain("inline");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });

  it("rejects files outside the sample course whitelist", async () => {
    const response = await GET(
      new Request("https://example.com/api/sample-documents?fileName=secret.pdf"),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Sample document not found",
    });
  });
});
