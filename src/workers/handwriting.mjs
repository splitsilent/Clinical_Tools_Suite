import { rasterFormat, validateDimensions, validateFile } from '../handwriting-input.mjs';

const workingSize = 512;
const previewSize = 256;
const glyphSize = 32;
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,?!:-;/()'\"";

function canvasOf(width, height = width) {
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

function grayscale(context, width, height, invert = false) {
  const image = context.getImageData(0, 0, width, height);
  let min = 255, max = 0, sum = 0, squared = 0;
  for (let offset = 0; offset < image.data.length; offset += 4) {
    const value = Math.round(0.299 * image.data[offset] + 0.587 * image.data[offset + 1] + 0.114 * image.data[offset + 2]);
    const pixel = invert ? 255 - value : value;
    image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = pixel;
    min = Math.min(min, pixel);
    max = Math.max(max, pixel);
    sum += pixel;
    squared += pixel * pixel;
  }
  const mean = sum / (width * height);
  const sd = Math.sqrt(Math.max(0, squared / (width * height) - mean * mean));
  return { image, min, max, threshold: Math.min(232, mean - 0.4 * sd) };
}

function inkBounds(image, threshold, left = 0, right = image.width - 1) {
  let minX = right, maxX = -1, minY = image.height, maxY = -1, count = 0;
  for (let y = 0; y < image.height; y++) {
    for (let x = left; x <= right; x++) {
      if (image.data[(y * image.width + x) * 4] >= threshold) continue;
      count++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  return count ? { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1, count } : null;
}

function estimateSkew({ data, width, height }, threshold) {
  let count = 0, sumX = 0, sumY = 0, sumXX = 0, sumYY = 0, sumXY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4] >= threshold) continue;
      count++;
      sumX += x;
      sumY += y;
      sumXX += x * x;
      sumYY += y * y;
      sumXY += x * y;
    }
  }
  if (count < 64) return 0;
  const horizontal = sumXX - sumX * sumX / count;
  const vertical = sumYY - sumY * sumY / count;
  const angle = 0.5 * Math.atan2(2 * (sumXY - sumX * sumY / count), horizontal - vertical);
  return Math.abs(angle) <= Math.PI / 9 ? angle : 0;
}

function drawFitted(context, source, bounds, size, padding = 0) {
  const { x, y, width, height } = bounds;
  const scale = (size - 2 * padding) / Math.max(width, height);
  const destWidth = width * scale;
  const destHeight = height * scale;
  context.drawImage(source, x, y, width, height,
    (size - destWidth) / 2, (size - destHeight) / 2, destWidth, destHeight);
}

async function acquireBitmap(input) {
  if (input instanceof ImageBitmap) return input;
  validateFile(input);
  const buffer = await input.arrayBuffer();
  const type = rasterFormat(buffer);
  try {
    return await createImageBitmap(new Blob([buffer], { type }));
  } catch {
    throw new Error('The image could not be decoded.');
  }
}

async function preprocess(input, { invert, autoNormalize }) {
  const bitmap = await acquireBitmap(input);
  const { canvas, context } = canvasOf(workingSize);
  try {
    validateDimensions(bitmap.width, bitmap.height);
    if (invert) {
      context.fillStyle = 'black';
      context.fillRect(0, 0, workingSize, workingSize);
    }
    drawFitted(context, bitmap, { x: 0, y: 0, width: bitmap.width, height: bitmap.height }, workingSize);
  } finally {
    bitmap.close();
  }
  let gray = grayscale(context, workingSize, workingSize, invert);
  context.putImageData(gray.image, 0, 0);
  let source = canvas;
  if (autoNormalize) {
    const angle = estimateSkew(gray.image, gray.threshold);
    if (angle !== 0) {
      const rotated = canvasOf(workingSize);
      rotated.context.translate(workingSize / 2, workingSize / 2);
      rotated.context.rotate(-angle);
      rotated.context.drawImage(canvas, -workingSize / 2, -workingSize / 2);
      gray = grayscale(rotated.context, workingSize, workingSize);
      source = rotated.canvas;
    }
  }
  const bounds = inkBounds(gray.image, gray.threshold);
  if (!bounds || bounds.count < 20 || gray.max - gray.min < 18) throw new Error('No clear foreground marks were detected.');

  const preview = canvasOf(previewSize);
  drawFitted(preview.context, source, bounds, previewSize, 10);
  const { image, min, max } = grayscale(preview.context, previewSize, previewSize);
  if (autoNormalize && max > min) {
    for (let offset = 0; offset < image.data.length; offset += 4) {
      const pixel = Math.round(255 * (image.data[offset] - min) / (max - min));
      image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = pixel;
    }
  }
  preview.context.putImageData(image, 0, 0);
  return { image, canvas: preview.canvas };
}

