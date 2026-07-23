type Fetch = typeof fetch;

export type JinaEmbeddingClientOptions = {
  apiKey?: string;
  model?: string;
  task?: "text-matching" | "retrieval.query" | "retrieval.passage" | "separation" | "classification";
  dimensions?: number;
  fetch?: Fetch;
};

export function createJinaEmbeddingClient(
  options: JinaEmbeddingClientOptions = {},
) {
  const apiKey = options.apiKey ?? process.env.JINA_API_KEY;
  const fetcher = options.fetch ?? fetch;

  if (!apiKey) {
    throw new Error("JINA_API_KEY is required");
  }

  return {
    async embedTexts(texts: string[]) {
      const response = await fetcher("https://api.jina.ai/v1/embeddings", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "jina-embeddings-v3",
          task: options.task ?? "text-matching",
          dimensions: options.dimensions ?? 1024,
          embedding_type: "float",
          input: texts,
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Jina embedding request failed: ${response.status} ${await response.text()}`,
        );
      }

      const payload = (await response.json()) as {
        data: Array<{
          index: number;
          embedding: number[];
        }>;
      };

      return payload.data
        .slice()
        .sort((left, right) => left.index - right.index)
        .map((item) => item.embedding);
    },
  };
}
