import { SessionUser } from "./types";

export function canAccessBizPilot(user: SessionUser) {
  return !user.isExpired && (user.plan === "bizpilot" || user.plan === "founderpilot");
}

export function canAccessFounderPilot(user: SessionUser) {
  return !user.isExpired && user.plan === "founderpilot";
}
