import { describe, expect, it, vi } from "vitest";

import { createAuthOptions } from "./auth-options";

describe("createAuthOptions", () => {
  function options() {
    return createAuthOptions({
      baseURL: "http://localhost:3000",
      database: {} as never,
      sendVerificationOTP: vi.fn(),
    });
  }

  it("configures hashed email OTP as the only sign-in method", () => {
    const authOptions = options();

    expect(authOptions.baseURL).toBe("http://localhost:3000");
    expect(authOptions.plugins).toHaveLength(1);
    expect(authOptions.plugins?.[0]).toMatchObject({
      id: "email-otp",
      options: {
        allowedAttempts: 3,
        expiresIn: 300,
        storeOTP: "hashed",
      },
    });
    expect(authOptions.emailAndPassword).toBeUndefined();
    expect(authOptions.socialProviders).toBeUndefined();
  });

  it("stores rate limits in the shared database", () => {
    expect(options().rateLimit).toEqual({
      enabled: true,
      max: 100,
      storage: "database",
      window: 60,
    });
  });

  it("rejects credential account creation used by direct setPassword", async () => {
    const before = options().databaseHooks?.account?.create?.before;

    expect(before).toBeDefined();
    await expect(
      before?.(
        {
          providerId: "credential",
        } as never,
        null,
      ),
    ).rejects.toMatchObject({
      status: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("does not interfere with non-credential account creation", async () => {
    const before = options().databaseHooks?.account?.create?.before;

    expect(before).toBeDefined();
    await expect(
      before?.(
        {
          providerId: "email-otp",
        } as never,
        null,
      ),
    ).resolves.toBeUndefined();
  });

  it.each([
    "/email-otp/request-password-reset",
    "/forget-password/email-otp",
    "/email-otp/reset-password",
    "/request-password-reset",
    "/reset-password",
    "/reset-password/:token",
    "/sign-in/email",
    "/sign-up/email",
    "/verify-password",
    "/change-password",
  ])("rejects password-capable route %s", async (path) => {
    const before = options().hooks?.before;

    expect(before).toBeDefined();
    await expect(
      before?.({
        path,
        context: {},
      } as never),
    ).rejects.toMatchObject({
      status: "NOT_FOUND",
      statusCode: 404,
    });
  });
});
