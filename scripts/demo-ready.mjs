import { existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const sampleCourseDir =
  process.env.SAMPLE_COURSE_DIR ??
  "C:\\Users\\Administrator\\Desktop\\2026-中级宏观经济学-全英-pdf";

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

if (!existsSync(sampleCourseDir)) {
  console.error(`Sample course directory not found: ${sampleCourseDir}`);
  console.error("Set SAMPLE_COURSE_DIR to a folder that contains the macroeconomics PDFs.");
  process.exit(1);
}

const pdfFiles = readdirSync(sampleCourseDir).filter((entry) =>
  entry.toLowerCase().endsWith(".pdf"),
);
const hasNationalIncomeDeck = pdfFiles.some((entry) =>
  entry.includes("National Income Accounting"),
);

if (pdfFiles.length === 0) {
  console.error(`No PDF files found in sample course directory: ${sampleCourseDir}`);
  process.exit(1);
}

if (!hasNationalIncomeDeck) {
  console.error("Missing sample deck: National Income Accounting.");
  process.exit(1);
}

console.log(`Found ${pdfFiles.length} sample PDFs in ${sampleCourseDir}.`);

run("npm.cmd", ["run", "sample:parse"]);
run("npm.cmd", ["run", "sample:raptor"]);
run("npm.cmd", ["run", "sample:retrieve"]);
run("npm.cmd", ["run", "test:e2e"]);

console.log("\nDemo readiness check passed.");
