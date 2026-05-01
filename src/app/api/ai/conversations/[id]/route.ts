import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/api-guards";
import {
  getUserConversationById,
  listRecentConversationMessages,
} from "@/db/repositories/ai";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = requireUser(request);
  if ("error" in guard) return guard.error;
  if (guard.session.status !== "active") {
    return NextResponse.json({ error: "Subscription is not active." }, { status: 403 });
  }

  const { id } = await context.params;
  const conversation = await getUserConversationById(guard.session.id, id);
  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  if (conversation.modelSlug === "founderpilot" && guard.session.plan !== "founderpilot") {
    return NextResponse.json({ error: "FounderPilot access required." }, { status: 403 });
  }

  const messages = await listRecentConversationMessages(conversation.id, 80);
  return NextResponse.json({
    conversation: {
      id: conversation.id,
      modelSlug: conversation.modelSlug,
      title: conversation.title || "New chat",
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
    })),
  });
}
