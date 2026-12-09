import { findAgeBand } from '../clinical-data/age-band.mjs';
import { handStrengthSource, handStrengthTables } from '../clinical-data/hand-strength.mjs';
import { byId, clearResult, showError, watchInputs } from '../ui.mjs';

export function resetHandStrength() {
  clearResult(['hsResults'], { patientInfo: '', hsRows: '' });
  showError('hsError', '');
}

function calculateHandStrength() {
  resetHandStrength();
  const age = byId('hsAge').valueAsNumber;
  const sex = byId('hsGender').value;
  const ageBand = findAgeBand(handStrengthTables[0].rows, age);
  if (!ageBand || !Number.isInteger(age) || age > 94) {
    return showError('hsError', 'Enter a completed age from 20 through 94 for this reference.');
  }
  if (sex !== 'male' && sex !== 'female') return showError('hsError', 'Select the reference sex.');
  const index = sex === 'male' ? 0 : 2;

  const rows = handStrengthTables.map(({ label, table, rows: norms }) => {
    const row = document.createElement('tr');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = label;
    row.append(heading);
    for (const side of ['R', 'L']) {
      const cell = document.createElement('td');
      const [mean, sd] = norms[ageBand][side].slice(index, index + 2);
      cell.textContent = `${mean.toFixed(1)} ± ${sd.toFixed(1)} ${handStrengthSource.units}`;
      row.append(cell);
    }
    const source = document.createElement('td');
    source.textContent = 'Table ' + table;
    row.append(source);
    return row;
  });
  byId('hsRows').replaceChildren(...rows);
  byId('patientInfo').textContent = `Reference group ${ageBand.replace('-', '–')} years · ${sex} · mean ± SD`;
  byId('hsResults').hidden = false;
}

export function setupHandStrength() {
  const { author, population, protocol, url } = handStrengthSource;
  byId('hsSource').textContent = `${author} · ${population}. ${protocol} ${url}`;
  watchInputs('handstrengthApp', resetHandStrength);
  return { calculateHandStrength };
}
