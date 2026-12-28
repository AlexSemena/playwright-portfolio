/**
 * Matches the whole text of an element, not a part of it.
 * "Pliers" matches "Pliers" but not "Combination Pliers". Spaces around the text are allowed.
 */
export function exactText(text: string): RegExp {
  return new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
}

/**
 * Matches a name in which a word starts with the term. The shop searches like this:
 * "hammer" finds "Claw Hammer" but not "Sledgehammer".
 */
export function wordStartingWith(term: string): RegExp {
  return new RegExp(`\\b${escapeRegExp(term)}`, 'i');
}

/** Compares two names for an alphabetical sort. Upper and lower case count as the same, as in the shop. */
export const byAlphabet = new Intl.Collator('en', { sensitivity: 'base' }).compare;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
