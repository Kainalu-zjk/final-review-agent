import { describe, expect, it } from "vitest";

import { decryptApiKey, encryptApiKey } from "./crypto";

const secret = "test-secret-with-at-least-thirty-two-characters";

describe("user API key crypto", () => {
  it("encrypts keys without storing plaintext and decrypts them with the same secret", () => {
    const encrypted = encryptApiKey("sk-live-user-secret", secret);

    expect(encrypted).not.toContain("sk-live-user-secret");
    expect(decryptApiKey(encrypted, secret)).toBe("sk-live-user-secret");
  });

  it("uses a unique nonce for each encryption", () => {
    const first = encryptApiKey("jina_user_secret", secret);
    const second = encryptApiKey("jina_user_secret", secret);

    expect(first).not.toBe(second);
  });
});
