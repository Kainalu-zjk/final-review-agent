import { and, desc, eq } from "drizzle-orm";

import { questions, submissions, wrongAnswers } from "@/lib/db/schema";

import type { Database } from "@/lib/db";
import type { PracticeQuestion, QuestionGrading } from "./service";

export type SaveSubmissionInput = {
  ownerId: string;
  courseId: string;
  question: PracticeQuestion;
  userAnswer: string;
  grading: QuestionGrading;
  saveWrongAnswer: boolean;
};

export type SavedSubmission = {
  questionId: string;
  submissionId: string;
  wrongAnswerId: string | null;
};

export type QuestionRepository = {
  saveSubmission(input: SaveSubmissionInput): Promise<SavedSubmission>;
  listWrongAnswers(input: {
    ownerId: string;
    courseId: string;
  }): Promise<WrongAnswerReviewItem[]>;
};

export type WrongAnswerReviewItem = {
  id: string;
  userAnswer: string;
  question: PracticeQuestion;
  grading: QuestionGrading;
};

export function createDrizzleQuestionRepository(
  db: Pick<Database, "insert" | "select">,
): QuestionRepository {
  return {
    async saveSubmission(input) {
      const [questionRow] = await db
        .insert(questions)
        .values({
          ownerId: input.ownerId,
          courseId: input.courseId,
          questionType: input.question.type,
          prompt: input.question.prompt,
          options: input.question.options,
          referenceAnswer: input.question.answer,
          explanation: input.question.explanation,
          knowledgePoints: input.question.knowledgePoints,
          sourceIds: input.question.sourceIds,
        })
        .returning({ id: questions.id });

      const [submissionRow] = await db
        .insert(submissions)
        .values({
          ownerId: input.ownerId,
          courseId: input.courseId,
          questionId: questionRow.id,
          userAnswer: input.userAnswer,
          score: input.grading.score,
          matchedKnowledgePoints: input.grading.matchedKnowledgePoints,
          missingPoints: input.grading.missingPoints,
          improvedAnswer: input.grading.improvedAnswer,
          feedback: input.grading.feedback,
        })
        .returning({ id: submissions.id });

      if (!input.saveWrongAnswer) {
        return {
          questionId: questionRow.id,
          submissionId: submissionRow.id,
          wrongAnswerId: null,
        };
      }

      const [wrongAnswerRow] = await db
        .insert(wrongAnswers)
        .values({
          ownerId: input.ownerId,
          courseId: input.courseId,
          questionId: questionRow.id,
          submissionId: submissionRow.id,
          knowledgePoints: input.question.knowledgePoints,
          missingPoints: input.grading.missingPoints,
          improvedAnswer: input.grading.improvedAnswer,
        })
        .returning({ id: wrongAnswers.id });

      return {
        questionId: questionRow.id,
        submissionId: submissionRow.id,
        wrongAnswerId: wrongAnswerRow.id,
      };
    },
    async listWrongAnswers(input) {
      const rows = await db
        .select({
          wrongAnswer: {
            id: wrongAnswers.id,
            knowledgePoints: wrongAnswers.knowledgePoints,
            missingPoints: wrongAnswers.missingPoints,
            improvedAnswer: wrongAnswers.improvedAnswer,
          },
          question: {
            questionType: questions.questionType,
            prompt: questions.prompt,
            options: questions.options,
            referenceAnswer: questions.referenceAnswer,
            explanation: questions.explanation,
            knowledgePoints: questions.knowledgePoints,
            sourceIds: questions.sourceIds,
          },
          submission: {
            userAnswer: submissions.userAnswer,
            score: submissions.score,
            matchedKnowledgePoints: submissions.matchedKnowledgePoints,
            feedback: submissions.feedback,
          },
        })
        .from(wrongAnswers)
        .innerJoin(questions, eq(wrongAnswers.questionId, questions.id))
        .innerJoin(submissions, eq(wrongAnswers.submissionId, submissions.id))
        .where(
          and(
            eq(wrongAnswers.ownerId, input.ownerId),
            eq(wrongAnswers.courseId, input.courseId),
          ),
        )
        .orderBy(desc(wrongAnswers.createdAt));

      return rows.map((row) => ({
        id: row.wrongAnswer.id,
        userAnswer: row.submission.userAnswer,
        question: {
          type: row.question.questionType,
          prompt: row.question.prompt,
          options: row.question.options ?? undefined,
          answer: row.question.referenceAnswer,
          explanation: row.question.explanation,
          knowledgePoints: row.question.knowledgePoints,
          sourceIds: row.question.sourceIds,
        },
        grading: {
          score: row.submission.score,
          matchedKnowledgePoints: row.submission.matchedKnowledgePoints,
          missingPoints: row.wrongAnswer.missingPoints,
          improvedAnswer: row.wrongAnswer.improvedAnswer,
          feedback: row.submission.feedback,
        },
      }));
    },
  };
}
