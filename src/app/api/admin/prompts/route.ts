import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/api-guards";
import { DEFAULT_BIZPILOT_PROMPT, DEFAULT_FOUNDERPILOT_PROMPT } from "@/lib/ai/prompts";

const managedSlugs = ["bizpilot", "founderpilot", "gemini-polish"] as const;
type ManagedSlug = (typeof managedSlugs)[number];

const saveSchema = z.object({
  modelSlug: z.enum(managedSlugs),
  name: z.string().min(2).max(120),
  content: z.string().min(10),
});

async function listManagedPrompts() {
  const dbSlugs = managedSlugs.map((slug) => (slug === "gemini-polish" ? "gemini_polish" : slug));
  const rows = await db
    .select({
      id: systemPrompts.id,
      modelSlug: systemPrompts.modelSlug,
      name: systemPrompts.name,
      content: systemPrompts.content,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    })
    .from(systemPrompts)
    .where(inArray(systemPrompts.modelSlug, dbSlugs))
    .orderBy(systemPrompts.modelSlug, desc(systemPrompts.version), desc(systemPrompts.updatedAt));

  const grouped = new Map<string, (typeof rows)[number][]>();
  for (const row of rows) {
    const list = grouped.get(row.modelSlug) ?? [];
    list.push(row);
    grouped.set(row.modelSlug, list);
  }
  return grouped;
}

function toDbSlug(slug: ManagedSlug) {
  return slug === "gemini-polish" ? "gemini_polish" : slug;
}

function toApiSlug(slug: string): ManagedSlug {
  if (slug === "gemini_polish") return "gemini-polish";
  return slug as ManagedSlug;
}

function getFallbackPromptMeta(slug: ManagedSlug) {
  if (slug === "bizpilot") {
    return { name: "BizPilot Fallback Prompt", content: DEFAULT_BIZPILOT_PROMPT };
  }
  if (slug === "founderpilot") {
    return { name: "FounderPilot Fallback Prompt", content: DEFAULT_FOUNDERPILOT_PROMPT };
  }
  return {
    name: "Gemini Polish Fallback Prompt",
    content: "Rewrite answer into natural Myanmar chat style with short readable paragraphs.",
  };
}

export async function GET(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const grouped = await listManagedPrompts();
  const prompts = managedSlugs.map((slug) => {
    const rows = grouped.get(toDbSlug(slug)) ?? [];
    const active = rows.find((r) => r.isActive) ?? rows[0] ?? null;
    const fallback = getFallbackPromptMeta(slug);
    return {
      modelSlug: slug,
      active: active
        ? {
            ...active,
            modelSlug: toApiSlug(active.modelSlug),
          }
        : null,
      promptSource: active ? "db_active" : "fallback",
      fallback,
      history: rows.slice(0, 5),
    };
  });
  return NextResponse.json({ prompts });
}

export async function POST(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const { modelSlug, name, content } = parsed.data;
  const dbModelSlug = toDbSlug(modelSlug);
  const currentActive = await db.query.systemPrompts.findFirst({
    where: and(eq(systemPrompts.modelSlug, dbModelSlug), eq(systemPrompts.isActive, true)),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });

  const latest = await db.query.systemPrompts.findFirst({
    where: eq(systemPrompts.modelSlug, dbModelSlug),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });
  const nextVersion = (latest?.version ?? 0) + 1;

  await db
    .update(systemPrompts)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(systemPrompts.modelSlug, dbModelSlug), eq(systemPrompts.isActive, true)));

  const [created] = await db
    .insert(systemPrompts)
    .values({
      modelSlug: dbModelSlug,
      name,
      content,
      version: nextVersion,
      isActive: true,
    })
    .returning({
      id: systemPrompts.id,
      modelSlug: systemPrompts.modelSlug,
      name: systemPrompts.name,
      content: systemPrompts.content,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    });
  return NextResponse.json({
    ok: true,
    prompt: {
      ...created,
      modelSlug: toApiSlug(created.modelSlug),
    },
    replacedPromptId: currentActive?.id ?? null,
  });
}
