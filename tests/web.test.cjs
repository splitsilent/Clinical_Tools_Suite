const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');
const { imageSample, pdfSample, encryptedPDF } = require('./samples.cjs');

const site = path.resolve(__dirname, process.env.CTS_WEB_DIR || '../dist/web');
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.ico': 'image/x-icon' };
let server, origin, browser;

before(async () => {
  server = createServer(async (request, response) => {
    const file = path.resolve(site, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(site + path.sep)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const bytes = await readFile(file);
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath: process.env.CTS_CHROMIUM_EXECUTABLE });
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function openApp(t, tool, options = {}) {
  const page = await browser.newPage(options);
  t.after(() => page.close());
  const requests = [];
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(origin + '/')) return route.continue();
    requests.push(url);
    return route.abort();
  });
  await page.goto(origin + '/index.html');
  await page.locator('html[data-ready=true]').waitFor({ state: 'attached', timeout: 5000 });
  assert.equal(await page.locator('main .app-content').count(), 8);
  if (tool) await page.locator('.app-btn').filter({ hasText: tool }).click();
  return { page, requests };
}

async function enterAnswers(page, prefix, answers) {
  for (const [index, answer] of answers.entries()) {
    if (answer === null) continue;
    await page.locator('label[for="' + prefix + '_' + index + '_' + answer + '"]').click();
  }
}

test('QuickDASH requires all four responses in each optional module', async t => {
  const { page } = await openApp(t, 'QuickDASH');
  await enterAnswers(page, 'qdcore', [1, 2, 3, 4, 5, 1, 2, 3, 4, 5]);
  await enterAnswers(page, 'qdwork', [1, 2, 3]);
  await enterAnswers(page, 'qdsport', [5, 5, 5]);
  await page.getByRole('button', { name: 'Compute Scores' }).click();
  assert.equal(await page.locator('#qdCoreScore').textContent(), '50');
  assert.match(await page.locator('#qdWorkScore').textContent(), /unscored/i);
  assert.match(await page.locator('#qdSportScore').textContent(), /unscored/i);
  await enterAnswers(page, 'qdwork', [1, 2, 3, 4]);
  await enterAnswers(page, 'qdsport', [5, 5, 5, 5]);
  await page.getByRole('button', { name: 'Compute Scores' }).click();
  assert.equal(await page.locator('#qdWorkScore').textContent(), '37.5');
  assert.equal(await page.locator('#qdSportScore').textContent(), '100');
});

test('date difference reports complete calendar months', async t => {
  const { page } = await openApp(t);
  await page.locator('#startDate').fill('2026-02-01');
  await page.locator('#endDate').fill('2026-03-01');
  await page.getByRole('button', { name: 'Calculate Difference' }).click();
  const months = page.locator('#differenceGrid .result-item').filter({ hasText: /months/i });
  assert.equal(await months.locator('.result-value').textContent(), '1');
});

test('calendar addition clamps month ends and accepts zero', async t => {
  const { page } = await openApp(t, null, { timezoneId: 'America/Chicago' });
  await page.getByRole('button', { name: 'Add/Subtract' }).click();
  await page.locator('#baseDate').fill('2026-01-31');
  await page.locator('#addUnit').selectOption('months');
  await page.locator('#addValue').fill('1');
  await page.locator('#add .primary').click();
  assert.match(await page.locator('#resultDate').textContent(), /February 28, 2026/);
  await page.locator('#addValue').fill('0');
  await page.locator('#add .primary').click();
  assert.match(await page.locator('#resultDate').textContent(), /January 31, 2026/);
});

test('elbow extension distinguishes restriction from hyperextension and neutral', async t => {
  const { page } = await openApp(t, 'UE ROM Norms');
  await page.locator('#romJoint').selectOption('el_ext');
  for (const [value, expected] of [['30', /30(?:\.0)?° lacking extension/i], ['-12', /12(?:\.0)?° hyperextension/i], ['0', /full extension/i]]) {
    await page.locator('#romMeasured').fill(value);
    await page.locator('#romCalcBtn').click();
    const result = await page.locator('#romNumbers').textContent();
    assert.match(result, expected);
    assert.doesNotMatch(result, /% of normal/);
  }
});

