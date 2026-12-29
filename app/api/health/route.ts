import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Uptime monitor target: proves the Node server answers without counting as a
// home page visit. It calls no AI provider, so checks cost nothing.
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
