import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/api-guards";

export async function GET(request: NextRequest) {
  const guard = requireAdmin(request);
  if ("error" in guard) return guard.error;
  return NextResponse.json({
    id: guard.session.id,
    username: guard.session.username,
    role: guard.session.role,
  });
}
