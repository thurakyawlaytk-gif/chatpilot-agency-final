import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { systemPrompts } from "@/db/schema";
import { PromptsSyncPanel } from "./prompts-sync-panel";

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
        version: systemPrompts.version,
        isActive: systemPrompts.isActive,
        updatedAt: systemPrompts.updatedAt,
      })
      .from(systemPrompts)
      .where(
        inArray(systemPrompts.modelSlug, ["bizpilot", "founderpilot"]),
      )
      .orderBy(systemPrompts.modelSlug, desc(systemPrompts.version));

    const activeRows = rows.filter((row) => row.isActive);
    return (
      <div className="space-y-4">
        <SectionHeader
          eyebrow="Admin Module"
          title="Prompt Management"
          description="Sync active model prompts from latest code definitions."
        />
        <Card
          title="Active Prompt Sync"
          description="Admin-only action. This only updates system_prompts rows."
        >
          <PromptsSyncPanel initialRows={activeRows} />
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
