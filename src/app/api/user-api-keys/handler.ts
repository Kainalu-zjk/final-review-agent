import { NextResponse } from "next/server";

import {
  getUserApiKeyErrorResponse,
  isApiKeyProvider,
  type ApiKeyProvider,
  type UserApiKeyStatus,
} from "@/lib/user-api-keys/service";

type SessionValue = {
  user?: {
    id?: string;
  };
} | null;

type KeyMutationInput = {
  ownerId: string;
  provider: ApiKeyProvider;
};

type GetHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  listKeyStatuses(ownerId: string): Promise<UserApiKeyStatus[]>;
};

type PutHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  saveKey(input: KeyMutationInput & { apiKey: string }): Promise<UserApiKeyStatus>;
};

type DeleteHandlerDependencies = {
  getSession: () => Promise<SessionValue>;
  deleteKey(input: KeyMutationInput): Promise<void>;
};

export function createGetHandler(dependencies: GetHandlerDependencies) {
  return async function get() {
    const ownerId = await getOwnerId(dependencies.getSession);

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const keys = await dependencies.listKeyStatuses(ownerId);

    return NextResponse.json({ keys });
  };
}

export function createPutHandler(dependencies: PutHandlerDependencies) {
  return async function put(request: Request) {
    const ownerId = await getOwnerId(dependencies.getSession);

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      provider?: unknown;
      apiKey?: unknown;
    };
    const provider = getProvider(body.provider);
    const apiKey = getStringValue(body.apiKey);

    if (!provider) {
      return NextResponse.json(
        { error: "API provider is invalid" },
        { status: 400 },
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: "API Key is required" },
        { status: 400 },
      );
    }

    try {
      const key = await dependencies.saveKey({ ownerId, provider, apiKey });

      return NextResponse.json({ key });
    } catch (error) {
      const response = getUserApiKeyErrorResponse(error);

      if (response) {
        return NextResponse.json(
          { error: response.error },
          { status: response.status },
        );
      }

      throw error;
    }
  };
}

export function createDeleteHandler(dependencies: DeleteHandlerDependencies) {
  return async function deleteHandler(request: Request) {
    const ownerId = await getOwnerId(dependencies.getSession);

    if (!ownerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as {
      provider?: unknown;
    };
    const provider = getProvider(body.provider);

    if (!provider) {
      return NextResponse.json(
        { error: "API provider is invalid" },
        { status: 400 },
      );
    }

    await dependencies.deleteKey({ ownerId, provider });

    return NextResponse.json({ status: "deleted" });
  };
}

async function getOwnerId(getSession: () => Promise<SessionValue>) {
  const session = await getSession();

  return session?.user?.id ?? "";
}

function getProvider(value: unknown) {
  return isApiKeyProvider(value) ? value : null;
}

function getStringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
