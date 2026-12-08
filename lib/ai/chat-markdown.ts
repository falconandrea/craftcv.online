/**
 * Minimal Markdown parser for AI Coach chat replies.
 *
 * Models routinely answer with light Markdown (bold, lists, headings). The
 * chat used to print it verbatim, so `**Strengths**` showed its asterisks.
 * This parser covers only the subset the model emits and returns a plain AST
 * that the UI renders as React elements: no HTML string is ever produced, so
 * model output cannot inject markup.
 */

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "em"; value: string }
  | { type: "code"; value: string };

export type BlockNode =
  | { type: "paragraph"; lines: InlineNode[][] }
  | { type: "heading"; level: 1 | 2 | 3; content: InlineNode[] }
  | { type: "list"; ordered: boolean; start: number; items: InlineNode[][] };

type ListBlock = Extract<BlockNode, { type: "list" }>;

/**
 * Bold, inline code, then italics. Single `*` / `_` italics need a non-word
 * character on both outer sides so `snake_case` and `2*3*4` stay plain text.
 */
const INLINE_PATTERN =
  /\*\*([^*\n]+?)\*\*|__([^_\n]+?)__|`([^`\n]+)`|(?<![\w*])\*([^*\s](?:[^*\n]*?[^*\s])?)\*(?![\w*])|(?<![\w_])_([^_\s](?:[^_\n]*?[^_\s])?)_(?![\w_])/g;

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > cursor) nodes.push({ type: "text", value: text.slice(cursor, index) });
    const [, strongStar, strongUnderscore, code, emStar, emUnderscore] = match;
    if (strongStar !== undefined || strongUnderscore !== undefined) {
      nodes.push({ type: "strong", value: strongStar ?? strongUnderscore ?? "" });
    } else if (code !== undefined) {
      nodes.push({ type: "code", value: code });
    } else {
      nodes.push({ type: "em", value: emStar ?? emUnderscore ?? "" });
    }
    cursor = index + match[0].length;
  }
  if (cursor < text.length) nodes.push({ type: "text", value: text.slice(cursor) });
  return nodes;
}

const HEADING = /^(#{1,3})\s+(.+?)\s*#*\s*$/;
const BOLD_TITLE = /^\s*\*\*([^*\n]+?):?\*\*:?\s*$/;
const UNORDERED_ITEM =/^\s*[-*•]\s+(.*)$/;
const ORDERED_ITEM = /^\s*(\d+)[.)]\s+(.*)$/;

export function parseChatMarkdown(source: string): BlockNode[] {
  const blocks: BlockNode[] = [];
  const state: { paragraph: InlineNode[][] | null; list: ListBlock | null } = {
    paragraph: null,
    list: null,
  };

  const closeOpenBlocks = () => {
    if (state.paragraph) blocks.push({ type: "paragraph", lines: state.paragraph });
    if (state.list) blocks.push(state.list);
    state.paragraph = null;
    state.list = null;
  };

  for (const line of source.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.trim() === "") {
      closeOpenBlocks();
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      closeOpenBlocks();
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        content: parseInline(heading[2]),
      });
      continue;
    }

    // Models often use a bold-only line ("**Strengths**") as a section title.
    const boldTitle = BOLD_TITLE.exec(line);
    if (boldTitle) {
      closeOpenBlocks();
      blocks.push({ type: "heading", level: 3, content: parseInline(boldTitle[1]) });
      continue;
    }

    const ordered = ORDERED_ITEM.exec(line);
    const unordered = ordered ? null : UNORDERED_ITEM.exec(line);
    if (ordered || unordered) {
      const isOrdered = ordered !== null;
      const content = parseInline((ordered ? ordered[2] : unordered?.[1]) ?? "");
      if (state.list && state.list.ordered === isOrdered) {
        state.list.items.push(content);
      } else {
        closeOpenBlocks();
        state.list = {
          type: "list",
          ordered: isOrdered,
          start: ordered ? Number(ordered[1]) : 1,
          items: [content],
        };
      }
      continue;
    }

    // An indented line right after a list item continues that item.
    if (state.list && /^\s+/.test(line)) {
      const lastItem = state.list.items[state.list.items.length - 1];
      lastItem.push({ type: "text", value: " " }, ...parseInline(line.trim()));
      continue;
    }
    if (state.list) closeOpenBlocks();
    state.paragraph = state.paragraph ?? [];
    state.paragraph.push(parseInline(line));
  }

  closeOpenBlocks();
  return blocks;
}
