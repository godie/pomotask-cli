/**
 * Shared utilities for the Pomotask CLI.
 */

/**
 * Normalize a progress message for Convex.
 * - Collapses repeated whitespace into single spaces
 * - Collapses newlines into spaces
 * - Truncates to maxLength characters with ellipsis
 */
export function normalizeProgressMessage(raw: string, maxLength = 280): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (collapsed.length > maxLength) {
    return collapsed.substring(0, maxLength - 3) + "...";
  }
  return collapsed;
}