import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { attachSessionCookie } from "@/lib/auth/cookies";
import { findUserByUsername } from "@/db/repositories/users";

const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials payload" }, { status: 400 });
  }

  const user = await findUserByUsername(parsed.data.username);
  if (!user) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  }
  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  }
  if (user.status === "expired" || user.status === "suspended") {
    return NextResponse.json(
      { error: "သင့် subscription သက်တမ်းကုန်ဆုံးနေပါသည်။ ChatPilot team ကို ဆက်သွယ်ပါ။" },
      { status: 403 },
    );
  }

  const response = NextResponse.json({
    ok: true,
    redirectTo: user.plan === "founderpilot" ? "/app/founderpilot" : "/app/bizpilot",
  });
  return attachSessionCookie(response, {
    id: user.id,
    username: user.username,
    role: "user",
    plan: user.plan,
    status: user.status,
    name: user.name,
  });
}
