import { defineConfig, devices } from '@playwright/test';
import { environment } from './src/config/environments';
import type { ApiOptions } from './src/fixtures';

const isCI = !!process.env.CI;

// Local runs use the Google Chrome that is already installed, so no browser download is needed.
// The Docker image sets BROWSERS=all: it ships Chromium, Firefox and WebKit, so CI runs all three.
const allBrowsers = process.env.BROWSERS === 'all';
const chromeChannel = allBrowsers ? undefined : 'chrome';

// All projects wait for the health check: if the shop's API is down,
// you get one clear failure instead of a red wall of tests.
const uiProject = { testDir: './tests/ui', dependencies: ['health'] };

export default defineConfig<ApiOptions>({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  use: {
    baseURL: environment.baseURL,
    apiURL: environment.apiURL,
    // The shop marks its elements with data-test="...", so getByTestId() reads that attribute.
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Video needs Playwright's ffmpeg, which the CI image has. Local runs skip it:
    // the trace already shows a screenshot of every step.
    video: isCI ? 'retain-on-failure' : 'off',
  },

  projects: [
    { name: 'health', testMatch: /health\.setup\.ts/ },
    { name: 'api', testDir: './tests/api', dependencies: ['health'] },
    { name: 'chromium', ...uiProject, use: { ...devices['Desktop Chrome'], channel: chromeChannel } },
    { name: 'mobile', ...uiProject, use: { ...devices['Pixel 7'], channel: chromeChannel } },
    ...(allBrowsers
      ? [
          { name: 'firefox', ...uiProject, use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', ...uiProject, use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
});
