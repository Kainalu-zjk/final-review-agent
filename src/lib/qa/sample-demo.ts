import { sampleCourse } from "@/lib/course-workspace/sample-course";
import type {
  AnswerCitation,
  CourseQuestionAnswer,
  StreamedCourseQuestionAnswer,
} from "@/lib/qa/service";

export function hasConfiguredQaEnvironment(environment = process.env) {
  return Boolean(
    environment.DATABASE_URL?.startsWith("postgres") &&
      environment.DEEPSEEK_API_KEY &&
      environment.JINA_API_KEY,
  );
}

export async function answerSampleCourseQuestion(input: {
  question: string;
}): Promise<CourseQuestionAnswer> {
  const citations = getSampleCitations(input.question);

  return {
    answer: formatSampleAnswer(input.question, citations),
    citations,
  };
}

export async function streamSampleCourseQuestion(input: {
  question: string;
}): Promise<StreamedCourseQuestionAnswer> {
  const citations = getSampleCitations(input.question);

  return {
    citations,
    answerStream: streamWords(formatSampleAnswer(input.question, citations)),
  };
}

function getSampleCitations(question: string): AnswerCitation[] {
  const normalizedQuestion = question.toLowerCase();
  const rankedChunks = sampleCourse.previewChunks
    .map((chunk) => ({
      chunk,
      score:
        scoreText(normalizedQuestion, chunk.title) +
        scoreText(normalizedQuestion, chunk.heading) +
        scoreText(normalizedQuestion, chunk.content),
    }))
    .sort((left, right) => right.score - left.score);

  const selectedChunks = rankedChunks
    .filter((item) => item.score > 0)
    .slice(0, 2)
    .map((item) => item.chunk);

  const chunks =
    selectedChunks.length > 0
      ? selectedChunks
      : sampleCourse.previewChunks.slice(0, 2);

  return chunks.map((chunk) => ({
    id: chunk.id,
    kind: "chunk",
    title: chunk.title,
    content: chunk.content,
    sourceFile: chunk.sourceFile,
    pageNumber: chunk.page,
    pptSlideNumber: null,
  }));
}

function formatSampleAnswer(question: string, citations: AnswerCitation[]) {
  const evidence = citations
    .filter((citation) => citation.kind === "chunk")
    .map((citation) => `[${citation.id}]`)
    .join(" ");

  return [
    `演示模式下，我会基于已内置的宏观经济学样例分段回答：“${question.trim()}”。`,
    "当前证据显示，复习系统会保留来源文件、页码和标题，并把原文 chunk 与 RAPTOR 高层摘要一起用于后续问答、出题和批改。",
    `你可以点击下方引用定位到左侧 PDF 和对应分段。${evidence}`,
  ].join("\n\n");
}

function scoreText(question: string, value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter((token) => token.length >= 4 && question.includes(token)).length;
}

function streamWords(value: string) {
  const parts = value.split(/(\s+)/u).filter(Boolean);

  return new ReadableStream<string>({
    start(controller) {
      for (const part of parts) {
        controller.enqueue(part);
      }

      controller.close();
    },
  });
}
