import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/api-guards";
import { createConversationForUser, type AiModelSlug } from "@/db/repositories/ai";

const bodySchema = z.object({
  modelSlug: z.enum(["bizpilot", "founderpilot"]),
});

export async function POST(request: NextRequest) {
  const guard = requireUser(request);
  if ("error" in guard) return guard.error;
  if (guard.session.status !== "active") {
    return NextResponse.json({ error: "Subscription is not active." }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const modelSlug = parsed.data.modelSlug as AiModelSlug;
  if (modelSlug === "founderpilot" && guard.session.plan !== "founderpilot") {
    return NextResponse.json({ error: "FounderPilot access required." }, { status: 403 });
  }

  const conversation = await createConversationForUser({
    userId: guard.session.id,
    modelSlug,
    title: "New chat",
  });
  return NextResponse.json({
    conversation: {
      id: conversation.id,
      modelSlug: conversation.modelSlug,
      title: conversation.title || "New chat",
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
}
