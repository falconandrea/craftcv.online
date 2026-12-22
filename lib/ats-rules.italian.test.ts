// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { PDFParse } from "pdf-parse";

import { CVDocument } from "@/components/pdf/cv-document";
import type { CVState } from "@/state/types";
import {
  checkActionVerbs,
  checkDates,
  checkMetrics,
  checkRecentEndDate,
  checkSections,
  checkSkillsFormat,
  extractBullets,
  parseDateRanges,
  runAllChecks,
} from "./ats-rules";
import { parityCV } from "./__fixtures__/cv-parity";

const NOW = new Date(2026, 5, 15);

/** "1/1" when the bullet opens with an action verb, "0/1" otherwise. */
function verbScore(bullet: string): string {
  return checkActionVerbs(`• ${bullet}\n• ${bullet}`).message.match(/\d+\/\d+/)![0];
}

async function renderText(cv: CVState): Promise<string> {
  const element = createElement(CVDocument, { cv }) as Parameters<typeof renderToBuffer>[0];
  const parser = new PDFParse({ data: new Uint8Array(await renderToBuffer(element)) });
  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
}

describe("Italian action verbs", () => {
  it.each([
    "Sviluppato", "Sviluppata", "Sviluppati", "Sviluppate", "Sviluppo applicazioni",
    "Ho sviluppato", "Ho gestito", "Gestisco", "Coordino", "Ridotto", "Gestito",
    "Costruito", "Scritto", "Diretto", "Svolto", "Introdotto", "Riduco", "Raddoppiato",
    "Progetto e realizzo", "Supporto il team",
  ])("counts %s as strong", (opening) => {
    expect(verbScore(`${opening} servizi interni`)).toBe("2/2");
  });

  it.each([
    "Sviluppo di", "Sviluppo del", "Sviluppo dell'", "Supporto degli", "Gestione di",
    "Progetto della", "Controllo dei", "Lancio delle", "Responsabile di", "Ho avuto",
  ])("counts %s as weak", (opening) => {
    expect(verbScore(`${opening} servizi interni`)).toBe("0/2");
  });

  it.each(["Create", "Integrate", "Generate", "Migrate", "Curate", "Certificate", "Set", "Lead"])(
    "does not start counting the English opening %s as strong",
    (opening) => {
      expect(verbScore(`${opening} reusable components`)).toBe("0/2");
    },
  );

  it("treats a bullet opening with an accented letter as a bullet", () => {
    expect(extractBullets("• È stato promosso\n• Sviluppato API")).toHaveLength(2);
  });
});

describe("Italian metrics", () => {
  it.each([
    "10.000 utenti", "20 clienti", "3 applicazioni", "6 sviluppatori", "8 persone",
    "4 nuovi progetti", "5 anni", "6 mesi", "200 ore", "team di 6", "gruppo di 4",
    "squadra di 3", "30 per cento", "12 mila", "2 milioni", "1 miliardo", "3 volte",
    "raddoppiato le vendite", "triplicata la base", "dimezzati i tempi",
  ])("reads %s as measurable", (metric) => {
    const text = `• Gestito ${metric}\n• Gestito ${metric}`;
    expect(checkMetrics(text).status).toBe("passed");
  });
});

describe("Italian sections and skills", () => {
  it.each(["ESPERIENZE LAVORATIVE", "ISTRUZIONE E FORMAZIONE"])("recognises %s", (heading) => {
    expect(checkSections(`${heading}\nPROFILO`).message).toMatch(/Experience|Education/);
  });

  it.each([
    "ESPERIENZE LAVORATIVE", "PROGETTI", "ISTRUZIONE", "LINGUE", "CERTIFICAZIONI",
    "INTERESSI", "INTERESTS", "PROFILO",
  ])("ends the skills section at %s", (heading) => {
    // Without the terminator the following lines would make the list look parsable
    const text = `COMPETENZE\nJavaScript\n${heading}\nuno, due, tre`;
    expect(checkSkillsFormat(text).status).toBe("warning");
  });
});

describe("Italian dates", () => {
  it.each([
    ["Gennaio 2020 – Giugno 2020", 0, 5],
    ["Settembre 2020 – Dicembre 2021", 8, 23],
    ["Febbraio 2020 – Maggio 2020", 1, 4],
    ["mag 2020 - lug 2020", 4, 6],
    ["ago 2020 a ott 2020", 7, 9],
    ["gen. 2020 ad aprile 2020", 0, 3],
    ["dal marzo 2020 al set 2020", 2, 8],
  ])("parses %s", (text, startMonth, endMonth) => {
    const [range] = parseDateRanges(text, NOW);
    expect([range.start, range.end]).toEqual([2020 * 12 + startMonth, 2020 * 12 + endMonth]);
  });

  it.each(["Presente", "attuale", "attualmente", "oggi", "ad oggi", "in corso"])(
    "treats %s as an open end",
    (word) => {
      const [range] = parseDateRanges(`Ottobre 2020 – ${word}`, NOW);
      expect(range.end).toBe(2026 * 12 + 5);
    },
  );

  it("counts an Italian month and year like an English one", () => {
    expect(checkDates("Luglio 2020").status).toBe(checkDates("July 2020").status);
  });

  it("leaves Italian date-only lines out of the prose bullets", () => {
    expect(extractBullets("dal Settembre 2019 al Dicembre 2020 e Gennaio 2021 ad oggi")).toEqual([]);
  });

  it("flags an Italian range with a missing end", () => {
    expect(checkRecentEndDate("dal Gennaio 2020 al").status).toBe("warning");
  });

  it("does not flag a wrapped English line ending in 'a'", () => {
    expect(checkRecentEndDate("Joined the company in 2021 a").status).toBe("passed");
  });
});

describe("IT and EN parity on rendered CVs", () => {
  it("gives equivalent CVs the same score and check statuses", async () => {
    const en = runAllChecks(await renderText(parityCV("en")), "Mario_Rossi_CV.pdf");
    const it = runAllChecks(await renderText(parityCV("it")), "Mario_Rossi_CV.pdf");

    const statuses = (r: typeof en) => r.checks.map((c) => [c.id, c.status]);
    expect(statuses(it)).toEqual(statuses(en));
    expect(it.checks).toHaveLength(16);
    expect(it.lintScore).toBe(en.lintScore);
  });
});

describe("real pdf-parse output from an Italian CraftCV export", () => {
  const exported = readFileSync(
    resolve(process.cwd(), "lib/__fixtures__/craftcv-export-it.txt"),
    "utf8",
  );

  it("passes every deterministic check", () => {
    const result = runAllChecks(exported, "Mario_Rossi_CV_2026.pdf");
    expect(result.checks.filter((c) => c.status !== "passed").map((c) => c.id)).toEqual([]);
  });

  it("counts the seven real bullets", () => {
    expect(extractBullets(exported)).toHaveLength(7);
  });
});
