import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const port = process.env.DEMO_PORT ?? "3000";

if (args.includes("--help") || args.includes("-h")) {
  console.log(`Usage: npm.cmd run demo:start

Runs the demo readiness checks, then starts the local Next.js workspace.

Environment:
  DEMO_PORT        Local port for Next.js. Defaults to 3000.
  DEMO_SKIP_READY  Set to 1 to skip npm.cmd run demo:ready.

Open after startup:
  http://localhost:${port}`);
  process.exit(0);
}

if (process.env.DEMO_SKIP_READY !== "1") {
  run("npm.cmd", ["run", "demo:ready"]);
}

console.log(`\nStarting Final Review Agent demo at http://localhost:${port}`);
run("npm.cmd", ["run", "dev", "--", "--hostname", "localhost", "--port", port]);

function run(command, commandArgs) {
  console.log(`\n> ${command} ${commandArgs.join(" ")}`);
  const executable =
    process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : command;
  const executableArgs =
    process.platform === "win32"
      ? ["/d", "/s", "/c", command, ...commandArgs]
      : commandArgs;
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
