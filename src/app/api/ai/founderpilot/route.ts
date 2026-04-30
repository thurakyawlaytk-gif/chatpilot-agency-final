import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/api-guards";
import { PilotAiError, runPilotAi } from "@/lib/ai/brain";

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
    const err = error as Error;
    console.error("[AI][founderpilot]", {
      name: err.name,
      message: err.message,
    });

    if (error instanceof PilotAiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }

    return NextResponse.json({ error: "AI request failed." }, { status: 500 });
  }
}
