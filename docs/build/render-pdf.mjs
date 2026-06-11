// Render the styled strategy HTML to PDF using Playwright's bundled Chromium.
// Usage: node docs/build/render-pdf.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(here, 'Test-Strategy.html');
const pdfPath = join(here, '..', 'Test-Strategy.pdf');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle' });

await page.pdf({
  path: pdfPath,
  format: 'A4',
  printBackground: true,
  margin: { top: '18mm', bottom: '20mm', left: '16mm', right: '16mm' },
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate:
    '<div style="width:100%;font-size:8px;color:#888;padding:0 16mm;display:flex;justify-content:space-between;">' +
    '<span>FHB MCCE · DevOps – Testing · Group 8 — Search, Filtering &amp; Reports</span>' +
    '<span>Page <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
});

await browser.close();
console.log('wrote', pdfPath);
