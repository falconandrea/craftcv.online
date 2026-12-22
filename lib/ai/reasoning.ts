/**
 * Extra request fields that turn default reasoning off, for calls that extract
 * or summarise text into JSON and for retrying an answer that was cut off.
 *
 * On OpenRouter this DeepSeek model reasons by default, and reasoning tokens
 * count against `max_tokens`: the answer is then cut off at a random point, or
 * never starts. Other models and providers may reject the field, so it is sent
 * only where it has been verified.
 */
export function noReasoningParams(baseURL: string, model: string): { reasoning?: { enabled: false } } {
  const verified = new URL(baseURL).hostname === "openrouter.ai"
    && model === "deepseek/deepseek-v4.1-flash";
  return verified ? { reasoning: { enabled: false } } : {};
}
