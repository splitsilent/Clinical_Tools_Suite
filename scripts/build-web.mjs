import { cp, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const destination = path.join(dist, 'web');
const pdfjs = path.join(root, 'node_modules', 'pdfjs-dist');

await mkdir(dist, { recursive: true });
const staging = await mkdtemp(path.join(dist, 'web-'));

try {
  const vendor = path.join(staging, 'vendor', 'pdfjs');
  await mkdir(path.join(vendor, 'wasm'), { recursive: true });
  await Promise.all([
    ...['index.html', 'src', 'assets'].map(file => cp(path.join(root, file), path.join(staging, file), { recursive: true })),
    ...['LICENSE', 'cmaps', 'standard_fonts', 'iccs'].map(file => cp(path.join(pdfjs, file), path.join(vendor, file), { recursive: true })),
    ...['jbig2_nowasm_fallback.js', 'openjpeg_nowasm_fallback.js', 'LICENSE_JBIG2', 'LICENSE_OPENJPEG',
      'LICENSE_PDFJS_JBIG2', 'LICENSE_PDFJS_OPENJPEG'].map(file =>
      cp(path.join(pdfjs, 'wasm', file), path.join(vendor, 'wasm', file))),
    ...['pdf.min.mjs', 'pdf.worker.min.mjs', 'pdf.renderer.min.mjs'].map(file => cp(path.join(pdfjs, 'build', file), path.join(vendor, file))),
  ]);
  await rm(destination, { recursive: true, force: true });
  await rename(staging, destination);
} finally {
  await rm(staging, { recursive: true, force: true });
}
