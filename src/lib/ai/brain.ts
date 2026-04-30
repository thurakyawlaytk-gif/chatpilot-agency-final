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
  const { OPENAI_API_KEY } = getServerEnv();
  if (!OPENAI_API_KEY) {
    throw new Error("AI API key is not configured yet.");
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error("AI generation failed.");
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("AI generation failed.");
  return content;
}

async function polishWithGemini(rawText: string) {
  const { GEMINI_API_KEY } = getServerEnv();
  if (!GEMINI_API_KEY) {
    throw new Error("AI API key is not configured yet.");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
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
    throw new Error("AI generation failed.");
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!content) throw new Error("AI generation failed.");
  return content;
}

export async function runPilotAi(input: RunAiInput) {
  const conversation = await getOrCreateConversation({
    userId: input.userId,
    modelSlug: input.model,
    conversationId: input.conversationId,
    title: input.message.slice(0, 120),
  });

  await createConversationMessage({
    conversationId: conversation.id,
    role: "user",
    content: input.message,
  });

  const [profile, recentMessages, promptFromDb] = await Promise.all([
    getBusinessProfileByUserId(input.userId),
    listRecentConversationMessages(conversation.id, 10),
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
  const finalAnswer = await polishWithGemini(analysis);

  await createConversationMessage({
    conversationId: conversation.id,
    role: "assistant",
    content: finalAnswer,
  });

  return {
    answer: finalAnswer,
    conversationId: conversation.id,
    model: input.model,
  };
}
