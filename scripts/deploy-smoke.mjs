const target = process.argv[2] ?? process.env.DEPLOYMENT_URL;

if (!target) {
  console.error("Usage: npm.cmd run deploy:smoke -- https://your-app.vercel.app");
  process.exit(1);
}

const baseUrl = target.startsWith("http") ? target : `https://${target}`;
const healthUrl = new URL("/api/health", baseUrl);

try {
  const response = await fetch(healthUrl, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.ok) {
    console.error(`Deployment health check failed: HTTP ${response.status}`);
    console.error(JSON.stringify(payload, null, 2));
    process.exit(1);
  }

  console.log(`Deployment health check passed: ${healthUrl.toString()}`);
} catch (error) {
  console.error(`Deployment health check could not reach ${healthUrl.toString()}`);
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
