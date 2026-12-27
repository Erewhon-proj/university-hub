import eslint from "@eslint/js";
import playwright from "eslint-plugin-playwright";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  { ignores: [".features-gen/", "playwright-report/", "test-results/"] },
  eslint.configs.recommended,
  {
    files: ["**/*.ts"],
    // The typed rules also find a missing `await`, the most common cause of unstable tests.
    extends: [tseslint.configs.recommendedTypeChecked, playwright.configs["flat/recommended"]],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "playwright/no-raw-locators": "error",
      "playwright/no-wait-for-timeout": "error",
      // The assertions are in the steps, outside a `test()` block.
      "playwright/no-standalone-expect": "off",
    },
  },
);
