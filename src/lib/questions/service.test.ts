import { describe, expect, it, vi } from "vitest";

import type { RetrievalItem } from "@/lib/retrieval/service";

import { generateCourseQuestions, submitQuestionAnswer } from "./service";

describe("generateCourseQuestions", () => {
  it("refuses to generate questions when retrieval has no evidence", async () => {
    const generateQuestions = vi.fn();

    const result = await generateCourseQuestions({
      ownerId: "user-a",
      courseId: "course-a",
      questionType: "multiple_choice",
      count: 3,
      retrieveContext: vi.fn().mockResolvedValue({ items: [] }),
      generateQuestions,
    });

    expect(result).toEqual({
      questions: [],
      status: "没有在课程资料中找到足够依据，暂时不能生成题目。",
    });
    expect(generateQuestions).not.toHaveBeenCalled();
  });

  it("generates questions from retrieved course context", async () => {
    const context: RetrievalItem[] = [
      {
        id: "chunk-1",
        kind: "chunk",
        title: "Fiscal Policy",
        content: "Government spending shifts aggregate demand.",
        score: 0.93,
        sourceFile: "macro.pdf",
        pageNumber: 12,
        pptSlideNumber: null,
      },
    ];
    const generateQuestions = vi.fn().mockResolvedValue([
      {
        type: "multiple_choice",
        prompt: "Which policy shifts aggregate demand?",
        options: ["Government spending", "Weather"],
        answer: "Government spending",
        explanation: "Government spending shifts aggregate demand.",
        knowledgePoints: ["Fiscal policy"],
        sourceIds: ["chunk-1"],
      },
    ]);

    const result = await generateCourseQuestions({
      ownerId: "user-a",
      courseId: "course-a",
      questionType: "multiple_choice",
      count: 1,
      retrieveContext: vi.fn().mockResolvedValue({ items: context }),
      generateQuestions,
    });

    expect(result).toEqual({
      status: "已基于课程资料生成 1 道题。",
      questions: [
        {
          type: "multiple_choice",
          prompt: "Which policy shifts aggregate demand?",
          options: ["Government spending", "Weather"],
          answer: "Government spending",
          explanation: "Government spending shifts aggregate demand.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
      ],
    });
    expect(generateQuestions).toHaveBeenCalledWith({
      questionType: "multiple_choice",
      count: 1,
      context,
    });
  });
});

describe("submitQuestionAnswer", () => {
  it("grades an answer and marks low scores for wrong-answer review", async () => {
    const gradeAnswer = vi.fn().mockResolvedValue({
      score: 45,
      matchedKnowledgePoints: ["Aggregate demand"],
      missingPoints: ["Fiscal multiplier"],
      improvedAnswer:
        "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
      feedback: "The answer identifies the policy but misses the mechanism.",
    });

    const result = await submitQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      userAnswer: "Government spending.",
      question: {
        type: "short_answer",
        prompt: "Explain how government spending affects aggregate demand.",
        answer:
          "Government spending shifts aggregate demand and may be multiplied.",
        explanation: "Fiscal policy changes planned expenditure.",
        knowledgePoints: ["Aggregate demand", "Fiscal multiplier"],
        sourceIds: ["chunk-1"],
      },
      gradeAnswer,
    });

    expect(result).toEqual({
      status: "AI 批改完成，已加入错题本。",
      shouldSaveWrongAnswer: true,
      grading: {
        score: 45,
        matchedKnowledgePoints: ["Aggregate demand"],
        missingPoints: ["Fiscal multiplier"],
        improvedAnswer:
          "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
        feedback: "The answer identifies the policy but misses the mechanism.",
      },
    });
    expect(gradeAnswer).toHaveBeenCalledWith({
      courseId: "course-a",
      ownerId: "user-a",
      question: {
        type: "short_answer",
        prompt: "Explain how government spending affects aggregate demand.",
        answer:
          "Government spending shifts aggregate demand and may be multiplied.",
        explanation: "Fiscal policy changes planned expenditure.",
        knowledgePoints: ["Aggregate demand", "Fiscal multiplier"],
        sourceIds: ["chunk-1"],
      },
      userAnswer: "Government spending.",
    });
  });

  it("does not mark strong answers as wrong answers", async () => {
    const result = await submitQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      userAnswer: "It shifts aggregate demand through planned expenditure.",
      question: {
        type: "short_answer",
        prompt: "Explain fiscal policy.",
        answer: "Fiscal policy changes planned expenditure.",
        explanation: "The reference answer is grounded in the retrieved chunk.",
        knowledgePoints: ["Fiscal policy"],
        sourceIds: ["chunk-1"],
      },
      gradeAnswer: vi.fn().mockResolvedValue({
        score: 88,
        matchedKnowledgePoints: ["Fiscal policy"],
        missingPoints: [],
        improvedAnswer:
          "Fiscal policy changes planned expenditure and shifts aggregate demand.",
        feedback: "Good answer.",
      }),
    });

    expect(result.shouldSaveWrongAnswer).toBe(false);
    expect(result.status).toBe("AI 批改完成。");
  });

  it("persists a low-score submission and wrong-answer record when storage is provided", async () => {
    const saveSubmission = vi.fn().mockResolvedValue({
      questionId: "question-1",
      submissionId: "submission-1",
      wrongAnswerId: "wrong-1",
    });

    const result = await submitQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      userAnswer: "Government spending.",
      question: {
        type: "short_answer",
        prompt: "Explain fiscal policy.",
        answer: "Fiscal policy shifts aggregate demand.",
        explanation: "Based on retrieved course material.",
        knowledgePoints: ["Fiscal policy"],
        sourceIds: ["chunk-1"],
      },
      gradeAnswer: vi.fn().mockResolvedValue({
        score: 45,
        matchedKnowledgePoints: ["Aggregate demand"],
        missingPoints: ["Fiscal multiplier"],
        improvedAnswer:
          "Government spending shifts aggregate demand through the multiplier.",
        feedback: "Missing the mechanism.",
      }),
      saveSubmission,
    });

    expect(result.savedSubmission).toEqual({
      questionId: "question-1",
      submissionId: "submission-1",
      wrongAnswerId: "wrong-1",
    });
    expect(saveSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "course-a",
        saveWrongAnswer: true,
      }),
    );
  });

  it("persists a strong submission without a wrong-answer record", async () => {
    const saveSubmission = vi.fn().mockResolvedValue({
      questionId: "question-2",
      submissionId: "submission-2",
      wrongAnswerId: null,
    });

    const result = await submitQuestionAnswer({
      ownerId: "user-a",
      courseId: "course-a",
      userAnswer: "Fiscal policy shifts aggregate demand.",
      question: {
        type: "short_answer",
        prompt: "Explain fiscal policy.",
        answer: "Fiscal policy shifts aggregate demand.",
        explanation: "Based on retrieved course material.",
        knowledgePoints: ["Fiscal policy"],
        sourceIds: ["chunk-1"],
      },
      gradeAnswer: vi.fn().mockResolvedValue({
        score: 90,
        matchedKnowledgePoints: ["Fiscal policy"],
        missingPoints: [],
        improvedAnswer: "Fiscal policy shifts aggregate demand.",
        feedback: "Strong answer.",
      }),
      saveSubmission,
    });

    expect(result.savedSubmission).toEqual({
      questionId: "question-2",
      submissionId: "submission-2",
      wrongAnswerId: null,
    });
    expect(saveSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        saveWrongAnswer: false,
      }),
    );
  });
});
