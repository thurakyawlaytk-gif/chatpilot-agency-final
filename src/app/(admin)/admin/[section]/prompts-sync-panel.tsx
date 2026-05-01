"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type PromptRow = {
  id: string;
  modelSlug: string;
  name: string;
  version: number;
  isActive: boolean;
  updatedAt: string | Date;
};

type Props = {
  initialRows: PromptRow[];
};

function formatDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export function PromptsSyncPanel({ initialRows }: Props) {
  const [rows, setRows] = useState<PromptRow[]>(initialRows);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSync() {
    if (loading) return;
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/prompts/sync", { method: "POST" });
      const data = (await res.json()) as { error?: string; active?: PromptRow[] };
      if (!res.ok) throw new Error(data.error || "Prompt sync failed.");
      setRows(data.active || []);
      setMessage("Active prompts were re-synced successfully.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Prompt sync failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-300">
          Sync BizPilot and FounderPilot active prompts from current code definitions.
        </p>
        <Button type="button" onClick={onSync} disabled={loading}>
          {loading ? "Syncing..." : "Re-sync active prompts now"}
        </Button>
      </div>

      {message ? (
        <div className="rounded-lg border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-100">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-lg border border-rose-300/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-slate-200/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/60 text-slate-300">
            <tr>
              <th className="px-3 py-2">modelSlug</th>
              <th className="px-3 py-2">prompt name</th>
              <th className="px-3 py-2">version</th>
              <th className="px-3 py-2">isActive</th>
              <th className="px-3 py-2">updatedAt</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-slate-400" colSpan={5}>
                  No active prompt rows found yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-slate-200/10 text-slate-200">
                  <td className="px-3 py-2">{row.modelSlug}</td>
                  <td className="px-3 py-2">{row.name}</td>
                  <td className="px-3 py-2">{row.version}</td>
                  <td className="px-3 py-2">{row.isActive ? "true" : "false"}</td>
                  <td className="px-3 py-2">{formatDate(row.updatedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
