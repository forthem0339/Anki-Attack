// Script pembantu otomatis untuk membuat snapshot backup di folder "history update/"
// Penggunaan: node scripts/backup-update.js "deskripsi-update"
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const historyRoot = path.join(root, 'history update');

const descRaw = process.argv.slice(2).join('_').trim() || 'UPDATE';
const cleanDesc = descRaw.replace(/[^a-zA-Z0-9_\-]/g, '_').toUpperCase();

const d = new Date();
const dateStr = [
  d.getFullYear(),
  String(d.getMonth() + 1).padStart(2, '0'),
  String(d.getDate()).padStart(2, '0')
].join('-');

const folderName = `${dateStr}_${cleanDesc}`;
const targetDir = path.join(historyRoot, folderName);

const ITEMS_TO_COPY = [
  'index.html',
  'css',
  'js',
  'fonts',
  'assets',
  'data',
  'scripts',
  'tools',
  'package.json',
  'package-lock.json',
  'capacitor.config.json',
  'IMPROVEMENTS.md',
  'KOTOBA-UI-GUIDE.md',
  'README.md',
  'ANDROID.md'
];

if (!fs.existsSync(historyRoot)) {
  fs.mkdirSync(historyRoot, { recursive: true });
}

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

console.log(`\n📦 Membuat backup update ke: "history update/${folderName}"`);

let totalFiles = 0;
for (const item of ITEMS_TO_COPY) {
  const src = path.join(root, item);
  const dest = path.join(targetDir, item);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, {
      recursive: true,
      filter: (s) => !/[\\/]history update[\\/]/.test(s)
    });
    totalFiles++;
    console.log(`  ✓ ${item}`);
  }
}

// Buat template file UPDATE_INFO.md di dalam folder backup bila belum ada
const updateInfoPath = path.join(targetDir, 'UPDATE_INFO.md');
if (!fs.existsSync(updateInfoPath)) {
  const template = `# UPDATE LOG: ${dateStr} — ${descRaw}

- **Tanggal:** ${dateStr}
- **Deskripsi:** ${descRaw}

## Ringkasan Perubahan:
- (Tuliskan detail perubahan di sini)

## File yang Diubah:
- (Daftar file yang dimodifikasi)
`;
  fs.writeFileSync(updateInfoPath, template, 'utf8');
}

console.log(`\n✅ Backup berhasil dibuat: ${totalFiles} item disalin ke "history update/${folderName}".\n`);
