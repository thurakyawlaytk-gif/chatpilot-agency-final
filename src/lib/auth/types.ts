export type PlanType = "bizpilot" | "founderpilot";
export type UserRole = "user" | "admin";

export type SessionUser = {
  id: string;
  username: string;
  role: UserRole;
  plan: PlanType;
  isExpired: boolean;
};
