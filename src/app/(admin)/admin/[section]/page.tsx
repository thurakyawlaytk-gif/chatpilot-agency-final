import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";

type Props = {
  params: Promise<{ section: string }>;
};

export default async function AdminSectionPage({ params }: Props) {
  const { section } = await params;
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
