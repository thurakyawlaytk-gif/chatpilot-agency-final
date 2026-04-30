"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

type ChatItem = { role: "user" | "assistant"; content: string };

type Props = {
  endpoint: "/api/ai/bizpilot" | "/api/ai/founderpilot";
  placeholder: string;
  submitLabel: string;
  loadingLabel: string;
};

export function PilotChatPanel({ endpoint, placeholder, submitLabel, loadingLabel }: Props) {
  const [message, setMessage] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ChatItem[]>([]);

  async function onAsk() {
    const text = message.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    setItems((prev) => [...prev, { role: "user", content: text }]);
    setMessage("");

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversationId }),
      });
      const data = (await res.json()) as { answer?: string; conversationId?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      if (data.conversationId) setConversationId(data.conversationId);
      setItems((prev) => [...prev, { role: "assistant", content: data.answer || "" }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Request failed.";
      setError(msg);
      setItems((prev) => [...prev, { role: "assistant", content: "တောင်းဆိုမှု မအောင်မြင်ပါ။ နောက်တစ်ကြိမ် ထပ်ကြိုးစားပါ။" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="mt-3"
        placeholder={placeholder}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" onClick={onAsk} disabled={loading || !message.trim()}>
          {loading ? loadingLabel : submitLabel}
        </Button>
      </div>
      {error ? (
        <div className="mt-3 rounded-xl border border-rose-300/20 bg-rose-500/10 p-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}
      <div className="mt-3 space-y-2 rounded-xl border border-slate-200/10 bg-slate-900/40 p-3 text-sm text-slate-200">
        {items.length === 0 ? (
          <p className="text-slate-300">Conversation will appear here.</p>
        ) : (
          items.map((item, idx) => (
            <div key={`${item.role}-${idx}`} className={item.role === "user" ? "text-emerald-200" : "text-amber-100"}>
              <p className="mb-1 text-xs uppercase tracking-wide opacity-70">{item.role}</p>
              <p className="whitespace-pre-wrap">{item.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
