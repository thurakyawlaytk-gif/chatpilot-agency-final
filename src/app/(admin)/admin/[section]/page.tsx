import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { PromptsEditorPanel } from "./prompts-editor-panel";

type Props = {
  params: Promise<{ section: string }>;
};

export default async function AdminSectionPage({ params }: Props) {
  const { section } = await params;

  if (section === "prompts") {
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
      .where(inArray(systemPrompts.modelSlug, ["bizpilot", "founderpilot", "gemini_polish"]))
      .orderBy(systemPrompts.modelSlug, desc(systemPrompts.version));

    const activeBySlug = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (row.isActive && !activeBySlug.has(row.modelSlug)) {
        activeBySlug.set(row.modelSlug, row);
      }
    }

    const cards = [
      { modelSlug: "bizpilot" as const, label: "BizPilot System Prompt" },
      { modelSlug: "founderpilot" as const, label: "FounderPilot System Prompt" },
      { modelSlug: "gemini-polish" as const, label: "Gemini Polish Prompt (Placeholder)" },
    ].map((item) => ({
      ...item,
      active:
        activeBySlug.get(item.modelSlug === "gemini-polish" ? "gemini_polish" : item.modelSlug) ??
        null,
      promptSource: activeBySlug.get(
        item.modelSlug === "gemini-polish" ? "gemini_polish" : item.modelSlug,
      )
        ? ("db_active" as const)
        : ("fallback" as const),
    }));

    return (
      <div className="space-y-4">
        <SectionHeader
          eyebrow="Admin Module"
          title="Prompt Management"
          description="Manually edit active prompts that drive future AI responses."
        />
        <Card
          title="Manual Prompt Editor"
          description="Admin-only prompt editing for BizPilot and FounderPilot. Gemini polish prompt is prepared as placeholder."
        >
          <PromptsEditorPanel initialCards={cards} />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin Module" title={section.replace("-", " ")} description="Placeholder management module with premium control-center layout." />
      <Card title={`Admin: ${section}`} description="Module workspace">
        <p className="text-sm text-slate-300">
          Build full CRUD, audit logging, and workflow controls for this admin section.
        </p>
      </Card>
      <EmptyState title="No records yet" message="Connect real data source to populate this module." />
    </div>
  );
}
