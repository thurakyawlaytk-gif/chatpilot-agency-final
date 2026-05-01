import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/api-guards";

const managedSlugs = ["bizpilot", "founderpilot", "gemini_polish"] as const;
type ManagedSlug = (typeof managedSlugs)[number];

const saveSchema = z.object({
  modelSlug: z.enum(managedSlugs),
  name: z.string().min(2).max(120),
  content: z.string().min(10),
});

async function listManagedPrompts() {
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
    .where(inArray(systemPrompts.modelSlug, [...managedSlugs]))
    .orderBy(systemPrompts.modelSlug, desc(systemPrompts.version), desc(systemPrompts.updatedAt));

  const grouped = new Map<string, (typeof rows)[number][]>();
  for (const row of rows) {
    const list = grouped.get(row.modelSlug) ?? [];
    list.push(row);
    grouped.set(row.modelSlug, list);
  }
  return grouped;
}

export async function GET(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const grouped = await listManagedPrompts();
  const prompts = managedSlugs.map((slug) => {
    const rows = grouped.get(slug) ?? [];
    const active = rows.find((r) => r.isActive) ?? rows[0] ?? null;
    return {
      modelSlug: slug,
      active,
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
  const currentActive = await db.query.systemPrompts.findFirst({
    where: and(eq(systemPrompts.modelSlug, modelSlug), eq(systemPrompts.isActive, true)),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });

  if (currentActive) {
    const [updated] = await db
      .update(systemPrompts)
      .set({
        name,
        content,
        version: currentActive.version + 1,
        updatedAt: new Date(),
      })
      .where(eq(systemPrompts.id, currentActive.id))
      .returning({
        id: systemPrompts.id,
        modelSlug: systemPrompts.modelSlug,
        name: systemPrompts.name,
        content: systemPrompts.content,
        version: systemPrompts.version,
        isActive: systemPrompts.isActive,
        updatedAt: systemPrompts.updatedAt,
      });
    return NextResponse.json({ ok: true, prompt: updated });
  }

  const latest = await db.query.systemPrompts.findFirst({
    where: eq(systemPrompts.modelSlug, modelSlug),
    orderBy: [desc(systemPrompts.version), desc(systemPrompts.updatedAt)],
  });
  const nextVersion = (latest?.version ?? 0) + 1;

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
      content: systemPrompts.content,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    });
  return NextResponse.json({ ok: true, prompt: created });
}
