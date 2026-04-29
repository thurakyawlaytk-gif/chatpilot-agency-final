import { NextResponse } from "next/server";
import { SESSION_COOKIE, signSession } from "./session";
import { SessionUser } from "./types";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

export function attachSessionCookie(response: NextResponse, session: SessionUser) {
  response.cookies.set(SESSION_COOKIE, signSession(session), cookieOptions);
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return response;
}