test('BBT uses completed years, including ages 7.5 and 75+, and rejects fractional block counts', async t => {
  const { page } = await openApp(t, 'Box and Block Test Norms');
  await page.locator('#bbtAge').fill('7.5');
  await page.locator('#bbtSex').selectOption('male');
  await page.locator('#bbtHand').selectOption('R');
  await page.locator('#bbtScore').fill('55');
  await page.locator('#bbtCalcBtn').click();
  assert.equal(await page.locator('#bbtAgeBin').textContent(), '6–7');
  assert.equal(await page.locator('#bbtMean').textContent(), '54.4');
  await page.locator('#bbtAge').fill('75.8');
  await page.locator('#bbtCalcBtn').click();
  assert.equal(await page.locator('#bbtAgeBin').textContent(), '75+');
  assert.equal(await page.locator('#bbtMean').textContent(), '63.0');
  await page.locator('#bbtAge').fill('65');
  await page.locator('#bbtCalcBtn').click();
  assert.equal(await page.locator('#bbtMean').textContent(), '68.4');
  await page.locator('#bbtScore').fill('55.5');
  await page.locator('#bbtCalcBtn').click();
  assert.equal(await page.locator('#bbtMean').textContent(), '—');
  assert.match(await page.locator('#bbtError').textContent(), /whole number/i);
});

test('handwriting with OCR off reports content unassessed and includes unpaired segments', async t => {
  const { page, requests } = await openApp(t, 'Handwriting Match Tool');
  await page.locator('#hwModelFile').setInputFiles(await imageSample(page, 'CAT'));
  await page.locator('#hwStudentFile').setInputFiles(await imageSample(page, 'DOGS'));
  await page.locator('#expectedText').fill('CAT');
  await page.locator('#hwAutoNormalize').uncheck();
  await page.getByRole('button', { name: 'Analyze', exact: true }).click();
  await page.locator('#hwResultsCard').waitFor({ timeout: 6000 });
  assert.match(await page.locator('#contentAccuracy').textContent(), /not assessed/i);
  assert.match(await page.locator('#letterTable').textContent(), /unpaired student/i);
  assert.deepEqual(requests, []);
});

test('PDFs use local workers and respect page selection, corruption, encryption and size limits', { timeout: 25_000 }, async t => {
  const { page, requests } = await openApp(t, 'Handwriting Match Tool');
  const workerRequests = [];
  page.on('request', request => { if (request.url().includes('/pdf.worker.min.mjs')) workerRequests.push(request.url()); });
  const model = pdfSample(['ABC', 'XYZ']);
  await page.locator('#hwModelFile').setInputFiles(model);
  await page.locator('#hwModelPdfPage').fill('2');
  await page.locator('#hwStudentFile').setInputFiles(pdfSample(['XYZ']));
  await page.getByRole('button', { name: 'Analyze', exact: true }).click();
  await page.locator('#hwResultsCard').waitFor({ timeout: 9000 });
  assert.equal(await page.locator('#hwSimilarity').textContent(), '100.0%');
  assert.ok(workerRequests.length > 0);
  assert.deepEqual(requests, []);

  await page.locator('#hwModelPdfPage').fill('3');
  assert.equal(await page.locator('#hwResultsCard').isHidden(), true);
  await page.getByRole('button', { name: 'Analyze', exact: true }).click();
  await page.locator('#hwError').waitFor({ timeout: 5000 });
  assert.match(await page.locator('#hwError').textContent(), /page from 1 to 2/);

  const invalidCases = [
    [pdfSample(['ABC'], { width: 45_000 }), /PDF page dimensions/],
    [pdfSample(Array.from({ length: 101 }, () => 'ABC')), /100 pages or fewer/],
    [{ ...model, buffer: Buffer.from('%PDF-1.4\nbad document') }, /PDF could not be read/],
    [encryptedPDF(), /Password-protected/],
    [{ name: 'oversize.png', mimeType: 'image/png', buffer: Buffer.alloc(25 * 1024 * 1024 + 1) }, /25 MiB/],
  ];
  await page.locator('#hwModelPdfPage').fill('1');
  for (const [sample, expected] of invalidCases) {
    await page.locator('#hwModelFile').setInputFiles(sample);
    await page.getByRole('button', { name: 'Analyze', exact: true }).click();
    await page.locator('#hwError').waitFor({ timeout: 6000 });
    assert.match(await page.locator('#hwError').textContent(), expected);
    assert.equal(await page.locator('#hwResultsCard').isHidden(), true);
  }
});

