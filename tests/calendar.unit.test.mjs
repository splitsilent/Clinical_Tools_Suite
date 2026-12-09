import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCalendar, calendarAge, parseDate, toISODate } from '../src/calendar.mjs';

test('calendar dates reject impossible input and retain years before 100', () => {
  for (const invalid of ['', '2026-02-29', '2024-04-31', '2024-00-01', '2024-1-01', '0000-12-01']) {
    assert.equal(parseDate(invalid), null);
  }
  assert.equal(toISODate(parseDate('0099-03-01')), '0099-03-01');
});

test('calendar addition clamps month and leap year ends in both directions', () => {
  const cases = [
    ['2026-01-31', 1, 'months', '2026-02-28'],
    ['2024-03-31', -1, 'months', '2024-02-29'],
    ['2024-02-29', 1, 'years', '2025-02-28'],
    ['2024-02-29', 0, 'days', '2024-02-29'],
    ['2024-03-09', 1, 'weeks', '2024-03-16'],
  ];
  for (const [date, amount, unit, expected] of cases) {
    assert.equal(toISODate(addCalendar(parseDate(date), amount, unit)), expected);
  }
  assert.equal(addCalendar(parseDate('0001-01-01'), -1, 'days'), null);
});

test('age counts whole calendar months and elapsed days across DST and leap dates', () => {
  assert.deepEqual(calendarAge(parseDate('2024-02-29'), parseDate('2025-03-09')), {
    years: 1, months: 0, days: 9, totalMonths: 12, totalDays: 374,
  });
  assert.deepEqual(calendarAge(parseDate('2026-02-01'), parseDate('2026-03-01')), {
    years: 0, months: 1, days: 0, totalMonths: 1, totalDays: 28,
  });
  assert.equal(calendarAge(parseDate('2025-03-10'), parseDate('2025-03-09')), null);
});
