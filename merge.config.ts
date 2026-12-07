import { defineConfig } from '@playwright/test';

// Used only by `playwright merge-reports` in CI: it joins the blob reports of all shards
// into one HTML report and one JUnit file.
export default defineConfig({
  testDir: 'tests',
  reporter: [['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]],
});
