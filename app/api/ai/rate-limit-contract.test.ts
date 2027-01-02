import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/rate-limit", () => ({
  clientKey: () => "client",
  rateLimit: () => ({ ok: false, remaining: 0, retryAfter: 7 }),
}));

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
// Read from disk, so a route added later is covered without editing this file.
const routes = readdirSync(__dirname, { recursive: true, encoding: "utf8" })
  .filter(file => path.basename(file) === "route.ts")
  .map(file => path.dirname(file));

describe("AI routes spend money on every call", () => {
  it.each(routes)("/api/ai/%s refuses a client over its quota", async route => {
    const handlers = (await import(path.join(__dirname, route, "route.ts"))) as Record<string, unknown>;
    const methods = METHODS.filter(method => method in handlers);
    expect(methods.length).toBeGreaterThan(0);
    for (const method of methods) {
      const handler = handlers[method] as (req: NextRequest) => Promise<Response>;
      const response = await handler(new NextRequest(`http://localhost/api/ai/${route}`, { method }));
      const fix = `${method} /api/ai/${route} must call rateLimit() from lib/rate-limit.ts before any other work and answer 429 with Retry-After`;
      expect(response.status, fix).toBe(429);
      expect(response.headers.get("Retry-After"), fix).toBe("7");
    }
  });
});
