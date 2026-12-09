import { findAgeBand } from '../clinical-data/age-band.mjs';
import { pegSources, pegTables } from '../clinical-data/nine-hole-peg.mjs';
import { byId, clearResult, renderValues, showError, watchInputs } from '../ui.mjs';

export function resetPegNorms() {
  clearResult(['pegResults'], { pegResultHeader: '', pegNormsGrid: '', pegRowSource: '' });
  showError('pegError', '');
}

function calculatePegNorms() {
  resetPegNorms();
  const age = byId('pegAge').valueAsNumber;
  const sex = byId('pegGender').value;
  if (!Number.isInteger(age) || age < 4 || age > 100 || age === 20) {
    return showError('pegError', 'Enter a completed age from 4–19 or 21–100. The included studies have no age-20 reference.');
  }
  if (sex !== 'male' && sex !== 'female') return showError('pegError', 'Select the reference sex.');
  const cohort = age < 20 ? 'pediatric' : 'adult';
  const rows = pegTables[cohort][sex];
  const ageBand = findAgeBand(rows, age);
  const { author, population, protocol, url, sides, table } = pegSources[cohort];
  const [meanFirst, sdFirst, meanSecond, sdSecond] = rows[ageBand];
  const precision = cohort === 'adult' ? 2 : 1;
  byId('pegResultHeader').textContent = `Reference group ${ageBand.replace('-', '–')} years · ${sex}`;
  renderValues('pegNormsGrid', [
    [sides[0] + ' · mean ± SD', `${meanFirst.toFixed(precision)} ± ${sdFirst.toFixed(precision)} s`],
    [sides[1] + ' · mean ± SD', `${meanSecond.toFixed(precision)} ± ${sdSecond.toFixed(precision)} s`],
  ]);
  byId('pegRowSource').textContent = `${author} · ${table} · ${population}. ${protocol} ${url}`;
  byId('pegResults').hidden = false;
}

export function setupPegNorms() {
  watchInputs('pegnormsApp', resetPegNorms);
  return { calculatePegNorms };
}
