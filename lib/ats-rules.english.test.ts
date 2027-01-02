import { describe, it, expect } from "vitest";
import { runAllChecks } from "./ats-rules";

/**
 * English results must not move with the Italian vocabulary. The expected
 * values are the output of lib/ats-rules.ts as it was before Italian support
 * (origin/develop, 9303af4) on these exact texts: do not edit them to make a
 * change pass.
 */
const header = "Jane Doe\nLondon, United Kingdom • jane.doe@gmail.com • +44 20 7946 0958\nlinkedin.com/in/janedoe • github.com/janedoe • janedoe.dev";
const cv = (bullets: string[], extra = "") => `${header}\nSUMMARY\nBackend engineer building services.\nEXPERIENCE\nSenior Engineer March 2019 – Present\nAcme\n${bullets.map((x) => "• " + x).join("\n")}\nDeveloper Jan 2016 - Feb 2019\nEDUCATION\nBSc Computer Science 2015\nSKILLS\nGo, Python, Kafka, PostgreSQL\n${extra}`;
const CASES: Record<string, string> = {
  "versioned app names are not metrics": cv([
    "Built a Vue 3 app for the internal sales organisation and its many partners",
    "Migrated the Angular 15 app to standalone components without any customer downtime",
    "Shipped a React 18 web app used by the whole support organisation daily",
    "In 2021 redesigned the app onboarding flow together with the product designers",
    "Developed the iOS 17 mobile app release pipeline with automated store submissions",
  ]),
  "words shared with Italian": cv([
    "Managed 2 iron ore mines and the related logistics across the northern region",
    "Set 2021 targets with the leadership group and reviewed them every single quarter",
    "Porto office lead for the platform group during the whole migration programme",
    "Definite improvements in reliability followed the new on call rotation and alerts",
    "Create and maintain reusable components shared by several product squads every week",
    "Integrate third party payment providers behind a single internal programming interface",
  ], "Founded 2018\na 2021 award winner"),
  "imperative and nominal openings": cv([
    "Generate weekly reports for stakeholders using SQL and a small scheduling service",
    "Migrate legacy cron jobs to a managed queue with retries and dead letters",
    "Curate the engineering newsletter and coordinate contributions from twelve different teams",
    "Certificate rotation across 40 services handled without manual steps or outages",
    "Elaborate dashboards gave the on call engineers a much clearer view of errors",
    "Unite product and support around one shared backlog with clear ownership rules",
  ]),
  "single year mentions": "Jane Doe\nSKILLS\nGo, Python, Kafka\nBudgeting cycle run 3 years ago 2020 was the reference for every later plan",
  "year followed by the article a": cv([
    "Joined the platform group in 2021 a year after the company moved fully remote",
    "Since 2018 a 2020 era monolith has been split into several smaller services",
  ], "Awards\nFounded 2018\na 2021 award winner"),
  "prose without bullet glyphs": "PROFILE\nIn March 2020 I joined a team of 6 engineers and led 2 migrations of the core app.\nPreviously maintained the billing system for 3 years and mentored new developers there.\nEXPERIENCE\nJan 2018 to Dec 2019\nProjects\nTools",
};

const BEFORE: Record<string, { score: number; statuses: string; b01: string; b03: string }> = {
  "versioned app names are not metrics": {
    score: 93,
    statuses: "D01:passed D02:passed D03:passed D04:passed D05:passed D08:passed B01:passed B02:passed B03:failed S01:passed S02:passed S03:passed S04:passed A01:passed A02:passed A03:passed",
    b01: "4/5 bullets use strong action verbs.",
    b03: "Only 0/5 bullets include metrics. Add % growth, $ revenue, or team size.",
  },
  "words shared with Italian": {
    score: 86,
    statuses: "D01:passed D02:passed D03:passed D04:passed D05:passed D08:passed B01:failed B02:passed B03:failed S01:passed S02:passed S03:passed S04:passed A01:passed A02:passed A03:passed",
    b01: "Only 1/6 bullets use strong action verbs. Most start weakly.",
    b03: "Only 0/6 bullets include metrics. Add % growth, $ revenue, or team size.",
  },
  "imperative and nominal openings": {
    score: 86,
    statuses: "D01:passed D02:passed D03:passed D04:passed D05:passed D08:passed B01:failed B02:passed B03:failed S01:passed S02:passed S03:passed S04:passed A01:passed A02:passed A03:passed",
    b01: "Only 0/6 bullets use strong action verbs. Most start weakly.",
    b03: "Only 1/6 bullets include metrics. Add % growth, $ revenue, or team size.",
  },
  "single year mentions": {
    score: 50,
    statuses: "D01:failed D02:failed D03:failed D04:warning D05:warning D08:failed B01:failed B02:passed B03:passed S01:failed S02:warning S03:warning S04:passed A01:passed A02:passed A03:passed",
    b01: "Only 0/1 bullets use strong action verbs. Most start weakly.",
    b03: "1/1 bullets include measurable impact.",
  },
  "year followed by the article a": {
    score: 86,
    statuses: "D01:passed D02:passed D03:passed D04:passed D05:passed D08:passed B01:failed B02:passed B03:failed S01:passed S02:passed S03:passed S04:passed A01:passed A02:passed A03:passed",
    b01: "Only 0/2 bullets use strong action verbs. Most start weakly.",
    b03: "Only 0/2 bullets include metrics. Add % growth, $ revenue, or team size.",
  },
  "prose without bullet glyphs": {
    score: 54,
    statuses: "D01:failed D02:failed D03:failed D04:warning D05:warning D08:failed B01:failed B02:passed B03:passed S01:warning S02:passed S03:warning S04:passed A01:passed A02:warning A03:passed",
    b01: "Only 0/2 bullets use strong action verbs. Most start weakly.",
    b03: "2/2 bullets include measurable impact.",
  },
};

describe("English CVs score as they did before Italian support", () => {
  it.each(Object.keys(CASES))("%s", (name) => {
    const { checks, lintScore } = runAllChecks(CASES[name], "Jane_Doe_CV.pdf");
    const message = (id: string) => checks.find((c) => c.id === id)!.message;

    expect({
      score: lintScore,
      statuses: checks.map((c) => `${c.id}:${c.status}`).join(" "),
      b01: message("B01"),
      b03: message("B03"),
    }).toEqual(BEFORE[name]);
  });
});
