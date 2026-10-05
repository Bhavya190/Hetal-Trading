/**
 * Utility functions for timezone-agnostic date handling.
 * Prevents timezone offset shifts where UTC midnight dates (e.g. "2026-10-05T00:00:00.000Z")
 * display as the previous calendar day (e.g. "2026-10-04") in negative timezones (US/Americas/GMT-).
 */

/**
 * Returns today's date in local time as "YYYY-MM-DD" suitable for <input type="date" />.
 */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Extracts the calendar YYYY-MM-DD string from any date representation
 * (string or Date object) without timezone conversion shifts.
 */
export function toYYYYMMDD(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return getTodayDateString();

  if (typeof dateInput === 'string') {
    // If string matches YYYY-MM-DD prefix (e.g. "2026-10-05" or "2026-10-05T00:00:00.000Z")
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }

  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return getTodayDateString();

  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Creates a Date object set to 12:00:00 UTC for a given YYYY-MM-DD or date input.
 * Storing/parsing dates at 12:00 UTC ensures that any timezone in the world (UTC-11 to UTC+11)
 * observes the exact same calendar date.
 */
export function parseDateAsNoonUtc(dateInput: string | Date | null | undefined): Date {
  const ymd = toYYYYMMDD(dateInput);
  return new Date(`${ymd}T12:00:00.000Z`);
}

/**
 * Formats a date for UI display (e.g., "05/10/2026") consistently across all timezones.
 */
export function formatDate(dateInput: string | Date | null | undefined, locale: string = 'en-IN'): string {
  if (!dateInput) return '-';
  const ymd = toYYYYMMDD(dateInput);
  const [year, month, day] = ymd.split('-').map(Number);
  if (!year || !month || !day) return '-';

  const localDate = new Date(year, month - 1, day, 12, 0, 0);
  return localDate.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Formats a date with short month (e.g. "05 Oct 2026") consistently across all timezones.
 */
export function formatDateShort(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '-';
  const ymd = toYYYYMMDD(dateInput);
  const [year, month, day] = ymd.split('-').map(Number);
  if (!year || !month || !day) return '-';

  const localDate = new Date(year, month - 1, day, 12, 0, 0);
  return localDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
