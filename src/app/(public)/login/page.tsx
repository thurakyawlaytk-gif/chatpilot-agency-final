"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/branding/brand-logo";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "Login failed");
      return;
    }
    router.push(data.redirectTo || "/app");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-[84vh] max-w-md items-center px-4">
      <Card title="Welcome back to PilotHub" description="Secure login for BizPilot and FounderPilot." className="w-full">
        <div className="mb-4">
          <BrandLogo size="md" glow="bizpilot" className="mb-2" />
          <p className="mt-1 text-sm text-slate-400">by ChatPilot • Business AI guide for founders and operators</p>
        </div>
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input placeholder="Username" value={username} onChange={(event) => setUsername(event.target.value)} />
          <Input placeholder="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Button type="submit" className="w-full">{loading ? "Signing in..." : "Sign in"}</Button>
        </form>
      </Card>
    </main>
  );
}
