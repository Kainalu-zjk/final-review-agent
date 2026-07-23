import { describe, expect, it, vi } from "vitest";

import { createJinaEmbeddingClient } from "./jina";

describe("createJinaEmbeddingClient", () => {
  it("embeds text with Jina Embeddings v3", async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { index: 1, embedding: [0, 1] },
          { index: 0, embedding: [1, 0] },
        ],
      }),
    });
    const client = createJinaEmbeddingClient({
      apiKey: "jina-key",
      fetch,
    });

    await expect(client.embedTexts(["GDP", "Inflation"])).resolves.toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(fetch).toHaveBeenCalledWith(
      "https://api.jina.ai/v1/embeddings",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer jina-key",
        }),
        body: JSON.stringify({
          model: "jina-embeddings-v3",
          task: "text-matching",
          dimensions: 1024,
          embedding_type: "float",
          input: ["GDP", "Inflation"],
        }),
      }),
    );
  });

  it("fails loudly when Jina rejects a request", async () => {
    const client = createJinaEmbeddingClient({
      apiKey: "jina-key",
      fetch: vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        text: async () => "rate limited",
      }),
    });

    await expect(client.embedTexts(["GDP"])).rejects.toThrow(
      "Jina embedding request failed: 429 rate limited",
    );
  });
});
