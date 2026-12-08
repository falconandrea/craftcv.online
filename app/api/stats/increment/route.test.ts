import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { incrementCounter } = vi.hoisted(() => ({ incrementCounter: vi.fn() }));
vi.mock("@/lib/stats", () => ({ incrementCounter }));

beforeEach(() => { incrementCounter.mockReset().mockResolvedValue(undefined); });

function post(metric: unknown) {
  return POST(new NextRequest("http://localhost/api/stats/increment", {
    method: "POST", body: JSON.stringify({ metric }),
  }));
}

describe("POST /api/stats/increment", () => {
  it("counts cv_created", async () => {
    expect((await post("cv_created")).status).toBe(204);
    expect(incrementCounter).toHaveBeenCalledWith("cv_created");
  });

  it.each(["ai_messages", "pdf_uploaded", "ats_tests", "unknown"])(
    "ignores %s so clients cannot inflate server-side counters", async metric => {
      expect((await post(metric)).status).toBe(204);
      expect(incrementCounter).not.toHaveBeenCalled();
    });
});
