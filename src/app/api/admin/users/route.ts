import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/api-guards";
import { createUser, listUsers, userExistsByEmailOrUsername } from "@/db/repositories/users";

const createSchema = z.object({
  name: z.string().min(2),
  businessName: z.string().default(""),
  email: z.string().email(),
  phone: z.string().default(""),
  username: z.string().min(3).regex(/^[a-z0-9._-]+$/i),
  password: z.string().min(8),
  plan: z.enum(["bizpilot", "founderpilot"]),
  status: z.enum(["active", "expired", "suspended"]),
  subscriptionStart: z.string().min(1),
  subscriptionEnd: z.string().min(1),
  notes: z.string().default(""),
});

type UserRecord = Awaited<ReturnType<typeof createUser>>;

function sanitizeUser(user: UserRecord) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function GET(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;
  const rows = await listUsers();
  return NextResponse.json({ users: rows.map(sanitizeUser) });
}

export async function POST(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const exists = await userExistsByEmailOrUsername(parsed.data.email, parsed.data.username);
  if (exists) {
    return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const created = await createUser({ ...parsed.data, passwordHash });
  return NextResponse.json({
    ok: true,
    user: sanitizeUser(created),
    credentials: { username: created.username, password: parsed.data.password },
  });
}
