import "server-only";

import { betterAuth } from "better-auth";
import { Resend } from "resend";

import { createAuthOptions } from "@/lib/auth/auth-options";
import { createOtpEmailSender } from "@/lib/auth/email";
import { createDatabase } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

const env = getServerEnv();
const resend = new Resend(env.RESEND_API_KEY);

export const auth = betterAuth(
  createAuthOptions({
    baseURL: env.BETTER_AUTH_URL,
    database: createDatabase(env.DATABASE_URL),
    secret: env.BETTER_AUTH_SECRET,
    sendVerificationOTP: createOtpEmailSender({
      from: env.EMAIL_FROM,
      send: (message) => resend.emails.send(message),
    }),
  }),
);
