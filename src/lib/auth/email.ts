export interface OtpEmail {
  email: string;
  otp: string;
  type: "sign-in" | "email-verification" | "forget-password" | "change-email";
}

interface EmailMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

interface EmailResult {
  error?: { message?: string } | null;
}

interface OtpEmailSenderDependencies {
  from: string;
  send: (message: EmailMessage) => Promise<EmailResult>;
}

const subjects: Record<OtpEmail["type"], string> = {
  "sign-in": "Your sign-in code",
  "email-verification": "Verify your email",
  "forget-password": "Reset your password",
  "change-email": "Confirm your email change",
};

export function createOtpEmailSender({
  from,
  send,
}: OtpEmailSenderDependencies) {
  return async ({ email, otp, type }: OtpEmail): Promise<void> => {
    const result = await send({
      from,
      to: email,
      subject: subjects[type],
      text: `Your verification code is ${otp}. It expires in 5 minutes.`,
      html: `<p>Your verification code is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`,
    });

    if (result.error) {
      throw new Error(result.error.message ?? "Unable to send verification code");
    }
  };
}
