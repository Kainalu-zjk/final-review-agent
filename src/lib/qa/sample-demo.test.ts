import { describe, expect, it } from "vitest";

import {
  answerSampleCourseQuestion,
  hasConfiguredQaEnvironment,
} from "./sample-demo";

describe("sample demo QA", () => {
  it("requires a real postgres database URL for the production QA chain", () => {
    expect(
      hasConfiguredQaEnvironment({
        DATABASE_URL: "deepseek",
        DEEPSEEK_API_KEY: "sk-deepseek",
        JINA_API_KEY: "sk-jina",
      } as NodeJS.ProcessEnv),
    ).toBe(false);

    expect(
      hasConfiguredQaEnvironment({
        DATABASE_URL: "postgresql://user:pass@example.com/db?sslmode=require",
        DEEPSEEK_API_KEY: "sk-deepseek",
        JINA_API_KEY: "sk-jina",
      } as NodeJS.ProcessEnv),
    ).toBe(true);
  });

  it("answers from bundled sample course chunks with citations", async () => {
    const answer = await answerSampleCourseQuestion({
      question: "How does fiscal policy affect aggregate demand?",
    });

    expect(answer.answer).toContain("演示模式");
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.citations[0]).toMatchObject({
      kind: "chunk",
      sourceFile: expect.stringContaining(".pdf"),
    });
  });
});
