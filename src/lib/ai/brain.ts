import "server-only";
import { getServerEnv } from "@/lib/env.server";
import { getDefaultPrompt } from "./prompts";
import {
  createConversationMessage,
  getActiveSystemPromptMeta,
  getBusinessProfileByUserId,
  getOrCreateConversation,
  listRecentConversationMessages,
  touchConversation,
  type AiModelSlug,
} from "@/db/repositories/ai";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
/** If primary model returns HTTP error or empty text, try these in order (deduped). */
const GEMINI_MODEL_FALLBACKS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"] as const;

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

function logPromptSource(params: {
  modelSlug: AiModelSlug;
  source: "db" | "fallback";
  promptName: string;
  version: number | null;
}) {
  console.error("[PROMPT_SOURCE]", params);
}

function logGeminiPolishError(params: { errorName: string; errorMessage: string; model: string }) {
  console.error("[GEMINI_POLISH_ERROR]", params);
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

/** Strip `models/` prefix if present; trim. */
function normalizeGeminiModelId(raw: string | undefined): string {
  let m = (raw ?? "").trim();
  if (!m) return DEFAULT_GEMINI_MODEL;
  if (m.toLowerCase().startsWith("models/")) {
    m = m.slice("models/".length).trim();
  }
  return m || DEFAULT_GEMINI_MODEL;
}

/** Strip `models/` prefix; return undefined if empty. */
function normalizeGeminiModelIdOptional(raw: string | undefined): string | undefined {
  let m = (raw ?? "").trim();
  if (!m) return undefined;
  if (m.toLowerCase().startsWith("models/")) {
    m = m.slice("models/".length).trim();
  }
  return m || undefined;
}

function buildGeminiModelTryList(input: {
  modelSlug: AiModelSlug;
  bizpilotGeminiModel?: string;
  founderpilotGeminiModel?: string;
  sharedGeminiModel?: string;
}): string[] {
  const primaryRaw =
    input.modelSlug === "bizpilot" ? input.bizpilotGeminiModel : input.founderpilotGeminiModel;
  const primary = normalizeGeminiModelIdOptional(primaryRaw);
  const shared = normalizeGeminiModelIdOptional(input.sharedGeminiModel);

  const out: string[] = [];
  if (primary && !out.includes(primary)) out.push(primary);
  if (shared && !out.includes(shared)) out.push(shared);
  for (const fb of GEMINI_MODEL_FALLBACKS) {
    if (!out.includes(fb)) out.push(fb);
  }
  return out;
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

/** UI does not render markdown — strip common markdown noise for plain Myanmar text. */
export function stripMarkdownForPlainText(text: string): string {
  let s = text;
  s = s.replace(/\r\n/g, "\n");
  s = s.replace(/^#{1,6}\s+/gm, "");
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/\*([^*]+)\*/g, "$1");
  s = s.replace(/`([^`]+)`/g, "$1");
  s = s.replace(/^\s*[-*]\s+/gm, "• ");
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim();
}

function splitLongParagraph(paragraph: string, maxChars = 140): string[] {
  const trimmed = paragraph.trim();
  if (trimmed.length <= maxChars) return [trimmed];
  const parts = trimmed.split(/(?<=[။!?])/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) return [trimmed];

  const chunks: string[] = [];
  let current = "";
  for (const p of parts) {
    if (!current) {
      current = p;
      continue;
    }
    if ((current + " " + p).length <= maxChars) {
      current = `${current} ${p}`;
    } else {
      chunks.push(current.trim());
      current = p;
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

function ensureConversationFlow(text: string, model: AiModelSlug): string {
  const normalized = stripMarkdownForPlainText(text)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const rawParagraphs = normalized.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const shapedParagraphs: string[] = [];
  for (const p of rawParagraphs) {
    const cleaned = p.replace(/^•\s*/g, "").trim();
    const sub = splitLongParagraph(cleaned, 150);
    for (const s of sub) shapedParagraphs.push(s);
  }

  const limited = shapedParagraphs.slice(0, model === "bizpilot" ? 8 : 9);
  let out = limited.join("\n\n").trim();

  const hasFollowUpQuestion = /[?？]\s*$/.test(out) || out.includes("မေးချင်တာ");
  if (!hasFollowUpQuestion && out.length > 180) {
    out +=
      model === "bizpilot"
        ? "\n\nဒီအခြေအနေမှာ ခင်ဗျားအတွက် အခက်ဆုံးနေရာက ဝန်ထမ်းပိုင်းလား၊ ငွေစာရင်းပိုင်းလား?"
        : "\n\nဒီပြဿနာထဲမှာ အခုတစ်ချက်တည်း ရွေးရမယ်ဆိုရင် margin ကိုပဲပြင်မလား၊ operation ကိုပဲပြင်မလား?";
  }

  if (!out.includes("နောက်တစ်ဆင့်") && model === "bizpilot") {
    out += "\n\nနောက်တစ်ဆင့် - ဒီနေ့ညနေမတိုင်ခင် ဝင်ငွေ၊ ကုန်ကျစရိတ်၊ လက်ကျန် stock ကို စာရွက်တစ်ရွက်ပေါ်မှာ ခွဲရေးပြီး ညှိကြည့်ပါ။";
  }
  if (!out.includes("Founder Note") && model === "founderpilot") {
    out += "\n\nFounder Note - Founder တစ်ယောက်ရဲ့အနိုင်က အလုပ်များလုပ်တာမဟုတ်ဘဲ မှန်တဲ့စနစ်ကို မျှော်မှန်းပြီး တည်ဆောက်နိုင်တာပါ။";
  }

  return out;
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
        temperature: 0.35,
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
  return stripMarkdownForPlainText(content);
}

function extractGeminiText(data: unknown): { text: string | null; hint?: string } {
  if (!data || typeof data !== "object") return { text: null, hint: "non_object_response" };
  const root = data as Record<string, unknown>;

  const promptFeedback = root.promptFeedback;
  if (promptFeedback && typeof promptFeedback === "object") {
    const pf = promptFeedback as Record<string, unknown>;
    const blockReason = pf.blockReason;
    if (typeof blockReason === "string" && blockReason) {
      return { text: null, hint: `promptFeedback.blockReason=${blockReason}` };
    }
  }

  const candidates = root.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return { text: null, hint: "no_candidates" };
  }
  const first = candidates[0];
  if (!first || typeof first !== "object") return { text: null, hint: "bad_candidate" };
  const cand = first as Record<string, unknown>;

  const finishReason = cand.finishReason;

  const content = cand.content;
  if (!content || typeof content !== "object") {
    return { text: null, hint: "no_content" };
  }
  const parts = (content as Record<string, unknown>).parts;
  if (!Array.isArray(parts)) return { text: null, hint: "no_parts" };

  const chunks: string[] = [];
  for (const part of parts) {
    if (!part || typeof part !== "object") continue;
    const p = part as Record<string, unknown>;
    if ("text" in p && typeof p.text === "string" && p.text.trim()) {
      chunks.push(p.text.trim());
    }
  }
  const joined = chunks.join("\n").trim();
  if (joined) return { text: joined };
  const fr =
    typeof finishReason === "string" && finishReason ? `finishReason=${finishReason}` : "empty_parts_text";
  return { text: null, hint: fr };
}

const GEMINI_POLISH_INSTRUCTIONS = `သင်သည် လုပ်ငန်းအကြံပေးဘာသာပြန်နှင့် ပြင်ဆင်ရေးသားသူ ဖြစ်သည်။

လုပ်ရပါမည်:
၁) အောက်ပါ OpenAI အဖြေကို သဘာဝကျသော မြန်မာဘာသာသို့ ပြန်ဆိုပါ။
၂) Markdown မသုံးပါနှင့်။ ### သို့ ** သို့ # စတဲ့ သင်္ကေတများကို ဖယ်ရှားပြီး စာသားသာဖြစ်အောင် ရေးပါ။
၃) ဖွဲ့စည်းပုံကို သန့်ရှင်းစေပါ။ ခေါင်းစဉ်များကို မြန်မာဖြင့် သုံးပါ။ ဥပမာ —
   အဓိကပြဿနာ
   အကြောင်းရင်း
   လုပ်ရန်အဆင့်များ
   နောက် ၇ ရက် Plan
   (အင်္ဂလိပ်ခေါင်းစဉ်များ မသုံးပါနှင့်။)
