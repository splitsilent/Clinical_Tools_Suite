export const handwritingLimits = {
  fileBytes: 25 * 1024 * 1024,
  rasterPixels: 20_000_000,
  rasterEdge: 8192,
  pdfPages: 100,
  pdfPoints: 14_400,
  pdfRenderEdge: 1400,
  textLength: 160,
  timeoutMs: 30_000,
};

function jpegDimensions(view) {
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 3 < view.byteLength && view.getUint8(offset++) === 0xff) {
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 2 >= view.byteLength) break;
    const marker = view.getUint8(offset++);
    if (marker === 0xd9 || marker === 0xda) break;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength) break;
    if (frameMarkers.has(marker) && length >= 8) {
      return [view.getUint16(offset + 5), view.getUint16(offset + 3)];
    }
    offset += length;
  }
  throw new Error('The JPEG header is invalid.');
}

function pngDimensions(view) {
  if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) {
    throw new Error('The PNG header is invalid.');
  }
  for (let offset = 8; offset + 12 <= view.byteLength;) {
    const chunk = view.getUint32(offset + 4);
    if (chunk === 0x6163544c) throw new Error('Use a still image instead of animated PNG.');
    if (chunk === 0x49444154) break;
    offset += view.getUint32(offset) + 12;
  }
  return [view.getUint32(16), view.getUint32(20)];
}

function webpDimensions(view) {
  const chunk = view.getUint32(12);
  if (chunk === 0x56503858 && view.byteLength >= 30) {
    if (view.getUint8(20) & 2) throw new Error('Use a still image instead of animated WebP.');
    const read24 = offset => view.getUint8(offset) + 256 * view.getUint8(offset + 1) + 65536 * view.getUint8(offset + 2);
    return [read24(24) + 1, read24(27) + 1];
  }
  if (chunk === 0x56503820 && view.byteLength >= 30
      && view.getUint8(23) === 0x9d && view.getUint16(24) === 0x012a) {
    return [view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff];
  }
  if (chunk === 0x5650384c && view.byteLength >= 25 && view.getUint8(20) === 0x2f) {
    const bits = view.getUint32(21, true);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  throw new Error('The WebP header is invalid.');
}

export function validateDimensions(width, height) {
  const { rasterEdge, rasterPixels } = handwritingLimits;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
      || width > rasterEdge || height > rasterEdge || width * height > rasterPixels) {
    throw new Error('Use an image under 20 megapixels with neither side longer than 8,192 pixels.');
  }
}

export function rasterFormat(buffer) {
  const view = new DataView(buffer);
  let type, dimensions;
  if (view.byteLength >= 24 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    type = 'image/png';
    dimensions = pngDimensions(view);
  } else if (view.byteLength >= 12 && view.getUint16(0) === 0xffd8) {
    type = 'image/jpeg';
    dimensions = jpegDimensions(view);
  } else if (view.byteLength >= 20 && view.getUint32(0) === 0x52494646 && view.getUint32(8) === 0x57454250) {
    type = 'image/webp';
    dimensions = webpDimensions(view);
  } else {
    throw new Error('Choose a PNG, JPEG, WebP or PDF file.');
  }
  validateDimensions(...dimensions);
  return type;
}

export function fileIsPDF(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function validateFile(file) {
  if (!file?.size) throw new Error('Choose a nonempty sample file.');
  if (file.size > handwritingLimits.fileBytes) throw new Error('Each file must be 25 MiB or smaller.');
}
