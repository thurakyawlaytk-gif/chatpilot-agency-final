import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/api-guards";
import { listUserConversations, type AiModelSlug } from "@/db/repositories/ai";

const querySchema = z.object({
  modelSlug: z.enum(["bizpilot", "founderpilot"]),
});

export async function GET(request: NextRequest) {
  const guard = requireUser(request);
  if ("error" in guard) return guard.error;
  if (guard.session.status !== "active") {
    return NextResponse.json({ error: "Subscription is not active." }, { status: 403 });
  }

  const parsed = querySchema.safeParse({
    modelSlug: request.nextUrl.searchParams.get("modelSlug"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid modelSlug." }, { status: 400 });
  }

  const modelSlug = parsed.data.modelSlug as AiModelSlug;
  if (modelSlug === "founderpilot" && guard.session.plan !== "founderpilot") {
    return NextResponse.json({ error: "FounderPilot access required." }, { status: 403 });
  }

  const rows = await listUserConversations(guard.session.id, modelSlug, 40);
  return NextResponse.json({
    conversations: rows.map((row) => ({
      id: row.id,
      modelSlug: row.modelSlug,
      title: row.title || "New chat",
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })),
  });
}
