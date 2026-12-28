import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

// Playwright rules that also apply to page objects and fixtures, not only to tests.
const playwrightCoreRules = {
  'playwright/missing-playwright-await': 'error',
  'playwright/no-wait-for-timeout': 'error',
  'playwright/no-networkidle': 'error',
  'playwright/no-force-option': 'error',
  'playwright/no-element-handle': 'error',
  'playwright/no-eval': 'error',
  'playwright/no-page-pause': 'error',
};

export default defineConfig(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'blob-report/', 'allure-report/'] },
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // A missing `await` is the most common bug in Playwright code: make it an error.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    rules: {
      ...playwrightCoreRules,
      // Custom matchers are assertions too.
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expect', 'expect.poll'] }],
    },
  },
  {
    files: ['src/**/*.ts'],
    plugins: { playwright },
    rules: playwrightCoreRules,
  },
  {
    files: ['**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
