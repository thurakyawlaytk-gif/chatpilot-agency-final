import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env.server";

const bodySchema = z.object({
  model: z.enum(["bizpilot", "founderpilot"]),
  message: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const env = getServerEnv();
  const providerReady = Boolean(env.OPENAI_API_KEY || env.GEMINI_API_KEY);

  return NextResponse.json({
    ok: true,
    placeholder: true,
    providerReady,
    reply: `AI placeholder for ${parsed.data.model}. Real provider integration is pending.`,
  });
}
