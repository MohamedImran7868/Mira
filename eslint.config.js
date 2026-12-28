import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import ts from "typescript-eslint";

/** Words a person reads belong in both languages, so they can't be typed into a page. */
const typedText = [
  {
    selector: "JSXText[value=/\\p{L}{2,}/u]",
    message: "Put words in the page's texts, in English and Bahasa Melayu.",
  },
  {
    selector:
      "JSXAttribute[name.name=/^(aria-label|title|placeholder|alt|label|hint)$/] > Literal[value=/\\p{L}{2,}/u]",
    message: "Put words in the page's texts, in English and Bahasa Melayu.",
  },
];

export default ts.config(
  { ignores: ["dist", "node_modules", "archive", "supabase", "test-results", "playwright-report"] },
  js.configs.recommended,
  ts.configs.strict,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-restricted-syntax": ["error", ...typedText],
      "no-console": ["error", { allow: ["error"] }],
    },
  },
  {
    // Outside a slice, only its index file may be imported.
    files: ["src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["@/features/*/*", "@/pages/*/*", "!@/pages/admin/*", "@/pages/admin/*/*", "@/shared/*/*/*"] },
      ],
    },
  },
  { files: ["tests/server/local-server.ts"], languageOptions: { globals: { Deno: "readonly" } } },
  prettier,
);
