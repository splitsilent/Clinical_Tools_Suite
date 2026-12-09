const { readFileSync } = require('node:fs');
const path = require('node:path');

async function imageSample(page, text, name = 'sample.png', mimeType = 'image/png') {
  const encoded = await page.evaluate(({ value, type }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 280, 100);
    ctx.fillStyle = 'black';
    ctx.font = '45px monospace';
    Array.from(value).forEach((character, index) => ctx.fillText(character, 22 + index * 50, 66));
    return canvas.toDataURL(type).split(',')[1];
  }, { value: text, type: mimeType });
  return { name, mimeType, buffer: Buffer.from(encoded, 'base64') };
}

// Minimal synthetic PDF with ordinary text and a separate content stream for each page.
function pdfSample(texts, { width = 360, height = 144, ink = false } = {}) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${texts.length} /Kids [${texts.map((_, index) => (index * 2 + 4) + ' 0 R').join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  texts.forEach((text, index) => {
    const stream = `BT /F1 42 Tf 35 58 Td (${text}) Tj ET`;
    const annotation = ink && index === 0 ? ` /Annots [${texts.length * 2 + 4} 0 R]` : '';
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${index * 2 + 5} 0 R${annotation} >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  });
  if (ink) {
    const appearance = '0 0 0 RG 5 w 10 10 m 30 60 l 55 10 l S 18 30 m 46 30 l S';
    objects.push(
      `<< /Type /Annot /Subtype /Ink /Rect [35 35 100 105] /InkList [[45 45 65 95 90 45] [53 65 81 65]] /F 4 /AP << /N ${objects.length + 2} 0 R >> >>`,
      `<< /Type /XObject /Subtype /Form /BBox [0 0 65 70] /Length ${appearance.length} >>\nstream\n${appearance}\nendstream`,
    );
  }
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return { name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf) };
}

function encryptedPDF() {
  const buffer = Buffer.from(readFileSync(path.join(__dirname, 'fixtures', 'encrypted-pdf.base64'), 'ascii'), 'base64');
  return { name: 'locked.pdf', mimeType: 'application/pdf', buffer };
}

module.exports = { imageSample, pdfSample, encryptedPDF };
