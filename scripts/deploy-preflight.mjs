import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const requiredEnv = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "DEEPSEEK_API_KEY",
  "JINA_API_KEY",
  "BLOB_READ_WRITE_TOKEN",
];

const placeholderMarkers = [
  "replace",
  "USER:PASSWORD",
  "your-app",
  "example.com",
  "sk_replace",
  "vercel_blob_rw_replace",
];

function parseEnvFile(path) {
  if (!existsSync(path)) {
    return null;
  }

  const values = new Map();
  const content = readFileSync(path, "utf8");

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#") || !line.includes("=")) {
      continue;
    }

    const [key, ...valueParts] = line.split("=");
    const rawValue = valueParts.join("=").trim();
    values.set(key.trim(), rawValue.replace(/^["']|["']$/g, ""));
  }

  return values;
}

function hasPlaceholder(value) {
  return placeholderMarkers.some((marker) => value.includes(marker));
}

function run(command, args) {
  console.log(`\n> ${command} ${args.join(" ")}`);
  const executable = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : command;
  const executableArgs =
    process.platform === "win32" ? ["/d", "/s", "/c", command, ...args] : args;
  const result = spawnSync(executable, executableArgs, {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: false,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const envPath = process.env.PREFLIGHT_ENV_FILE ?? ".env.local";
const env = parseEnvFile(envPath);

if (!env) {
  console.error(`Missing ${envPath}. Copy .env.example to ${envPath} and fill real values.`);
  process.exit(1);
}

const missing = [];
const placeholders = [];

for (const key of requiredEnv) {
  const value = env.get(key);

  if (!value) {
    missing.push(key);
  } else if (hasPlaceholder(value)) {
    placeholders.push(key);
  }
}

if (missing.length || placeholders.length) {
  if (missing.length) {
    console.error(`Missing env vars in ${envPath}: ${missing.join(", ")}`);
  }
  if (placeholders.length) {
    console.error(`Replace template values in ${envPath}: ${placeholders.join(", ")}`);
  }
  process.exit(1);
}

console.log(`Environment preflight passed for ${envPath}.`);

run("npm.cmd", ["test"]);
run("npm.cmd", ["run", "sample:parse"]);
run("npm.cmd", ["run", "sample:raptor"]);
run("npm.cmd", ["run", "sample:retrieve"]);
run("npm.cmd", ["run", "lint"]);
run("npm.cmd", ["run", "build"]);
run("npm.cmd", ["run", "test:e2e"]);

console.log("\nDeployment preflight passed.");
