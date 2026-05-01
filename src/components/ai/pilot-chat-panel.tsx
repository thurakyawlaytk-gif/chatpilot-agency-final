"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

type ChatItem = { role: "user" | "assistant"; content: string };

type Props = {
  modelSlug: "bizpilot" | "founderpilot";
  endpoint: "/api/ai/bizpilot" | "/api/ai/founderpilot";
  assistantName: "BizPilot" | "FounderPilot";
  placeholder: string;
  submitLabel: string;
  loadingLabel: string;
  quickPrompts?: string[];
};

type ConversationItem = {
  id: string;
  title: string;
  modelSlug: "bizpilot" | "founderpilot";
  createdAt: string;
  updatedAt: string;
};

export function PilotChatPanel({
  modelSlug,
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
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canSend = !!message.trim() && !loading;
  const introText = useMemo(
    () =>
      assistantName === "BizPilot"
        ? "မင်္ဂလာပါဗျာ။ လက်တွေ့လုပ်နိုင်မယ့်နည်းနဲ့ ဖြည်းဖြည်းချင်း ကူညီပေးမယ်။"
        : "မင်္ဂလာပါ။ Strategy မျက်နှာတစ်ခုကနေ အရေးကြီးတာကို တည်တည်ငြိမ်ငြိမ် ကြည့်ကြမယ်။",
    [assistantName],
  );

  async function loadConversations() {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/ai/conversations?modelSlug=${modelSlug}`);
      const data = (await res.json()) as { conversations?: ConversationItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || "Conversation list failed.");
      const rows = data.conversations || [];
      setConversations(rows);
      if (rows.length > 0 && !activeConversationId) {
        await loadConversation(rows[0].id);
      } else if (rows.length === 0) {
        setItems([]);
        setActiveConversationId(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Conversation list failed.";
      setError(msg);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function loadConversation(conversationId: string) {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/ai/conversations/${conversationId}`);
      const data = (await res.json()) as {
        error?: string;
        conversation?: ConversationItem;
        messages?: Array<{ role: "user" | "assistant"; content: string }>;
      };
      if (!res.ok || !data.conversation) throw new Error(data.error || "Conversation load failed.");
      setActiveConversationId(data.conversation.id);
      setItems((data.messages || []).map((m) => ({ role: m.role, content: m.content })));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Conversation load failed.";
      setError(msg);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function startNewChat() {
    setError(null);
    setItems([]);
    setMessage("");
    setActiveConversationId(null);
  }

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
        body: JSON.stringify({ message: text, conversationId: activeConversationId || conversationId }),
      });
      const data = (await res.json()) as { answer?: string; conversationId?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Request failed.");
      }
      if (data.conversationId) {
        setConversationId(data.conversationId);
        setActiveConversationId(data.conversationId);
      }
      pushAssistantMessage(data.answer || "");
      await loadConversations();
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

  useEffect(() => {
    setActiveConversationId(null);
    setConversationId(undefined);
    setItems([]);
    void loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelSlug]);

  return (
    <div className="mt-3 grid gap-3 md:grid-cols-[260px_1fr]">
      <aside className="rounded-2xl border border-slate-200/10 bg-slate-950/35 p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-slate-400">Chat History</p>
          <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={startNewChat}>
            New Chat
          </Button>
        </div>
        <div className="mb-2 md:hidden">
          <select
            value={activeConversationId || ""}
            onChange={(e) => {
              const id = e.target.value;
              if (!id) return;
              void loadConversation(id);
            }}
            className="w-full rounded-lg border border-slate-200/10 bg-slate-950/50 px-2 py-1.5 text-sm text-slate-100"
          >
            <option value="">Select conversation</option>
            {conversations.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div className="hidden max-h-[56vh] space-y-1 overflow-y-auto md:block">
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void loadConversation(c.id)}
              className={`w-full rounded-lg px-2 py-2 text-left text-sm fast-interaction ${
                activeConversationId === c.id
                  ? "bg-emerald-400/15 text-emerald-100"
                  : "text-slate-200 hover:bg-slate-800/70"
              }`}
            >
              <p className="truncate">{c.title || "New chat"}</p>
            </button>
          ))}
          {conversations.length === 0 ? (
            <p className="text-sm text-slate-400">No conversations yet.</p>
          ) : null}
        </div>
      </aside>

      <div className="overflow-hidden rounded-2xl border border-slate-200/10 bg-slate-950/35">
        <div className="flex items-center justify-between border-b border-slate-200/10 px-3 py-2">
          <p className="text-sm text-slate-200">{assistantName} Chat</p>
          <Button type="button" variant="ghost" className="px-2 py-1 text-xs md:hidden" onClick={startNewChat}>
            New Chat
          </Button>
        </div>

        <div ref={scrollRef} className="max-h-[50vh] space-y-3 overflow-y-auto p-3 sm:p-4">
        {loadingHistory ? (
          <div className="rounded-xl border border-slate-200/10 bg-slate-900/50 p-3 text-sm text-slate-300">
            Loading conversation...
          </div>
        ) : null}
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

        {quickPrompts.length > 0 && items.length === 0 ? (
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
    </div>
  );
}
