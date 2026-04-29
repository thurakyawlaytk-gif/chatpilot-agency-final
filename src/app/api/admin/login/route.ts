import { NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie } from "@/lib/auth/cookies";
import { validateAdminCredentials } from "@/lib/auth/admin";

const schema = z.object({
  username: z.string().min(3),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const ok = await validateAdminCredentials(parsed.data.username, parsed.data.password);
  if (!ok) {
    return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  return attachSessionCookie(response, {
    id: "admin",
    username: parsed.data.username,
    role: "admin",
    plan: "founderpilot",
    status: "active",
    name: "ChatPilot Admin",
  });
}
