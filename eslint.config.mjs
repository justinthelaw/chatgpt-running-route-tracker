import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  globalIgnores([
    "dist/**",
    ".next/**",
    ".vinext/**",
    ".wrangler/**",
    ".sites-runtime/**",
    "outputs/**",
    "work/**",
    "next-env.d.ts",
    "public/vendor/**",
  ]),
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,tsx}"],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: { "no-empty": ["error", { allowEmptyCatch: true }] },
  },
  {
    files: ["public/**/*.{js,mjs}"],
    languageOptions: { globals: { ...globals.browser, L: "readonly" } },
  },
  {
    files: ["**/*.{ts,mts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["app/**/*.tsx"],
    extends: [next.configs["core-web-vitals"], reactHooks.configs.flat.recommended],
  },
]);

export default eslintConfig;
