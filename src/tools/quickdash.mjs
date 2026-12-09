import { quickDashScoringURL, quickDashSections, quickDashSource, scoreQuickDash } from '../clinical-data/quickdash.mjs';
import { byId, watchInputs } from '../ui.mjs';

let copyRevision = 0;

function renderItems(section) {
  const { key, prefix, itemCount } = section;
  const container = byId('qd' + key + 'Items');
  for (let index = 0; index < itemCount; index++) {
    const field = document.createElement('fieldset');
    field.className = 'qd-item';
    const legend = document.createElement('legend');
    legend.textContent = 'Item ' + (index + 1);
    const scale = document.createElement('div');
    scale.className = 'qd-scale';

    for (let answer = 1; answer <= 5; answer++) {
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.id = `${prefix}_${index}_${answer}`;
      radio.name = `${prefix}_${index}`;
      radio.value = answer;
      const label = document.createElement('label');
      label.htmlFor = radio.id;
      label.textContent = answer;
      scale.append(radio, label);
    }
    field.append(legend, scale);
    container.append(field);
  }
}

export function resetQuickDash() {
  copyRevision++;
  for (const { key } of quickDashSections) {
    byId('qd' + key + 'Warn').textContent = '';
    byId('qd' + key + 'Score').textContent = '';
    byId('qd' + key + 'Count').textContent = '';
    byId('qd' + key + 'Warn').hidden = true;
  }
  byId('qdResults').hidden = true;
  byId('qdCopyStatus').textContent = '';
  byId('qdCopyButton').disabled = true;
  byId('qdSummary').textContent = '';
}

function qdCompute() {
  resetQuickDash();
  const summary = ['QuickDASH scores (0–100)'];
  let hasScore = false;
  for (const section of quickDashSections) {
    const { key, prefix, itemCount, minimum } = section;
    const answers = Array.from({ length: itemCount }, (_, index) => {
      const checked = document.querySelector(`input[name="${prefix}_${index}"]:checked`);
      return checked ? Number(checked.value) : null;
    });
    const { answered, score } = scoreQuickDash(answers, section);
    const value = score === null ? 'Unscored' : String(Math.round(score * 100) / 100);
    const warning = byId('qd' + key + 'Warn');
    warning.hidden = score !== null || (answered === 0 && key !== 'Core');
    warning.textContent = warning.hidden ? '' : `Complete ${key === 'Core' ? 'at least ' : 'all '}${minimum} items to score this section.`;
    byId('qd' + key + 'Score').textContent = value;
    byId('qd' + key + 'Count').textContent = `Items scored ${answered} / ${itemCount}`;
    hasScore ||= score !== null;
    summary.push(`${section.summary} ${value} (${answered}/${itemCount} items)`);
  }
  byId('qdSummary').textContent = summary.join('\n');
  byId('qdResults').hidden = false;
  byId('qdCopyButton').disabled = !hasScore;
}

function qdClear() {
  document.querySelectorAll('#quickdashApp input[type=radio]').forEach(radio => { radio.checked = false; });
  resetQuickDash();
}

async function qdCopy() {
  if (byId('qdCopyButton').disabled) return;
  const revision = ++copyRevision;
  const status = byId('qdCopyStatus');
  status.textContent = '';
  try {
    await navigator.clipboard.writeText(byId('qdSummary').textContent);
    if (revision === copyRevision) status.textContent = 'Summary copied to clipboard.';
  } catch {
    if (revision === copyRevision) status.textContent = 'Could not copy. Select the summary text and copy it manually.';
  }
}

export function setupQuickDash() {
  quickDashSections.forEach(renderItems);
  byId('qdSource').textContent = quickDashSource + ' • ' + quickDashScoringURL;
  resetQuickDash();
  watchInputs('quickdashApp', resetQuickDash);
  return { qdCompute, qdClear, qdCopy };
}
