// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { PDFParse } from "pdf-parse";

import { CVDocument } from "@/components/pdf/cv-document";
import { defaultCVState, type CVState } from "@/state/types";

async function renderText(cv: CVState): Promise<string> {
  const element = createElement(CVDocument, { cv }) as Parameters<typeof renderToBuffer>[0];
  // CVDocument returns <Document>; the cast only bridges the wrapper's props type.
  const parser = new PDFParse({ data: new Uint8Array(await renderToBuffer(element)) });
  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
}

// Separate file on purpose: react-pdf keeps glyphs between renders, and accented
// text rendered first can corrupt the base letters of a later document.
describe("CVDocument line breaks", () => {
  it("never splits a word at the end of a line", async () => {
    // Shifting the start by one letter at a time moves every line break.
    const sentence = "Specialized in internationalization, containerization and responsibilities across multidisciplinary organizations.";
    const summary = Array.from({ length: 30 }, (_, i) => `${"x".repeat(i + 1)} ${sentence} ${sentence}`).join("\n");
    const text = await renderText({ ...defaultCVState, summary });
    expect(text.match(/\w+-\s*\n\s*\w+/g) ?? []).toEqual([]);
    expect(text.match(/internationalization/g)).toHaveLength(60);
  }, 20_000);

  it("still wraps a URL longer than a line", async () => {
    const url = `https://example.com/${"longpathsegment/".repeat(12)}`;
    const text = await renderText({ ...defaultCVState, summary: `Before ${url} after.` });
    expect(text).not.toContain(url);
    expect(text.replace(/-?\s*\n/g, "")).toContain(url);
  });
});
