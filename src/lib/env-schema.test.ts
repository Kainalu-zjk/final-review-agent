import { describe, expect, it } from "vitest";

import { parseServerEnv } from "./env-schema";

const validEnv = {
  DATABASE_URL: "postgresql://user:password@example.com/database",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-thirty-two-characters",
  BETTER_AUTH_URL: "http://localhost:3000",
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "Review Agent <auth@example.com>",
  DEEPSEEK_API_KEY: "sk-deepseek-test",
  JINA_API_KEY: "jina_test_key",
  BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
};

describe("parseServerEnv", () => {
  it("requires a Resend API key", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        RESEND_API_KEY: "test_key",
      }),
    ).toThrow("RESEND_API_KEY");
  });

  it("requires a valid sender email", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        EMAIL_FROM: "not-an-email",
      }),
    ).toThrow("EMAIL_FROM");
  });

  it("requires DeepSeek, Jina, and Vercel Blob credentials for production features", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        DEEPSEEK_API_KEY: "",
      }),
    ).toThrow("DEEPSEEK_API_KEY");
    expect(() =>
      parseServerEnv({
        ...validEnv,
        JINA_API_KEY: "",
      }),
    ).toThrow("JINA_API_KEY");
    expect(() =>
      parseServerEnv({
        ...validEnv,
        BLOB_READ_WRITE_TOKEN: "",
      }),
    ).toThrow("BLOB_READ_WRITE_TOKEN");
  });
});
