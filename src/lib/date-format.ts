const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Format an ISO date or timestamp without applying a local timezone. */
export function formatFullDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  const [, year, month, day] = match;
  const monthName = MONTHS[Number(month) - 1];
  return monthName ? `${day}-${monthName}-${year}` : value;
}

/** Format monthly data as MON-YYYY while retaining its underlying first-trading-day stamp. */
export function formatMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) return value;
  const [, year, month] = match;
  const monthName = MONTHS[Number(month) - 1];
  return monthName ? `${monthName}-${year}` : value;
}
