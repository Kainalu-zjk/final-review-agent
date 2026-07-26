import { describe, expect, it, vi } from "vitest";

import { createDeleteHandler, createGetHandler, createPutHandler } from "./handler";

describe("user API key handlers", () => {
  it("requires login before reading key status", async () => {
    const handler = createGetHandler({
      getSession: async () => null,
      listKeyStatuses: vi.fn(),
    });

    const response = await handler();

    expect(response.status).toBe(401);
  });

  it("saves a provider key for the current user without returning the full key", async () => {
    const saveKey = vi.fn(async () => ({
      provider: "deepseek" as const,
      configured: true,
      keyLast4: "6f00",
      updatedAt: new Date("2026-07-26T12:00:00Z"),
    }));
    const handler = createPutHandler({
      getSession: async () => ({ user: { id: "user-1" } }),
      saveKey,
    });

    const response = await handler(
      new Request("http://localhost/api/user-api-keys", {
        method: "PUT",
        body: JSON.stringify({
          provider: "deepseek",
          apiKey: "sk-62694fd59bd445cd96ac49f240e66f00",
        }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(saveKey).toHaveBeenCalledWith({
      ownerId: "user-1",
      provider: "deepseek",
      apiKey: "sk-62694fd59bd445cd96ac49f240e66f00",
    });
    expect(JSON.stringify(payload)).not.toContain("62694fd59bd445cd96ac49f240e66f00");
    expect(payload.key.keyLast4).toBe("6f00");
  });

  it("rejects unsupported providers", async () => {
    const handler = createPutHandler({
      getSession: async () => ({ user: { id: "user-1" } }),
      saveKey: vi.fn(),
    });

    const response = await handler(
      new Request("http://localhost/api/user-api-keys", {
        method: "PUT",
        body: JSON.stringify({
          provider: "openai",
          apiKey: "sk-test",
        }),
      }),
    );

    expect(response.status).toBe(400);
  });

  it("deletes only the current user's provider key", async () => {
    const deleteKey = vi.fn(async () => undefined);
    const handler = createDeleteHandler({
      getSession: async () => ({ user: { id: "user-1" } }),
      deleteKey,
    });

    const response = await handler(
      new Request("http://localhost/api/user-api-keys", {
        method: "DELETE",
        body: JSON.stringify({ provider: "jina" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(deleteKey).toHaveBeenCalledWith({
      ownerId: "user-1",
      provider: "jina",
    });
  });
});
