import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

const algorithm = "aes-256-gcm";
const version = "v1";

export function encryptApiKey(apiKey: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(algorithm, deriveKey(secret), iv);
  const encrypted = Buffer.concat([
    cipher.update(apiKey, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    version,
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(":");
}

export function decryptApiKey(encryptedApiKey: string, secret: string) {
  const [storedVersion, ivValue, tagValue, encryptedValue] =
    encryptedApiKey.split(":");

  if (
    storedVersion !== version ||
    !ivValue ||
    !tagValue ||
    !encryptedValue
  ) {
    throw new Error("Unsupported encrypted API key format");
  }

  const decipher = createDecipheriv(
    algorithm,
    deriveKey(secret),
    Buffer.from(ivValue, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function deriveKey(secret: string) {
  if (!secret || secret.length < 32) {
    throw new Error("APP_ENCRYPTION_KEY must be at least 32 characters");
  }

  return createHash("sha256").update(secret).digest();
}
