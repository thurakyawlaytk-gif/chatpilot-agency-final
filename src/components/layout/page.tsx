import { ReactNode } from "react";

export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">{children}</div>;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <p className="text-xs uppercase tracking-[0.18em] text-emerald-300/80">{eyebrow}</p> : null}
        <h1 className="heading-lg mt-1">{title}</h1>
        {description ? <p className="mt-1 text-sm text-slate-300">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
