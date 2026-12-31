// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { PDFParse } from "pdf-parse";

import { CVDocument } from "@/components/pdf/cv-document";
import { defaultCVState } from "@/state/types";

describe("CVDocument experience header", () => {
  it("keeps a space between the dates and the location", async () => {
    const cv = {
      ...defaultCVState,
      experience: [
        { company: "Acme", role: "Developer", startDate: "2020-03", endDate: "2024-05", location: "Rome", description: "Work" },
      ],
    };
    const element = createElement(CVDocument, { cv }) as Parameters<typeof renderToBuffer>[0];
    // CVDocument returns <Document>; the cast only bridges the wrapper's props type.
    const parser = new PDFParse({ data: new Uint8Array(await renderToBuffer(element)) });
    try {
      expect((await parser.getText()).text, "keep dates and location in one <Text>: react-pdf trims a leading space").toMatch(/2024 • Rome/);
    } finally {
      await parser.destroy();
    }
  }, 20_000);
});
