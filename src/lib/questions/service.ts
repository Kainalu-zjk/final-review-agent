import type { RetrievalItem } from "@/lib/retrieval/service";

export type QuestionType =
  | "multiple_choice"
  | "short_answer"
  | "comprehensive";

export type PracticeQuestion = {
  type: QuestionType;
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
  knowledgePoints: string[];
  sourceIds: string[];
};

export type QuestionGrading = {
  score: number;
  matchedKnowledgePoints: string[];
  missingPoints: string[];
  improvedAnswer: string;
  feedback: string;
};

export type GenerateCourseQuestionsInput = {
  ownerId: string;
  courseId: string;
  questionType: QuestionType;
  count: number;
  retrieveContext(input: {
    ownerId: string;
    courseId: string;
    question: string;
  }): Promise<{ items: RetrievalItem[] }>;
  generateQuestions(input: {
    questionType: QuestionType;
    count: number;
    context: RetrievalItem[];
  }): Promise<PracticeQuestion[]>;
};

export type GenerateCourseQuestionsResult = {
  status: string;
  questions: PracticeQuestion[];
};

export type SubmitQuestionAnswerInput = {
  ownerId: string;
  courseId: string;
  question: PracticeQuestion;
  userAnswer: string;
  gradeAnswer(input: {
    ownerId: string;
    courseId: string;
    question: PracticeQuestion;
    userAnswer: string;
  }): Promise<QuestionGrading>;
  saveSubmission?(input: {
    ownerId: string;
    courseId: string;
    question: PracticeQuestion;
    userAnswer: string;
    grading: QuestionGrading;
    saveWrongAnswer: boolean;
  }): Promise<SavedSubmission>;
};

export type SavedSubmission = {
  questionId: string;
  submissionId: string;
  wrongAnswerId: string | null;
};

export type SubmitQuestionAnswerResult = {
  status: string;
  shouldSaveWrongAnswer: boolean;
  grading: QuestionGrading;
  savedSubmission?: SavedSubmission;
};

const NO_EVIDENCE_STATUS =
  "没有在课程资料中找到足够依据，暂时不能生成题目。";

export async function generateCourseQuestions(
  input: GenerateCourseQuestionsInput,
): Promise<GenerateCourseQuestionsResult> {
  const { items } = await input.retrieveContext({
    ownerId: input.ownerId,
    courseId: input.courseId,
    question: questionTypeToRetrievalQuery(input.questionType),
  });

  if (items.length === 0) {
    return {
      status: NO_EVIDENCE_STATUS,
      questions: [],
    };
  }

  const questions = await input.generateQuestions({
    questionType: input.questionType,
    count: input.count,
    context: items,
  });

  return {
    status: `已基于课程资料生成 ${questions.length} 道题。`,
    questions,
  };
}

export async function submitQuestionAnswer(
  input: SubmitQuestionAnswerInput,
): Promise<SubmitQuestionAnswerResult> {
  const grading = await input.gradeAnswer({
    ownerId: input.ownerId,
    courseId: input.courseId,
    question: input.question,
    userAnswer: input.userAnswer,
  });
  const shouldSaveWrongAnswer = grading.score < 60;
  const savedSubmission = input.saveSubmission
    ? await input.saveSubmission({
        ownerId: input.ownerId,
        courseId: input.courseId,
        question: input.question,
        userAnswer: input.userAnswer,
        grading,
        saveWrongAnswer: shouldSaveWrongAnswer,
      })
    : undefined;

  return {
    status: shouldSaveWrongAnswer
      ? "AI 批改完成，已加入错题本。"
      : "AI 批改完成。",
    shouldSaveWrongAnswer,
    grading,
    savedSubmission,
  };
}

function questionTypeToRetrievalQuery(questionType: QuestionType) {
  if (questionType === "multiple_choice") {
    return "核心概念、定义、因果机制、适合选择题的知识点";
  }

  if (questionType === "short_answer") {
    return "核心概念解释、模型机制、适合简答题的知识点";
  }

  return "跨章节联系、模型推导、政策分析、适合综合题的知识点";
}
