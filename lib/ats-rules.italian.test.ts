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
import { parityCV, parityText } from "./__fixtures__/cv-parity";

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

describe("Italian equivalents of common English verbs", () => {
  it.each([
    "Eseguito", "Effettuato", "Consegnato", "Utilizzato", "Raccolto", "Verificato",
    "Individuato", "Impostato", "Predisposto", "Sostituito", "Corretto", "Convertito",
    "Orchestrato", "Lavorato", "Eseguo", "Raccolgo", "Assegnato", "Compilato", "Composto",
    "Consigliato", "Sostenuto", "Diminuito", "Scoperto", "Estratto", "Previsto",
    "Cresciuto", "Fuso", "Protetto", "Risposto", "Riassunto", "Concluso",
    "Ho anche sviluppato", "Ho inoltre gestito", "Ho poi creato", "Ho successivamente ridotto",
    "Seguito", "Utilizzo Kubernetes per",
  ])("counts %s as strong", (opening) => {
    expect(verbScore(`${opening} servizi interni`)).toBe("2/2");
  });

  it.each([
    "Tenuta della", "Scelta dei", "Proposta di", "Modello di", "Certificati di", "Seguito dei",
    "Raccolta di", "Utilizzo di", "Lavoro di", "Invio delle", "Acquisto di", "Risposta delle",
    "Archivio dei", "Sviluppo d'interfacce e", "Sviluppo d’interfacce e",
    "Sviluppo e manutenzione di", "Progetto ed esecuzione dei", "Mi occupo di", "Porto",
    "Definite", "Supporto tecnico ai", "Controllo qualità dei", "Progetto personale per",
    "Sviluppo full-stack di", "Sviluppo frontend con",
  ])("counts %s as weak", (opening) => {
    expect(verbScore(`${opening} servizi interni`)).toBe("0/2");
  });

  it.each([
    "Sviluppo applicazioni e", "Sviluppo nuovi", "Controllo i",
  ])("keeps %s strong", (opening) => {
    expect(verbScore(`${opening} servizi interni`)).toBe("2/2");
  });

  it("still reads two coordinated verbs as strong", () => {
    expect(verbScore("Progetto e realizzo servizi per i clienti di")).toBe("2/2");
  });
});

describe("Italian metrics", () => {
  it.each([
    "10.000 utenti", "20 clienti", "3 applicazioni", "6 sviluppatori", "8 persone",
    "4 nuovi progetti", "5 anni", "6 mesi", "200 ore", "team di 6", "gruppo di 4",
    "squadra di 3", "30 per cento", "12 mila", "2 milioni", "1 miliardo", "3 volte",
    "raddoppiato le vendite", "triplicata la base", "dimezzati i tempi",
    "20 ore a settimana", "40 ore di formazione",
    "50.000 €", "50.000€", "1.200.000 euro", "300 EUR",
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

describe("Italian headings from other tools", () => {
  it.each([
    ["ESPERIENZA PROFESSIONALE", "Experience"],
    ["ESPERIENZE", "Experience"],
    ["PROFILO PROFESSIONALE", "Summary"],
    ["FORMAZIONE E ISTRUZIONE", "Education"],
    ["CAPACITÀ E COMPETENZE", "Skills"],
    ["COMPETENZE LINGUISTICHE", "Languages"],
  ])("reads %s as %s", (heading, group) => {
    expect(checkSections(heading).message).toContain(group);
  });

  it.each([
    "ESPERIENZA PROFESSIONALE", "ESPERIENZE", "PROFILO PROFESSIONALE", "FORMAZIONE E ISTRUZIONE",
    "CAPACITÀ E COMPETENZE", "COMPETENZE LINGUISTICHE",
  ])("ends the skills section at %s", (heading) => {
    expect(checkSkillsFormat(`COMPETENZE\nJavaScript\n${heading}\nuno, due, tre`).status).toBe("warning");
  });

  it("reads the list under CAPACITÀ E COMPETENZE", () => {
    expect(checkSkillsFormat("CAPACITÀ E COMPETENZE\nJava, Kafka, Docker").status).toBe("passed");
  });

  it("does not take the language list for the skills list", () => {
    expect(checkSkillsFormat("COMPETENZE LINGUISTICHE\nItaliano, Inglese").status).toBe("warning");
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

  it.each([
    ["Gennaio", "January"], ["Febbraio", "February"], ["Marzo", "March"], ["Aprile", "April"],
    ["Maggio", "May"], ["Giugno", "June"], ["Luglio", "July"], ["Agosto", "August"],
    ["Settembre", "September"], ["Ottobre", "October"], ["Novembre", "November"],
    ["Dicembre", "December"],
  ])("counts %s and a year like %s", (italian, english) => {
    const summary = (month: string) => {
      const { status, message } = checkDates(`${month} 2020 – Presente`);
      return { status, message };
    };
    expect(summary(italian)).toEqual(summary(english));
  });

  it("leaves Italian date-only lines out of the prose bullets", () => {
    expect(extractBullets("dal Settembre 2019 al Dicembre 2020 e Gennaio 2021 ad oggi")).toEqual([]);
  });

  it("flags an Italian range with a missing end", () => {
    expect(checkRecentEndDate("dal Gennaio 2020 al").status).toBe("warning");
  });

  it.each([
    "Founded 2018\na 2021 award winner",
    "Since 2018 a 2020 era monolith",
    "In March 2018 a 2020 roadmap",
  ])("does not read an English article as a range: %j", (text) => {
    expect(parseDateRanges(text, NOW)).toEqual([]);
  });

  it("reads a year-only range introduced by dal", () => {
    expect(parseDateRanges("dal 2018 al 2020", NOW)).toHaveLength(1);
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
    // Two real PDF renders plus the font load: about 1 s, over 5 s on a busy machine.
  }, 20_000);
});

describe("IT and EN parity on text with other verbs and headings", () => {
  it("gives the same score and check statuses", () => {
    const en = runAllChecks(parityText.en, "Anna_Bianchi_CV.pdf");
    const it = runAllChecks(parityText.it, "Anna_Bianchi_CV.pdf");

    const statuses = (r: typeof en) => r.checks.map((c) => `${c.id}:${c.status}`);
    expect(statuses(it)).toEqual(statuses(en));
    expect(it.lintScore).toBe(en.lintScore);
    for (const id of ["B01", "B03", "S01"]) {
      expect(it.checks.find((c) => c.id === id)!.status).toBe("passed");
    }
    expect(extractBullets(parityText.it)).toHaveLength(7);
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
