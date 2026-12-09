import { findAgeBand } from '../clinical-data/age-band.mjs';
import { BBT_ADULT, BBT_CHILD, bbtSources } from '../clinical-data/box-and-block.mjs';
import { byId, showError, watchInputs } from '../ui.mjs';

const output = ['bbtAgeBin', 'bbtMean', 'bbtSD', 'bbtZ', 'bbtPct'];

export function resetBoxAndBlock() {
  for (const id of output) byId(id).textContent = '—';
  byId('bbtRef').textContent = '';
  showError('bbtError', '');
}

function normalPercentile(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const density = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const tail = density * (0.319381530 * t - 0.356563782 * t ** 2 + 1.781477937 * t ** 3
    - 1.821255978 * t ** 4 + 1.330274429 * t ** 5);
  const percentile = 100 * (z >= 0 ? 1 - tail : tail);
  if (percentile < 0.1) return '<0.1';
  if (percentile > 99.9) return '>99.9';
  return percentile.toFixed(1);
}

function bbtCalculate() {
  resetBoxAndBlock();
  const age = byId('bbtAge').valueAsNumber;
  const sex = byId('bbtSex').value;
  const hand = byId('bbtHand').value;
  const count = byId('bbtScore').valueAsNumber;
  if (!Number.isFinite(age) || age < 6 || age >= 95) {
    return showError('bbtError', 'Enter an age of 6 through 94 completed years.');
  }
  if (!Number.isInteger(count) || count < 0 || count > 150) {
    return showError('bbtError', 'Enter a whole number from 0 to 150 blocks.');
  }
  if ((sex !== 'male' && sex !== 'female') || (hand !== 'R' && hand !== 'L')) {
    return showError('bbtError', 'Select the reference sex and tested hand.');
  }
  const rows = (age >= 20 ? BBT_ADULT : BBT_CHILD)[sex];
  const ageBand = findAgeBand(rows, age);
  const { mean, sd } = rows[ageBand][hand];
  const source = bbtSources[age >= 20 ? 'adult' : 'pediatric'];
  byId('bbtAgeBin').textContent = ageBand.replace('-', '–');
  byId('bbtRef').textContent = `${source.author} · ${source.population}. ${source.table}. ${source.url}`;
  byId('bbtMean').textContent = mean.toFixed(1);
  byId('bbtSD').textContent = sd.toFixed(1);
  const z = (count - mean) / sd;
  byId('bbtZ').textContent = z.toFixed(2);
  byId('bbtPct').textContent = normalPercentile(z);
}

export function setupBoxAndBlock() {
  watchInputs('bbtApp', resetBoxAndBlock);
  return { bbtCalculate };
}
