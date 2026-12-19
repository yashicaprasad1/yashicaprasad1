import { describe, expect, it } from 'vitest';
import { formatFullDate, formatMonth } from '../lib/date-format';

describe('financial date formats', () => {
  it('formats full ISO dates and timestamps as DD-MON-YYYY', () => {
    expect(formatFullDate('2026-12-11')).toBe('11-Dec-2026');
    expect(formatFullDate('2026-01-02T15:30:00Z')).toBe('02-Jan-2026');
  });

  it('formats monthly dates as MON-YYYY without changing the month', () => {
    expect(formatMonth('2026-11-02')).toBe('Nov-2026');
    expect(formatMonth('2026-12-01')).toBe('Dec-2026');
  });
});
