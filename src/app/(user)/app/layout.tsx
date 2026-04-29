import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function UserAppLayout({ children }: { children: ReactNode }) {
  const session = await getCurrentSession();
  if (!session || session.role !== "user") {
    redirect("/login");
  }
  if (session.status !== "active") {
    redirect("/login?error=subscription");
  }
  return <AppShell title="User Dashboard" role="user" accent={session.plan}>{children}</AppShell>;
}
