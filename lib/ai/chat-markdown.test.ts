import { describe, expect, it } from "vitest";
import { parseChatMarkdown, parseInline } from "./chat-markdown";

describe("parseInline", () => {
  it("parses bold, italics and inline code", () => {
    expect(parseInline("A **bold** and *em* plus `code` and _under_.")).toEqual([
      { type: "text", value: "A " },
      { type: "strong", value: "bold" },
      { type: "text", value: " and " },
      { type: "em", value: "em" },
      { type: "text", value: " plus " },
      { type: "code", value: "code" },
      { type: "text", value: " and " },
      { type: "em", value: "under" },
      { type: "text", value: "." },
    ]);
  });

  it("leaves snake_case, arithmetic and unmatched markers as text", () => {
    expect(parseInline("cv_language_code and 2*3*4 and **open")).toEqual([
      { type: "text", value: "cv_language_code and 2*3*4 and **open" },
    ]);
  });

  it("never produces HTML from markup-looking input", () => {
    expect(parseInline("<b>x</b>")).toEqual([{ type: "text", value: "<b>x</b>" }]);
  });
});

describe("parseChatMarkdown", () => {
  it("turns the typical AI Coach reply into title, paragraph and list blocks", () => {
    const blocks = parseChatMarkdown(
      "Nel complesso è un profilo solido.\nEcco la mia valutazione:\n\n**Punti di forza**\n- Il titolo è **chiaro**.\n- Ottima la nicchia.",
    );
    expect(blocks).toEqual([
      {
        type: "paragraph",
        lines: [
          [{ type: "text", value: "Nel complesso è un profilo solido." }],
          [{ type: "text", value: "Ecco la mia valutazione:" }],
        ],
      },
      { type: "heading", level: 3, content: [{ type: "text", value: "Punti di forza" }] },
      {
        type: "list",
        ordered: false,
        start: 1,
        items: [
          [{ type: "text", value: "Il titolo è " }, { type: "strong", value: "chiaro" }, { type: "text", value: "." }],
          [{ type: "text", value: "Ottima la nicchia." }],
        ],
      },
    ]);
  });

  it("parses headings and ordered lists with their start number", () => {
    const blocks = parseChatMarkdown("## Next steps\n3. Add metrics\n4. Trim summary");
    expect(blocks[0]).toEqual({ type: "heading", level: 2, content: [{ type: "text", value: "Next steps" }] });
    expect(blocks[1]).toMatchObject({ type: "list", ordered: true, start: 3 });
    expect(blocks[1].type === "list" && blocks[1].items).toHaveLength(2);
  });

  it("appends indented continuation lines to the previous list item", () => {
    const blocks = parseChatMarkdown("- First item\n  continues here\nAfter list");
    expect(blocks).toEqual([
      {
        type: "list",
        ordered: false,
        start: 1,
        items: [[
          { type: "text", value: "First item" },
          { type: "text", value: " " },
          { type: "text", value: "continues here" },
        ]],
      },
      { type: "paragraph", lines: [[{ type: "text", value: "After list" }]] },
    ]);
  });

  it("keeps plain text unchanged", () => {
    expect(parseChatMarkdown("Just one line.")).toEqual([
      { type: "paragraph", lines: [[{ type: "text", value: "Just one line." }]] },
    ]);
  });
});
