import "server-only";
import { getServerEnv } from "@/lib/env.server";
import { getDefaultPrompt } from "./prompts";
import {
  createConversationMessage,
  getActiveSystemPrompt,
  getBusinessProfileByUserId,
  getOrCreateConversation,
  listRecentConversationMessages,
  type AiModelSlug,
} from "@/db/repositories/ai";

type RunAiInput = {
  userId: string;
  model: AiModelSlug;
  message: string;
  /** Raw from client; normalized to a UUID string or omitted before DB queries. */
  conversationId?: string | number;
  route: string;
};

type AiErrorCode =
  | "MISSING_OPENAI_KEY"
  | "MISSING_GEMINI_KEY"
  | "OPENAI_REQUEST_FAILED"
  | "DB_CONVERSATION_SAVE_FAILED"
  | "DB_CONTEXT_LOAD_FAILED"
  | "INVALID_AI_RESPONSE_FORMAT";

export class PilotAiError extends Error {
  code: AiErrorCode;
  status: number;
  constructor(code: AiErrorCode, message: string, status = 500) {
    super(message);
    this.name = "PilotAiError";
    this.code = code;
    this.status = status;
  }
}

export function logAiStageError(route: string, stage: string, error: unknown) {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error("[AI_STAGE_ERROR]", {
    stage,
    route,
    errorName: err.name,
    errorMessage: err.message,
  });
}

/** Only pass through values that are valid PostgreSQL uuid syntax for Drizzle queries. */
export function normalizeConversationIdForDb(raw: string | number | undefined): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  const s = typeof raw === "number" ? String(raw) : String(raw).trim();
  if (!s) return undefined;
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRe.test(s)) return s;
  return undefined;
}

function isMissingOrPlaceholder(key: string | undefined | null) {
  const v = (key ?? "").trim();
  if (!v) return true;
  const lower = v.toLowerCase();
  return (
    lower.includes("your_") ||
    lower.includes("your-") ||
    lower.includes("replace") ||
    lower.includes("placeholder")
  );
}

function buildProfileContext(profile: Awaited<ReturnType<typeof getBusinessProfileByUserId>>) {
  if (!profile) return "Business profile: not provided yet.";
  return [
    `Business type: ${profile.businessType ?? "-"}`,
    `Business stage: ${profile.businessStage ?? "-"}`,
    `Monthly revenue: ${profile.monthlyRevenue ?? "-"}`,
    `Employee count: ${profile.employeeCount ?? "-"}`,
    `Main problem: ${profile.mainProblem ?? "-"}`,
    `90-day goal: ${profile.goal90Days ?? "-"}`,
  ].join("\n");
}

async function callOpenAI(route: string, systemPrompt: string, userPrompt: string) {
  const { OPENAI_API_KEY, OPENAI_MODEL } = getServerEnv();
  if (isMissingOrPlaceholder(OPENAI_API_KEY)) {
    throw new PilotAiError("MISSING_OPENAI_KEY", "AI API key is not configured yet.", 503);
  }

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL?.trim() || "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
  } catch (error) {
    logAiStageError(route, "openai_reasoning", error);
    throw new PilotAiError(
      "OPENAI_REQUEST_FAILED",
      "OpenAI request failed. Please try again.",
      502,
    );
  }

  if (!res.ok) {
    logAiStageError(route, "openai_reasoning_http", new Error(`HTTP ${res.status}`));
    throw new PilotAiError(
      "OPENAI_REQUEST_FAILED",
      "OpenAI request failed. Please try again.",
      502,
    );
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch (error) {
    logAiStageError(route, "openai_reasoning_json", error);
    throw new PilotAiError(
      "OPENAI_REQUEST_FAILED",
      "OpenAI request failed. Please try again.",
      502,
    );
  }

  const choices = (data as { choices?: Array<{ message?: { content?: string } }> })?.choices;
  const content = choices?.[0]?.message?.content?.trim();
  if (!content) {
    logAiStageError(route, "openai_reasoning_format", new Error("Empty or missing choices[0].message.content"));
    throw new PilotAiError(
      "INVALID_AI_RESPONSE_FORMAT",
      "OpenAI request failed. Please try again.",
      502,
    );
  }
  return content;
}

function extractGeminiText(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const candidates = root.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const first = candidates[0];
  if (!first || typeof first !== "object") return null;
  const cand = first as Record<string, unknown>;
  const content = cand.content;
  if (!content || typeof content !== "object") return null;
  const parts = (content as Record<string, unknown>).parts;
  if (!Array.isArray(parts)) return null;
  const chunks: string[] = [];
  for (const part of parts) {
    if (part && typeof part === "object" && "text" in part) {
      const t = (part as { text?: string }).text;
      if (typeof t === "string" && t.trim()) chunks.push(t.trim());
    }
  }
  const joined = chunks.join("\n").trim();
  return joined || null;
}

