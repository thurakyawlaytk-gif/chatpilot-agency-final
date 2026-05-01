import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/api-guards";
import {
  logAiStageError,
  pilotAiErrorToHttp,
  PilotAiError,
  runPilotAi,
} from "@/lib/ai/brain";

const route = "/api/ai/founderpilot";

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.union([z.string(), z.number()]).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const guard = requireUser(request);
    if ("error" in guard) return guard.error;
    if (guard.session.status !== "active") {
      return NextResponse.json({ error: "Subscription is not active." }, { status: 403 });
    }
    if (guard.session.plan !== "founderpilot") {
      return NextResponse.json({ error: "FounderPilot access required." }, { status: 403 });
    }

    let body: z.infer<typeof bodySchema>;
    try {
      const raw = await request.json();
      const parsed = bodySchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
      }
      body = parsed.data;
    } catch (error) {
      logAiStageError(route, "parse_body", error);
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    try {
      const result = await runPilotAi({
        route,
        userId: guard.session.id,
        model: "founderpilot",
        message: body.message.trim(),
        conversationId: body.conversationId,
      });
      return NextResponse.json(result);
    } catch (error) {
      logAiStageError(route, "run_pilot_ai", error);
      const mapped = pilotAiErrorToHttp(error);
      if (mapped) {
        return NextResponse.json(mapped.body, { status: mapped.status });
      }
      if (error instanceof PilotAiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      return NextResponse.json({ error: "AI request failed." }, { status: 500 });
    }
  } catch (error) {
    logAiStageError(route, "session_user_check", error);
    return NextResponse.json({ error: "Request could not be processed." }, { status: 500 });
  }
}
