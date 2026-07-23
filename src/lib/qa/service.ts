import type { RetrievalItem } from "@/lib/retrieval/service";

export type AnswerCitation =
  | {
      id: string;
      kind: "chunk";
      title: string;
      content: string;
      sourceFile: string;
      pageNumber: number | null;
      pptSlideNumber: number | null;
    }
  | {
      id: string;
      kind: "raptor_node";
      title: string;
      level: number;
    };

export type CourseQuestionAnswer = {
  answer: string;
  citations: AnswerCitation[];
};

export type StreamedCourseQuestionAnswer = {
  answerStream: ReadableStream<string>;
  citations: AnswerCitation[];
};

export type AnswerCourseQuestionInput = {
  ownerId: string;
  courseId: string;
  question: string;
  retrieveContext(input: {
    ownerId: string;
    courseId: string;
    question: string;
  }): Promise<{ items: RetrievalItem[] }>;
  generateAnswer(input: {
    question: string;
    context: RetrievalItem[];
  }): Promise<string>;
};

export type StreamCourseQuestionInput = {
  ownerId: string;
  courseId: string;
  question: string;
  retrieveContext(input: {
    ownerId: string;
    courseId: string;
    question: string;
  }): Promise<{ items: RetrievalItem[] }>;
  generateAnswerStream(input: {
    question: string;
    context: RetrievalItem[];
  }): Promise<ReadableStream<string>>;
};

const NO_EVIDENCE_ANSWER =
  "我没有在课程资料中找到足够依据，暂时不能回答这个问题。";

export async function answerCourseQuestion(
  input: AnswerCourseQuestionInput,
): Promise<CourseQuestionAnswer> {
  const question = input.question.trim();
  const { items } = await input.retrieveContext({
    ownerId: input.ownerId,
    courseId: input.courseId,
    question,
  });

  if (items.length === 0) {
    return {
      answer: NO_EVIDENCE_ANSWER,
      citations: [],
    };
  }

  const answer = await input.generateAnswer({
    question,
    context: items,
  });

  return {
    answer,
    citations: items.map(toCitation),
  };
}

export async function streamCourseQuestionAnswer(
  input: StreamCourseQuestionInput,
): Promise<StreamedCourseQuestionAnswer> {
  const question = input.question.trim();
  const { items } = await input.retrieveContext({
    ownerId: input.ownerId,
    courseId: input.courseId,
    question,
  });

  if (items.length === 0) {
    return {
      answerStream: streamFromString(NO_EVIDENCE_ANSWER),
      citations: [],
    };
  }

  return {
    answerStream: await input.generateAnswerStream({
      question,
      context: items,
    }),
    citations: items.map(toCitation),
  };
}

function toCitation(item: RetrievalItem): AnswerCitation {
  if (item.kind === "raptor_node") {
    return {
      id: item.id,
      kind: item.kind,
      title: item.title,
      level: item.level,
    };
  }

  return {
    id: item.id,
    kind: item.kind,
    title: item.title,
    content: item.content,
    sourceFile: item.sourceFile,
    pageNumber: item.pageNumber,
    pptSlideNumber: item.pptSlideNumber,
  };
}

function streamFromString(value: string) {
  return new ReadableStream<string>({
    start(controller) {
      controller.enqueue(value);
      controller.close();
    },
  });
}
