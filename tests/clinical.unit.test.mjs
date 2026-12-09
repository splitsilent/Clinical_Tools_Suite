import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreQuickDash, quickDashSections } from '../src/clinical-data/quickdash.mjs';
import { checklistForAge, reflexes, reflexTiming } from '../src/clinical-data/milestones.mjs';
import { contentEstimate } from '../src/handwriting-content.mjs';
import { rasterFormat, validateDimensions } from '../src/handwriting-input.mjs';

test('QuickDASH applies the published formula and rejects invalid or insufficient responses', () => {
  const [core, work] = quickDashSections;
  assert.deepEqual(scoreQuickDash([1, 2, 3, 4, 5, 1, 2, 3, 4, 5, null], core), { answered: 10, score: 50 });
  assert.deepEqual(scoreQuickDash(Array(11).fill(1), core), { answered: 11, score: 0 });
  assert.equal(scoreQuickDash([...Array(9).fill(4), null, null], core).score, null);
  assert.equal(scoreQuickDash([1, 2, 3, null], work).score, null);
  assert.equal(scoreQuickDash([1, 2, 3, 4], work).score, 37.5);
  assert.equal(scoreQuickDash([0, 2, 3, 4], work).score, null);
  assert.equal(scoreQuickDash([1, 2, 3, 4, 5], work).score, null);
});

test('milestone ages select whole published checklists, including ages between checklists', () => {
  for (const [age, checkpoint] of [[0, 2], [1, 2], [2, 2], [3, 2], [4, 4], [5, 4], [9, 9], [25, 24], [71, 60]]) {
    const list = checklistForAge(age);
    assert.equal(list.months, checkpoint);
    assert.ok(list.examples.every(domain => domain.length > 0));
  }
  assert.equal(checklistForAge(-1), null);
  assert.equal(checklistForAge(72), null);
});

test('reflex timing respects later emergence and month-based integration', () => {
  const byName = name => reflexes.find(reflex => reflex.name.includes(name));
  assert.equal(reflexTiming(5, byName('STNR')), 'Before reported emergence');
  assert.equal(reflexTiming(6, byName('STNR')), 'Reported emergence window');
  assert.equal(reflexTiming(9, byName('STNR')), 'Reported integration window');
  assert.equal(reflexTiming(12, byName('STNR')), 'After reported age window');
  assert.equal(reflexTiming(2, byName('Landau')), 'Before reported emergence');
  assert.equal(reflexTiming(3, byName('Landau')), 'Within reported age window');
  assert.equal(reflexTiming(6, byName('labyrinthine (backward)')), 'Reported integration window');
  assert.equal(reflexTiming(37, byName('labyrinthine (backward)')), 'After reported age window');
});

test('content estimates require observed glyphs and count insertions and deletions', () => {
  assert.equal(contentEstimate(['C', 'A', 'T'], null), null);
  assert.equal(contentEstimate(['C', 'A', 'T'], ['C', null, 'T']), null);
  assert.deepEqual(contentEstimate(['C', 'A', 'T'], ['C', 'A', 'T', 'S']), { edits: 1, length: 4, ratio: 0.75 });
  assert.deepEqual(contentEstimate(['C', 'A', 'T', 'S'], ['C', 'A', 'T']), { edits: 1, length: 4, ratio: 0.75 });
  assert.equal(contentEstimate(Array.from('CAT'), Array.from('DOG')).ratio, 0);
});

test('raster preflight enforces pixel count and dimensions before decoding', () => {
  assert.doesNotThrow(() => validateDimensions(5000, 4000));
  assert.throws(() => validateDimensions(5001, 4000), /20 megapixels/);
  assert.throws(() => validateDimensions(8193, 4), /8,192/);
  const pngHeader = Buffer.from('89504e470d0a1a0a0000000d494844520000232800000010', 'hex');
  assert.throws(() => rasterFormat(Uint8Array.from(pngHeader).buffer), /8,192/);
});
