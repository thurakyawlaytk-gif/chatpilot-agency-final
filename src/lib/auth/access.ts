import { SessionUser } from "./types";

export function canAccessBizPilot(user: SessionUser) {
  return user.status === "active" && (user.plan === "bizpilot" || user.plan === "founderpilot");
}

export function canAccessFounderPilot(user: SessionUser) {
  return user.status === "active" && user.plan === "founderpilot";
}
