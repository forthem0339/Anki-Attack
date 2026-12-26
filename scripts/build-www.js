// Menyalin HANYA file yang dipakai aplikasi ke folder www/ (data/csv, tools, *.md, node_modules tidak ikut → APK lebih kecil).
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'www');
const INCLUDE = ['index.html', 'css', 'js', 'fonts', 'assets'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const item of INCLUDE) {
  const src = path.join(root, item);
  if (!fs.existsSync(src)) { console.error('✗ tidak ditemukan: ' + item); process.exit(1); }
  fs.cpSync(src, path.join(out, item), { recursive: true, filter: s => !/[\\/]assets[\\/]icon-[^\\/]*$/.test(s) });  // PNG ikon tidak ikut ke APK
}

/* ── Bundel + minify (butuh devDependency "esbuild"; bila belum terpasang, www/ tetap berisi file asli seperti sebelumnya) ──
   Hasil: 1 file JS + 1 file CSS (bukan 57 + 22 file terpisah) → parse lebih cepat, bacaan file lebih sedikit, APK lebih kecil.
   Urutan file = urutan di index.html (penting, lihat komentar di index.html). Nama global tingkat-atas TIDAK diubah. */
(function bundle() {
  let esbuild;
  try { esbuild = require('esbuild'); } catch (e) { console.log('• esbuild belum terpasang → www/ berisi file asli (npm i -D esbuild untuk bundel+minify)'); return; }
  const htmlPath = path.join(out, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');
  const js = [...html.matchAll(/<script src="([^"]+)"><\/script>\s*/g)].map(m => m[1]);
  const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">\s*/g)].map(m => m[1]);
  if (!js.length || !css.length) { console.log('• tidak ada <script src>/<link> untuk dibundel'); return; }
  const rd = f => fs.readFileSync(path.join(out, f), 'utf8');
  const jsSrc = js.map(f => '/* ' + f + ' */\n' + rd(f) + '\n;').join('\n');
  const cssSrc = css.map(f => rd(f)).join('\n');
  const j = esbuild.transformSync(jsSrc, { loader: 'js', minify: true, target: 'es2019', charset: 'utf8', legalComments: 'none' });
  const c = esbuild.transformSync(cssSrc, { loader: 'css', minify: true, charset: 'utf8', legalComments: 'none' });
  fs.writeFileSync(path.join(out, 'js/app.min.js'), j.code);
  fs.writeFileSync(path.join(out, 'css/app.min.css'), c.code);   // tetap di css/ → url('../fonts/...') tetap benar
  let first = true;
  html = html.replace(/<script src="[^"]+"><\/script>\s*/g, () => { if (first) { first = false; return '<script src="js/app.min.js"></script>\n'; } return ''; });
  let firstC = true;
  html = html.replace(/<link rel="stylesheet" href="[^"]+">\s*/g, () => { if (firstC) { firstC = false; return '<link rel="stylesheet" href="css/app.min.css">\n'; } return ''; });
  fs.writeFileSync(htmlPath, html);
  for (const f of js) fs.rmSync(path.join(out, f), { force: true });
  for (const f of css) fs.rmSync(path.join(out, f), { force: true });
  (function prune(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { prune(path.join(d, e.name)); if (!fs.readdirSync(path.join(d, e.name)).length) fs.rmdirSync(path.join(d, e.name)); } })(path.join(out, 'js'));
  console.log(`✓ bundel: JS ${js.length} file → ${(j.code.length / 1024).toFixed(0)} KB, CSS ${css.length} file → ${(c.code.length / 1024).toFixed(0)} KB`);
})();

let files = 0, bytes = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else { files++; bytes += fs.statSync(p).size; }
  }
})(out);
console.log(`✓ www/ siap: ${files} file, ${(bytes / 1048576).toFixed(2)} MB`);
