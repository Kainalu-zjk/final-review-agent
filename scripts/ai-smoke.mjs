import { existsSync, readFileSync } from "node:fs";

const envPath = process.env.AI_SMOKE_ENV_FILE ?? ".env.local";
const env = {
  ...parseEnvFile(envPath),
  ...process.env,
};

const deepSeekApiKey = env.DEEPSEEK_API_KEY;
const jinaApiKey = env.JINA_API_KEY;

if (!deepSeekApiKey || isPlaceholder(deepSeekApiKey)) {
  console.error(`Missing real DEEPSEEK_API_KEY. Check ${envPath} or process env.`);
  process.exit(1);
}

if (!jinaApiKey || isPlaceholder(jinaApiKey)) {
  console.error(`Missing real JINA_API_KEY. Check ${envPath} or process env.`);
  process.exit(1);
}

console.log("Checking Jina Embeddings v3...");
const embeddings = await embedWithJina(jinaApiKey, [
  "GDP measures the market value of final goods and services.",
]);

if (!Array.isArray(embeddings[0]) || embeddings[0].length === 0) {
  console.error("Jina smoke failed: empty embedding.");
  process.exit(1);
}

console.log(`Jina smoke passed: embedding dimensions=${embeddings[0].length}.`);

console.log("Checking DeepSeek grounded answer generation...");
const answer = await answerWithDeepSeek(deepSeekApiKey);

if (!answer.includes("[chunk-smoke-1]")) {
  console.error("DeepSeek smoke failed: answer did not cite [chunk-smoke-1].");
  console.error(answer);
  process.exit(1);
}

console.log("DeepSeek smoke passed: grounded answer returned with citation.");
console.log("\nAI provider smoke passed.");

function parseEnvFile(path) {
  if (!existsSync(path)) {
    return {};
  }

  const entries = {};

  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#") || !line.includes("=")) {
      continue;
    }

    const [key, ...valueParts] = line.split("=");
    entries[key.trim()] = valueParts.join("=").trim().replace(/^["']|["']$/g, "");
  }

  return entries;
}

function isPlaceholder(value) {
  return ["replace", "sk_replace", "example"].some((marker) =>
    value.includes(marker),
  );
}

async function embedWithJina(apiKey, texts) {
  const response = await fetch("https://api.jina.ai/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "jina-embeddings-v3",
      task: "text-matching",
      dimensions: 1024,
      embedding_type: "float",
      input: texts,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    throw new Error(`Jina smoke failed: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json();

  return payload.data
    .slice()
    .sort((left, right) => left.index - right.index)
    .map((item) => item.embedding);
}

async function answerWithDeepSeek(apiKey) {
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "deepseek-v4-flash",
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Use only the provided course context to answer. If the context is insufficient, say you cannot answer from the course material. Cite evidence ids in square brackets. Do not invent facts.",
        },
        {
          role: "user",
          content:
            "Question:\nWhat does GDP measure?\n\nCourse context:\n[chunk-smoke-1] GDP measures the market value of final goods and services produced in an economy.",
        },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(
      `DeepSeek smoke failed: ${response.status} ${await response.text()}`,
    );
  }

  const payload = await response.json();

  return payload.choices?.[0]?.message?.content?.trim() ?? "";
}
