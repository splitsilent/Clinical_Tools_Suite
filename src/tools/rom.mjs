import { extensionSource, romReferences } from '../clinical-data/rom.mjs';
import { byId, clearResult, showError, watchInputs } from '../ui.mjs';

export function resetROM() {
  clearResult(['romResults'], { romNumbers: '', romReference: '', romRefs: '' });
  showError('romError', '');
  const extension = byId('romJoint').value === 'el_ext';
  byId('romMeasured').min = extension ? '-180' : '0';
  byId('romConvention').textContent = extension
    ? 'Use 0° for neutral, positive degrees for extension lacking, and negative degrees for hyperextension.'
    : 'Enter the measured arc in degrees in the named direction.';
}

function formatAngle(value) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Math.abs(value)) + '°';
}

function calcROM() {
  resetROM();
  const motion = byId('romJoint').value;
  const measured = byId('romMeasured').valueAsNumber;
  const extension = motion === 'el_ext';
  if (!Number.isFinite(measured) || measured > 180 || measured < (extension ? -180 : 0)) {
    return showError('romError', 'Enter a measurement within the stated convention.');
  }
  const angle = formatAngle(measured);
  let result = 'Measured arc ' + angle;
  if (extension) {
    result = measured === 0 ? 'Full extension at neutral (0°)'
      : angle + (measured > 0 ? ' lacking extension' : ' hyperextension');
    byId('romReference').textContent = 'Neutral reference 0°.';
    byId('romRefs').textContent = extensionSource;
  } else {
    const reference = romReferences[motion];
    if (reference) {
      const { study, population, protocol, url } = reference.source;
      byId('romReference').textContent = reference.values;
      byId('romRefs').textContent = `${study} · ${population}. ${protocol} ${url}`;
    } else {
      byId('romReference').textContent = 'A verified reference value is unavailable for this motion.';
    }
  }
  byId('romNumbers').textContent = result;
  byId('romResults').hidden = false;
}

export function setupROM() {
  watchInputs('romApp', resetROM);
  resetROM();
  return { calcROM };
}
