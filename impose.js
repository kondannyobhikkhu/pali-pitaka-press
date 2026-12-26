// Booklet order: two half-size pages on each side of a sheet, in signatures of `sheets` sheets (0 = all in one fold).
// Fronts turned left, backs right, so a long-edge flip brings them level (as PaliPrint's make_book.py).
import { PDFDocument, degrees } from './vendor/pdf-lib.mjs';

export function sides(n, sheets) {
  const per = sheets ? 4 * sheets : Math.ceil(n / 4) * 4, out = [];
  for (let o = 0; o < n; o += per) {
    const p = Math.min(per, Math.ceil((n - o) / 4) * 4);
    for (let k = 0; k < p / 4; k++) {
      out.push([o + 1 + 2 * k, o + p - 2 * k, 90], [o + 2 + 2 * k, o + p - 1 - 2 * k, -90]);
    }
  }
  return out;
}

export async function impose(bytes, sheets) {
  const src = await PDFDocument.load(bytes, { parseSpeed: Infinity }), out = await PDFDocument.create();
  const n = src.getPageCount(), pages = await out.embedPdf(src, src.getPageIndices());
  const { width: w, height: h } = src.getPage(0).getSize();          // one half-size page
  const list = sides(n, sheets);
  for (const [upper, lower, turn] of list) {
    const sheet = out.addPage([h, 2 * w]);
    for (const [p, y] of [[upper, w], [lower, 0]]) {
      if (p > n) continue;
      sheet.drawPage(pages[p - 1], turn === 90 ? { x: h, y, rotate: degrees(90) } : { x: 0, y: y + w, rotate: degrees(-90) });
    }
  }
  return { bytes: await out.save({ objectsPerTick: Infinity }), sheets: list.length / 2 };
}
