import { describe, expect, it } from "vitest";

import {
  chunks,
  questions,
  raptorNodes,
  submissions,
  userApiKeys,
  wrongAnswers,
} from "./schema";

describe("database schema", () => {
  it("stores embeddings for chunks and RAPTOR summary nodes", () => {
    expect(chunks.embedding.name).toBe("embedding");
    expect(raptorNodes.embedding.name).toBe("embedding");
    expect(raptorNodes.level.name).toBe("level");
    expect(raptorNodes.parentId.name).toBe("parent_id");
  });

  it("stores generated questions, submissions, and wrong answers", () => {
    expect(questions.ownerId.name).toBe("owner_id");
    expect(questions.courseId.name).toBe("course_id");
    expect(questions.questionType.name).toBe("question_type");
    expect(submissions.score.name).toBe("score");
    expect(submissions.userAnswer.name).toBe("user_answer");
    expect(wrongAnswers.knowledgePoints.name).toBe("knowledge_points");
    expect(wrongAnswers.missingPoints.name).toBe("missing_points");
  });

  it("stores encrypted per-user provider API keys", () => {
    expect(userApiKeys.ownerId.name).toBe("owner_id");
    expect(userApiKeys.provider.name).toBe("provider");
    expect(userApiKeys.encryptedKey.name).toBe("encrypted_key");
    expect(userApiKeys.keyLast4.name).toBe("key_last4");
  });
});
