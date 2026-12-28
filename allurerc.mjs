import { defineConfig } from 'allure';

// The public report: CI publishes it to GitHub Pages after each run on main.
export default defineConfig({
  name: 'Toolshop tests',
  output: './allure-report',
  // CI downloads this file from the published report first, so the report shows the earlier runs too.
  historyPath: './allure-history.jsonl',
  historyLimit: 30,
  plugins: {
    awesome: {
      options: {
        reportName: 'Toolshop tests',
        reportLanguage: 'en',
      },
    },
  },
});
