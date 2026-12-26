// Menyetel proyek Android (folder android/) agar siap rilis. AMAN dijalankan berulang kali (idempotent).
// Dijalankan otomatis oleh: npm run android:add / npm run sync / npm run android
const fs = require('fs'), path = require('path');

const LOCK_PORTRAIT = false;          // false = AndroidManifest tetap unspecified + resizeableActivity=true agar OS tidak memaksa letterbox; orientasi dikunci per perangkat di MainActivity.java (HP <600dp portrait, tablet ≥600dp sensorLandscape)
const SPLASH_COLOR  = '#dcdedc';      // sama dengan latar layar loading aplikasi (tanpa kedip putih)

const root = path.resolve(__dirname, '..');
const A = path.join(root, 'android');
const main = path.join(A, 'app/src/main');
if (!fs.existsSync(main)) { console.error('✗ Folder android/ belum ada. Jalankan dulu: npm run android:add'); process.exit(1); }

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const read = f => fs.readFileSync(f, 'utf8');
const write = (f, s) => fs.writeFileSync(f, s);
const log = m => console.log('  ✓ ' + m);

/* ── 1. AndroidManifest.xml ── */
(function () {
  const f = path.join(main, 'AndroidManifest.xml'); let s = read(f), n = s;
  const perms = [
    '<uses-permission android:name="android.permission.VIBRATE" />',
    '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />',
    '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />'
  ];
  for (const p of perms) {
    const name = p.match(/android:name="([^"]+)"/)[1];
    if (!n.includes(name)) n = n.replace('</manifest>', '    ' + p + '\n</manifest>');
  }
  const setAttr = (tag, attr, val) => {      // tambah/ubah atribut pada tag <application> / <activity> tanpa duplikasi
    const openRe = new RegExp('<' + tag + '\\b[^>]*>');
    const m = n.match(openRe);
    if (!m) return;
    const open = m[0];
    const attrRe = new RegExp('\\s+' + attr.replace(':', '\\:') + '="[^"]*"');
    const next = attrRe.test(open)
      ? open.replace(attrRe, ' ' + attr + '="' + val + '"')
      : open.replace(new RegExp('^<' + tag + '\\b'), '<' + tag + ' ' + attr + '="' + val + '"');
    if (next !== open) n = n.replace(open, next);
  };
  setAttr('application', 'android:hardwareAccelerated', 'true');
  setAttr('application', 'android:largeHeap', 'true');
  setAttr('application', 'android:appCategory', 'game');
  setAttr('application', 'android:requestLegacyExternalStorage', 'true');
  setAttr('activity', 'android:windowSoftInputMode', 'adjustResize');
  setAttr('activity', 'android:resizeableActivity', 'true');
  setAttr('activity', 'android:screenOrientation', LOCK_PORTRAIT ? 'portrait' : 'unspecified');
  if (n !== s) { write(f, n); log('AndroidManifest.xml disetel'); } else log('AndroidManifest.xml sudah beres');
})();

/* ── 2. Splash polos (tanpa logo Capacitor) ── */
(function () {
  const res = path.join(main, 'res');
  for (const d of fs.readdirSync(res)) {
    if (!d.startsWith('drawable')) continue;
    const p = path.join(res, d, 'splash.png'); if (fs.existsSync(p)) fs.rmSync(p);
  }
  fs.mkdirSync(path.join(res, 'drawable'), { recursive: true });
  write(path.join(res, 'drawable/splash.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n    <solid android:color="@color/ak_splash_bg" />\n</shape>\n');
  write(path.join(res, 'values/ak_colors.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ak_splash_bg">' + SPLASH_COLOR + '</color>\n</resources>\n');
  const f = path.join(res, 'values/styles.xml'); let s = read(f);
  if (!s.includes('windowSplashScreenBackground')) {
    s = s.replace(/(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)/, '$1\n        <item name="windowSplashScreenBackground">@color/ak_splash_bg</item>');
    write(f, s);
  }
  log('splash polos ' + SPLASH_COLOR);
})();

/* ── 3. app/build.gradle: minify + shrink + versi dari package.json ── */
(function () {
  const f = path.join(A, 'app/build.gradle'); let s = read(f), n = s;
  n = n.replace(/minifyEnabled\s+false/, 'minifyEnabled true');
  if (!/shrinkResources/.test(n)) n = n.replace(/(minifyEnabled true)/, '$1\n            shrinkResources true');
  const [ma, mi, pa] = String(pkg.version || '1.0.0').split('.').map(x => parseInt(x, 10) || 0);
  const code = ma * 10000 + mi * 100 + pa;
  n = n.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + pkg.version + '"');
  if (n !== s) { write(f, n); }
  log('build.gradle: minify+shrink, versi ' + pkg.version + ' (code ' + code + ')');
})();

console.log('Selesai. Buka Android Studio → Build → Generate Signed App Bundle / APK.');
