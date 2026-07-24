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
  const overviewQuestion = isOverviewQuestion(question);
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
    overviewQuestion
      ? sampleCourse.previewChunks.slice(0, 4)
      : selectedChunks.length > 0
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
  const normalizedQuestion = question.toLowerCase();

  if (isOverviewQuestion(question)) {
    return [
      "这组中级宏观经济学课件大致可以按“测量 -> 长期增长 -> 短期波动 -> 政策稳定”来复习。",
      "第一部分是国民收入核算，先统一 GDP、GNP、国民收入、实际值和名义值等概念，并用 Y = C + I + G + NX 描述总产出的支出构成。第二部分进入长期增长，关注资本积累、储蓄投资、技术进步、人力资本和制度如何影响长期生活水平。",
      "第三部分是短期宏观波动，重点是总需求和总供给、IS-LM、货币市场与产品市场均衡，以及产出缺口如何通过价格和工资调整回到潜在产出。第四部分讨论通胀、失业和菲利普斯曲线，说明扩张政策短期可能降低失业，但预期调整后会带来通胀压力。",
      `最后是财政政策和货币政策：财政政策通过政府支出和税收影响总需求，货币政策通过利率、货币供给、投资和汇率渠道影响产出。复习时可以抓住三条主线：核算恒等式、均衡模型、政策传导机制。${evidence}`,
    ].join("\n\n");
  }

  if (
    question.includes("财政") ||
    normalizedQuestion.includes("fiscal") ||
    normalizedQuestion.includes("aggregate demand")
  ) {
    return [
      "财政政策主要通过政府购买和税收影响总需求。政府支出增加会直接提高计划支出，使总需求上升；减税会提高可支配收入，进一步刺激消费，从而扩大产出。",
      "但效果不是无限的：乘数大小取决于边际消费倾向、进口泄漏、税收制度和经济是否接近潜在产出。如果财政扩张推高利率，还可能挤出私人投资；如果经济已经接近充分就业，则更多表现为价格压力。",
      `所以答题时可以按“政策工具 -> 总需求移动 -> 产出/利率/价格变化 -> 局限条件”来写。${evidence}`,
    ].join("\n\n");
  }

  return [
    `基于当前内置的宏观经济学样例资料，这个问题可以从课程的核心框架来回答：“${question.trim()}”。`,
    "课程主线是：先用国民收入核算定义 GDP、收入、价格指数和 Y = C + I + G + NX；再用增长理论解释资本积累、储蓄、技术进步和人力资本如何决定长期生活水平；接着用 AD-AS、IS-LM 和货币市场解释短期产出、利率、价格与就业波动。",
    "政策部分重点看财政政策和货币政策的传导机制：财政扩张通过政府支出和税收推动总需求，货币政策通过利率、投资、消费和汇率影响产出；但乘数、挤出效应、预期调整和通胀压力会限制政策效果。",
    `如果要写成期末复习答案，建议按“概念定义 -> 模型机制 -> 政策影响 -> 局限条件”组织。${evidence}`,
  ].join("\n\n");
}

function isOverviewQuestion(question: string) {
  const normalizedQuestion = question.toLowerCase();

  return (
    question.includes("大致") ||
    question.includes("梳理") ||
    question.includes("内容") ||
    normalizedQuestion.includes("overview") ||
    normalizedQuestion.includes("summar")
  );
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
