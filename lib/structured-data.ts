import { SITE_URL } from "@/lib/site";

const APP_ID = `${SITE_URL}/#app`;

// JSON-LD structured data: SoftwareApplication describes the app entity to
// search engines. Note: a SoftwareApplication rich result additionally
// requires aggregateRating/review; do not add fabricated ratings — add real
// data only when it exists.
export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": APP_ID,
      name: "CraftCV",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Free, open-source CV builder with AI Optimize checks against existing career details, 16 deterministic ATS checks, keyword gap analysis, and PDF export. CV data is stored locally in the browser by default; AI features, including the ATS AI review, send selected content to external providers for processing; the ATS rule-based check can run without them.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "16 deterministic ATS lint checks",
        "Keyword gap analysis against job descriptions",
        "AI Optimize checks proposed edits against existing CV details",
        "Structured contact-field PII masking for AI Optimize",
        "PDF import with AI-assisted extraction",
        "Real-time PDF preview",
        "Browser-local editor storage with JSON export",
        "JSON export/import for data portability",
      ],
      creator: {
        "@type": "Person",
        name: "Andrea Falcon",
        url: "https://andreafalcon.dev",
        sameAs: [
          "https://github.com/falconandrea",
          "https://www.linkedin.com/in/andrea-falcon-fullstack-developer",
        ],
      },
    },
    // The repository is its own node: codeRepository and targetProduct belong
    // to SoftwareSourceCode, and sameAs on the app would say the repo page
    // identifies the app itself.
    {
      "@type": "SoftwareSourceCode",
      codeRepository: "https://github.com/falconandrea/craftcv.online",
      targetProduct: { "@id": APP_ID },
    },
  ],
};
