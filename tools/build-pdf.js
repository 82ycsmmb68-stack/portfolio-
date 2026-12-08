const { chromium } = require('playwright');
// Renders each page to A4 PDF (print stylesheet). Usage: node tools/build-pdf.js OUT_DIR
// Then merge in order index, 04, 01, 02, 03 with pypdf and JPEG-recompress large images.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), BASE = 'https://82ycsmmb68-stack.github.io/portfolio-/';
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1100, height: 1400 } });
  // serve local files under the live URL so links in the PDF point to the real site
  await ctx.route(BASE + '**', r => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname.replace('/portfolio-/', '')) || 'index.html';
    const f = path.join(ROOT, rel);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    const ext = path.extname(f).slice(1);
    const types = { html: 'text/html', css: 'text/css', js: 'application/javascript', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml' };
    r.fulfill({ body: fs.readFileSync(f), contentType: types[ext] || 'application/octet-stream' });
  });
  const p = await ctx.newPage();
  for (const f of ['index', 'case-study-04', 'case-study-01', 'case-study-02', 'case-study-03']) {
    await p.goto(BASE + f + '.html', { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => document.querySelectorAll('img').forEach(i => i.loading = 'eager'));
    await p.waitForTimeout(800);
    await p.pdf({ path: `${out}/${f}.pdf`, format: 'A4', printBackground: true, preferCSSPageSize: true });
  }
  await b.close();
})();
