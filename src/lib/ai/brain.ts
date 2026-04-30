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
  conversationId?: string;
};

type AiErrorCode =
  | "MISSING_OPENAI_KEY"
  | "MISSING_GEMINI_KEY"
  | "OPENAI_REQUEST_FAILED"
  | "GEMINI_REQUEST_FAILED"
  | "DB_SAVE_FAILED"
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

async function callOpenAI(systemPrompt: string, userPrompt: string) {
  const { OPENAI_API_KEY, OPENAI_MODEL } = getServerEnv();
  if (isMissingOrPlaceholder(OPENAI_API_KEY)) {
    throw new PilotAiError("MISSING_OPENAI_KEY", "AI API key is not configured yet.", 503);
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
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

  if (!res.ok) {
    throw new PilotAiError("OPENAI_REQUEST_FAILED", "OpenAI request failed.", 502);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new PilotAiError("INVALID_AI_RESPONSE_FORMAT", "Invalid AI response format.", 502);
  }
  return content;
}

async function polishWithGemini(rawText: string) {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getServerEnv();
  if (isMissingOrPlaceholder(GEMINI_API_KEY)) {
    throw new PilotAiError("MISSING_GEMINI_KEY", "AI API key is not configured yet.", 503);
  }

  const res = await fetch(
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

  if (!res.ok) {
    throw new PilotAiError("GEMINI_REQUEST_FAILED", "Gemini request failed.", 502);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!content) {
    throw new PilotAiError("INVALID_AI_RESPONSE_FORMAT", "Invalid AI response format.", 502);
  }
  return content;
}

export async function runPilotAi(input: RunAiInput) {
  let conversationId = input.conversationId;
  try {
    const conversation = await getOrCreateConversation({
      userId: input.userId,
      modelSlug: input.model,
      conversationId: input.conversationId,
      title: input.message.slice(0, 120),
    });
    conversationId = conversation.id;
    await createConversationMessage({
      conversationId: conversation.id,
      role: "user",
      content: input.message,
    });
  } catch {
    throw new PilotAiError("DB_SAVE_FAILED", "Database save failed.", 500);
  }

  const [profile, recentMessages, promptFromDb] = await Promise.all([
    getBusinessProfileByUserId(input.userId),
    listRecentConversationMessages(conversationId!, 10),
    getActiveSystemPrompt(input.model),
  ]);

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

  const analysis = await callOpenAI(systemPrompt, userPrompt);
  let finalAnswer = analysis;
  try {
    finalAnswer = await polishWithGemini(analysis);
  } catch (error) {
    const err = error as Error;
    // Safe server-side log with no sensitive values.
    console.error("[AI][GeminiFallback]", {
      name: err.name,
      message: err.message,
    });
  }

  try {
    await createConversationMessage({
      conversationId: conversationId!,
      role: "assistant",
      content: finalAnswer,
    });
  } catch {
    throw new PilotAiError("DB_SAVE_FAILED", "Database save failed.", 500);
  }

  return {
    answer: finalAnswer,
    conversationId: conversationId!,
    model: input.model,
  };
}
