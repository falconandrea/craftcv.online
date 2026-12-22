import { defaultCVState, type CVLanguage, type CVState } from "@/state/types";

/**
 * The same CV in English and Italian: strong openings, metrics on most
 * bullets, and two closed job ranges in months whose names differ between
 * the languages (January, June, July, September, December).
 */
const TEXTS = {
  en: {
    location: "Milan, Italy",
    summary: "Backend engineer with 8 years of experience building distributed systems.",
    roles: ["Senior Engineer", "Full Stack Developer"],
    current: [
      "Led a team of 6 engineers to rebuild the billing pipeline, cutting processing time by 40%",
      "Designed and deployed an event bus handling 12 million events per day for the platform",
      "Mentored 4 junior developers through structured code review and pairing sessions each week",
    ],
    previous: [
      "Built a customer dashboard used by 10000 users every month across three regions",
      "Reduced page load time by 60% by introducing server side rendering and asset caching",
      "Wrote an end to end test suite achieving 90% coverage on the main product repository",
    ],
    project: "Developed an open source dashboard for Kafka clusters with consumer lag alerting used by 20 teams.",
    degree: "MSc Computer Science",
    language: { language: "English", proficiency: "Fluent" },
    interests: "Open source and mountain running",
  },
  it: {
    location: "Milano, Italia",
    summary: "Sviluppatore backend con 8 anni di esperienza nella realizzazione di sistemi distribuiti.",
    roles: ["Ingegnere Senior", "Sviluppatore Full Stack"],
    current: [
      "Guidato un team di 6 ingegneri per ricostruire la fatturazione, riducendo i tempi del 40%",
      "Ho progettato e rilasciato un bus che gestisce 12 milioni di eventi al giorno per la piattaforma",
      "Affiancato 4 sviluppatori junior con revisioni strutturate del codice e sessioni in coppia settimanali",
    ],
    previous: [
      "Costruito un cruscotto per i clienti usato ogni mese da 10000 utenti in tre regioni",
      "Ridotto del 60% il caricamento delle pagine introducendo il rendering lato server e la cache",
      "Scritto una suite di test completa raggiungendo il 90% di copertura sul repository principale",
    ],
    project: "Sviluppato un cruscotto open source per cluster Kafka con avvisi sul ritardo, usato da 20 persone.",
    degree: "Laurea Magistrale in Informatica",
    language: { language: "Inglese", proficiency: "Fluente" },
    interests: "Open source e corsa in montagna",
  },
};

export function parityCV(cvLanguage: CVLanguage): CVState {
  const t = TEXTS[cvLanguage];
  return {
    ...defaultCVState,
    cvLanguage,
    personalInfo: {
      fullName: "Mario Rossi",
      location: t.location,
      email: "mario.rossi@gmail.com",
      phone: "+39 333 123 4567",
      timezone: "CET (UTC+1)",
      links: [
        "https://linkedin.com/in/mariorossi",
        "https://github.com/mariorossi",
        "https://mariorossi.dev",
      ],
    },
    summary: t.summary,
    experience: [
      {
        company: "Acme Corp",
        role: t.roles[0],
        startDate: "2020-09",
        endDate: "2021-12",
        location: t.location,
        description: t.current.join("\n"),
      },
      {
        company: "Startup Inc",
        role: t.roles[1],
        startDate: "2016-01",
        endDate: "2020-06",
        location: t.location,
        description: t.previous.join("\n"),
      },
    ],
    projects: [
      {
        name: "Kafka Lens",
        role: "Creator",
        link: "https://github.com/mariorossi/kafka-lens",
        description: t.project,
      },
    ],
    education: [
      { degree: t.degree, institution: "Politecnico di Milano", location: t.location, year: "2015" },
    ],
    languages: [t.language],
    skills: ["Go", "Python", "Kubernetes", "Kafka", "PostgreSQL", "Terraform"],
    customSection: { title: "Interests", content: t.interests },
    certifications: [{ title: "AWS Solutions Architect", issuer: "Amazon", year: "2021" }],
  };
}

/**
 * A second pair, as plain extracted text: other verbs, adverbs after "ho", and
 * headings an Italian CV from another tool would use.
 */
const EXTRACTED_HEADER = `Anna Bianchi
Torino, Italy • anna.bianchi@gmail.com • +39 347 765 4321
linkedin.com/in/annabianchi • github.com/annabianchi • annabianchi.it`;

export const parityText: Record<CVLanguage, string> = {
  en: `${EXTRACTED_HEADER}
PROFESSIONAL SUMMARY
Operations engineer with a background in logistics software.
PROFESSIONAL EXPERIENCE
Platform Lead May 2019 – August 2023
Acme
• Executed the warehouse migration for 30 clients without stopping daily operations
• Delivered a reporting portal that 4000 users open to follow their shipments
• Validated every release with automated checks, cutting production defects by 35%
• Implemented event streams to replace nightly batches and saved 20 hours of work weekly
Analyst July 2015 – April 2019
Beta
• Retrieved requirements from 12 people across sales, support and the finance office
• Replaced three legacy tools with one internal service adopted by 5 teams
• Migrated manual spreadsheets into scheduled jobs that process 2 million rows daily
EDUCATION
BSc Management Engineering 2015
SKILLS
SQL, Java, Kafka, Docker
LANGUAGES
Italian (Native), English (Fluent)`,
  it: `${EXTRACTED_HEADER}
PROFILO PROFESSIONALE
Ingegnera delle operazioni con esperienza nel software per la logistica.
ESPERIENZA PROFESSIONALE
Responsabile piattaforma Maggio 2019 – Agosto 2023
Acme
• Eseguito la migrazione dei magazzini per 30 clienti senza fermare le attività quotidiane
• Consegnato un portale di reportistica che 4000 utenti aprono per seguire le spedizioni
• Ho inoltre verificato ogni rilascio con controlli automatici, riducendo i difetti del 35%
• Utilizzato flussi di eventi al posto dei lotti notturni, risparmiando 20 ore a settimana
Analista Luglio 2015 – Aprile 2019
Beta
• Raccolto i requisiti da 12 persone tra vendite, assistenza e ufficio amministrativo
• Sostituito tre strumenti obsoleti con un servizio interno adottato da 5 gruppi
• Convertito fogli di calcolo manuali in processi che trattano 2 milioni di righe
FORMAZIONE E ISTRUZIONE
Laurea in Ingegneria Gestionale 2015
CAPACITÀ E COMPETENZE
SQL, Java, Kafka, Docker
COMPETENZE LINGUISTICHE
Italiano (Madrelingua), Inglese (Fluente)`,
};
