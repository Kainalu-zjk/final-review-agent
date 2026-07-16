import { describe, expect, it, vi } from "vitest";

import { createOtpEmailSender } from "./email";

describe("createOtpEmailSender", () => {
  it("sends the OTP from the configured address to the requested email", async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: "email-1" } });
    const sendOtp = createOtpEmailSender({
      from: "Review Agent <auth@example.com>",
      send,
    });

    await sendOtp({
      email: "student@example.com",
      otp: "123456",
      type: "sign-in",
    });

    expect(send).toHaveBeenCalledWith({
      from: "Review Agent <auth@example.com>",
      to: "student@example.com",
      subject: "Your sign-in code",
      text: expect.stringContaining("123456"),
      html: expect.stringContaining("123456"),
    });
  });

  it("surfaces a Resend delivery error", async () => {
    const send = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "delivery failed" },
    });
    const sendOtp = createOtpEmailSender({
      from: "auth@example.com",
      send,
    });

    await expect(
      sendOtp({
        email: "student@example.com",
        otp: "123456",
        type: "sign-in",
      }),
    ).rejects.toThrow("delivery failed");
  });

  it("never sends password-reset OTP email", async () => {
    const send = vi.fn();
    const sendOtp = createOtpEmailSender({
      from: "auth@example.com",
      send,
    });

    await expect(
      sendOtp({
        email: "student@example.com",
        otp: "123456",
        type: "forget-password",
      }),
    ).rejects.toThrow("Password authentication is disabled");
    expect(send).not.toHaveBeenCalled();
  });
});
