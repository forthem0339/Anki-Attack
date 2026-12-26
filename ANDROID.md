# Build APK (Android) — Kotoba Trainer

Syarat: **Node 22+**, Android Studio terbaru (JDK 21 bawaan).

## Pertama kali
```
npm install
npm run android:add     # membuat folder android/, ikon, dan menyetelnya otomatis
npm run android         # salin web → android, patch, buka Android Studio
```
## Setiap ada update kode web
```
npm run android         # (atau: npm run sync, lalu Run/Build di Android Studio)
```
Di Android Studio: **Build → Generate Signed App Bundle / APK → APK → release**.
Naikkan `"version"` di `package.json` setiap rilis (versionName & versionCode ikut otomatis).

## Yang sudah disetel
- `www/` hanya berisi file yang dipakai (tanpa data/csv, tools, *.md) → APK lebih kecil
- Font Rajdhani / Share Tech Mono / Barlow Condensed **lokal** (`fonts/`) → jalan offline, tidak butuh internet
- Splash polos warna `#dcdedc` (tanpa logo Capacitor, tanpa kedip putih) → langsung ke layar loading aplikasi
- Release: minify + shrink resources; versi dari `package.json`
- Manifest: permission getar (haptic) & penyimpanan (Android ≤ 9), `adjustResize` untuk keyboard
- `js/app/native.js`: simpan otomatis saat app ke latar belakang, jeda animasi saat di background, matikan menu long-press
- `css/android.css`: tinggi layar `dvh`, tanpa highlight sentuh

## Sudah diputuskan (ubah bila perlu)
- **appId** `com.ankiattack.app`, nama app **Anki Attack** → `capacitor.config.json`. Jika kamu sudah punya APK lama dengan appId lain dan ingin menimpanya, ganti appId SEBELUM `npm run android:add`
- **Ikon**: kartu 攻 yang ditebas (ink + cyan, sesuai tema UI). Sumber di `tools/icon/`, PNG di `assets/icon-*.png`, dibuat otomatis ke semua ukuran saat `android:add`. Edit desain: `python3 tools/icon/make_icon.py` lalu `npm run icons`
- **Portrait terkunci**: ubah `LOCK_PORTRAIT` di `scripts/patch-android.js` untuk membuka kunci
