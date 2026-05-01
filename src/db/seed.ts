import { eq } from "drizzle-orm";
import { db } from "@/db";
import { plans, systemPrompts } from "@/db/schema";
import { DEFAULT_BIZPILOT_PROMPT, DEFAULT_FOUNDERPILOT_PROMPT } from "@/lib/ai/prompts";

async function upsertPlans() {
  const seedPlans = [
    {
      slug: "bizpilot",
      name: "BizPilot",
      price: 100000,
      description:
        "Practical AI business guide for beginners and small business owners.",
      features: ["Business execution guidance", "Operator-friendly workflow"],
      isActive: true,
    },
    {
      slug: "founderpilot",
      name: "FounderPilot",
      price: 300000,
      description:
        "Premium AI business advisor for founders and scaling business owners.",
      features: ["Strategic founder guidance", "7/30/90-day planning framework"],
      isActive: true,
    },
  ];

  for (const plan of seedPlans) {
    const existing = await db.query.plans.findFirst({
      where: eq(plans.slug, plan.slug),
    });
    if (existing) {
      await db
        .update(plans)
        .set({
          name: plan.name,
          price: plan.price,
          description: plan.description,
          features: plan.features,
          isActive: plan.isActive,
          updatedAt: new Date(),
        })
        .where(eq(plans.slug, plan.slug));
    } else {
      await db.insert(plans).values(plan);
    }
  }
}

async function upsertSystemPrompts() {
  const prompts = [
    {
      name: "BizPilot Conversational System Prompt",
      modelSlug: "bizpilot",
      content: DEFAULT_BIZPILOT_PROMPT,
      version: 2,
      isActive: true,
    },
    {
      name: "FounderPilot Conversational System Prompt",
      modelSlug: "founderpilot",
      content: DEFAULT_FOUNDERPILOT_PROMPT,
      version: 2,
      isActive: true,
    },
  ] as const;

  for (const p of prompts) {
    const existing = await db.query.systemPrompts.findFirst({
      where: eq(systemPrompts.modelSlug, p.modelSlug),
    });
    if (existing) {
      await db
        .update(systemPrompts)
        .set({
          name: p.name,
          content: p.content,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(systemPrompts.id, existing.id));
    } else {
      await db.insert(systemPrompts).values(p);
    }
  }
}

upsertPlans()
  .then(upsertSystemPrompts)
  .then(() => {
    console.log("Seed completed.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
