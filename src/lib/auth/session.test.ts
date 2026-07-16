import { describe, expect, it } from "vitest";

import { hasAuthenticatedSession } from "./session";

describe("hasAuthenticatedSession", () => {
  it("requires a session before rendering protected content", () => {
    expect(hasAuthenticatedSession(null)).toBe(false);
    expect(
      hasAuthenticatedSession({
        session: { id: "session-a" },
        user: { id: "user-a" },
      }),
    ).toBe(true);
  });
});
