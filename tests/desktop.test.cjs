const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, readdir, readFile, rm } = require('node:fs/promises');
const { createServer } = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { _electron: electron } = require('playwright');
const { imageSample, pdfSample } = require('./samples.cjs');

const application = path.resolve(__dirname, '..');
const syntheticMarker = 'CTS SYNTHETIC PATIENT QA MARKER 86743';

async function launch(t, flags = []) {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'clinical-suite-test-'));
  let app;
  t.after(async () => {
    await app?.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  });
  const executablePath = process.env.CTS_ELECTRON_BIN;
  const args = ['--user-data-dir=' + profile, ...flags];
  if (!process.env.DISPLAY && process.platform === 'linux') args.push('--ozone-platform=headless', '--disable-gpu');
  if (!executablePath) args.push(application);
  app = await electron.launch({ args, executablePath, chromiumSandbox: true, timeout: 20000 });
  const page = await app.firstWindow({ timeout: 10000 });
  await page.locator('html[data-ready=true]').waitFor({ state: 'attached', timeout: 10000 });
  return { app, page, profile };
}

test('Electron runs sandboxed and blocks outbound requests, popups, navigation and permissions', { timeout: 40_000 }, async t => {
  const { app, page } = await launch(t);
  const config = await app.evaluate(({ BrowserWindow }) => {
    const web = BrowserWindow.getAllWindows()[0].webContents;
    const prefs = web.getLastWebPreferences();
    return {
      sandbox: prefs.sandbox,
      noSandboxSwitch: process.argv.includes('--no-sandbox'),
      nodeIntegration: prefs.nodeIntegration,
      contextIsolation: prefs.contextIsolation,
      webSecurity: prefs.webSecurity,
      storage: web.session.getStoragePath() ?? null,
    };
  });
  assert.deepEqual(config, {
    sandbox: true, noSandboxSwitch: false, nodeIntegration: false, contextIsolation: true, webSecurity: true, storage: null,
  });
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined');

  let hits = 0;
  const server = createServer((_request, response) => { hits++; response.end('local verification'); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const external = 'http://127.0.0.1:' + server.address().port + '/';
  const requestResult = await app.evaluate(async ({ BrowserWindow }, url) => {
    const { session } = BrowserWindow.getAllWindows()[0].webContents;
    try {
      await session.fetch(url, { signal: AbortSignal.timeout(3000) });
      return null;
    } catch (error) {
      return error.message;
    }
  }, external);
  assert.match(requestResult, /ERR_BLOCKED_BY_CLIENT/);
  assert.equal(await page.evaluate(url => window.open(url) === null, external), true);
  assert.deepEqual(await page.evaluate(url => Promise.all([
    fetch(url).then(() => 'allowed', () => 'blocked'),
    new Promise(resolve => navigator.geolocation.getCurrentPosition(
      () => resolve(0),
      error => resolve(error.code),
      { timeout: 3000 },
    )),
  ]), external), ['blocked', 1]);

  await page.evaluate(url => {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = 'Local verification';
    link.id = 'navigation-test';
    document.body.prepend(link);
  }, external);
  await page.locator('#navigation-test').click({ noWaitAfter: true, timeout: 5000 });
  assert.equal(page.url(), 'clinical://tools/index.html');
  assert.equal(hits, 0);
});

test('Electron handles local PDF and raster samples, then clears the session', { timeout: 40_000 }, async t => {
  const { app, page, profile } = await launch(t);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.locator('[data-tool=handwriting]').click();
  await page.locator('#expectedText').fill(syntheticMarker);
  await page.locator('#hwModelFile').setInputFiles(pdfSample(['CAT']));
  await page.locator('#hwStudentFile').setInputFiles(await imageSample(page, 'CAT', 'camera.jpg', 'image/jpeg'));
  await page.locator('#hwAnalyzeButton').click();
  await page.locator('#hwResultsCard').waitFor({ timeout: 12_000 }).catch(async error => {
    throw new Error('Bundled sample analysis failed: ' + await page.locator('#hwError').textContent(), { cause: error });
  });
  assert.match(await page.locator('#hwSummary').textContent(), /Not assessed/);
  await page.locator('#clearSessionButton').click();
  assert.equal(await page.locator('#hwSummary').textContent(), '');
  assert.equal(await page.locator('#expectedText').inputValue(), '');
  assert.equal(await page.locator('#hwResultsCard').isHidden(), true);
  const cleared = await page.locator('#hwModelPreview').evaluate(canvas =>
    canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.every(byte => byte === 0));
  assert.equal(cleared, true);

  const cacheSize = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.session.getCacheSize());
  assert.equal(cacheSize, 0);
  assert.deepEqual(pageErrors, []);
  // Check only the disposable profile used by this test for the synthetic session marker.
  for (const entry of await readdir(profile, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name === 'LOCK') continue;
    const file = path.join(entry.parentPath, entry.name);
    try {
      const content = await readFile(file);
      assert.equal(content.includes(syntheticMarker), false, 'Synthetic data persisted in ' + entry.name);
    } catch (error) {
      if (error.code !== 'EBUSY') throw error;
    }
  }
});

test('Electron exposes only the sanitized write needed for explicit QuickDASH copying', { timeout: 40_000 }, async t => {
  const { app, page } = await launch(t);
  await page.locator('[data-tool=quickdash]').click();
  for (let index = 0; index < 10; index++) {
    await page.locator(`label[for="qdcore_${index}_2"]`).click();
  }
  await page.getByRole('button', { name: 'Compute Scores' }).click();
  await page.locator('#qdCopyButton').click();
  await page.getByText('Summary copied to clipboard.', { exact: true }).waitFor({ timeout: 6000 });
  const text = await app.evaluate(({ clipboard }) => clipboard.readText());
  assert.match(text, /QuickDASH 25/);
  assert.doesNotMatch(text, /Patient context/);
  const rendererCanRead = await page.evaluate(() => navigator.clipboard.readText().then(() => true, () => false));
  assert.equal(rendererCanRead, false);
});

test('the installed desktop exposes all eight tools and supports keyboard scoring at 125% scaling', { timeout: 45_000 }, async t => {
  const { app, page } = await launch(t, ['--force-device-scale-factor=1.25']);
  const outbound = [];
  page.on('request', request => {
    if (request.url().startsWith('http:') || request.url().startsWith('https:')) outbound.push(request.url());
  });
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(650, 800));
  assert.equal(await page.evaluate(() => window.devicePixelRatio), 1.25);

  await page.locator('#startDate').fill('2026-02-01');
  await page.locator('#endDate').fill('2026-03-01');
  await page.locator('[data-action=calculateDifference]').click();
  assert.match(await page.locator('#differenceGrid').textContent(), /1Whole months/);

  await page.locator('[data-tool=handstrength]').click();
  await page.locator('#hsAge').fill('22');
  await page.locator('#hsGender').selectOption('male');
  await page.locator('[data-action=calculateHandStrength]').click();
  assert.match(await page.locator('#hsRows').textContent(), /121\.0 ± 20\.6 lb/);

  await page.locator('[data-tool=pegnorms]').click();
  await page.locator('#pegAge').fill('8');
  await page.locator('#pegGender').selectOption('female');
  await page.locator('[data-action=calculatePegNorms]').click();
  assert.match(await page.locator('#pegNormsGrid').textContent(), /18\.7 ± 1\.9 s/);

  await page.locator('[data-tool=bbt]').click();
  await page.locator('#bbtAge').fill('7.5');
  await page.locator('#bbtSex').selectOption('male');
  await page.locator('#bbtScore').fill('55');
  await page.locator('#bbtCalcBtn').click();
  assert.equal(await page.locator('#bbtAgeBin').textContent(), '6–7');

  await page.locator('[data-tool=rom]').click();
  await page.locator('#romJoint').selectOption('el_ext');
  await page.locator('#romMeasured').fill('30');
  await page.locator('#romCalcBtn').click();
  assert.match(await page.locator('#romNumbers').textContent(), /30° lacking extension/);

  await page.locator('[data-tool=milestones]').click();
  await page.clock.setFixedTime(new Date('2026-03-31T18:00:00Z'));
  await page.locator('#dmBirthDate').fill('2026-01-15');
  await page.locator('[data-action=dmCompute]').click();
  assert.match(await page.locator('#dmChecklistAge').textContent(), /2 months/);
  assert.equal(await page.locator('#dmDomains ul').count(), 4);

  await page.locator('[data-tool=handwriting]').click();
  assert.equal(await page.locator('#hwAnalyzeButton').isVisible(), true);
  await page.locator('[data-tool=quickdash]').click();
  const radio = page.locator('#qdcore_0_1');
  await radio.focus();
  await page.keyboard.press('Space');
  assert.equal(await radio.isChecked(), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#qdcore_0_2').isChecked(), true);
  assert.deepEqual(outbound, []);
});