test('PDF samples retain the visible ink annotation appearance', { timeout: 15_000 }, async t => {
  const { page, requests } = await openApp(t, 'Handwriting Match Tool');
  const annotated = pdfSample([''], { ink: true });
  await page.locator('#hwModelFile').setInputFiles(annotated);
  await page.locator('#hwStudentFile').setInputFiles(annotated);
  await page.locator('#hwAnalyzeButton').click();
  try {
    await page.locator('#hwResultsCard').waitFor({ timeout: 6000 });
  } catch (error) {
    throw new Error('Annotated sample could not be analyzed: ' + await page.locator('#hwError').textContent(), { cause: error });
  }
  assert.equal(await page.locator('#hwSimilarity').textContent(), '100.0%');
  assert.deepEqual(requests, []);
});

test('reset clears patient controls and drops results when an in-flight PDF resumes', async t => {
  const { page } = await openApp(t, 'QuickDASH');
  await enterAnswers(page, 'qdcore', Array(10).fill(4));
  await page.getByRole('button', { name: 'Compute Scores' }).click();
  await page.locator('[data-tool=datetime]').click();
  await page.locator('[data-tab=age]').click();
  await page.locator('#birthDate').fill('2018-02-01');
  await page.locator('#ageAtDate').fill('2026-03-01');
  await page.getByRole('button', { name: 'Calculate Age' }).click();
  await page.locator('[data-tool=handwriting]').click();
  await page.locator('#expectedText').fill('SYNTHETIC SESSION MARKER');
  await page.locator('#hwModelFile').setInputFiles(pdfSample(['CAT']));
  await page.locator('#hwStudentFile').setInputFiles(await imageSample(page, 'DOG'));
  let workerStarted, releaseWorker;
  const started = new Promise(resolve => { workerStarted = resolve; });
  const released = new Promise(resolve => { releaseWorker = resolve; });
  await page.route('**/pdf.worker.min.mjs', async route => {
    workerStarted();
    await released;
    await route.continue().catch(() => {});
  });
  try {
    await page.locator('#hwAnalyzeButton').click();
    await started;
    assert.equal(await page.locator('#hwAnalyzeButton').isDisabled(), true);
    await page.locator('#clearSessionButton').click();
    assert.match(await page.locator('#sessionStatus').textContent(), /cleared/);
  } finally {
    releaseWorker();
  }
  assert.equal(await page.locator('#expectedText').inputValue(), '');
  assert.equal(await page.locator('#hwModelFile').evaluate(field => field.files.length), 0);
  assert.equal(await page.locator('#hwStudentFile').evaluate(field => field.files.length), 0);
  assert.equal(await page.locator('#birthDate').inputValue(), '');
  assert.equal(await page.locator('#ageDisplay').textContent(), '');
  assert.equal(await page.locator('#qdSummary').textContent(), '');
  assert.equal(await page.locator('#qdcore_0_4').isChecked(), false);
  await page.locator('#hwModelFile').setInputFiles(await imageSample(page, 'ABC'));
  await page.locator('#hwStudentFile').setInputFiles(await imageSample(page, 'ABC'));
  await page.locator('#hwAnalyzeButton').click();
  await page.locator('#hwResultsCard').waitFor({ timeout: 7500 });
  assert.match(await page.locator('#hwSummary').textContent(), /100\.0%/);
  assert.equal(await page.locator('#hwError').isHidden(), true);
});

