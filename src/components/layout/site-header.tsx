import Link from "next/link";
import { brand } from "@/components/theme/brand";
import { Button } from "@/components/ui/button";
import { PageContainer } from "./page";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200/10 bg-slate-950/65 backdrop-blur">
      <PageContainer>
        <div className="flex items-center justify-between">
          <Link href="/" className="group">
            <p className="text-base font-semibold tracking-wide text-emerald-200 transition group-hover:text-emerald-100">
              {brand.appName}
            </p>
            <p className="text-xs text-slate-400">{brand.company}</p>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link href="/pricing" className="rounded-lg px-3 py-2 text-sm text-slate-200 transition hover:bg-emerald-500/10 hover:text-emerald-200">
              Pricing
            </Link>
            <Link href="/apply" className="rounded-lg px-3 py-2 text-sm text-slate-200 transition hover:bg-emerald-500/10 hover:text-emerald-200">
              Apply
            </Link>
            <Link href="/login">
              <Button className="px-3 py-1.5">Login</Button>
            </Link>
          </nav>
        </div>
      </PageContainer>
    </header>
  );
}
