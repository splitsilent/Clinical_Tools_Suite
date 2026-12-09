import { calendarAge, parseDate, todayISO } from '../calendar.mjs';
import { cdcMilestonesRoot, checklistForAge, milestoneDomains, reflexes, reflexSources, reflexTiming } from '../clinical-data/milestones.mjs';
import { byId, clearResult, showError, watchInputs } from '../ui.mjs';

function renderList(id, items) {
  byId(id).replaceChildren(...items.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

export function resetMilestones() {
  clearResult(['dmAgeCard', 'dmScreen', 'dmReflexes', 'dmMilestoneExamples', 'dmDomains'], {
    dmAgeY: '', dmAgeM: '', dmAgeD: '', dmAgeTM: '', dmAgeTD: '',
    dmScreenAtAge: '', dmChecklistAge: '', dmChecklistRef: '', dmReflexList: '',
    ...Object.fromEntries(milestoneDomains.map(([, id]) => [id, ''])),
  });
  showError('dmError', '');
  byId('dmBirthDate').max = todayISO();
}

function dmCompute() {
  resetMilestones();
  const age = calendarAge(parseDate(byId('dmBirthDate').value), parseDate(todayISO()));
  if (!age) return showError('dmError', 'Enter a valid date of birth on or before today.');
  for (const [id, value] of [
    ['dmAgeY', age.years], ['dmAgeM', age.months], ['dmAgeD', age.days],
    ['dmAgeTM', age.totalMonths], ['dmAgeTD', age.totalDays],
  ]) byId(id).textContent = value.toLocaleString();
  byId('dmAgeCard').hidden = false;

  const months = age.totalMonths;
  const due = new Map([
    [9, 'General developmental screening'],
    [18, 'General developmental screening and autism screening'],
    [24, 'Autism screening'],
    [30, 'General developmental screening'],
  ]).get(months);
  byId('dmScreenAtAge').textContent = due ? `${months} months · ${due} on the routine schedule.` : '';
  byId('dmScreen').hidden = false;

  const checklist = checklistForAge(months);
  byId('dmMilestoneExamples').hidden = false;
  if (checklist) {
    const label = checklist.months >= 36 ? `${checklist.months / 12} years` : `${checklist.months} months`;
    byId('dmChecklistAge').textContent = months < checklist.months ? 'Upcoming checklist · ' + label : 'CDC checklist · ' + label;
    byId('dmChecklistRef').textContent = cdcMilestonesRoot + checklist.slug + '.html';
    milestoneDomains.forEach(([, id], index) => renderList(id, checklist.examples[index]));
    byId('dmDomains').hidden = false;
  } else {
    byId('dmChecklistAge').textContent = 'The CDC milestone checklists cover ages through five years.';
  }

  renderList('dmReflexList', reflexes.map(reflex => {
    const start = reflex.emergence[0] === 0 ? 'birth' : `${reflex.emergence[0]} months`;
    const window = reflex.end === null ? `from ${start}` : `${start} through ${reflex.end} months`;
    return `${reflex.name} · ${reflexTiming(months, reflex)} (${window}). ${reflex.source}.`;
  }));
  byId('dmReflexes').hidden = false;
}

export function setupMilestones() {
  renderList('dmReflexSources', reflexSources.map(([name, url]) => name + ' · ' + url));
  watchInputs('milestonesApp', resetMilestones);
  resetMilestones();
  return { dmCompute };
}
