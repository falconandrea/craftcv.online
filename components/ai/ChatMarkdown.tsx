import { Fragment, useMemo } from "react";
import { parseChatMarkdown, type InlineNode } from "@/lib/ai/chat-markdown";

function Inline({ nodes }: { nodes: InlineNode[] }) {
    return (
        <>
            {nodes.map((node, index) => {
                switch (node.type) {
                    case "strong":
                        return <strong key={index} className="font-semibold text-zinc-100">{node.value}</strong>;
                    case "em":
                        return <em key={index} className="italic text-zinc-200">{node.value}</em>;
                    case "code":
                        return (
                            <code key={index} className="rounded bg-zinc-800/70 px-1 py-0.5 text-[0.9em] text-[#00f0ff]">
                                {node.value}
                            </code>
                        );
                    default:
                        return <Fragment key={index}>{node.value}</Fragment>;
                }
            })}
        </>
    );
}

/**
 * Renders an AI Coach reply with the light Markdown models emit. Built from
 * React elements only (see lib/ai/chat-markdown.ts), never raw HTML.
 */
export function ChatMarkdown({ content }: { content: string }) {
    const blocks = useMemo(() => parseChatMarkdown(content), [content]);

    return (
        <div className="space-y-2.5 break-words">
            {blocks.map((block, index) => {
                if (block.type === "heading") {
                    return (
                        <p key={index} className="pt-1 text-[0.8rem] font-bold uppercase tracking-wider text-[#00f0ff]">
                            <Inline nodes={block.content} />
                        </p>
                    );
                }
                if (block.type === "list") {
                    const ListTag = block.ordered ? "ol" : "ul";
                    return (
                        <ListTag
                            key={index}
                            start={block.ordered && block.start !== 1 ? block.start : undefined}
                            className={`space-y-1.5 pl-5 marker:text-[#00f0ff]/70 ${block.ordered ? "list-decimal" : "list-disc"}`}
                        >
                            {block.items.map((item, itemIndex) => (
                                <li key={itemIndex} className="pl-1">
                                    <Inline nodes={item} />
                                </li>
                            ))}
                        </ListTag>
                    );
                }
                return (
                    <p key={index}>
                        {block.lines.map((line, lineIndex) => (
                            <Fragment key={lineIndex}>
                                {lineIndex > 0 && <br />}
                                <Inline nodes={line} />
                            </Fragment>
                        ))}
                    </p>
                );
            })}
        </div>
    );
}
