import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const existingBaseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const fallbackPort = process.env.E2E_PORT ?? "3210";
const fallbackBaseURL = `http://localhost:${fallbackPort}`;

let baseURL = existingBaseURL;
let server = null;
let serverOutput = "";

if (process.env.E2E_SKIP_WEBSERVER !== "1") {
  const existingServerReady = await isReady(existingBaseURL);

  if (existingServerReady) {
    console.log(`Reusing existing E2E dev server at ${existingBaseURL}.`);
  } else {
    baseURL = fallbackBaseURL;
    console.log(`Starting E2E dev server at ${baseURL}...`);
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "localhost",
        "--port",
        fallbackPort,
      ],
      {
        cwd: process.cwd(),
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );

    server.stdout.on("data", (chunk) => {
      serverOutput += chunk.toString();
    });

    server.stderr.on("data", (chunk) => {
      serverOutput += chunk.toString();
    });
  }
}

const stopServer = async () => {
  if (!server?.pid || server.killed) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], {
      stdio: "ignore",
      timeout: 5_000,
    });
  } else {
    server.kill("SIGTERM");
  }

  server.stdout.destroy();
  server.stderr.destroy();
  server.unref();
  await Promise.race([once(server, "exit"), delay(5_000)]);
};

process.on("SIGINT", () => {
  void stopServer().finally(() => process.exit(130));
});
process.on("SIGTERM", () => {
  void stopServer().finally(() => process.exit(143));
});

try {
  const ready = await waitUntilReady(baseURL);

  if (!ready) {
    console.error(`E2E dev server did not become ready at ${baseURL}.`);
    console.error(serverOutput.trim());
    process.exitCode = 1;
  } else {
    console.log("E2E dev server is ready. Running Playwright...");
    const result = spawnSync(
      process.execPath,
      ["node_modules/playwright/cli.js", "test"],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          E2E_BASE_URL: baseURL,
          E2E_SKIP_WEBSERVER: "1",
        },
        stdio: "inherit",
      },
    );

    process.exitCode = result.status ?? 1;
  }
} finally {
  await stopServer();
}

async function waitUntilReady(url) {
  const deadline = Date.now() + 30_000;

  while (Date.now() < deadline) {
    if (await isReady(url)) {
      return true;
    }

    await delay(500);
  }

  return false;
}

async function isReady(url) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(1_000),
    });

    return response.ok || response.status < 500;
  } catch {
    return false;
  }
}