၄) အဓိပ္ပါယ်နှင့် အချက်အလက်ကို ထိန်းသိမ်းပါ။ marketing fluff မထည့်ပါနှင့်။

OpenAI အဖြေ:
`;

const BIZPILOT_PERSONALITY_SUFFIX = `[BizPilot Personality Requirements]
- ဆရာလို ပူပန်ပေးတဲ့ လမ်းညွှန်ပုံစံဖြင့် ရှင်းပြပါ။
- အဖြေတစ်ခုလုံးကို လေ့လာသင်ကြားနိုင်အောင် ချိတ်ဆက်ရှင်းပြပါ။
- chat လို တိုတိုပိုဒ်များနဲ့ ပြောပါ။ စာပိုဒ်ကြီးတုံး မလုပ်ပါနှင့်။
- လိုအပ်သလို follow-up မေးခွန်း ၁ ချက် မေးပါ။
- စာပိုဒ်တစ်ပိုဒ်ကို ၁-၃ လိုင်းအတွင်း ထိန်းပါ။
- တစ်ခါတည်း အကုန်မချပြပါနှင့်။ ၂-၃ ချက်သာ ဦးစားပေးပါ။
- အဆုံးတွင် "နောက်တစ်ဆင့်" ခေါင်းစဉ်ဖြင့် လက်တွေ့လုပ်ဆောင်နိုင်မည့် action တစ်ခု မဖြစ်မနေ ထည့်ပါ။
`;

const FOUNDERPILOT_PERSONALITY_SUFFIX = `[FounderPilot Personality Requirements]
- senior advisor လို တည်ငြိမ်ပြီး မှန်ကန်သောလမ်းကို ပြပါ။
- လိုအပ်သည့်နေရာတွင် မရိုင်းဘဲ မာမာလေး သတိပေးပါ။
- ရွေးချယ်စရာများထဲမှ အကောင်းဆုံးလမ်းကို ရွေးပေးပါ။
- chat လို အပိုင်းတိုတိုနဲ့ ရေးပါ။ report လို မရှည်ပါနှင့်။
- သင့်တော်ရင် strategic follow-up မေးခွန်း ၁ ချက် မေးပါ။
- မေးခွန်းမရှင်းလင်းပါက clarifying question တစ်ချက်အရင်မေးပါ။
- စာပိုဒ်တစ်ပိုဒ်ကို ၁-၃ လိုင်းအတွင်း ထိန်းပါ။
- အဆုံးတွင် "Founder Note" ကို တိုတိုနှင့် မှတ်မိလွယ်လွယ် မဖြစ်မနေ ထည့်ပါ။
`;

/** Never throws; returns null to use OpenAI answer (already Myanmar-stripped). */
async function polishWithGemini(route: string, modelSlug: AiModelSlug, rawText: string): Promise<string | null> {
  const { GEMINI_API_KEY, GEMINI_MODEL, BIZPILOT_GEMINI_MODEL, FOUNDERPILOT_GEMINI_MODEL } =
    getServerEnv();
  if (isMissingOrPlaceholder(GEMINI_API_KEY)) {
    return null;
  }

  const modelsToTry = buildGeminiModelTryList({
    modelSlug,
    bizpilotGeminiModel: BIZPILOT_GEMINI_MODEL,
    founderpilotGeminiModel: FOUNDERPILOT_GEMINI_MODEL,
    sharedGeminiModel: GEMINI_MODEL,
  });
  let lastError = "unknown";

  for (const modelId of modelsToTry) {
    console.error("[GEMINI_POLISH_MODEL]", { model: modelId, modelSlug });
    let res: Response;
    try {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: `${GEMINI_POLISH_INSTRUCTIONS}${rawText}` }],
              },
            ],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 8192,
            },
          }),
        },
      );
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      lastError = err.message;
      logGeminiPolishError({
        errorName: err.name,
        errorMessage: err.message,
        model: modelId,
      });
      continue;
    }

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const raw = await res.text();
        if (raw) {
          try {
            const errBody = JSON.parse(raw) as { error?: { message?: string } };
            if (errBody?.error?.message) detail = `${detail}: ${errBody.error.message}`;
            else detail = `${detail}: ${raw.slice(0, 200)}`;
          } catch {
            detail = `${detail}: ${raw.slice(0, 200)}`;
          }
        }
      } catch {
        /* ignore */
      }
      lastError = detail;
      logGeminiPolishError({
        errorName: "GeminiHTTPError",
        errorMessage: detail,
        model: modelId,
      });
      continue;
    }

    let data: unknown;
    try {
      data = await res.json();
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      lastError = err.message;
      logGeminiPolishError({
        errorName: err.name,
        errorMessage: err.message,
        model: modelId,
      });
      continue;
    }

    const { text, hint } = extractGeminiText(data);
    if (text) {
      return stripMarkdownForPlainText(text);
    }
    lastError = hint ?? "empty_extracted_text";
    logGeminiPolishError({
      errorName: "GeminiEmptyOrBlocked",
      errorMessage: lastError,
      model: modelId,
    });
  }

  logGeminiPolishError({
    errorName: "GeminiPolishExhausted",
    errorMessage: lastError,
    model: modelsToTry.join(" > "),
  });
  console.error("Gemini polish failed, falling back to OpenAI answer");
  return null;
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
      title: input.message.slice(0, 40),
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
    await touchConversation(conversationId);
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
  let promptFromDbMeta: Awaited<ReturnType<typeof getActiveSystemPromptMeta>>;
  try {
    [profile, recentMessages, promptFromDbMeta] = await Promise.all([
      getBusinessProfileByUserId(input.userId),
      listRecentConversationMessages(conversationId, 8),
      getActiveSystemPromptMeta(input.model),
    ]);
  } catch (error) {
    logAiStageError(route, "load_context", error);
    throw new PilotAiError(
      "DB_CONTEXT_LOAD_FAILED",
      "Database error while loading conversation.",
      500,
    );
  }

  const baseSystem = promptFromDbMeta?.content ?? getDefaultPrompt(input.model);
  logPromptSource({
    modelSlug: input.model,
    source: promptFromDbMeta ? "db" : "fallback",
    promptName: promptFromDbMeta?.name ?? `${input.model}_fallback_prompt`,
    version: promptFromDbMeta?.version ?? null,
  });
  const modelPersonalitySuffix =
    input.model === "bizpilot" ? BIZPILOT_PERSONALITY_SUFFIX : FOUNDERPILOT_PERSONALITY_SUFFIX;
  const systemPrompt = promptFromDbMeta
    ? `${baseSystem.trim()}