/** Never throws; returns null to signal “use OpenAI answer”. */
async function polishWithGemini(route: string, rawText: string): Promise<string | null> {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getServerEnv();
  if (isMissingOrPlaceholder(GEMINI_API_KEY)) {
    return null;
  }

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL?.trim() || "gemini-1.5-flash"}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Rewrite and polish this business answer in clear natural Myanmar language.
Keep structure and meaning. Avoid excessive English. No marketing fluff.

Text:
${rawText}`,
                },
              ],
            },
          ],
        }),
      },
    );
  } catch (error) {
    logAiStageError(route, "gemini_polish", error);
    console.error("Gemini polish failed, falling back to OpenAI answer");
    return null;
  }

  if (!res.ok) {
    logAiStageError(route, "gemini_polish_http", new Error(`HTTP ${res.status}`));
    console.error("Gemini polish failed, falling back to OpenAI answer");
    return null;
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch (error) {
    logAiStageError(route, "gemini_polish_json", error);
    console.error("Gemini polish failed, falling back to OpenAI answer");
    return null;
  }

  const content = extractGeminiText(data);
  if (!content) {
    console.error("Gemini polish failed, falling back to OpenAI answer");
    return null;
  }
  return content;
}

export async function runPilotAi(input: RunAiInput) {
  const route = input.route;
  const normalizedConversationId = normalizeConversationIdForDb(input.conversationId);

  let conversationId: string;

  try {
    const conversation = await getOrCreateConversation({
      userId: input.userId,
      modelSlug: input.model,
      conversationId: normalizedConversationId,
      title: input.message.slice(0, 120),
    });
    conversationId = conversation.id;
  } catch (error) {
    logAiStageError(route, "conversation_creation", error);
    throw new PilotAiError(
      "DB_CONVERSATION_SAVE_FAILED",
      "Database conversation save failed.",
      500,
    );
  }

  try {
    await createConversationMessage({
      conversationId,
      role: "user",
      content: input.message,
    });
  } catch (error) {
    logAiStageError(route, "user_message_save", error);
    throw new PilotAiError(
      "DB_CONVERSATION_SAVE_FAILED",
      "Database conversation save failed.",
      500,
    );
  }

  let profile: Awaited<ReturnType<typeof getBusinessProfileByUserId>>;
  let recentMessages: Awaited<ReturnType<typeof listRecentConversationMessages>>;
  let promptFromDb: string | null;
  try {
    [profile, recentMessages, promptFromDb] = await Promise.all([
      getBusinessProfileByUserId(input.userId),
      listRecentConversationMessages(conversationId, 10),
      getActiveSystemPrompt(input.model),
    ]);
  } catch (error) {
    logAiStageError(route, "load_context", error);
    throw new PilotAiError(
      "DB_CONTEXT_LOAD_FAILED",
      "Database error while loading conversation.",
      500,
    );
  }

  const systemPrompt = promptFromDb ?? getDefaultPrompt(input.model);
  const transcript = recentMessages
    .map((m) => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
    .join("\n");
  const userPrompt = [
    `Model: ${input.model}`,
    `Business profile:\n${buildProfileContext(profile)}`,
    `Recent conversation:\n${transcript || "No previous messages."}`,
    `Current question:\n${input.message}`,
    "Return a practical structured answer.",
  ].join("\n\n");

  const analysis = await callOpenAI(route, systemPrompt, userPrompt);

  let finalAnswer = analysis;
  try {
    const polished = await polishWithGemini(route, analysis);
    if (polished) finalAnswer = polished;
  } catch (error) {
    logAiStageError(route, "gemini_polish", error);
    console.error("Gemini polish failed, falling back to OpenAI answer");
  }

  try {
    await createConversationMessage({
      conversationId,
      role: "assistant",
      content: finalAnswer,
    });
  } catch (error) {
    logAiStageError(route, "assistant_message_save", error);
  }

  return {
    answer: finalAnswer,
    conversationId,
    model: input.model,
  };
}

export function pilotAiErrorToHttp(error: unknown): { status: number; body: Record<string, string> } | null {
  if (!(error instanceof PilotAiError)) return null;
  switch (error.code) {
    case "DB_CONVERSATION_SAVE_FAILED":
      return { status: 500, body: { error: "Database conversation save failed." } };
    case "DB_CONTEXT_LOAD_FAILED":
      return { status: 500, body: { error: error.message } };
    case "OPENAI_REQUEST_FAILED":
    case "INVALID_AI_RESPONSE_FORMAT":
      return { status: 502, body: { error: "OpenAI request failed. Please try again." } };
    case "MISSING_OPENAI_KEY":
    case "MISSING_GEMINI_KEY":
      return { status: error.status, body: { error: error.message } };
    default:
      return { status: error.status, body: { error: error.message } };
  }
}
