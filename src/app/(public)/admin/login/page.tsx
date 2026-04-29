"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/branding/brand-logo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Login failed");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-[84vh] max-w-md items-center px-4">
      <Card title="Admin Control Center" description="Internal access for ChatPilot operations." className="w-full border-amber-300/25">
        <BrandLogo size="md" glow="admin" className="mb-3" />
        <div className="mb-4 rounded-xl border border-amber-300/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
          Restricted area: authorized admin users only.
        </div>
        <form className="space-y-3" onSubmit={onSubmit}>
          <Input placeholder="Admin username" value={username} onChange={(e) => setUsername(e.target.value)} />
          <Input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Button type="submit" className="w-full">{loading ? "Signing in..." : "Sign in as Admin"}</Button>
        </form>
      </Card>
    </main>
  );
}
