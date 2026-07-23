import { getDeploymentHealth } from "@/lib/health/service";

import { createGetHandler } from "./handler";

export const GET = createGetHandler({
  getHealth: getDeploymentHealth,
});
