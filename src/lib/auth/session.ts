interface SessionValue {
  session: unknown;
  user: unknown;
}

export function hasAuthenticatedSession(
  session: SessionValue | null,
): session is SessionValue {
  return session !== null;
}
