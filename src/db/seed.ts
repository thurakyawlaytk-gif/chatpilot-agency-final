import { eq } from "drizzle-orm";
import { db } from "@/db";
import { plans } from "@/db/schema";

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

upsertPlans()
  .then(() => {
    console.log("Seed completed.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
