import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md items-center px-4">
      <Card title="Login to PilotHub" description="Username and password authentication placeholder." className="w-full">
        <form className="space-y-3">
          <input className="w-full rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Username" />
          <input className="w-full rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Password" type="password" />
          <Button type="submit" className="w-full">Sign in</Button>
        </form>
      </Card>
    </main>
  );
}
