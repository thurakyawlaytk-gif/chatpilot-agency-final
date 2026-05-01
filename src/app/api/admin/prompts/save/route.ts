import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/api-guards";

const saveSchema = z.object({
  modelSlug: z.enum(["bizpilot", "founderpilot", "gemini-polish"]),
  name: z.string().min(2).max(120),
  content: z.string().min(10),
});

function toDbSlug(slug: "bizpilot" | "founderpilot" | "gemini-polish") {
  return slug === "gemini-polish" ? "gemini_polish" : slug;
}

export async function POST(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const parsed = saveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const dbModelSlug = toDbSlug(parsed.data.modelSlug);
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
      name: parsed.data.name,
      content: parsed.data.content,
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
