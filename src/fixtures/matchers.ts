import { expect as baseExpect, type APIResponse } from '@playwright/test';
import { z } from 'zod';

/**
 * Custom matchers. They give failure messages that say what is wrong,
 * so a red test in CI needs no rerun to understand it.
 */
export const expect = baseExpect.extend({
  /** Checks a value against a Zod schema and lists every problem when it does not match. */
  toMatchSchema(received: unknown, schema: z.ZodType) {
    const name = 'toMatchSchema';
    const result = schema.safeParse(received);
    const hint = this.utils.matcherHint(name, undefined, undefined, { isNot: this.isNot });
    return {
      name,
      pass: result.success,
      message: () =>
        result.success
          ? `${hint}\n\nExpected the value not to match the schema, but it matches.`
          : `${hint}\n\nThe value does not match the schema:\n${z.prettifyError(result.error)}`,
    };
  },

  /** Checks the HTTP status. When it is wrong, the message shows the URL and the response body. */
  async toHaveStatus(response: APIResponse, expected: number) {
    const name = 'toHaveStatus';
    const actual = response.status();
    const pass = actual === expected;
    const body = pass ? '' : await response.text().catch(() => '<no body>');
    const hint = this.utils.matcherHint(name, undefined, undefined, { isNot: this.isNot });
    return {
      name,
      pass,
      expected,
      actual,
      message: () =>
        pass
          ? `${hint}\n\nExpected a status other than ${expected}.\nURL: ${response.url()}`
          : [
              hint,
              '',
              `Expected status: ${this.utils.printExpected(expected)}`,
              `Received status: ${this.utils.printReceived(actual)}`,
              `URL: ${response.url()}`,
              `Body: ${body.slice(0, 1000)}`,
            ].join('\n'),
    };
  },
});
