import "server-only";
import { randomUUID } from "crypto";
import { AppUser, PlanType, UserStatus } from "@/lib/auth/types";

type CreateUserInput = {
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
  notes: string;
};

type UpdateUserInput = Partial<Omit<CreateUserInput, "passwordHash">> & { passwordHash?: string };

type UserStore = { users: AppUser[] };

declare global {
  // eslint-disable-next-line no-var
  var __pilotHubUserStore: UserStore | undefined;
}

function getStore(): UserStore {
  if (!global.__pilotHubUserStore) {
    global.__pilotHubUserStore = { users: [] };
  }
  return global.__pilotHubUserStore;
}

export function listUsers() {
  return [...getStore().users].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function findUserByUsername(username: string) {
  return getStore().users.find((u) => u.username.toLowerCase() === username.toLowerCase()) || null;
}

export function findUserById(id: string) {
  return getStore().users.find((u) => u.id === id) || null;
}

export function createUser(input: CreateUserInput) {
  const now = new Date().toISOString();
  const user: AppUser = { id: randomUUID(), createdAt: now, ...input };
  getStore().users.push(user);
  return user;
}

export function updateUser(id: string, updates: UpdateUserInput) {
  const user = findUserById(id);
  if (!user) return null;
  Object.assign(user, updates);
  return user;
}

export function deleteUser(id: string) {
  const store = getStore();
  const before = store.users.length;
  store.users = store.users.filter((u) => u.id !== id);
  return store.users.length < before;
}

export function getUserStats() {
  const users = listUsers();
  return {
    total: users.length,
    bizpilot: users.filter((u) => u.plan === "bizpilot").length,
    founderpilot: users.filter((u) => u.plan === "founderpilot").length,
    active: users.filter((u) => u.status === "active").length,
    expired: users.filter((u) => u.status === "expired").length,
  };
}
