import { addCalendar, calendarAge, parseDate, todayISO } from '../calendar.mjs';
import { byId, clearResult, renderValues, showError, watchInputs } from '../ui.mjs';

const sections = {
  difference: ['differenceResult', { differenceGrid: '' }],
  add: ['addResult', { resultDate: '' }],
  convert: ['convertResult', { conversionGrid: '' }],
  age: ['ageResult', { ageDisplay: '', ageGrid: '' }],
};
const secondsPerUnit = {
  seconds: 1, minutes: 60, hours: 3600, days: 86_400, weeks: 604_800,
  months: 2_629_746, years: 31_556_952,
};
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });
let operation = 'add';

function invalidate(section) {
  const [id, values] = sections[section];
  clearResult([id], values);
  showError(section + 'Error', '');
}

function calculateDifference() {
  invalidate('difference');
  const first = parseDate(byId('startDate').value);
  const second = parseDate(byId('endDate').value);
  const difference = first <= second ? calendarAge(first, second) : calendarAge(second, first);
  if (!difference) return showError('differenceError', 'Select two valid dates.');
  renderValues('differenceGrid', [
    ['Whole years', difference.years],
    ['Whole months', difference.totalMonths],
    ['Whole weeks', Math.floor(difference.totalDays / 7)],
    ['Days', difference.totalDays],
  ]);
  byId('differenceResult').hidden = false;
}

function calculateAddSubtract() {
  invalidate('add');
  const date = parseDate(byId('baseDate').value);
  const amount = byId('addValue').valueAsNumber;
  const result = addCalendar(date, operation === 'add' ? amount : -amount, byId('addUnit').value);
  if (!result) return showError('addError', 'Enter a valid date and a whole number that keeps the result within years 1–9999.');
  byId('resultDate').textContent = dateFormat.format(result);
  byId('addResult').hidden = false;
}

function convertTime() {
  invalidate('convert');
  const value = byId('convertValue').valueAsNumber;
  const seconds = value * secondsPerUnit[byId('convertUnit').value];
  if (!Number.isFinite(seconds)) return showError('convertError', 'Enter a valid finite duration.');
  const entries = Object.entries(secondsPerUnit).map(([unit, factor]) => {
    const duration = seconds / factor;
    const formatted = duration !== 0 && Math.abs(duration) < 0.01
      ? duration.toExponential(2) : duration.toFixed(2);
    return [unit, formatted];
  });
  renderValues('conversionGrid', entries);
  byId('convertResult').hidden = false;
}

function calculateAge() {
  invalidate('age');
  const birth = parseDate(byId('birthDate').value);
  const assessment = parseDate(byId('ageAtDate').value);
  const age = calendarAge(birth, assessment);
  if (!age) return showError('ageError', 'Enter valid dates with the assessment on or after the date of birth.');
  byId('ageDisplay').textContent = `${age.years} years, ${age.months} months, ${age.days} days`;
  renderValues('ageGrid', [
    ['Total months', age.totalMonths.toLocaleString()],
    ['Total weeks', Math.floor(age.totalDays / 7).toLocaleString()],
    ['Total days', age.totalDays.toLocaleString()],
  ]);
  byId('ageResult').hidden = false;
}

function setOperation(next) {
  operation = next;
  for (const button of document.querySelectorAll('[data-operation]')) {
    const selected = button.dataset.operation === operation;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', selected);
  }
  invalidate('add');
}

export function resetDateTime() {
  for (const section of Object.keys(sections)) invalidate(section);
  setOperation('add');
  byId('endDate').value = todayISO();
  byId('ageAtDate').value = todayISO();
}

export function setupDateTime() {
  for (const section of Object.keys(sections)) watchInputs(section, () => invalidate(section));
  for (const button of document.querySelectorAll('[data-operation]')) {
    button.addEventListener('click', () => setOperation(button.dataset.operation));
  }
  resetDateTime();
  return { calculateDifference, calculateAddSubtract, convertTime, calculateAge };
}
