import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const fetchInEffect = {
  selector:
    ":matches(CallExpression[callee.name=/^use(Layout)?Effect$/], CallExpression[callee.property.name=/^use(Layout)?Effect$/]) :matches(CallExpression[callee.name='fetch'], CallExpression[callee.property.name='fetch'])",
  message: "Do not fetch data in an effect: load it in a Server Component, or fetch in the event handler that needs it.",
};

const focusedOrSkippedTest = {
  selector:
    ":matches(MemberExpression[object.name=/^(it|test|describe)$/], MemberExpression[object.object.name=/^(it|test|describe)$/])[property.name=/^(only|skip|skipIf|runIf|todo|fails)$/]",
  message: "Do not focus or skip tests: fix the test, or ask the user before removing it.",
};

// SDK errors carry headers and request bodies, which here means CV text.
const ERROR_NAME = "/^(e|err|error|.*Error)$/";
const LOG = "CallExpression[callee.object.name='console']";
const rawLog = [
  `${LOG} > Identifier.arguments`,
  `${LOG} > MemberExpression.arguments`,
  `${LOG} > CallExpression.arguments[callee.name='String']`,
  `${LOG} > TemplateLiteral.arguments Identifier[name=${ERROR_NAME}]`,
  `${LOG} > ObjectExpression.arguments > Property > Identifier.value[name=${ERROR_NAME}]`,
  `${LOG} > ObjectExpression.arguments > SpreadElement > Identifier.argument`,
].map(selector => ({
  selector,
  message: "Do not log raw values in AI code: they can contain CV text or keys. Log safeErrorMetadata(error) from lib/ai/providers/types.ts, or an object of named safe fields.",
}));

const assistantPrefill = {
  selector: "Property[key.name='role'] > Literal.value[value='assistant']",
  message: "Do not prefill the assistant turn: OpenAI-compatible providers answer it with garbage. Ask for JSON in the prompt and parse it with parseModelResponse().",
};

const handWrittenOpenGraph = {
  selector: "Property[key.name='openGraph'] > ObjectExpression.value",
  message: "Use pageOpenGraph(path) from lib/site.ts: a page's openGraph replaces the root one, so a hand-written object loses og:image and og:site_name.",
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
    rules: { "no-restricted-syntax": ["error", focusedOrSkippedTest] },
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
