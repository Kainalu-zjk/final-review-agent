import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/lib/auth";
import { hasAuthenticatedSession } from "@/lib/auth/session";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });

  if (!hasAuthenticatedSession(session)) {
    redirect("/sign-in");
  }

  return children;
}
