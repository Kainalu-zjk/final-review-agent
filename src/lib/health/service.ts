import { parseServerEnv } from "@/lib/env-schema";

const requiredServerEnvKeys = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "DEEPSEEK_API_KEY",
  "JINA_API_KEY",
  "BLOB_READ_WRITE_TOKEN",
] as const;

export type DeploymentHealth = {
  ok: boolean;
  checks: DeploymentHealthCheck[];
};

type DeploymentHealthCheck = {
  name: (typeof requiredServerEnvKeys)[number];
  ok: boolean;
  message?: string;
};

export function getDeploymentHealth(
  environment: NodeJS.ProcessEnv = process.env,
): DeploymentHealth {
  try {
    parseServerEnv(environment);

    return {
      ok: true,
      checks: requiredServerEnvKeys.map((name) => ({ name, ok: true })),
    };
  } catch (error) {
    const messages = getZodMessagesByKey(error);

    return {
      ok: false,
      checks: requiredServerEnvKeys.map((name) => {
        const message = messages.get(name);

        return message
          ? {
              name,
              ok: false,
              message,
            }
          : {
              name,
              ok: true,
            };
      }),
    };
  }
}

function getZodMessagesByKey(error: unknown) {
  const messages = new Map<string, string>();

  if (
    !error ||
    typeof error !== "object" ||
    !("issues" in error) ||
    !Array.isArray(error.issues)
  ) {
    return messages;
  }

  for (const issue of error.issues) {
    if (
      issue &&
      typeof issue === "object" &&
      "path" in issue &&
      Array.isArray(issue.path) &&
      typeof issue.path[0] === "string" &&
      "message" in issue &&
      typeof issue.message === "string"
    ) {
      messages.set(issue.path[0], issue.message);
    }
  }

  return messages;
}
