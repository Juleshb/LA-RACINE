import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function captureBulletinCanvas(element) {
  if (!element) throw new Error('Bulletin element not found');

  element.classList.add('is-pdf-export');
  // Let layout settle with export paddings before rasterizing
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const breakRatios = element.classList.contains('nursery-bulletin-sheet')
    ? rowBreakRatios(element)
    : [];

  try {
    const canvas = await html2canvas(element, {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      imageTimeout: 20000,
      width: element.offsetWidth,
      height: Math.max(element.scrollHeight, element.offsetHeight),
      windowWidth: Math.max(element.scrollWidth, element.offsetWidth),
      windowHeight: Math.max(element.scrollHeight, element.offsetHeight),
    });
    canvas.__pageBreaks = breakRatios;
    return canvas;
  } finally {
    element.classList.remove('is-pdf-export');
  }
}

function triggerDownload(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function rowBreakRatios(element) {
  const height = Math.max(element.scrollHeight, element.offsetHeight) || 1;
  const top = element.getBoundingClientRect().top;
  const ratios = [];
  element.querySelectorAll('.nursery-skill-row, .nursery-domain-row, .nursery-bulletin-bottom').forEach((node) => {
    const bottom = node.getBoundingClientRect().bottom - top;
    if (bottom > 0 && bottom < height) ratios.push(bottom / height);
  });
  return ratios;
}

/**
 * Place the whole bulletin on one A4 page.
 * The layout is unchanged; only the zoom shrinks so width and height both fit.
 */
function addCanvasOnSingleA4(pdf, canvas, { marginMm = 5 } = {}) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const maxWidth = pageWidth - marginMm * 2;
  const maxHeight = pageHeight - marginMm * 2;

  const widthScale = maxWidth / canvas.width;
  const heightScale = maxHeight / canvas.height;
  const scale = Math.min(widthScale, heightScale);
  const width = canvas.width * scale;
  const height = canvas.height * scale;
  const x = marginMm + (maxWidth - width) / 2;
  const y = marginMm;

  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  pdf.addImage(imgData, 'JPEG', x, y, width, height, undefined, 'SLOW');
}

/**
 * Nursery sheet: keep the type readable and place it on at most two A4 pages.
 * The cut falls after a table row when one is near the page end.
 */
function addCanvasOnTwoA4(pdf, canvas, { marginMm = 6, first = false, breakRatios = [] } = {}) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const maxWidth = pageWidth - marginMm * 2;
  const maxHeight = pageHeight - marginMm * 2;
  const widthScale = maxWidth / canvas.width;
  let scale = Math.min(widthScale, (maxHeight * 2) / canvas.height);
  const pageSlice = maxHeight / scale;

  let split = canvas.height;
  if (canvas.height > pageSlice + 4) {
    const ideal = Math.min(pageSlice, canvas.height * 0.62);
    let best = null;
    breakRatios.forEach((ratio) => {
      const y = ratio * canvas.height;
      if (y < canvas.height * 0.28 || y > canvas.height * 0.78) return;
      if (y > pageSlice + 2) return;
      if (best == null || Math.abs(y - ideal) < Math.abs(best - ideal)) best = y;
    });
    split = best == null ? Math.min(pageSlice, canvas.height) : best;
    const maxSlice = Math.max(split, canvas.height - split);
    scale = Math.min(widthScale, maxHeight / maxSlice);
  }

  const drawWidth = canvas.width * scale;
  const x = marginMm + (maxWidth - drawWidth) / 2;
  const slices = split >= canvas.height - 2 ? [0] : [0, split];

  slices.forEach((start, index) => {
    const end = index + 1 < slices.length ? slices[index + 1] : canvas.height;
    const sliceHeight = Math.max(1, Math.round(end - start));
    if (!(first && index === 0)) pdf.addPage('a4', 'portrait');
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceHeight;
    const ctx = slice.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, Math.round(start), canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
    const img = slice.toDataURL('image/jpeg', 0.95);
    pdf.addImage(img, 'JPEG', x, marginMm, drawWidth, sliceHeight * scale, undefined, 'SLOW');
  });
}

export function createBulletinPdf(isAnnual) {
  return new jsPDF({
    orientation: isAnnual ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
}

/** Add one captured bulletin. Nursery uses two clear A4 pages. The first page already exists. */
export function addBulletinPage(pdf, canvas, { first = false, isAnnual = false, nursery = false } = {}) {
  if (nursery) {
    addCanvasOnTwoA4(pdf, canvas, {
      marginMm: 6,
      first,
      breakRatios: canvas.__pageBreaks || [],
    });
    return;
  }
  if (!first) pdf.addPage('a4', isAnnual ? 'landscape' : 'portrait');
  addCanvasOnSingleA4(pdf, canvas, { marginMm: 5 });
}

/**
 * Capture a bulletin DOM node as one A4 page.
 * Tall bulletins are zoomed out so the full sheet stays on a single page.
 */
export async function downloadBulletinPdf(element, filename = 'bulletin-scolaire.pdf') {
  const sheet = element?.querySelector?.('.nursery-bulletin-sheet, .bulletin-scolaire-sheet') || element;
  const isAnnual = Boolean(sheet?.querySelector?.('.bulletin-is-annual') || sheet?.classList?.contains('bulletin-is-annual'));
  const nursery = Boolean(sheet?.classList?.contains('nursery-bulletin-sheet'));
  const canvas = await captureBulletinCanvas(sheet);
  const pdf = createBulletinPdf(isAnnual);
  addBulletinPage(pdf, canvas, { first: true, isAnnual, nursery });
  pdf.save(filename);
}

/**
 * Capture a bulletin DOM node as a high-quality JPEG download.
 */
export async function downloadBulletinJpeg(element, filename = 'bulletin-scolaire.jpg') {
  const sheet = element?.querySelector?.('.nursery-bulletin-sheet, .bulletin-scolaire-sheet') || element;
  const canvas = await captureBulletinCanvas(sheet);
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  triggerDownload(imgData, filename);
}