test('switching tools cancels handwriting work and leaves the current patient controls available', async t => {
  const { page } = await openApp(t, 'Handwriting Match Tool');
  await page.locator('#hwModelFile').setInputFiles(pdfSample(['CAT']));
  await page.locator('#hwStudentFile').setInputFiles(await imageSample(page, 'CAT'));
  await page.locator('#hwAnalyzeButton').click();
  await page.locator('[data-tool=datetime]').click();
  await page.locator('[data-tool=handwriting]').click();
  assert.equal(await page.locator('#hwAnalyzeButton').isEnabled(), true);
  assert.equal(await page.locator('#hwResultsCard').isHidden(), true);
  assert.equal(await page.locator('#hwModelFile').evaluate(field => field.files.length), 1);
});

test('the two upper-limb reference tools identify the published hand conventions', async t => {
  const { page } = await openApp(t, 'Hand Strength Norms');
  await page.locator('#hsAge').fill('22');
  await page.locator('#hsGender').selectOption('male');
  await page.getByRole('button', { name: 'Calculate Norms' }).click();
  const grip = page.locator('#hsRows tr').filter({ hasText: 'Grip' });
  assert.match(await grip.textContent(), /121\.0 ± 20\.6 lb/);
  assert.match(await grip.textContent(), /104\.5 ± 21\.8 lb/);
  assert.match(await grip.textContent(), /Table 2/);
  await page.locator('[data-tool=pegnorms]').click();
  await page.locator('#pegAge').fill('8');
  await page.locator('#pegGender').selectOption('female');
  await page.getByRole('button', { name: 'Get Normative Values' }).click();
  assert.match(await page.locator('#pegNormsGrid').textContent(), /18\.7 ± 1\.9 sDominant hand/);
  assert.match(await page.locator('#pegRowSource').textContent(), /Poole/);
  await page.locator('#pegAge').fill('21');
  await page.getByRole('button', { name: 'Get Normative Values' }).click();
  assert.match(await page.locator('#pegNormsGrid').textContent(), /16\.04 ± 1\.82 sRight hand/);
  assert.match(await page.locator('#pegRowSource').textContent(), /Grice/);
  await page.locator('#pegAge').fill('20');
  assert.equal(await page.locator('#pegResults').isHidden(), true);
});

test('all developmental domains populate in infancy and reject a future birth date', async t => {
  const { page } = await openApp(t, 'Developmental Milestones', { timezoneId: 'America/Chicago' });
  await page.clock.setFixedTime(new Date('2026-03-31T18:00:00Z'));
  for (const [birth, label] of [['2026-02-28', /upcoming.*2 months/i], ['2026-01-31', /CDC checklist.*2 months/],
    ['2025-12-31', /CDC checklist.*2 months/], ['2025-11-30', /CDC checklist.*4 months/]]) {
    await page.locator('#dmBirthDate').fill(birth);
    await page.getByRole('button', { name: 'Calculate Milestones' }).click();
    assert.match(await page.locator('#dmChecklistAge').textContent(), label);
    assert.equal(await page.locator('#dmDomains ul').count(), 4);
    for (const list of await page.locator('#dmDomains ul').all()) assert.ok(await list.locator('li').count() > 0);
  }
  await page.locator('#dmBirthDate').fill('2026-04-01');
  await page.getByRole('button', { name: 'Calculate Milestones' }).click();
  assert.match(await page.locator('#dmError').textContent(), /on or before today/);
  assert.equal(await page.locator('#dmAgeCard').isHidden(), true);
});

test('clipboard failure shows a manual-copy message and leaves scores available', async t => {
  const { page } = await openApp(t, 'QuickDASH');
  await enterAnswers(page, 'qdcore', Array(10).fill(2));
  await page.getByRole('button', { name: 'Compute Scores' }).click();
  await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', {
    value: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
  }));
  await page.locator('#qdCopyButton').click();
  assert.match(await page.locator('#qdCopyStatus').textContent(), /Could not copy/);
  assert.match(await page.locator('#qdSummary').textContent(), /QuickDASH 25/);
});

test('narrow layouts remain usable and scoring controls respond to keyboard', async t => {
  const { page } = await openApp(t, 'QuickDASH', { viewport: { width: 480, height: 800 } });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflow, false);
  const first = page.locator('#qdcore_0_1');
  await first.focus();
  await page.keyboard.press('Space');
  assert.equal(await first.isChecked(), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#qdcore_0_2').isChecked(), true);
});
