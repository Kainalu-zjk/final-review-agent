import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";

import type { OtpEmail } from "./email";
import type { Database } from "../db";
import * as schema from "../db/schema";

interface AuthOptionsDependencies {
  baseURL: string;
  database: Database;
  sendVerificationOTP: (data: OtpEmail) => Promise<void>;
  secret?: string;
}

const passwordPaths = new Set([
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
]);

const rejectPasswordRoutes = createAuthMiddleware(async (context) => {
  if (!passwordPaths.has(context.path)) {
    return;
  }

  throw APIError.from("NOT_FOUND", {
    code: "NOT_FOUND",
    message: "Not Found",
  });
});

export function createAuthOptions({
  baseURL,
  database,
  sendVerificationOTP,
  secret,
}: AuthOptionsDependencies): BetterAuthOptions {
  return {
    baseURL,
    database: drizzleAdapter(database, {
      provider: "pg",
      schema,
    }),
    databaseHooks: {
      account: {
        create: {
          async before(account) {
            if (account.providerId !== "credential") {
              return;
            }

            throw APIError.from("FORBIDDEN", {
              code: "CREDENTIAL_ACCOUNTS_DISABLED",
              message: "Credential accounts are disabled",
            });
          },
        },
      },
    },
    hooks: {
      before: rejectPasswordRoutes,
    },
    rateLimit: {
      enabled: true,
      max: 100,
      storage: "database",
      window: 60,
    },
    secret,
    plugins: [
      emailOTP({
        sendVerificationOTP,
        expiresIn: 300,
        allowedAttempts: 3,
        storeOTP: "hashed",
        rateLimit: {
          window: 60,
          max: 3,
        },
      }),
    ],
  };
}
