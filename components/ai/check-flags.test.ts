import React, { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { defaultCVState, type AiMessage, type CVState } from "@/state/types";
import type { GroundingReport } from "@/lib/ai/grounding/types";
import { ChatMessage } from "./ChatMessage";
import { AiDiffModal } from "./AiDiffModal";

vi.mock("@/state/store", () => ({ useCVStore: () => defaultCVState }));
vi.mock("@/components/ui/dialog", () => {
  const Pass = ({ children }: { children: ReactNode }) => React.createElement("div", null, children);
  return { Dialog: Pass, DialogContent: Pass, DialogHeader: Pass, DialogTitle: Pass, DialogFooter: Pass };
});
beforeEach(() => { vi.stubGlobal("React", React); });
afterEach(() => { vi.unstubAllGlobals(); });

const kept = { title: "Kept cert", issuer: "Y", year: "2021" };
const gone = { title: "Gone cert", issuer: "X", year: "2020" };
const report: GroundingReport = {
  appliedCount: 0, needsVerification: [], rejectedVerifiedEdits: [], styleWarnings: [],
  flaggedInventions: [
    {
      term: "Gone cert", category: "removed", message: "is missing from the proposal. Applying removes it from your CV.",
      removedEntry: { section: "certifications", entry: gone },
    },
    { term: "Kubernetes", category: "skill", message: "Unsupported" },
  ],
};
const modal = (certifications: CVState["certifications"]) =>
  renderToStaticMarkup(React.createElement(AiDiffModal, {
    open: true, onOpenChange: () => {}, onApply: () => {}, groundingReport: report,
    currentCV: { ...defaultCVState, certifications }, patch: { certifications: [kept] },
  }));

describe("CHECK presentation (AC8)", () => {
  it("shows CHECK for the new categories and keeps the other badge in the report panel", () => {
    const message: AiMessage = { id: "1", role: "assistant", content: "x", groundingReport: report };
    const html = renderToStaticMarkup(React.createElement(ChatMessage, { message }));
    expect(html.match(/>CHECK</g)).toHaveLength(1);
    expect(html.match(/>UNSUPPORTED</g)).toHaveLength(1);
  });

  it("tags only the removed entry in the CURRENT column", () => {
    const html = modal([kept, gone]);
    expect(html.match(/>CHECK</g)).toHaveLength(1);
    expect(html.match(/>REMOVED</g)).toHaveLength(1);
    const tagged = html.split("<li").filter((item) => item.includes(">REMOVED<"));
    expect(tagged[0]).toContain("Gone cert");
  });

  it("shows the removal as one sentence, without a dash, in both places", () => {
    const message: AiMessage = { id: "1", role: "assistant", content: "x", groundingReport: report };
    const panel = renderToStaticMarkup(React.createElement(ChatMessage, { message }));
    for (const html of [panel, modal([kept, gone])]) {
      expect(html).toMatch(/&quot;Gone cert&quot; <span[^>]*>is missing/);
      expect(html).toMatch(/&quot;Kubernetes&quot; — <span/);
    }
  });

  it.each([
    ["experience", { company: "Acme", role: "Gone job", startDate: "2020-01", endDate: null, description: "d" }],
    ["education", { degree: "Gone degree", institution: "Uni", location: "", year: "2015" }],
    ["projects", { name: "Gone project", role: "Author", link: "", description: "d" }],
  ] as const)("tags and borders the removed %s entry", (section, entry) => {
    const html = renderToStaticMarkup(React.createElement(AiDiffModal, {
      open: true, onOpenChange: () => {}, onApply: () => {},
      currentCV: { ...defaultCVState, [section]: [entry] }, patch: { [section]: [] },
      groundingReport: {
        ...report,
        flaggedInventions: [{ term: "Gone", category: "removed", message: "", removedEntry: { section, entry } }],
      },
    }));
    const cards = html.split("<li").filter((item) => item.includes(">REMOVED<"));
    expect(cards).toHaveLength(1);
    expect(cards[0]).toContain("Gone ");
    expect(cards[0].split(">")[0]).toContain("border-[#ff00aa]");
  });

  it("tags nothing when the entry was edited after the proposal", () => {
    expect(modal([kept, { ...gone, year: "2024" }])).not.toContain(">REMOVED<");
  });
});
