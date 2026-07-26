import { and, eq } from "drizzle-orm";

import type { Database } from "@/lib/db";
import { userApiKeys } from "@/lib/db/schema";

import { decryptApiKey, encryptApiKey } from "./crypto";

export type ApiKeyProvider = "deepseek" | "jina";

export type UserApiKeyStatus = {
  provider: ApiKeyProvider;
  configured: boolean;
  keyLast4: string;
  updatedAt: Date;
};

export class MissingUserApiKeyError extends Error {
  constructor(readonly provider: ApiKeyProvider) {
    super(`Missing ${provider} API key`);
    this.name = "MissingUserApiKeyError";
  }
}

export class ApiKeyEncryptionSecretError extends Error {
  constructor() {
    super("APP_ENCRYPTION_KEY is not configured");
    this.name = "ApiKeyEncryptionSecretError";
  }
}

export function isApiKeyProvider(value: unknown): value is ApiKeyProvider {
  return value === "deepseek" || value === "jina";
}

export async function listUserApiKeyStatuses(
  db: Database,
  ownerId: string,
): Promise<UserApiKeyStatus[]> {
  const rows = await db
    .select({
      provider: userApiKeys.provider,
      keyLast4: userApiKeys.keyLast4,
      updatedAt: userApiKeys.updatedAt,
    })
    .from(userApiKeys)
    .where(eq(userApiKeys.ownerId, ownerId));

  return rows.map((row) => ({
    provider: row.provider,
    configured: true,
    keyLast4: row.keyLast4,
    updatedAt: row.updatedAt,
  }));
}

export async function saveUserApiKey(input: {
  db: Database;
  ownerId: string;
  provider: ApiKeyProvider;
  apiKey: string;
}): Promise<UserApiKeyStatus> {
  const now = new Date();
  const keyLast4 = input.apiKey.slice(-4);
  const [row] = await input.db
    .insert(userApiKeys)
    .values({
      ownerId: input.ownerId,
      provider: input.provider,
      encryptedKey: encryptApiKey(input.apiKey, getEncryptionSecret()),
      keyLast4,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userApiKeys.ownerId, userApiKeys.provider],
      set: {
        encryptedKey: encryptApiKey(input.apiKey, getEncryptionSecret()),
        keyLast4,
        updatedAt: now,
      },
    })
    .returning({
      provider: userApiKeys.provider,
      keyLast4: userApiKeys.keyLast4,
      updatedAt: userApiKeys.updatedAt,
    });

  return {
    provider: row.provider,
    configured: true,
    keyLast4: row.keyLast4,
    updatedAt: row.updatedAt,
  };
}

export async function deleteUserApiKey(input: {
  db: Database;
  ownerId: string;
  provider: ApiKeyProvider;
}) {
  await input.db
    .delete(userApiKeys)
    .where(
      and(
        eq(userApiKeys.ownerId, input.ownerId),
        eq(userApiKeys.provider, input.provider),
      ),
    );
}

export async function getDecryptedUserApiKey(input: {
  db: Database;
  ownerId: string;
  provider: ApiKeyProvider;
}) {
  const [row] = await input.db
    .select({
      encryptedKey: userApiKeys.encryptedKey,
    })
    .from(userApiKeys)
    .where(
      and(
        eq(userApiKeys.ownerId, input.ownerId),
        eq(userApiKeys.provider, input.provider),
      ),
    )
    .limit(1);

  if (!row) {
    throw new MissingUserApiKeyError(input.provider);
  }

  return decryptApiKey(row.encryptedKey, getEncryptionSecret());
}

export async function getUserAiKeys(input: {
  db: Database;
  ownerId: string;
  providers: ApiKeyProvider[];
}) {
  const entries = await Promise.all(
    input.providers.map(async (provider) => [
      provider,
      await getDecryptedUserApiKey({
        db: input.db,
        ownerId: input.ownerId,
        provider,
      }),
    ]),
  );

  return Object.fromEntries(entries) as Partial<Record<ApiKeyProvider, string>>;
}

export function getUserApiKeyErrorResponse(error: unknown) {
  if (error instanceof MissingUserApiKeyError) {
    return {
      error: `请先在 API 设置中配置 ${getProviderLabel(error.provider)} API Key。`,
      status: 400,
    };
  }

  if (error instanceof ApiKeyEncryptionSecretError) {
    return {
      error: "服务器缺少 APP_ENCRYPTION_KEY，暂时无法保存或读取个人 API Key。",
      status: 500,
    };
  }

  return null;
}

function getProviderLabel(provider: ApiKeyProvider) {
  return provider === "deepseek" ? "DeepSeek" : "Jina";
}

function getEncryptionSecret() {
  const secret = process.env.APP_ENCRYPTION_KEY;

  if (!secret || secret.length < 32) {
    throw new ApiKeyEncryptionSecretError();
  }

  return secret;
}
