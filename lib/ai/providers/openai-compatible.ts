import OpenAI from "openai";
import { noReasoningParams } from "@/lib/ai/reasoning";
import type { AiProvider } from "./types";

export function createOpenAICompatibleProvider(config: {
  apiKey: string; baseURL: string; model: string;
}): AiProvider {
  const client = new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL });
  return {
    name: "openai_compatible",
    async generate({ system, messages, maxOutputTokens }) {
      const ask = (extra: ReturnType<typeof noReasoningParams>) => client.chat.completions.create({
        model: config.model, max_tokens: maxOutputTokens, temperature: 0.3, ...extra,
        messages: [{ role: "system", content: system }, ...messages],
      });
      let response = await ask({});
      let inputTokens = response.usage?.prompt_tokens;
      let outputTokens = response.usage?.completion_tokens;

      // Reasoning can use up the whole budget and cut the answer off, so that
      // case gets one more attempt without it. Both attempts are billed.
      const withoutReasoning = noReasoningParams(config.baseURL, config.model);
      if (response.choices[0]?.finish_reason === "length" && withoutReasoning.reasoning) {
        console.warn("[AI Optimize] Answer cut off at the token limit: retrying without reasoning.");
        response = await ask(withoutReasoning);
        inputTokens = (inputTokens ?? 0) + (response.usage?.prompt_tokens ?? 0);
        outputTokens = (outputTokens ?? 0) + (response.usage?.completion_tokens ?? 0);
      }

      const choice = response.choices[0];
      const text = choice?.message.content ?? "";
      return {
        text, inputTokens, outputTokens,
        complete: choice?.finish_reason === "stop" && !!text.trim() && !choice.message.refusal,
        refused: choice?.finish_reason === "content_filter" || !!choice?.message.refusal,
        stopReason: choice?.finish_reason ?? "missing_finish_reason",
      };
    },
  };
}
