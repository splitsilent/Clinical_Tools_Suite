import { contentEstimate } from '../handwriting-content.mjs';
import { fileIsPDF, handwritingLimits, validateFile } from '../handwriting-input.mjs';
import { byId, clearResult, showError, watchInputs } from '../ui.mjs';
import { renderPDF } from './handwriting-pdf.mjs';

let analysis = null;

function clearPreviews() {
  for (const id of ['hwModelPreview', 'hwStudentPreview']) {
    const canvas = byId(id);
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }
}

function clearHandwritingResults() {
  clearResult(['hwPreviewCard', 'hwResultsCard', 'letterTable'], {
    hwSummary: '', contentAccuracy: '', hwSimilarity: '', hwDiffMean: '', hwDetails: '', hwGlyphCounts: '',
  });
  document.querySelector('#letterTable tbody').replaceChildren();
  clearPreviews();
  showError('hwError', '');
}

function setBusy(busy, message = '') {
  byId('hwAnalyzeButton').disabled = busy;
  byId('hwCancelButton').hidden = !busy;
  byId('hwStatus').textContent = message;
}

export function cancelHandwriting(message = '') {
  if (analysis) {
    const running = analysis;
    analysis = null;
    running.abort();
  }
  setBusy(false, message);
}

export function resetHandwriting() {
  cancelHandwriting();
  clearHandwritingResults();
}

function hwClear() {
  for (const id of ['hwModelFile', 'hwStudentFile', 'expectedText']) byId(id).value = '';
  for (const id of ['hwModelPdfPage', 'hwStudentPdfPage']) byId(id).value = byId(id).defaultValue;
  for (const id of ['hwAutoNormalize', 'hwSearchShift', 'hwInvert', 'enableOCR']) byId(id).checked = byId(id).defaultChecked;
  resetHandwriting();
}

async function prepareSample(role, signal) {
  const file = byId('hw' + role + 'File').files[0];
  const page = byId('hw' + role + 'PdfPage').valueAsNumber;
  try {
    validateFile(file);
    return fileIsPDF(file) ? await renderPDF(file, page, signal) : file;
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    throw new Error(`${role} sample: ${error.message}`);
  }
}

function runComparison(model, student, options, signal) {
  signal.throwIfAborted();
  const worker = new Worker(new URL('../workers/handwriting.mjs', import.meta.url), { type: 'module' });
  let onAbort;
  const result = new Promise((resolve, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    worker.addEventListener('error', () => reject(new Error('The local handwriting worker could not finish.')), { once: true });
    worker.addEventListener('messageerror', () => reject(new Error('The handwriting results could not be read.')), { once: true });
    worker.addEventListener('message', ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data), { once: true });
    const transfers = [model, student].filter(item => item instanceof ImageBitmap);
    worker.postMessage({ model, student, options }, transfers);
  });
  return result.finally(() => {
    signal.removeEventListener('abort', onAbort);
    worker.terminate();
  });
}

function appendGlyph(cell, image, label) {
  if (!image) {
    cell.textContent = '—';
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  canvas.getContext('2d').putImageData(image, 0, 0);
  cell.append(canvas);
}

function displayResults(result, ocr) {
  byId('hwModelPreview').getContext('2d').putImageData(result.model, 0, 0);
  byId('hwStudentPreview').getContext('2d').putImageData(result.student, 0, 0);
  byId('hwPreviewCard').hidden = false;

  const percent = ratio => (100 * ratio).toFixed(1) + '%';
  const estimate = contentEstimate(result.modelText, result.studentText);
  const content = estimate ? `Experimental OCR content estimate ${percent(estimate.ratio)} (${estimate.edits} edits across ${estimate.length} positions).`
    : ocr ? 'Content similarity: Not assessed. OCR could not identify one or more glyphs reliably.'
      : 'Content similarity: Not assessed. OCR is off.';
  byId('contentAccuracy').textContent = content;

  const body = document.querySelector('#letterTable tbody');
  let models = 0, students = 0;
  for (const [index, entry] of result.rows.entries()) {
    models += Number(Boolean(entry.model));
    students += Number(Boolean(entry.student));
    const row = body.insertRow();
    row.insertCell().textContent = index + 1;
    row.insertCell().textContent = entry.label;
    appendGlyph(row.insertCell(), entry.model, 'Model glyph ' + (index + 1));
    appendGlyph(row.insertCell(), entry.student, 'Student glyph ' + (index + 1));
    row.insertCell().textContent = entry.similarity !== null ? percent(entry.similarity)
      : entry.model ? 'Unpaired model glyph' : 'Unpaired student glyph';
  }
  byId('letterTable').hidden = result.rows.length === 0;
  const score = percent(result.visual.similarity);
  const difference = result.visual.meanDiff.toFixed(1);
  const counts = `Detected glyphs: ${models} model, ${students} student. Pairs use detected positions.`;
  byId('hwSimilarity').textContent = score;
  byId('hwDiffMean').textContent = difference;
  byId('hwGlyphCounts').textContent = counts;
  byId('hwDetails').textContent = 'Cropped previews are shown at the scale used for comparison.';
  byId('hwSummary').textContent = [
    'Handwriting sample comparison',
    `Visual similarity ${score} (mean foreground difference ${difference} / 255).`,
    counts, content,
    'Algorithmic comparison for observation. No standardized handwriting score.',
  ].join('\n');
  byId('hwResultsCard').hidden = false;
}

async function hwAnalyze() {
  if (analysis) return;
  clearHandwritingResults();
  if (!byId('hwModelFile').files.length || !byId('hwStudentFile').files.length) {
    return showError('hwError', 'Choose both a model and a student sample.');
  }

  const controller = new AbortController();
  analysis = controller;
  const { signal } = controller;
  const options = {
    invert: byId('hwInvert').checked,
    autoNormalize: byId('hwAutoNormalize').checked,
    shift: byId('hwSearchShift').checked,
    expected: byId('expectedText').value.slice(0, handwritingLimits.textLength),
    ocr: byId('enableOCR').checked,
  };
  setBusy(true, 'Analyzing samples…');
  const timer = setTimeout(() => controller.abort(new Error('Analysis timed out. Try smaller or more tightly cropped samples.')),
    handwritingLimits.timeoutMs);
  let model, student;
  try {
    model = await prepareSample('Model', signal);
    signal.throwIfAborted();
    student = await prepareSample('Student', signal);
    const result = await runComparison(model, student, options, signal);
    if (analysis === controller && !signal.aborted) displayResults(result, options.ocr);
  } catch (error) {
    if (analysis === controller) {
      clearHandwritingResults();
      showError('hwError', signal.aborted ? signal.reason.message : error.message);
    }
  } finally {
    clearTimeout(timer);
    for (const image of [model, student]) if (image instanceof ImageBitmap) image.close();
    if (analysis === controller) {
      analysis = null;
      setBusy(false);
    }
  }
}

export function setupHandwriting() {
  watchInputs('handwritingApp', resetHandwriting);
  return { hwAnalyze, hwClear, hwCancel: () => cancelHandwriting('Analysis canceled.') };
}
