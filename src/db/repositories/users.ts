import "server-only";
import { and, asc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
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

function mapRow(row: typeof users.$inferSelect): AppUser {
  return {
    id: row.id,
    name: row.name,
    businessName: row.businessName,
    email: row.email,
    phone: row.phone,
    username: row.username,
    passwordHash: row.passwordHash,
    plan: row.plan as PlanType,
    status: row.status as UserStatus,
    subscriptionStart: row.subscriptionStart?.toISOString() || "",
    subscriptionEnd: row.subscriptionEnd?.toISOString() || "",
    createdAt: row.createdAt.toISOString(),
    notes: row.notes || "",
  };
}

export async function listUsers() {
  const rows = await db.select().from(users).orderBy(asc(users.createdAt));
  return rows.map(mapRow).reverse();
}

export async function findUserByUsername(username: string) {
  const row = await db.query.users.findFirst({
    where: eq(users.username, username),
  });
  return row ? mapRow(row) : null;
}

export async function findUserById(id: string) {
  const row = await db.query.users.findFirst({
    where: eq(users.id, id),
  });
  return row ? mapRow(row) : null;
}

export async function createUser(input: CreateUserInput) {
  const [row] = await db
    .insert(users)
    .values({
      name: input.name,
      businessName: input.businessName,
      email: input.email,
      phone: input.phone,
      username: input.username,
      passwordHash: input.passwordHash,
      role: "user",
      plan: input.plan,
      status: input.status,
      subscriptionStart: input.subscriptionStart ? new Date(input.subscriptionStart) : null,
      subscriptionEnd: input.subscriptionEnd ? new Date(input.subscriptionEnd) : null,
      notes: input.notes || null,
    })
    .returning();
  return mapRow(row);
}

export async function updateUser(id: string, updates: UpdateUserInput) {
  const [row] = await db
    .update(users)
    .set({
      ...("name" in updates ? { name: updates.name } : {}),
      ...("businessName" in updates ? { businessName: updates.businessName } : {}),
      ...("email" in updates ? { email: updates.email } : {}),
      ...("phone" in updates ? { phone: updates.phone } : {}),
      ...("plan" in updates ? { plan: updates.plan } : {}),
      ...("status" in updates ? { status: updates.status } : {}),
      ...("subscriptionStart" in updates ? { subscriptionStart: updates.subscriptionStart ? new Date(updates.subscriptionStart) : null } : {}),
      ...("subscriptionEnd" in updates ? { subscriptionEnd: updates.subscriptionEnd ? new Date(updates.subscriptionEnd) : null } : {}),
      ...("notes" in updates ? { notes: updates.notes || null } : {}),
      ...("passwordHash" in updates ? { passwordHash: updates.passwordHash } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, id))
    .returning();
  return row ? mapRow(row) : null;
}

export async function deleteUser(id: string) {
  const rows = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
  return rows.length > 0;
}

export async function getUserStats() {
  const [row] = await db
    .select({
      total: sql<number>`count(*)`,
      bizpilot: sql<number>`count(*) filter (where ${users.plan} = 'bizpilot')`,
      founderpilot: sql<number>`count(*) filter (where ${users.plan} = 'founderpilot')`,
      active: sql<number>`count(*) filter (where ${users.status} = 'active')`,
      expired: sql<number>`count(*) filter (where ${users.status} = 'expired')`,
    })
    .from(users);

  return {
    total: Number(row.total || 0),
    bizpilot: Number(row.bizpilot || 0),
    founderpilot: Number(row.founderpilot || 0),
    active: Number(row.active || 0),
    expired: Number(row.expired || 0),
  };
}

export async function userExistsByEmailOrUsername(email: string, username: string) {
  const row = await db.query.users.findFirst({
    where: or(eq(users.email, email), eq(users.username, username)),
  });
  return Boolean(row);
}
