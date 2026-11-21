/**
 * Utility functions for currency and time display
 */

export function formatKoboToNaira(kobo: number): string {
  const naira = kobo / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(naira);
}

export function formatTimeMinutes(min: number, max: number): string {
  return `${min}–${max} mins`;
}
