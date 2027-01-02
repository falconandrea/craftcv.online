import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const fetchInEffect = {
  selector:
    ":matches(CallExpression[callee.name=/^use(Layout)?Effect$/], CallExpression[callee.property.name=/^use(Layout)?Effect$/]) :matches(CallExpression[callee.name='fetch'], CallExpression[callee.property.name='fetch'])",
  message: "Do not fetch data in an effect: load it in a Server Component, or fetch in the event handler that needs it. For a listener registered in an effect, move the fetch to a named function outside it.",
};

const focusedOrSkippedTest = [
  ":matches(MemberExpression[object.name=/^(it|test|describe)$/], MemberExpression[object.object.name=/^(it|test|describe)$/])[property.name=/^(only|skip|skipIf|runIf|todo|fails)$/]",
  "CallExpression[callee.name=/^(it|test|describe)$/] > ObjectExpression.arguments > Property[key.name=/^(only|skip|todo|fails)$/]",
  "CallExpression[callee.object.name=/^(ctx|context|t)$/][callee.property.name='skip']",
].map(selector => ({
  selector,
  message: "Do not focus or skip tests: fix the test, or ask the user before removing it.",
}));

// SDK errors carry headers and request bodies, which here means CV text. Lint
// sees shapes and names, not contents: `{ value }` still passes.
const ERROR_NAME = "/^(e|err|error|.*Error)$/";
const CV_TEXT_NAME = "/^(cv|cvData|currentCV|cvJson|formData|pdfData|messages|content|text|jobDescription|.*(Content|Text|Prompt|JobDescription))$/";
const SAFE_PROPERTY = "[property.name=/^(length|status)$/]";
const LOG = "CallExpression[callee.object.name='console']";
/** A node a logged object takes a value from, through ternaries and fallbacks. */
const loggedValue = (type, filter) => `${LOG} > ObjectExpression.arguments :matches(${[
  `Property > ${type}.value`,
  `ArrayExpression > ${type}.elements`,
  `ChainExpression > ${type}.expression`,
  `ConditionalExpression > ${type}.consequent`,
  `ConditionalExpression > ${type}.alternate`,
  `LogicalExpression > ${type}.right`,
  `LogicalExpression[operator!='&&'] > ${type}.left`,
].join(", ")})${filter}:not(MemberExpression${SAFE_PROPERTY} *):not(CallExpression[callee.name='safeErrorMetadata'] *)`;
const rawLog = [
  `${LOG} > *.arguments:not(Literal, TemplateLiteral, ObjectExpression, CallExpression[callee.name='safeErrorMetadata'])`,
  `${LOG} MemberExpression[object.name=${ERROR_NAME}][property.name=/^(message|stack|cause)$/]`,
  `${LOG} :matches(CallExpression[callee.name='String'], CallExpression[callee.object.name='JSON'])`,
  `${LOG} > TemplateLiteral.arguments Identifier[name=${ERROR_NAME}]`,
  `${LOG} > TemplateLiteral.arguments Identifier[name=${CV_TEXT_NAME}]:not(MemberExpression${SAFE_PROPERTY} Identifier)`,
  `${LOG} > TemplateLiteral.arguments MemberExpression:not(${SAFE_PROPERTY}):not(MemberExpression${SAFE_PROPERTY} MemberExpression)`,
  loggedValue("Identifier", `[name=${ERROR_NAME}]`),
  loggedValue("Identifier", `[name=${CV_TEXT_NAME}]`),
  loggedValue("MemberExpression", `:not(${SAFE_PROPERTY}):has(Identifier[name=${CV_TEXT_NAME}])`),
  `${LOG} > ObjectExpression.arguments > SpreadElement > Identifier.argument`,
].map(selector => ({
  selector,
  message: "Do not log raw values in AI code: they can contain CV text or keys. Log safeErrorMetadata(error) from lib/ai/providers/types.ts, or an object of named safe fields such as lengths and statuses.",
}));

const assistantPrefill = {
  selector:
    "Property:matches([key.name='role'], [key.value='role']):matches([value.value='assistant'], [value.expression.value='assistant'])",
  message: "Do not prefill the assistant turn: OpenAI-compatible providers answer it with garbage. Ask for JSON in the prompt and parse it with parseModelResponse().",
};

const handWrittenOpenGraph = {
  selector: "Property[key.name='openGraph'] > ObjectExpression.value:not(:has(> SpreadElement:has(> CallExpression[callee.name='pageOpenGraph'])))",
  message: "Use pageOpenGraph(path) from lib/site.ts: a page's openGraph replaces the root one, so a hand-written object loses og:image and og:site_name. To change a field, spread it: { ...pageOpenGraph(path), title }.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": true, "ts-ignore": true, "ts-nocheck": true }],
    },
  },
  // `no-restricted-syntax` is replaced, not merged, when several blocks match a
  // file: the last one wins, so each block lists everything that applies to it.
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", fetchInEffect] },
  },
  {
    files: ["app/**/*.tsx"],
    ignores: ["app/layout.tsx"],
    rules: { "no-restricted-syntax": ["error", fetchInEffect, handWrittenOpenGraph] },
  },
  {
    files: ["app/api/ai/**/*.ts", "lib/ai/**/*.ts", "lib/jd-analyze.ts"],
    rules: { "no-restricted-syntax": ["error", fetchInEffect, assistantPrefill, ...rawLog] },
  },
  {
    files: ["**/*.test.ts"],
    rules: { "no-restricted-syntax": ["error", ...focusedOrSkippedTest] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
