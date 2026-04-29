export const AI_MODELS = {
  bizpilot: "BizPilot",
  founderpilot: "FounderPilot",
} as const;

export type AiModelKey = keyof typeof AI_MODELS;
