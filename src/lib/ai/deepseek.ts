import type { RaptorSummaryChild } from "@/lib/raptor/builder";
import type {
  PracticeQuestion,
  QuestionGrading,
  QuestionType,
} from "@/lib/questions/service";
import type { RetrievalItem } from "@/lib/retrieval/service";

type Fetch = typeof fetch;

export type DeepSeekClientOptions = {
  apiKey?: string;
  model?: string;
  fetch?: Fetch;
};

export function createDeepSeekClient(options: DeepSeekClientOptions = {}) {
  const apiKey = options.apiKey ?? process.env.DEEPSEEK_API_KEY;
  const fetcher = options.fetch ?? fetch;

  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is required");
  }

  return {
    async summarizeRaptorCluster(input: {
      level: number;
      children: RaptorSummaryChild[];
    }) {
      const response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "deepseek-v4-flash",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "You summarize course material for a RAPTOR knowledge tree. Use only the provided excerpts. Keep the summary factual, compact, and useful for retrieval.",
            },
            {
              role: "user",
              content: formatRaptorSummaryPrompt(input.level, input.children),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(
          `DeepSeek request failed: ${response.status} ${await response.text()}`,
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string;
          };
        }>;
      };

      return payload.choices?.[0]?.message?.content?.trim() ?? "";
    },
    async answerWithContext(input: {
      question: string;
      context: RetrievalItem[];
    }) {
      const response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "deepseek-v4-flash",
          temperature: 0.1,
          messages: [
            {
              role: "system",
              content:
                "Use only the provided course context to answer. If the context is insufficient, say you cannot answer from the course material. Cite evidence ids in square brackets, such as [chunk-1]. Do not invent facts.",
            },
            {
              role: "user",
              content: formatAnswerPrompt(input.question, input.context),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(
          `DeepSeek request failed: ${response.status} ${await response.text()}`,
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string;
          };
        }>;
      };

      return payload.choices?.[0]?.message?.content?.trim() ?? "";
    },
    async streamAnswerWithContext(input: {
      question: string;
      context: RetrievalItem[];
    }) {
      const response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "deepseek-v4-flash",
          temperature: 0.1,
          stream: true,
          messages: [
            {
              role: "system",
              content:
                "Use only the provided course context to answer. If the context is insufficient, say you cannot answer from the course material. Cite evidence ids in square brackets, such as [chunk-1]. Do not invent facts.",
            },
            {
              role: "user",
              content: formatAnswerPrompt(input.question, input.context),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(
          `DeepSeek request failed: ${response.status} ${await response.text()}`,
        );
      }

      if (!response.body) {
        throw new Error("DeepSeek streaming response did not include a body");
      }

      return streamDeepSeekDeltas(response.body);
    },
    async generateQuestionsWithContext(input: {
      questionType: QuestionType;
      count: number;
      context: RetrievalItem[];
    }) {
      const response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "deepseek-v4-flash",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content:
                "Generate practice questions for a final review agent. Use only the provided course context. Return strict JSON with a questions array. Do not include markdown fences.",
            },
            {
              role: "user",
              content: formatQuestionPrompt(input),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(
          `DeepSeek request failed: ${response.status} ${await response.text()}`,
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string;
          };
        }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim() ?? "{}";
      const parsed = JSON.parse(content) as { questions?: PracticeQuestion[] };

      return parsed.questions ?? [];
    },
    async gradeQuestionAnswer(input: {
      ownerId: string;
      courseId: string;
      question: PracticeQuestion;
      userAnswer: string;
    }) {
      const response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? "deepseek-v4-flash",
          temperature: 0,
          messages: [
            {
              role: "system",
              content:
                "Grade a student answer for a final review agent. Use only the generated question, reference answer, explanation, and source ids. Return strict JSON only. Do not include markdown fences.",
            },
            {
              role: "user",
              content: formatGradePrompt(input),
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(
          `DeepSeek request failed: ${response.status} ${await response.text()}`,
        );
      }

      const payload = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string;
          };
        }>;
      };
      const content = payload.choices?.[0]?.message?.content?.trim() ?? "{}";

      return JSON.parse(content) as QuestionGrading;
    },
  };
}