function distanceAtOffset(a, b, dx, dy) {
  let total = 0, count = 0;
  // Include strokes shifted beyond either image's bounds.
  const size = a.width;
  for (let y = Math.min(0, -dy); y < Math.max(size, size - dy); y++) {
    const rowA = y >= 0 && y < size;
    const yB = y + dy;
    const rowB = yB >= 0 && yB < size;
    for (let x = Math.min(0, -dx); x < Math.max(size, size - dx); x++) {
      const xB = x + dx;
      const pa = rowA && x >= 0 && x < size ? a.data[(y * size + x) * 4] : 255;
      const pb = rowB && xB >= 0 && xB < size ? b.data[(yB * size + xB) * 4] : 255;
      if (Math.min(pa, pb) >= 225) continue;
      total += Math.abs(pa - pb);
      count++;
    }
  }
  return count ? total / count : 255;
}

function compareVisual(a, b, shift) {
  let meanDiff = Infinity;
  for (let dy = -shift; dy <= shift; dy++) {
    for (let dx = -shift; dx <= shift; dx++) meanDiff = Math.min(meanDiff, distanceAtOffset(a, b, dx, dy));
  }
  return { meanDiff, similarity: 1 - meanDiff / 255 };
}

function glyphFrom(source, bounds) {
  const glyph = canvasOf(glyphSize);
  drawFitted(glyph.context, source, bounds, glyphSize, 2);
  return glyph.context.getImageData(0, 0, glyphSize, glyphSize);
}

function extractGlyphs({ image, canvas }) {
  const glyphs = [];
  let start = null;
  for (let x = 0; x <= image.width; x++) {
    let dark = 0;
    for (let y = 0; x < image.width && y < image.height; y++) {
      if (image.data[(y * image.width + x) * 4] < 200) dark++;
    }
    if (dark > 2) {
      start ??= x;
    } else if (start !== null) {
      if (x - start >= 3) {
        const bounds = inkBounds(image, 200, start, x - 1);
        if (bounds) glyphs.push(glyphFrom(canvas, bounds));
      }
      start = null;
    }
  }
  return glyphs;
}

function makeTemplates() {
  return Array.from(alphabet, char => {
    const source = canvasOf(60);
    source.context.fillStyle = '#000';
    source.context.font = '42px monospace';
    source.context.textBaseline = 'middle';
    source.context.textAlign = 'center';
    source.context.fillText(char, 30, 31);
    const image = source.context.getImageData(0, 0, 60, 60);
    return { char, image: glyphFrom(source.canvas, inkBounds(image, 200)) };
  });
}

function recognize(glyph, templates) {
  let best = { char: null, score: 0 }, second = 0;
  for (const { char, image } of templates) {
    const score = 1 - distanceAtOffset(glyph, image, 0, 0) / 255;
    if (score > best.score) {
      second = best.score;
      best = { char, score };
    } else {
      second = Math.max(second, score);
    }
  }
  return best.score >= 0.5 && best.score - second >= 0.035 ? best.char : null;
}

function compareLetters(modelGlyphs, studentGlyphs, options) {
  const expected = Array.from(options.expected.replace(/\s/gu, ''));
  const templates = options.ocr ? makeTemplates() : null;
  const modelText = expected.length ? expected : templates && modelGlyphs.map(glyph => recognize(glyph, templates));
  const studentText = templates && studentGlyphs.map(glyph => recognize(glyph, templates));
  const rows = Array.from({ length: Math.max(modelGlyphs.length, studentGlyphs.length) }, (_, index) => {
    const model = modelGlyphs[index] ?? null;
    const student = studentGlyphs[index] ?? null;
    return {
      label: model ? modelText?.[index] ?? '—' : '—',
      model, student,
      similarity: model && student ? compareVisual(model, student, 0).similarity : null,
    };
  });
  return { rows, modelText, studentText };
}

self.addEventListener('message', async ({ data: { model, student, options } }) => {
  try {
    const processed = [];
    for (const [name, input] of [['Model', model], ['Student', student]]) {
      try {
        processed.push(await preprocess(input, options));
      } catch (error) {
        throw new Error(`${name} sample: ${error.message}`);
      }
    }
    const [modelSample, studentSample] = processed;
    const visual = compareVisual(modelSample.image, studentSample.image, options.shift ? 6 : 0);
    const letters = compareLetters(extractGlyphs(modelSample), extractGlyphs(studentSample), options);
    const buffers = [modelSample.image.data.buffer, studentSample.image.data.buffer];
    for (const row of letters.rows) {
      if (row.model) buffers.push(row.model.data.buffer);
      if (row.student) buffers.push(row.student.data.buffer);
    }
    self.postMessage({ model: modelSample.image, student: studentSample.image, visual, ...letters }, buffers);
  } catch (error) {
    self.postMessage({ error: error.message || 'Sample analysis could not finish.' });
  }
}, { once: true });
