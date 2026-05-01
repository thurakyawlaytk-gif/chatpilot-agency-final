"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

type PromptRow = {
  id: string;
  modelSlug: string;
  name: string;
  content: string;
  version: number;
  isActive: boolean;
  updatedAt: string | Date;
};

type PromptCard = {
  modelSlug: "bizpilot" | "founderpilot" | "gemini-polish";
  label: string;
  active: PromptRow | null;
  promptSource?: "db_active" | "fallback";
};

type Props = {
  initialCards: PromptCard[];
};

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "-";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
}

const defaultNames: Record<PromptCard["modelSlug"], string> = {
  bizpilot: "BizPilot System Prompt",
  founderpilot: "FounderPilot System Prompt",
  "gemini-polish": "Gemini Polish Prompt",
};

export function PromptsEditorPanel({ initialCards }: Props) {
  const [cards, setCards] = useState(initialCards);
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [drafts, setDrafts] = useState(() => {
    const result: Record<string, { name: string; content: string }> = {};
    for (const card of initialCards) {
      result[card.modelSlug] = {
        name: card.active?.name || defaultNames[card.modelSlug],
        content: card.active?.content || "",
      };
    }
    return result;
  });

  const cardMap = useMemo(() => {
    const out: Record<string, PromptCard> = {};
    for (const c of cards) out[c.modelSlug] = c;
    return out;
  }, [cards]);

  function setDraft(modelSlug: string, key: "name" | "content", value: string) {
    setDrafts((prev) => ({ ...prev, [modelSlug]: { ...prev[modelSlug], [key]: value } }));
  }

  async function refreshCards() {
    const res = await fetch("/api/admin/prompts", { method: "GET" });
    const data = (await res.json()) as {
      prompts?: Array<{
        modelSlug: PromptCard["modelSlug"];
        active: PromptRow | null;
        promptSource: "db_active" | "fallback";
      }>;
    };
    if (!res.ok || !data.prompts) return;
    setCards((prev) =>
      prev.map((card) => {
        const updated = data.prompts?.find((p) => p.modelSlug === card.modelSlug);
        return updated
          ? { ...card, active: updated.active, promptSource: updated.promptSource }
          : card;
      }),
    );
  }

  async function onSave(modelSlug: PromptCard["modelSlug"]) {
    if (loadingSlug) return;
    const draft = drafts[modelSlug];
    setLoadingSlug(modelSlug);
    setErrors((prev) => ({ ...prev, [modelSlug]: "" }));
    setMessages((prev) => ({ ...prev, [modelSlug]: "" }));

    try {
      const res = await fetch("/api/admin/prompts/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelSlug,
          name: draft.name,
          content: draft.content,
        }),
      });
      const data = (await res.json()) as { error?: string; prompt?: PromptRow };
      if (!res.ok || !data.prompt) throw new Error(data.error || "Save failed.");
      await refreshCards();
      setMessages((prev) => ({ ...prev, [modelSlug]: "Saved successfully." }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Save failed.";
      setErrors((prev) => ({ ...prev, [modelSlug]: msg }));
    } finally {
      setLoadingSlug(null);
    }
  }

  async function onSetActive(modelSlug: PromptCard["modelSlug"]) {
    const row = cardMap[modelSlug]?.active;
    if (!row || loadingSlug) return;
    setLoadingSlug(modelSlug);
    setErrors((prev) => ({ ...prev, [modelSlug]: "" }));
    setMessages((prev) => ({ ...prev, [modelSlug]: "" }));
    try {
      const res = await fetch(`/api/admin/prompts/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setActive" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Set active failed.");
      await refreshCards();
      setMessages((prev) => ({ ...prev, [modelSlug]: "Marked as active." }));
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Set active failed.";
      setErrors((prev) => ({ ...prev, [modelSlug]: msg }));
    } finally {
      setLoadingSlug(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">
        Prompt changes affect future AI responses. Start a new chat to test the new tone.
      </div>

      {cards.map((card) => {
        const active = cardMap[card.modelSlug]?.active;
        const busy = loadingSlug === card.modelSlug;
        return (
          <div key={card.modelSlug} className="rounded-xl border border-slate-200/10 bg-slate-900/40 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">{card.label}</p>
                <p className="text-xs text-slate-400">modelSlug: {card.modelSlug}</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => onSetActive(card.modelSlug)} disabled={busy || !active}>
                  Set Active
                </Button>
                <Button type="button" onClick={() => onSave(card.modelSlug)} disabled={busy}>
                  {busy ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>

            <div className="mb-2 grid gap-2 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-5">
              <p>prompt name: {active?.name || "-"}</p>
              <p>version: {active?.version ?? "-"}</p>
              <p>isActive: {active?.isActive ? "true" : "false"}</p>
              <p>source: {card.promptSource || (active ? "db_active" : "fallback")}</p>
              <p className="sm:col-span-2">last updated: {formatDate(active?.updatedAt)}</p>
            </div>

            <input
              value={drafts[card.modelSlug]?.name || ""}
              onChange={(e) => setDraft(card.modelSlug, "name", e.target.value)}
              className="mb-2 w-full rounded-lg border border-slate-200/10 bg-slate-950/50 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-300/40"
              placeholder="Prompt name"
            />
            <textarea
              value={drafts[card.modelSlug]?.content || ""}
              onChange={(e) => setDraft(card.modelSlug, "content", e.target.value)}
              className="min-h-[320px] w-full rounded-lg border border-slate-200/10 bg-slate-950/50 px-3 py-2 text-sm leading-relaxed text-slate-100 outline-none focus:border-emerald-300/40"
              placeholder="Edit prompt content..."
            />

            {messages[card.modelSlug] ? (
              <p className="mt-2 text-sm text-emerald-200">{messages[card.modelSlug]}</p>
            ) : null}
            {errors[card.modelSlug] ? (
              <p className="mt-2 text-sm text-rose-200">{errors[card.modelSlug]}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
