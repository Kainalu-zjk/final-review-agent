import { z } from "zod";

function senderAddress(value: string): string {
  const namedAddress = value.match(/<([^<>]+)>$/);
  return namedAddress?.[1] ?? value;
}

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid URL"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z
    .string()
    .url("BETTER_AUTH_URL must be a valid URL"),
  RESEND_API_KEY: z
    .string()
    .startsWith("re_", "RESEND_API_KEY must start with re_"),
  EMAIL_FROM: z.string().refine(
    (value) => z.email().safeParse(senderAddress(value)).success,
    "EMAIL_FROM must contain a valid email address",
  ),
  DEEPSEEK_API_KEY: z.string().min(1, "DEEPSEEK_API_KEY is required"),
  JINA_API_KEY: z.string().min(1, "JINA_API_KEY is required"),
  BLOB_READ_WRITE_TOKEN: z
    .string()
    .min(1, "BLOB_READ_WRITE_TOKEN is required"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  environment: NodeJS.ProcessEnv = process.env,
): ServerEnv {
  return serverEnvSchema.parse(environment);
}
