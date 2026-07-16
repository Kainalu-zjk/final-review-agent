import { describe, expect, it, vi } from "vitest";

import { createAuthOptions } from "./auth-options";

describe("createAuthOptions", () => {
  it("configures hashed email OTP as the only sign-in method", () => {
    const options = createAuthOptions({
      baseURL: "http://localhost:3000",
      database: {} as never,
      sendVerificationOTP: vi.fn(),
    });

    expect(options.baseURL).toBe("http://localhost:3000");
    expect(options.plugins).toHaveLength(1);
    expect(options.plugins?.[0]).toMatchObject({
      id: "email-otp",
      options: {
        allowedAttempts: 3,
        expiresIn: 300,
        storeOTP: "hashed",
      },
    });
    expect(options.emailAndPassword).toBeUndefined();
    expect(options.socialProviders).toBeUndefined();
  });
});
