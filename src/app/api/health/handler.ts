import { NextResponse } from "next/server";

import type { DeploymentHealth } from "@/lib/health/service";

type GetHandlerDependencies = {
  getHealth(): DeploymentHealth;
};

export function createGetHandler(dependencies: GetHandlerDependencies) {
  return async function get() {
    const health = dependencies.getHealth();

    return NextResponse.json(health, {
      status: health.ok ? 200 : 503,
    });
  };
}
