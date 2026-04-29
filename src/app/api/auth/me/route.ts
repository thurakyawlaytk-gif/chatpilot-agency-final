import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/api-guards";

export async function GET(request: NextRequest) {
  const guard = requireUser(request);
  if ("error" in guard) return guard.error;
  return NextResponse.json({
    id: guard.session.id,
    username: guard.session.username,
    plan: guard.session.plan,
    status: guard.session.status,
    name: guard.session.name,
  });
}
