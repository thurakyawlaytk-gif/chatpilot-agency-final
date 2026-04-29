import { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function UserAppLayout({ children }: { children: ReactNode }) {
  return <AppShell title="User Dashboard" role="user">{children}</AppShell>;
}
