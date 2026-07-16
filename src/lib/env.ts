import "server-only";

import { parseServerEnv, type ServerEnv } from "./env-schema";

export function getServerEnv(
  environment: NodeJS.ProcessEnv = process.env,
): ServerEnv {
  return parseServerEnv(environment);
}