[လိုအပ်ချက်] အဖြေကို မြန်မာဘာသာသာဖြင့် ပေးပါ။ Markdown (### ** #) မသုံးပါနှင့်။ ခေါင်းစဉ်များကို မြန်မာဖြင့် ရေးပါ။
${modelPersonalitySuffix}`
    : baseSystem;
  const transcript = recentMessages
    .map((m) => `${m.role === "assistant" ? "Assistant" : "User"}: ${m.content}`)
    .join("\n");
  const userPrompt = [
    `Model: ${input.model}`,
    `Business profile:\n${buildProfileContext(profile)}`,
    `Recent conversation:\n${transcript || "No previous messages."}`,
    `Current question:\n${input.message}`,
    "ဖြေကြားချက် လိုအပ်ချက်:",
    "- အဖြေအပြည့်အစုံကို မြန်မာဘာသာသာဖြင့် ရေးပါ။",
    "- Markdown မသုံးပါနှင့် (### ** # စသည် မထည့်ပါ)။ ခေါင်းစဉ်များကို မြန်မာစာဖြင့် ရိုးရှင်းစွာ သုံးပါ။",
    "- တိုတို၊ ဖတ်လို့လွယ်တဲ့ chat ပုံစံနဲ့ ရေးပါ။ စာပိုဒ်ကြီးတုံး မရေးပါနှင့်။",
    "- လက်တွေ့ကျပြီး generic မဖြစ်စေပါနှင့်။",
    "- တစ်ခါတည်း အကုန်ရှင်းမပြပါနှင့်။ အဓိက ၂-၃ ချက်ကို ဦးစားပေးပါ။",
    "- မေးခွန်းက ကျယ်လွန်းရင် အရင် concise အဖြေတိုပေးပြီး နောက်ဆုံးမှာ follow-up မေးခွန်း ၁ ချက်မေးပါ။",
    input.model === "bizpilot"
      ? "- BizPilot အဖြစ် ဆရာလို သင်ကြားပေးပါ။ သင့်လျော်ရင် မေးခွန်း ၁ ချက်မေးပြီး အဆုံးမှာ 'နောက်တစ်ဆင့်' ကို လက်တွေ့ action ဖြင့် ပေးပါ။"
      : "- FounderPilot အဖြစ် senior advisor လို တည်ငြိမ်ပြီး လိုသလို firm ဖြစ်ပါ။ သင့်လျော်ရင် strategic မေးခွန်း ၁ ချက်မေးပြီး အဆုံးမှာ 'Founder Note' ကို ပေးပါ။",
  ].join("\n\n");

  const analysis = await callOpenAI(route, systemPrompt, userPrompt);

  let finalAnswer = analysis;
  try {
    const polished = await polishWithGemini(route, input.model, analysis);
    if (polished) finalAnswer = polished;
  } catch (error) {
    logAiStageError(route, "gemini_polish", error);
    const err = error instanceof Error ? error : new Error(String(error));
    logGeminiPolishError({
      errorName: err.name,
      errorMessage: err.message,
      model: normalizeGeminiModelId(
        input.model === "bizpilot"
          ? getServerEnv().BIZPILOT_GEMINI_MODEL
          : getServerEnv().FOUNDERPILOT_GEMINI_MODEL,
      ),
    });
    console.error("Gemini polish failed, falling back to OpenAI answer");
  }

  finalAnswer = ensureConversationFlow(finalAnswer, input.model);

  try {
    await createConversationMessage({
      conversationId,
      role: "assistant",
      content: finalAnswer,
    });
    await touchConversation(conversationId);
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
