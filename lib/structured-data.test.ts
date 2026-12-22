import { describe, it, expect } from "vitest";

import { SITE_URL } from "./site";
import { structuredData } from "./structured-data";

// Read the data the way a crawler does: from its serialized form.
type Node = Record<string, unknown>;
const parsed = JSON.parse(JSON.stringify(structuredData)) as {
  "@context": string;
  "@graph": Node[];
};
const nodes = (type: string) =>
  parsed["@graph"].filter((node) => node["@type"] === type);
const [app] = nodes("SoftwareApplication");
const [source] = nodes("SoftwareSourceCode");

describe("JSON-LD structured data", () => {
  it("describes exactly one app and one source repository", () => {
    expect(parsed["@context"]).toBe("https://schema.org");
    expect(nodes("SoftwareApplication")).toHaveLength(1);
    expect(nodes("SoftwareSourceCode")).toHaveLength(1);
  });

  it("ties the author to their GitHub and LinkedIn profiles", () => {
    expect(app.creator).toEqual({
      "@type": "Person",
      name: "Andrea Falcon",
      url: "https://andreafalcon.dev",
      sameAs: [
        "https://github.com/falconandrea",
        "https://www.linkedin.com/in/andrea-falcon-fullstack-developer",
      ],
    });
  });

  it("links the repository to the app from the source code node", () => {
    expect(source.codeRepository).toBe(
      "https://github.com/falconandrea/craftcv.online",
    );
    expect(app["@id"]).toEqual(expect.stringContaining(SITE_URL));
    expect(source.targetProduct).toEqual({ "@id": app["@id"] });
    expect(app).not.toHaveProperty("codeRepository");
  });

  it("keeps the existing app fields", () => {
    expect(app).toMatchObject({
      name: "CraftCV",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description: expect.stringContaining("Free, open-source CV builder"),
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    });
    expect(app.featureList).toHaveLength(8);
  });
});
