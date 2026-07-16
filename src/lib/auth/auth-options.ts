import type { BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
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
