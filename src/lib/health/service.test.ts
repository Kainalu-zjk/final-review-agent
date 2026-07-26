import { describe, expect, it } from "vitest";

import { getDeploymentHealth } from "./service";

const validEnv = {
  DATABASE_URL: "postgresql://user:password@example.com/database",
  BETTER_AUTH_SECRET: "test-secret-that-is-at-least-thirty-two-characters",
  BETTER_AUTH_URL: "https://final-review.example.com",
  RESEND_API_KEY: "re_test_key",
  EMAIL_FROM: "Review Agent <auth@example.com>",
  BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
  APP_ENCRYPTION_KEY: "test-encryption-secret-at-least-thirty-two-chars",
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
        { name: "BLOB_READ_WRITE_TOKEN", ok: true },
        { name: "APP_ENCRYPTION_KEY", ok: true },
      ],
    });
  });

  it("reports individual missing or invalid variables without exposing values", () => {
    const health = getDeploymentHealth({
      ...validEnv,
      APP_ENCRYPTION_KEY: "short",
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
          name: "APP_ENCRYPTION_KEY",
          ok: false,
          message: "APP_ENCRYPTION_KEY must be at least 32 characters",
        },
      ]),
    );
    expect(JSON.stringify(health)).not.toContain(validEnv.APP_ENCRYPTION_KEY);
  });
});
