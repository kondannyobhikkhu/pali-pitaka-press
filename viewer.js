// The preview: pdf.js pages with our own bar (page, zoom, fit, facing pages, full screen).
import * as pdfjsLib from './vendor/pdf.mjs';
globalThis.pdfjsLib = pdfjsLib;                   // pdf_viewer.mjs looks for it there
const { EventBus, PDFLinkService, PDFViewer } = await import('./vendor/pdf_viewer.mjs');
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.mjs', import.meta.url).href;

const $ = id => document.getElementById(id), box = $('pages'), zoom = $('zoom'), num = $('page-no');
const FITS = ['page-width', 'page-fit', 'page-actual'];
const eventBus = new EventBus(), linkService = new PDFLinkService({ eventBus });
const viewer = new PDFViewer({ container: box, viewer: box.firstElementChild, eventBus, linkService, removePageBorders: false });
linkService.setViewer(viewer);

let keep = { scale: 'page-width', facing: false }, task, turn = 0, sheets = false;
try { keep = { ...keep, ...JSON.parse(localStorage.getItem('viewer')) }; } catch { /* first visit */ }
const remember = () => { try { localStorage.setItem('viewer', JSON.stringify(keep)); } catch { /* private window */ } };

// Shows a PDF (bytes) at a page; print sheets are never set side by side.
export async function open(bytes, page = 1, printing = false) {
  const mine = ++turn;
  sheets = printing;
  if (task) { viewer.setDocument(null); linkService.setDocument(null); }
  await task?.destroy();
  if (mine !== turn) return;
  task = pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false });   // a copy: pdf.js takes the bytes away
  const pdf = await task.promise;
  if (mine !== turn) return;
  eventBus.on('pagesinit', () => {
    $('facing').parentElement.hidden = sheets;
    viewer.spreadMode = keep.facing && !sheets ? 2 : 0;   // 2: the cover alone, then 2-3, 4-5
    viewer.currentScaleValue = keep.scale;
    if (page > 1) viewer.currentPageNumber = Math.min(page, pdf.numPages);
    bar();
  }, { once: true });
  viewer.setDocument(pdf);
  linkService.setDocument(pdf);
  $('page-all').textContent = `of ${pdf.numPages}`;
}
export const pageNow = () => viewer.currentPageNumber;

function bar() {
  num.value = viewer.currentPageNumber;
  $('page-back').disabled = viewer.currentPageNumber <= 1;
  $('page-on').disabled = viewer.currentPageNumber >= viewer.pagesCount;
  const v = viewer.currentScaleValue, own = zoom.querySelector('[data-own]');
  const listed = [...zoom.options].some(o => o !== own && o.value === v);
  own.hidden = listed;
  if (!listed) { own.value = v; own.textContent = Math.round(viewer.currentScale * 100) + '%'; }
  zoom.value = v;
}
const setZoom = v => { viewer.currentScaleValue = v; };
eventBus.on('pagechanging', bar);
eventBus.on('scalechanging', () => { keep.scale = viewer.currentScaleValue; remember(); bar(); });

zoom.onchange = () => setZoom(zoom.value);
$('zoom-in').onclick = () => viewer.increaseScale();
$('zoom-out').onclick = () => viewer.decreaseScale();
$('page-back').onclick = () => viewer.previousPage();
$('page-on').onclick = () => viewer.nextPage();
num.onchange = () => { const n = parseInt(num.value, 10); if (n >= 1 && n <= viewer.pagesCount) viewer.currentPageNumber = n; bar(); };
$('facing').checked = keep.facing;
$('facing').onchange = e => {
  keep.facing = e.target.checked; remember();
  viewer.spreadMode = keep.facing ? 2 : 0;
  setZoom(keep.scale);
};
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('viewer').requestFullscreen();
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
box.addEventListener('wheel', e => {               // Ctrl + wheel, and pinching on a touchpad
  if (!e.ctrlKey) return;
  e.preventDefault();
  viewer.updateScale({ drawingDelay: 300, scaleFactor: Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 300), origin: [e.clientX, e.clientY] });
}, { passive: false });
new ResizeObserver(() => { if (viewer.pagesCount && FITS.includes(viewer.currentScaleValue)) setZoom(viewer.currentScaleValue); }).observe(box.parentElement);   // not box: its own scrollbars change its size
