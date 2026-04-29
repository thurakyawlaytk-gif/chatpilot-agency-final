import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "./session";

export function getSessionFromRequest(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  return token ? verifySession(token) : null;
}

export function requireAdmin(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session || session.role !== "admin") {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session };
}

export function requireUser(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session || session.role !== "user") {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { session };
}
