import { handwritingLimits } from '../handwriting-input.mjs';

const vendor = new URL('../../vendor/pdfjs/', import.meta.url);

async function destroyPDF(task, worker, port) {
  // Cancel promptly even when a damaged document has left the worker unresponsive.
  let timer;
  try {
    await Promise.race([
      task?.destroy().catch(() => {}),
      new Promise(resolve => { timer = setTimeout(resolve, 300); }),
    ]);
  } finally {
    clearTimeout(timer);
    worker?.destroy();
    port.terminate();
  }
}

export async function renderPDF(file, pageNumber, signal) {
  if (!Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > handwritingLimits.pdfPages) {
    throw new Error('Enter a PDF page number from 1 to 100.');
  }
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const header = new TextDecoder('ascii').decode(data.subarray(0, 1024));
  if (!header.includes('%PDF-')) throw new Error('The file has no PDF header.');

  const pdfjs = await import(new URL('pdf.min.mjs', vendor));
  signal.throwIfAborted();
  pdfjs.GlobalWorkerOptions.rendererSrc = new URL('pdf.renderer.min.mjs', vendor).href;
  const port = new Worker(new URL('pdf.worker.min.mjs', vendor), { type: 'module' });
  // A supplied worker avoids PDF.js falling back to parsing untrusted files on the UI thread.
  const worker = new pdfjs.PDFWorker({ port });
  let loading, rendering, canvas, rejectStop;
  const stopped = new Promise((_, reject) => { rejectStop = reject; });
  const onAbort = () => rejectStop(signal.reason);
  port.addEventListener('error', () => rejectStop(new Error('The local PDF worker could not start.')), { once: true });
  signal.addEventListener('abort', onAbort, { once: true });

  try {
    loading = pdfjs.getDocument({
      worker, data,
      cMapUrl: new URL('cmaps/', vendor).href,
      standardFontDataUrl: new URL('standard_fonts/', vendor).href,
      iccUrl: new URL('iccs/', vendor).href,
      wasmUrl: new URL('wasm/', vendor).href,
      useWorkerFetch: true,
      useWasm: false,
      enableXfa: false,
      disableFontFace: true,
      useSystemFonts: false,
      maxImageSize: handwritingLimits.rasterPixels,
      canvasMaxAreaInBytes: handwritingLimits.rasterPixels * 4,
      stopAtErrors: true,
    });
    loading.onPassword = () => rejectStop(new Error('Password-protected PDFs are unsupported. Use an unlocked copy or an image.'));

    const document = await Promise.race([loading.promise, stopped]);
    if (document.numPages > handwritingLimits.pdfPages) throw new Error('Use a PDF containing 100 pages or fewer.');
    if (pageNumber > document.numPages) throw new Error(`Choose a page from 1 to ${document.numPages} for this PDF.`);
    const page = await Promise.race([document.getPage(pageNumber), stopped]);
    const original = page.getViewport({ scale: 1 });
    const longest = Math.max(original.width, original.height);
    if (![original.width, original.height].every(size => Number.isFinite(size) && size > 0)
        || longest > handwritingLimits.pdfPoints) {
      throw new Error('The PDF page dimensions are unsupported.');
    }

    const viewport = page.getViewport({ scale: Math.min(2, handwritingLimits.pdfRenderEdge / longest) });
    canvas = globalThis.document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    // Rasterize existing ink appearances without loading any interactive annotation layer.
    rendering = page.render({ canvas, viewport, background: '#ffffff', annotationMode: pdfjs.AnnotationMode.ENABLE_FORMS });
    await Promise.race([rendering.promise, stopped]);
    return await createImageBitmap(canvas);
  } catch (error) {
    if (['InvalidPDFException', 'UnknownErrorException', 'FormatError'].includes(error.name)) {
      throw new Error('This PDF could not be read. Choose a valid PDF or export the page as an image.');
    }
    throw error;
  } finally {
    signal.removeEventListener('abort', onAbort);
    rendering?.cancel();
    await destroyPDF(loading, worker, port);
    if (canvas) canvas.width = canvas.height = 0;
  }
}
