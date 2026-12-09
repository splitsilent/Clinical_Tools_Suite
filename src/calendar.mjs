const dayMilliseconds = 86_400_000;

function dateOf(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

function validYear(date) {
  const year = date.getUTCFullYear();
  return year >= 1 && year <= 9999;
}

export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = dateOf(year, month - 1, day);
  return validYear(date) && toISODate(date) === value ? date : null;
}

export function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

export function todayISO(now = new Date()) {
  return toISODate(dateOf(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addCalendar(date, amount, unit) {
  if (!date || !Number.isSafeInteger(amount)) return null;
  if (unit === 'days' || unit === 'weeks') {
    const result = new Date(date.getTime() + amount * (unit === 'weeks' ? 7 : 1) * dayMilliseconds);
    return validYear(result) ? result : null;
  }

  if (unit !== 'months' && unit !== 'years') return null;
  const targetMonth = date.getUTCMonth() + amount * (unit === 'years' ? 12 : 1);
  const monthStart = dateOf(date.getUTCFullYear(), targetMonth, 1);
  if (!validYear(monthStart)) return null;
  const monthEnd = dateOf(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0);
  monthStart.setUTCDate(Math.min(date.getUTCDate(), monthEnd.getUTCDate()));
  return monthStart;
}

export function calendarAge(start, end) {
  if (!start || !end || end < start) return null;
  let totalMonths = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
  let anniversary = addCalendar(start, totalMonths, 'months');
  if (anniversary > end) anniversary = addCalendar(start, --totalMonths, 'months');

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: (end - anniversary) / dayMilliseconds,
    totalMonths,
    totalDays: (end - start) / dayMilliseconds,
  };
}
