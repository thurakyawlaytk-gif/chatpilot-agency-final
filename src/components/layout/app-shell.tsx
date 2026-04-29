import Link from "next/link";
import { ReactNode } from "react";

type AppShellProps = {
  title: string;
  role: "user" | "admin";
  children: ReactNode;
};

export function AppShell({ title, role, children }: AppShellProps) {
  const userLinks = [
    { href: "/app", label: "Overview" },
    { href: "/app/bizpilot", label: "BizPilot" },
    { href: "/app/founderpilot", label: "FounderPilot" },
    { href: "/app/profile", label: "Profile" },
    { href: "/app/billing", label: "Billing" },
  ];
  const adminLinks = [
    "/admin",
    "/admin/users",
    "/admin/plans",
    "/admin/subscriptions",
    "/admin/ai-models",
    "/admin/prompts",
    "/admin/api-keys",
    "/admin/payments",
    "/admin/conversations",
    "/admin/settings",
  ];
  const links = role === "admin" ? adminLinks.map((href) => ({ href, label: href.replace("/admin/", "").replace("/admin", "overview") })) : userLinks;

  return (
    <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 gap-4 p-4 md:grid-cols-[260px_1fr]">
      <aside className="glass-card p-4">
        <p className="text-xs uppercase tracking-widest text-emerald-300/80">{title}</p>
        <nav className="mt-4 space-y-1">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-emerald-400/10">
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main>{children}</main>
    </div>
  );
}
