import { packager } from '@electron/packager';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const dist = path.join(root, 'dist');
const platform = process.platform;
const arch = process.arch;
const staging = await mkdtemp(path.join(dist, 'app-stage-'));

try {
  await mkdir(path.join(staging, 'dist'), { recursive: true });
  const { name, productName, version, description, main, author } = manifest;
  await Promise.all([
    writeFile(path.join(staging, 'package.json'), JSON.stringify({ name, productName, version, description, main, author, private: true })),
    cp(path.join(root, 'main.js'), path.join(staging, 'main.js')),
    cp(path.join(dist, 'web'), path.join(staging, 'dist', 'web'), { recursive: true }),
  ]);

  const [output] = await packager({
    dir: staging,
    name: 'ClinicalToolsSuite',
    executableName: 'ClinicalToolsSuite',
    appVersion: version,
    electronVersion: manifest.devDependencies.electron,
    out: path.join(dist, 'desktop'),
    platform,
    arch,
    icon: platform === 'win32' ? path.join(root, 'assets', 'icon.ico') : undefined,
    asar: true,
    overwrite: true,
    prune: false,
    win32metadata: { ProductName: productName, FileDescription: description },
  });
  process.stdout.write(output + '\n');
} finally {
  await rm(staging, { recursive: true, force: true });
}
