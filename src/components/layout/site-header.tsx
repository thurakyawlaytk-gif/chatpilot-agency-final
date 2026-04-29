import Link from "next/link";
import { brand } from "@/components/theme/brand";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-emerald-200/10 bg-slate-950/60 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold tracking-wide text-emerald-300">
          {brand.appName}
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/pricing" className="px-3 py-2 text-sm text-slate-200 hover:text-emerald-300">
            Pricing
          </Link>
          <Link href="/apply" className="px-3 py-2 text-sm text-slate-200 hover:text-emerald-300">
            Apply
          </Link>
          <Link href="/login">
            <Button className="px-3 py-1.5">Login</Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
