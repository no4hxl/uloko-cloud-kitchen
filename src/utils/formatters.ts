/**
 * Utility functions for currency and time display.
 */

/** Converts an integer amount in kobo to a formatted Nigerian Naira string (e.g. `₦5,200`). */
export function formatKoboToNaira(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(naira);
}

/** Formats an estimated preparation/delivery minute range for display (e.g. `25–35 mins`). */
export function formatTimeMinutes(min: number, max: number): string {
  return `${min}–${max} mins`;
}