function formatRaptorSummaryPrompt(level: number, children: RaptorSummaryChild[]) {
  const excerpts = children
    .map(
      (child, index) =>
        `Source ${index + 1} (${child.id}, ${child.title}):\n${child.content}`,
    )
    .join("\n\n");

  return `Build a level ${level} RAPTOR summary from these course excerpts.\n\n${excerpts}`;
}

function formatAnswerPrompt(question: string, context: RetrievalItem[]) {
  const evidence = context
    .map((item) => {
      if (item.kind === "raptor_node") {
        return `[${item.id}] RAPTOR L${item.level} ${item.title}\n${item.content}`;
      }

      const location = item.pageNumber
        ? `page ${item.pageNumber}`
        : item.pptSlideNumber
          ? `slide ${item.pptSlideNumber}`
          : "source location unknown";

      return `[${item.id}] ${item.title} (${item.sourceFile}, ${location})\n${item.content}`;
    })
    .join("\n\n");

  return `Question:\n${question}\n\nCourse context:\n${evidence}`;
}

function formatQuestionPrompt(input: {
  questionType: QuestionType;
  count: number;
  context: RetrievalItem[];
}) {
  return `Question type: ${input.questionType}
Count: ${input.count}

Return JSON in this exact shape:
{
  "questions": [
    {
      "type": "${input.questionType}",
      "prompt": "...",
      "options": ["A", "B", "C", "D"],
      "answer": "...",
      "explanation": "...",
      "knowledgePoints": ["..."],
      "sourceIds": ["chunk-or-node-id"]
    }
  ]
}

For short_answer and comprehensive questions, omit options.

Course context:
${formatContextEvidence(input.context)}`;
}

function formatContextEvidence(context: RetrievalItem[]) {
  return context
    .map((item) => {
      if (item.kind === "raptor_node") {
        return `[${item.id}] RAPTOR L${item.level} ${item.title}\n${item.content}`;
      }

      const location = item.pageNumber
        ? `page ${item.pageNumber}`
        : item.pptSlideNumber
          ? `slide ${item.pptSlideNumber}`
          : "source location unknown";

      return `[${item.id}] ${item.title} (${item.sourceFile}, ${location})\n${item.content}`;
    })
    .join("\n\n");
}

function formatGradePrompt(input: {
  question: PracticeQuestion;
  userAnswer: string;
}) {
  return `Return JSON in this exact shape:
{
  "score": 0,
  "matchedKnowledgePoints": ["..."],
  "missingPoints": ["..."],
  "improvedAnswer": "...",
  "feedback": "..."
}

Score must be an integer from 0 to 100.

Question type: ${input.question.type}
Prompt: ${input.question.prompt}
Reference answer: ${input.question.answer}
Reference explanation: ${input.question.explanation}
Knowledge points: ${input.question.knowledgePoints.join(", ")}
Source ids: ${input.question.sourceIds.join(", ")}

Student answer:
${input.userAnswer}`;
}

function streamDeepSeekDeltas(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let buffer = "";

  return new ReadableStream<string>({
    async pull(controller) {
      while (true) {
        const nextDelta = readNextDeltaFromBuffer();

        if (nextDelta !== null) {
          controller.enqueue(nextDelta);
          return;
        }

        const { done, value } = await reader.read();

        if (done) {
          const finalDelta = readNextDeltaFromBuffer();

          if (finalDelta !== null) {
            controller.enqueue(finalDelta);
            return;
          }

          controller.close();
          return;
        }

        buffer += decoder.decode(value, { stream: true });
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  function readNextDeltaFromBuffer() {
    const eventEnd = buffer.indexOf("\n\n");

    if (eventEnd === -1) {
      return null;
    }

    const event = buffer.slice(0, eventEnd);
    buffer = buffer.slice(eventEnd + 2);

    for (const line of event.split("\n")) {
      const trimmed = line.trim();

      if (!trimmed.startsWith("data:")) {
        continue;
      }

      const data = trimmed.slice("data:".length).trim();

      if (!data || data === "[DONE]") {
        continue;
      }

      const payload = JSON.parse(data) as {
        choices?: Array<{
          delta?: {
            content?: string;
          };
        }>;
      };
      const content = payload.choices?.[0]?.delta?.content;

      if (content) {
        return content;
      }
    }

    return "";
  }
}
