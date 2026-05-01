import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/api-guards";
import { DEFAULT_BIZPILOT_PROMPT, DEFAULT_FOUNDERPILOT_PROMPT } from "@/lib/ai/prompts";

type PromptModel = "bizpilot" | "founderpilot";

const promptDefinitions: Array<{ modelSlug: PromptModel; name: string; content: string }> = [
  {
    modelSlug: "bizpilot",
    name: "BizPilot Conversational System Prompt",
    content: DEFAULT_BIZPILOT_PROMPT,
  },
  {
    modelSlug: "founderpilot",
    name: "FounderPilot Conversational System Prompt",
    content: DEFAULT_FOUNDERPILOT_PROMPT,
  },
];

async function syncOnePrompt(modelSlug: PromptModel, name: string, content: string) {
  const latest = await db.query.systemPrompts.findFirst({
    where: eq(systemPrompts.modelSlug, modelSlug),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });
  const nextVersion = (latest?.version ?? 0) + 1;

  await db
    .update(systemPrompts)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(systemPrompts.modelSlug, modelSlug), eq(systemPrompts.isActive, true)));

  const [created] = await db
    .insert(systemPrompts)
    .values({
      modelSlug,
      name,
      content,
      version: nextVersion,
      isActive: true,
    })
    .returning({
      id: systemPrompts.id,
      modelSlug: systemPrompts.modelSlug,
      name: systemPrompts.name,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    });

  return created;
}

async function loadActivePromptRows() {
  const rows = await db
    .select({
      id: systemPrompts.id,
      modelSlug: systemPrompts.modelSlug,
      name: systemPrompts.name,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    })
    .from(systemPrompts)
    .where(eq(systemPrompts.isActive, true))
    .orderBy(systemPrompts.modelSlug, desc(systemPrompts.version));

  return rows;
}

export async function POST(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  try {
    const synced = [];
    for (const item of promptDefinitions) {
      const row = await syncOnePrompt(item.modelSlug, item.name, item.content);
      synced.push(row);
    }

    const active = await loadActivePromptRows();
    return NextResponse.json({ ok: true, synced, active });
  } catch (error) {
    const err = error as Error;
    console.error("[ADMIN_PROMPT_SYNC_ERROR]", { name: err.name, message: err.message });
    return NextResponse.json({ error: "Prompt sync failed." }, { status: 500 });
  }
}
