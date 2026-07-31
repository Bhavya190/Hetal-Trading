/**
 * Utility functions for rounding and formatting currency amounts across the web app.
 * Rule: >= 0.5 rounds UP, < 0.5 rounds DOWN (standard Math.round).
 */

export function roundAmount(val: number | null | undefined): number {
  if (val === null || val === undefined || isNaN(val)) return 0;
  return Math.round(val);
}

export function formatAmount(val: number | null | undefined): string {
  return roundAmount(val).toLocaleString('en-IN');
}

export function formatCurrency(val: number | null | undefined): string {
  return `₹${formatAmount(val)}`;
}
