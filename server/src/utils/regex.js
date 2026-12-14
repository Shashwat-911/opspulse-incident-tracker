/**
 * Escapes special regular expression metacharacters from user search input.
 */
export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
