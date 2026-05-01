"use client";

import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

type ChatItem = { role: "user" | "assistant"; content: string };

type Props = {
  endpoint: "/api/ai/bizpilot" | "/api/ai/founderpilot";
  assistantName: "BizPilot" | "FounderPilot";
  placeholder: string;
  submitLabel: string;
  loadingLabel: string;
  quickPrompts?: string[];
};

export function PilotChatPanel({
  endpoint,
  assistantName,
  placeholder,
  submitLabel,
  loadingLabel,
  quickPrompts = [],
}: Props) {
  const [message, setMessage] = useState("");
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ChatItem[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canSend = !!message.trim() && !loading;
  const introText = useMemo(
    () =>
      assistantName === "BizPilot"
        ? "မင်္ဂလာပါဗျာ။ လက်တွေ့လုပ်နိုင်မယ့်နည်းနဲ့ ဖြည်းဖြည်းချင်း ကူညီပေးမယ်။"
        : "မင်္ဂလာပါ။ Strategy မျက်နှာတစ်ခုကနေ အရေးကြီးတာကို တည်တည်ငြိမ်ငြိမ် ကြည့်ကြမယ်။",
    [assistantName],
  );

  function pushAssistantMessage(content: string) {
    setItems((prev) => [...prev, { role: "assistant", content }]);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    });
  }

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
      pushAssistantMessage(data.answer || "");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Request failed.";
      setError(msg);
      pushAssistantMessage("တောင်းဆိုမှု မအောင်မြင်ပါ။ နောက်တစ်ကြိမ် ထပ်ကြိုးစားပါ။");
    } finally {
      setLoading(false);
    }
  }

  function onPickPrompt(text: string) {
    if (loading) return;
    setMessage(text);
  }

  function onEnterToSend(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) void onAsk();
    }
  }

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200/10 bg-slate-950/35">
      <div ref={scrollRef} className="max-h-[56vh] space-y-3 overflow-y-auto p-3 sm:p-4">
        {items.length === 0 ? (
          <div className="rounded-xl border border-slate-200/10 bg-slate-900/50 p-3 text-sm text-slate-200">
            <p className="text-xs uppercase tracking-wide text-slate-400">{assistantName}</p>
            <p className="mt-1 whitespace-pre-wrap">{introText}</p>
          </div>
        ) : (
          items.map((item, idx) => (
            <div
              key={`${item.role}-${idx}`}
              className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                  item.role === "user"
                    ? "bg-emerald-400/20 text-emerald-100"
                    : "border border-slate-200/10 bg-slate-900/60 text-slate-100"
                }`}
              >
                {item.content}
              </div>
            </div>
          ))
        )}
        {loading ? (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-200/10 bg-slate-900/60 px-3 py-2 text-sm text-slate-300">
              {loadingLabel}
            </div>
          </div>
        ) : null}
      </div>

      {quickPrompts.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto border-t border-slate-200/10 px-3 py-2 premium-scroll">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onPickPrompt(prompt)}
              className="fast-interaction shrink-0 rounded-full border border-slate-200/15 bg-slate-900/55 px-3 py-1.5 text-xs text-slate-200 hover:bg-emerald-400/10 active:scale-[0.98]"
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      <div className="sticky bottom-0 border-t border-slate-200/10 bg-slate-950/85 p-3 backdrop-blur">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={onEnterToSend}
          className="min-h-[84px]"
          placeholder={placeholder}
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-xs text-slate-400">Enter to send, Shift+Enter for newline</p>
          <Button type="button" onClick={onAsk} disabled={!canSend}>
            {loading ? loadingLabel : submitLabel}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="border-t border-rose-300/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
          {error}
        </div>
      ) : null}
    </div>
  );
}
