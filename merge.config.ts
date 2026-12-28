import { defineConfig } from '@playwright/test';

// Used only by `playwright merge-reports` in CI: it joins the blob reports of all shards
// into one HTML report, one JUnit file and the results for the public Allure report.
export default defineConfig({
  testDir: 'tests',
  reporter: [
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    // Only the named steps and the assertions. The raw Playwright calls would show each typed value, also a password.
    ['allure-playwright', { resultsDir: 'allure-results', detail: false, reportMatchers: true }],
  ],
});
