/*
 * Money helpers. Totals are counted in cents, so 3 x 12.01 is exactly 36.03, not 36.029999.
 */

/** 14.15 -> 1415 */
export function cents(price: number): number {
  return Math.round(price * 100);
}

/** 2830 -> "$28.30", the format the shop shows. */
export function usd(amountInCents: number): string {
  return `$${(amountInCents / 100).toFixed(2)}`;
}

/** "$14.15" or "14.15" -> 14.15 */
export function parsePrice(text: string): number {
  const value = Number.parseFloat(text.replace(/[^0-9.]/g, ''));
  if (Number.isNaN(value)) throw new Error(`Not a price: "${text}"`);
  return value;
}
