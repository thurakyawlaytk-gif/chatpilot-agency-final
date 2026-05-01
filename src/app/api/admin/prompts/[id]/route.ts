import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/api-guards";

const patchSchema = z.object({
  action: z.literal("setActive"),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const target = await db.query.systemPrompts.findFirst({
    where: eq(systemPrompts.id, id),
  });
  if (!target) {
    return NextResponse.json({ error: "Prompt not found." }, { status: 404 });
  }

  await db
    .update(systemPrompts)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(systemPrompts.modelSlug, target.modelSlug), eq(systemPrompts.isActive, true)));

  const [activated] = await db
    .update(systemPrompts)
    .set({ isActive: true, updatedAt: new Date() })
    .where(eq(systemPrompts.id, target.id))
    .returning({
      id: systemPrompts.id,
      modelSlug: systemPrompts.modelSlug,
      name: systemPrompts.name,
      content: systemPrompts.content,
      version: systemPrompts.version,
      isActive: systemPrompts.isActive,
      updatedAt: systemPrompts.updatedAt,
    });

  return NextResponse.json({ ok: true, prompt: activated });
}
