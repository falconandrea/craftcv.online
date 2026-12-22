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

const SAMPLES = [
  "Łukasz Kovačič",
  "Ștefan Țurcanu, Iași",
  "Анна Иванова",
  "Γεώργιος Παπαδόπουλος",
  "Perché è così più già però",
  "Office workflow file finance affiliate",
];

describe("CVDocument embedded font", () => {
  it("keeps non-WinAnsi letters and fi/ffi words intact through extraction", async () => {
    const text = await renderText({
      ...defaultCVState,
      personalInfo: { ...defaultCVState.personalInfo, fullName: SAMPLES[0] },
      summary: SAMPLES.slice(1).join("\n"),
      // Bold weight goes through the second font file
      education: [{ degree: SAMPLES.join(" / "), institution: "PW", location: "Łódź", year: "2016" }],
    });
    for (const sample of SAMPLES) expect(text).toContain(sample);
    expect(text).toContain("Łódź");
  });

  it("does not fail on characters the font lacks", async () => {
    const text = await renderText({
      ...defaultCVState,
      personalInfo: { ...defaultCVState.personalInfo, fullName: "Li Wei 李伟" },
    });
    expect(text).toContain("Li Wei");
  });
});
