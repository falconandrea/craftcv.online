import { describe, it, expect } from "vitest";

import { MARKDOWN_BY_PATH } from "./markdown/agent-content";
import { OG_IMAGE, SITE_FORMULA } from "./site";

describe("brand formula", () => {
  it("is the exact approved wording", () => {
    expect(SITE_FORMULA).toBe("CraftCV — open-source CV builder");
  });

  it("is the OG image alt text", () => {
    expect(OG_IMAGE.alt).toBe(SITE_FORMULA);
  });

  it("is the frontmatter title of the home Markdown", () => {
    expect(MARKDOWN_BY_PATH["/"].body).toContain(
      "---\ntitle: CraftCV — open-source CV builder\n",
    );
  });
});
