import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businessProfiles, conversations, messages, systemPrompts } from "@/db/schema";

export type AiModelSlug = "bizpilot" | "founderpilot";
export type AiMessageRole = "user" | "assistant";

export async function getBusinessProfileByUserId(userId: string) {
  return db.query.businessProfiles.findFirst({
    where: eq(businessProfiles.userId, userId),
    orderBy: [desc(businessProfiles.updatedAt)],
  });
}

export async function getOrCreateConversation(input: {
  userId: string;
  modelSlug: AiModelSlug;
  conversationId?: string;
  title?: string;
}) {
  if (input.conversationId) {
    const existing = await db.query.conversations.findFirst({
      where: and(
        eq(conversations.id, input.conversationId),
        eq(conversations.userId, input.userId),
      ),
    });
    if (existing) return existing;
  }

  const [created] = await db
    .insert(conversations)
    .values({
      userId: input.userId,
      modelSlug: input.modelSlug,
      title: input.title ?? null,
    })
    .returning();
  return created;
}

export async function listRecentConversationMessages(conversationId: string, limit = 12) {
  const rows = await db.query.messages.findMany({
    where: eq(messages.conversationId, conversationId),
    orderBy: [desc(messages.createdAt)],
    limit,
  });
  return rows.reverse();
}

export async function listUserConversations(userId: string, modelSlug: AiModelSlug, limit = 30) {
  return db.query.conversations.findMany({
    where: and(eq(conversations.userId, userId), eq(conversations.modelSlug, modelSlug)),
    orderBy: [desc(conversations.updatedAt), desc(conversations.createdAt)],
    limit,
  });
}

export async function getUserConversationById(userId: string, conversationId: string) {
  return db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), eq(conversations.userId, userId)),
  });
}

export async function createConversationForUser(input: {
  userId: string;
  modelSlug: AiModelSlug;
  title?: string;
}) {
  const [created] = await db
    .insert(conversations)
    .values({
      userId: input.userId,
      modelSlug: input.modelSlug,
      title: input.title ?? null,
    })
    .returning();
  return created;
}

export async function touchConversation(conversationId: string) {
  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, conversationId));
}

export async function createConversationMessage(input: {
  conversationId: string;
  role: AiMessageRole;
  content: string;
  tokenCount?: number | null;
}) {
  const [created] = await db
    .insert(messages)
    .values({
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      tokenCount: input.tokenCount ?? null,
    })
    .returning();
  return created;
}

export async function getActiveSystemPrompt(modelSlug: AiModelSlug) {
  const active = await db.query.systemPrompts.findFirst({
    where: and(eq(systemPrompts.modelSlug, modelSlug), eq(systemPrompts.isActive, true)),
    orderBy: [desc(systemPrompts.version), asc(systemPrompts.createdAt)],
  });
  if (active) return active.content;

  const latest = await db.query.systemPrompts.findFirst({
    where: eq(systemPrompts.modelSlug, modelSlug),
    orderBy: [desc(systemPrompts.version), asc(systemPrompts.createdAt)],
  });
  return latest?.content ?? null;
}

export async function getActiveSystemPromptMeta(modelSlug: AiModelSlug) {
  const active = await db.query.systemPrompts.findFirst({
    where: and(eq(systemPrompts.modelSlug, modelSlug), eq(systemPrompts.isActive, true)),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });
  if (!active) return null;
  return {
    name: active.name,
    version: active.version,
    content: active.content,
  };
}
