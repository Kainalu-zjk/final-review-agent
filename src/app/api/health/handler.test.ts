import { describe, expect, it, vi } from "vitest";

import { createGetHandler } from "./handler";

describe("GET /api/health", () => {
  it("returns 200 when deployment configuration is ready", async () => {
    const handler = createGetHandler({
      getHealth: vi.fn().mockReturnValue({
        ok: true,
        checks: [{ name: "DATABASE_URL", ok: true }],
      }),
    });

    const response = await handler();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      checks: [{ name: "DATABASE_URL", ok: true }],
    });
  });

  it("returns 503 when required deployment configuration is missing", async () => {
    const handler = createGetHandler({
      getHealth: vi.fn().mockReturnValue({
        ok: false,
        checks: [
          {
            name: "APP_ENCRYPTION_KEY",
            ok: false,
            message: "APP_ENCRYPTION_KEY must be at least 32 characters",
          },
        ],
      }),
    });

    const response = await handler();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      checks: [
        {
          name: "APP_ENCRYPTION_KEY",
          ok: false,
          message: "APP_ENCRYPTION_KEY must be at least 32 characters",
        },
      ],
    });
  });
});
