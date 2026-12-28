/**
 * Makes the Allure results safe to publish. CI runs it before `allure generate`, because anyone can open that report.
 *
 * - Keeps only screenshots and JSON attachments. A trace, a video and a page snapshot can show the password
 *   that a test typed; they stay in the Playwright report, which is a CI artifact.
 *   A screenshot shows dots in the password field.
 * - Replaces the customer's email, the password and access tokens in all text, for example in the call log of a failed `fill`.
 *
 * Usage: node scripts/clean-allure-results.mts [results folder]
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC_ATTACHMENTS = new Set(['image/png', 'application/json']);
const ACCESS_TOKEN = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;

const folder = process.argv[2] ?? 'allure-results';

const secrets = [process.env.CUSTOMER_PASSWORD, process.env.CUSTOMER_EMAIL]
  .filter((secret): secret is string => !!secret)
  // Playwright prints a typed value as a quoted string, so also look for the escaped form.
  .flatMap((secret) => [secret, JSON.stringify(secret).slice(1, -1)]);

const hideSecrets = (text: string): string =>
  secrets.reduce((result, secret) => result.replaceAll(secret, '***'), text).replace(ACCESS_TOKEN, '***');

type Attachment = { source: string; type: string };

const keptFiles = new Set<string>();

function clean(value: unknown): unknown {
  if (typeof value === 'string') return hideSecrets(value);
  if (Array.isArray(value)) return value.map(clean);
  if (value === null || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => {
      if (key !== 'attachments') return [key, clean(child)];
      const attachments = (child as Attachment[]).filter(({ type }) => PUBLIC_ATTACHMENTS.has(type));
      for (const { source } of attachments) keptFiles.add(source);
      return [key, clean(attachments)];
    }),
  );
}

const files = readdirSync(folder);
const isResult = (file: string) => /-(result|container|globals)\.json$/.test(file);

const results = files.filter(isResult);
if (results.length === 0) throw new Error(`No Allure results in ${folder}`);

for (const file of results) {
  const path = join(folder, file);
  writeFileSync(path, JSON.stringify(clean(JSON.parse(readFileSync(path, 'utf8')))));
}

// Everything that no result refers to any more goes away, so it cannot end up in the report.
let removed = 0;
for (const file of files.filter((name) => !isResult(name))) {
  const path = join(folder, file);
  if (!keptFiles.has(file)) {
    rmSync(path);
    removed += 1;
  } else if (file.endsWith('.json')) {
    writeFileSync(path, hideSecrets(readFileSync(path, 'utf8')));
  }
}

console.log(`Cleaned ${results.length} results, removed ${removed} files that are not for the public report.`);
