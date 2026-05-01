"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/branding/brand-logo";

type AppShellProps = {
  title: string;
  role: "user" | "admin";
  accent?: "bizpilot" | "founderpilot" | "admin";
  children: ReactNode;
};

export function AppShell({ title, role, accent = "bizpilot", children }: AppShellProps) {
  const pathname = usePathname();
  const userChatHref = accent === "founderpilot" ? "/app/founderpilot" : "/app/bizpilot";
  const userLinks = [
    { href: "/app", label: "Home" },
    { href: userChatHref, label: "Chat" },
    { href: "/app/profile", label: "Profile" },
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
  const links =
    role === "admin"
      ? adminLinks.map((href) => ({ href, label: href.replace("/admin/", "").replace("/admin", "overview") }))
      : userLinks;

  return (
    <div className="mx-auto min-h-screen max-w-[1400px] p-3 md:p-4">
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <aside className="glass-card h-fit p-4 md:sticky md:top-4">
          <BrandLogo
            size="sm"
            glow={role === "admin" ? "admin" : accent}
            className="mb-3"
          />
          <p className="text-xs uppercase tracking-[0.18em] text-emerald-300/80">{title}</p>
          <p className="mt-1 text-sm text-slate-400">{role === "admin" ? "Control center" : "Mobile-first workspace"}</p>
          <nav className="mt-4 space-y-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`fast-interaction block rounded-lg px-3 py-2 text-sm capitalize active:scale-[0.98] ${
                    active
                      ? "bg-emerald-400/15 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(127,242,204,0.2)]"
                      : "text-slate-200 hover:bg-emerald-400/10"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 rounded-xl border border-emerald-200/15 bg-slate-900/40 p-3">
            <Badge tone={role === "admin" ? "gold" : "jade"}>
              {role === "admin" ? "Admin session" : "Secure user session"}
            </Badge>
            <p className="mt-2 text-xs text-slate-400">
              {role === "admin" ? "Manage users, prompts, and platform settings." : "Your plan controls AI model access."}
            </p>
          </div>
        </aside>
        <main className="space-y-4">
          <header className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" glow={role === "admin" ? "admin" : accent} showWordmark={false} />
              <div>
                <p className="text-sm text-slate-300">PilotHub</p>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-xs text-slate-500">by ChatPilot</p>
              </div>
            </div>
            <form action={role === "admin" ? "/api/admin/logout" : "/api/auth/logout"} method="post">
              <Button type="submit" variant="ghost">Sign out</Button>
            </form>
          </header>
          <div>{children}</div>
        </main>
      </div>
      <div className="glass-card fixed bottom-3 left-3 right-3 z-20 p-2 md:hidden">
        <nav className="premium-scroll flex gap-2 overflow-x-auto">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm capitalize ${
                pathname === link.href ? "bg-emerald-400/15 text-emerald-200" : "text-slate-200"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
