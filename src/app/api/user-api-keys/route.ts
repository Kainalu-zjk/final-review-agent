import { headers } from "next/headers";

import { getAuth } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import {
  deleteUserApiKey,
  listUserApiKeyStatuses,
  saveUserApiKey,
} from "@/lib/user-api-keys/service";

import { createDeleteHandler, createGetHandler, createPutHandler } from "./handler";

const getSession = async () =>
  getAuth().api.getSession({
    headers: await headers(),
  });

export async function GET() {
  return createGetHandler({
    getSession,
    listKeyStatuses: (ownerId) => listUserApiKeyStatuses(getDatabase(), ownerId),
  })();
}

export async function PUT(request: Request) {
  return createPutHandler({
    getSession,
    saveKey: (input) => saveUserApiKey({ ...input, db: getDatabase() }),
  })(request);
}

export async function DELETE(request: Request) {
  return createDeleteHandler({
    getSession,
    deleteKey: (input) => deleteUserApiKey({ ...input, db: getDatabase() }),
  })(request);
}
