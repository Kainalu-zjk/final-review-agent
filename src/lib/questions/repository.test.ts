import { describe, expect, it, vi } from "vitest";

import { createDrizzleQuestionRepository } from "./repository";

describe("createDrizzleQuestionRepository", () => {
  it("stores a graded submission and its generated question", async () => {
    const db = fakeDb([
      [{ id: "question-1" }],
      [{ id: "submission-1" }],
    ]);
    const repo = createDrizzleQuestionRepository(db);

    await expect(
      repo.saveSubmission({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
        question: {
          type: "short_answer",
          prompt: "Explain fiscal policy.",
          answer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on retrieved course material.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        userAnswer: "Government spending.",
        grading: {
          score: 88,
          matchedKnowledgePoints: ["Fiscal policy"],
          missingPoints: [],
          improvedAnswer: "Fiscal policy shifts aggregate demand.",
          feedback: "Good answer.",
        },
        saveWrongAnswer: false,
      }),
    ).resolves.toEqual({
      questionId: "question-1",
      submissionId: "submission-1",
      wrongAnswerId: null,
    });

    expect(db.values).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
        questionType: "short_answer",
        prompt: "Explain fiscal policy.",
      }),
    );
    expect(db.values).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
        questionId: "question-1",
        score: 88,
        userAnswer: "Government spending.",
      }),
    );
    expect(db.values).toHaveBeenCalledTimes(2);
  });

  it("stores a wrong answer when the grading score is low", async () => {
    const db = fakeDb([
      [{ id: "question-1" }],
      [{ id: "submission-1" }],
      [{ id: "wrong-1" }],
    ]);
    const repo = createDrizzleQuestionRepository(db);

    await expect(
      repo.saveSubmission({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
        question: {
          type: "short_answer",
          prompt: "Explain fiscal policy.",
          answer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on retrieved course material.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        userAnswer: "Government spending.",
        grading: {
          score: 45,
          matchedKnowledgePoints: ["Aggregate demand"],
          missingPoints: ["Fiscal multiplier"],
          improvedAnswer:
            "Government spending shifts aggregate demand through the fiscal multiplier.",
          feedback: "Missing the mechanism.",
        },
        saveWrongAnswer: true,
      }),
    ).resolves.toEqual({
      questionId: "question-1",
      submissionId: "submission-1",
      wrongAnswerId: "wrong-1",
    });

    expect(db.values).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
        questionId: "question-1",
        submissionId: "submission-1",
        knowledgePoints: ["Fiscal policy"],
        missingPoints: ["Fiscal multiplier"],
      }),
    );
  });

  it("lists wrong answers for a scoped course", async () => {
    const selected = [
      {
        wrongAnswer: {
          id: "wrong-1",
          knowledgePoints: ["Fiscal policy"],
          missingPoints: ["Fiscal multiplier"],
          improvedAnswer:
            "Government spending shifts aggregate demand through the multiplier.",
        },
        question: {
          questionType: "short_answer",
          prompt: "Explain fiscal policy.",
          options: null,
          referenceAnswer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on retrieved course material.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        submission: {
          userAnswer: "Government spending.",
          score: 45,
          matchedKnowledgePoints: ["Aggregate demand"],
          feedback: "Missing the mechanism.",
        },
      },
    ];
    const db = fakeDb([], selected);
    const repo = createDrizzleQuestionRepository(db);

    await expect(
      repo.listWrongAnswers({
        ownerId: "user-a",
        courseId: "00000000-0000-4000-8000-000000000001",
      }),
    ).resolves.toEqual([
      {
        id: "wrong-1",
        userAnswer: "Government spending.",
        question: {
          type: "short_answer",
          prompt: "Explain fiscal policy.",
          answer: "Fiscal policy shifts aggregate demand.",
          explanation: "Based on retrieved course material.",
          knowledgePoints: ["Fiscal policy"],
          sourceIds: ["chunk-1"],
        },
        grading: {
          score: 45,
          matchedKnowledgePoints: ["Aggregate demand"],
          missingPoints: ["Fiscal multiplier"],
          improvedAnswer:
            "Government spending shifts aggregate demand through the multiplier.",
          feedback: "Missing the mechanism.",
        },
      },
    ]);
    expect(db.where).toHaveBeenCalled();
  });
});

function fakeDb(returnedValues: unknown[][], selected: unknown[] = []) {
  let returningIndex = 0;
  const chain = {
    values: vi.fn(() => chain),
    returning: vi.fn(() => Promise.resolve(returnedValues[returningIndex++])),
    from: vi.fn(() => chain),
    innerJoin: vi.fn(() => chain),
    where: vi.fn(() => chain),
    orderBy: vi.fn().mockResolvedValue(selected),
  };

  return {
    values: chain.values,
    returning: chain.returning,
    from: chain.from,
    innerJoin: chain.innerJoin,
    where: chain.where,
    orderBy: chain.orderBy,
    insert: vi.fn(() => chain),
    select: vi.fn(() => chain),
  };
}
