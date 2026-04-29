import jwt from "jsonwebtoken";
import { SessionUser } from "./types";
import { getServerEnv } from "@/lib/env.server";

const SESSION_COOKIE = "pilot_hub_session";
const SECRET = getServerEnv().JWT_SECRET || "dev-placeholder-secret-change-me";

export function signSession(user: SessionUser) {
  return jwt.sign(user, SECRET, { expiresIn: "7d" });
}

export function verifySession(token: string): SessionUser | null {
  try {
    return jwt.verify(token, SECRET) as SessionUser;
  } catch {
    return null;
  }
}

export { SESSION_COOKIE };
