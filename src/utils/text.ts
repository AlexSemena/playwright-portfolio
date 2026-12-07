/**
 * Matches the whole text of an element, not a part of it.
 * "Pliers" matches "Pliers" but not "Combination Pliers". Spaces around the text are allowed.
 */
export function exactText(text: string): RegExp {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\s*${escaped}\\s*$`);
}
