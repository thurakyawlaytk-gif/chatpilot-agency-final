import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/api-guards";
import { runPilotAi } from "@/lib/ai/brain";

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  const guard = requireUser(request);
  if ("error" in guard) return guard.error;
  if (guard.session.status !== "active") {
    return NextResponse.json({ error: "Subscription is not active." }, { status: 403 });
  }
  if (guard.session.plan !== "founderpilot") {
    return NextResponse.json({ error: "FounderPilot access required." }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    const result = await runPilotAi({
      userId: guard.session.id,
      model: "founderpilot",
      message: parsed.data.message.trim(),
      conversationId: parsed.data.conversationId,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI request failed.";
    if (message === "AI API key is not configured yet.") {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ error: "AI request failed." }, { status: 500 });
  }
}
