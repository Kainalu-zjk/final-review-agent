import { describe, expect, it } from "vitest";

import { getDeploymentHealth } from "./service";

const validEnv = {
  DATABASE_URL: "postgresql://user:password@example.com/database",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-thirty-two-characters",
  BETTER_AUTH_URL: "https://final-review.example.com",
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "Review Agent <auth@example.com>",
  DEEPSEEK_API_KEY: "sk-deepseek-test",
  JINA_API_KEY: "jina_test_key",
  BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
};

describe("getDeploymentHealth", () => {
  it("reports ready when all required server environment variables are valid", () => {
    expect(getDeploymentHealth(validEnv)).toEqual({
      ok: true,
      checks: [
        { name: "DATABASE_URL", ok: true },
        { name: "BETTER_AUTH_SECRET", ok: true },
        { name: "BETTER_AUTH_URL", ok: true },
        { name: "RESEND_API_KEY", ok: true },
        { name: "EMAIL_FROM", ok: true },
        { name: "DEEPSEEK_API_KEY", ok: true },
        { name: "JINA_API_KEY", ok: true },
        { name: "BLOB_READ_WRITE_TOKEN", ok: true },
      ],
    });
  });

  it("reports individual missing or invalid variables without exposing values", () => {
    const health = getDeploymentHealth({
      ...validEnv,
      DEEPSEEK_API_KEY: "",
      BETTER_AUTH_URL: "not-a-url",
    });

    expect(health.ok).toBe(false);
    expect(health.checks).toEqual(
      expect.arrayContaining([
        {
          name: "BETTER_AUTH_URL",
          ok: false,
          message: "BETTER_AUTH_URL must be a valid URL",
        },
        {
          name: "DEEPSEEK_API_KEY",
          ok: false,
          message: "DEEPSEEK_API_KEY is required",
        },
      ]),
    );
    expect(JSON.stringify(health)).not.toContain("sk-deepseek-test");
  });
});
