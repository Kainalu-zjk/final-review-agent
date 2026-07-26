import { describe, expect, it } from "vitest";

import { parseServerEnv } from "./env-schema";

const validEnv = {
  DATABASE_URL: "postgresql://user:password@example.com/database",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-thirty-two-characters",
  BETTER_AUTH_URL: "http://localhost:3000",
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "Review Agent <auth@example.com>",
  BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
  APP_ENCRYPTION_KEY: "test-encryption-secret-at-least-thirty-two-chars",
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

  it("requires Vercel Blob and API key encryption credentials for production features", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        BLOB_READ_WRITE_TOKEN: "",
      }),
    ).toThrow("BLOB_READ_WRITE_TOKEN");
    expect(() =>
      parseServerEnv({
        ...validEnv,
        APP_ENCRYPTION_KEY: "short",
      }),
    ).toThrow("APP_ENCRYPTION_KEY");
  });

  it("does not require platform DeepSeek or Jina keys because each user configures their own", () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        DEEPSEEK_API_KEY: "",
        JINA_API_KEY: "",
      }),
    ).not.toThrow();
  });
});
