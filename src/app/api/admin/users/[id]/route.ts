import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/api-guards";
import { deleteUser, findUserById, updateUser } from "@/lib/users/mock-store";

const patchSchema = z.object({
  name: z.string().min(2).optional(),
  businessName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  plan: z.enum(["bizpilot", "founderpilot"]).optional(),
  status: z.enum(["active", "expired", "suspended"]).optional(),
  subscriptionStart: z.string().optional(),
  subscriptionEnd: z.string().optional(),
  notes: z.string().optional(),
  password: z.string().min(8).optional(),
});

function sanitizeUser(user: NonNullable<ReturnType<typeof findUserById>>) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;
  const { id } = await context.params;

  if (!findUserById(id)) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const { password, ...rest } = parsed.data;
  const updated = updateUser(id, {
    ...rest,
    ...(password ? { passwordHash: await hashPassword(password) } : {}),
  });

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, user: sanitizeUser(updated) });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;
  const { id } = await context.params;

  const removed = deleteUser(id);
  if (!removed) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
