import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageContainer } from "./page";
import { BrandLogo } from "@/components/branding/brand-logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200/10 bg-slate-950/65 backdrop-blur">
      <PageContainer>
        <div className="flex items-center justify-between">
          <Link href="/" className="group">
            <BrandLogo size="sm" glow="bizpilot" />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link href="/pricing" className="fast-interaction rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-emerald-500/10 hover:text-emerald-200 active:scale-[0.98]">
              Pricing
            </Link>
            <Link href="/apply" className="fast-interaction rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-emerald-500/10 hover:text-emerald-200 active:scale-[0.98]">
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
