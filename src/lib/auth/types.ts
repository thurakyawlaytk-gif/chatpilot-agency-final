export type PlanType = "bizpilot" | "founderpilot";
export type UserRole = "user" | "admin";
export type UserStatus = "active" | "expired" | "suspended";

export type SessionUser = {
  id: string;
  username: string;
  role: UserRole;
  plan: PlanType;
  status: UserStatus;
  name?: string;
};

export type AppUser = {
  id: string;
  name: string;
  businessName: string;
  email: string;
  phone: string;
  username: string;
  passwordHash: string;
  plan: PlanType;
  status: UserStatus;
  subscriptionStart: string;
  subscriptionEnd: string;
  createdAt: string;
  notes: string;
};
