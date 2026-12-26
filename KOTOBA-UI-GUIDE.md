# KOTOBA TRAINER — UI Guide: "Industrial Instrument Panel"

Panduan lengkap untuk membuat ulang gaya UI ini di project / AI lain.
Gaya ini berasal dari menu utama (class `.mm-`) lalu diperluas ke semua halaman lewat komponen bersama (`ip-parts.js`).
Semua kode di bagian Lampiran adalah kode asli yang sudah berjalan — salin apa adanya, jangan ditulis ulang dari ingatan.

---

## 1. Konsep & Vibe

Rasa UI-nya: **panel instrumen industri / dossier lapangan** — terang, kaku, presisi, seperti kartu spesifikasi cetak dengan hardware di bawahnya. Bukan "dark gamer UI" dan bukan "flat app biasa".

Prinsip yang harus terasa di SETIAP halaman:

1. **Kertas abu terang + tinta hitam.** Latar abu (`#dcdedc`), kartu putih-abu, teks hampir hitam. Satu-satunya warna aksen utama adalah **cyan** (`#14a8d8`); merah hanya untuk aksi berbahaya/keluar, amber hanya untuk label status/terkunci.
2. **Sudut terpotong (chamfer).** Hampir semua kartu/tombol punya pojok kanan-atas dipotong miring (`clip-path`). Tidak ada `border-radius`.
3. **Tipografi dua suara.** Judul & label: *Barlow Condensed* tebal, HURUF BESAR, rapat. Data & metadata: *Share Tech Mono*, kecil (9–11px), `letter-spacing` lebar. Kontras kedua suara ini adalah identitas utamanya.
4. **Penomoran gaya dossier.** Tile diberi indeks `01 /`, `02 /`; seksi diberi label `01 / JUDUL`; ada crumb mono di atas, footer `PROTOCOL v3.7` dan ticker di bawah.
5. **Watermark ikon garis besar** (stroke tipis, transparan 10–12%) di sudut kanan-bawah tile, sedikit miring (-6°).
6. **Hierarki lewat blok gelap.** Satu tile gelap (`#121416`) = aksi utama/aktif (seperti SHOP). Tile "terkunci/kosong" = pola garis diagonal (hatch).
7. **Kedalaman ala hardware.** Kartu statistik "tenggelam" (inset shadow, abu lebih gelap); kartu aksi "timbul" (drop-shadow tipis). Bar progres = batang hitam miring dengan tick, isi cyan.
8. **Gerak yang bermakna, bukan hiasan.** Masuk halaman = sapuan kiri→kanan; pindah dari menu = teks tile "terbang" jadi judul (morph); tombol kembali = kebalikannya (§5.6). Semua gerak **serentak, tanpa jeda, tanpa kedip**, dan mengikuti anggaran waktu di §5.5.

Yang DILARANG: gradient neon, glow, border-radius, emoji besar sebagai ikon utama, bayangan blur besar, warna di luar token.

---

## 2. Design Tokens

### Warna
| Token | Nilai | Pakai untuk |
|---|---|---|
| `--mm-bg` | `#dcdedc` | latar halaman (body `#d5d7d5`) |
| `--mm-panel` | `#e9ebe9` | panel/kotak pengelompokan |
| `--mm-card` | `#f3f4f3` | kartu & tile (default) |
| `--mm-sunk` | `#c8cac8` | kartu statistik tenggelam, input |
| `--mm-ink` | `#121416` | teks utama, garis tebal, tile gelap |
| `--mm-dim` | `#686d6b` | teks sekunder/mono |
| `--mm-line` | `#b3b6b3` | garis tipis, pembatas |
| `--mm-cyan` | `#14a8d8` | aksen utama: progres, fokus, angka penting |
| `--mm-red` | `#d42b2b` | aksi berbahaya / EXIT / garis merah kecil di bawah "LEVEL" |
| `--mm-amber` | `#c76a00` | status (COMING SOON, tag grup, hadiah) |
| `--green` | `#1f7a45` | benar / dikuasai / naik |
| `--purple` | `#7a3fb0` | mode khusus (Free Mode) |
| `--blue` | `#2a62a8` | sekunder (jarang) |

Warna teks angka khusus: cyan teks `#0f86ad`, hijau teks `#1f7a45`. Tile gelap: latar `#121416`, teks `#fff`, sub `#aab1af`, idx `#8e9593`.

### Font
- Judul/label: `'Barlow Condensed','Arial Narrow',Arial,sans-serif` — bobot 700, uppercase.
- Data/meta: `'Share Tech Mono',monospace` — bobot 400, 9–11px, `letter-spacing:1–3px`.
- Google Fonts: `Barlow Condensed:300,400,600,700` dan `Share Tech Mono`.
- Judul halaman 44px (58px ≥640px), `line-height:.95`, `letter-spacing:-.5px`. Huruf raksasa kanan 56px (72px).
- Label tile `clamp(20px,6.2vw,25px)`, `letter-spacing:1.5px`.

### Bentuk
- Chamfer tile besar: `clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%)`
- Chamfer tombol/tool kecil: 10–12px.
- Bar XP miring: `polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%)`
- Tidak ada `border-radius` (kecuali ring SVG).
- Bayangan kartu: `filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))` di pembungkus (karena `clip-path` memotong `box-shadow`).
- Kartu tenggelam: `box-shadow:inset 0 1px 3px rgba(0,0,0,.2); border:1px solid #b0b3b0`.

### Spasi
Padding halaman 14px; lebar maks 540px (660px ≥640px); jarak antar kartu 8px; jarak antar seksi 14px atas / 8px bawah.

---

## 3. Anatomi Halaman (urutan blok, atas → bawah)

```
┌ crumb (mono 10px)         KOTOBA / <NAMA HALAMAN>            KT–<level>
├ head: JUDUL BESAR (2 baris, baris 1 = target morph)        [HURUF RAKSASA]
├ rule: garis ink 3px
├ toolbar: [◄ BACK]  ………………………………………  [Language JP]
├ summary: LV besar │ rank + XP tipis (bar miring)
│         1 OPERATORS · 2.16K KOTOBA · 0 MASTERED   (satu baris mono)
├ sec: "01 / JUDUL SEKSI" ……………………………………  (kanan: info kecil)
├ list/grid tile bernomor (dark = aktif/utama, locked = kosong/terkunci)
├ sec: "02 / ..." + note mono kecil + pills filter
├ tile gelap aksi utama ("NEW ...", "START ...")
├ exitrow: tombol merah miring (aksi berbahaya) rata kanan
├ foot: KOTOBA TRAINER │ PROTOCOL v3.7 │ +
└ ticker: // TEKS STATUS // (mono 8px, center, abu muda)
```

Aturan: jangan menambah elemen besar di luar pola ini. Ringkasan (summary) harus **ringkas** (± 90px); jangan pakai ring besar + 3 kartu statistik kecuali di menu utama.

---

## 4. Komponen

| Komponen | Class | Catatan |
|---|---|---|
| Crumb | `.mm-crumb` | dua `<span>` kiri/kanan, mono 10px, `letter-spacing:2px` |
| Judul | `.mm-head .mm-title .ip-t1 + em` | `.ip-t1` = baris 1 & **target morph**; `em` = baris 2 (display:block) |
| Huruf raksasa | `.mm-k` | satu karakter, `aria-hidden` |
| Garis | `.mm-rule` | 3px `--mm-ink` |
| Toolbar | `.mm-toolbar` + `.mm-seg` | tombol kembali = `.mm-seg` berisi satu tombol bergaris |
| Segmen toggle | `.mm-seg button.on` | `.on` = latar ink, teks putih |
| Ringkasan | `.mm-sum`, `.mm-sum-lv`, `.mm-sum-bar`, `.mm-sum-line` | pengganti hero besar |
| Hero (hanya menu) | `.mm-hero` ring + bar XP | jangan dipakai di halaman lain |
| Kartu statistik | `.mm-stats > .mm-stat` | tenggelam; label mono kecil, angka mono 26px |
| Seksi | `.mm-sec` | `01 / JUDUL`, garis mono dim |
| Tile | `.mm-cell > button.mm-tile` | varian `.dark`, `.locked`, `.free`, `.wide` |
| Isi tile | `.mm-idx` `.mm-tbar` `.mm-tlv` `.mm-label` `.mm-sub` `.mm-chips` `.mm-mini` `.mm-wm` | lihat `ipTile()` |
| Bar mini | `.mm-mini > i + b` | `i` = isi cyan (width %), `b` = tick putih |
| Chip | `.mm-chip` (`.amber/.purple/.green`) | outline mono 9px |
| Pills filter | `.mm-pills > .mm-pill(.on)` | outline ink; `.on` terisi |
| Tombol aksi | `.mm-btn` (`.dark/.ghost/.free`) | untuk form/dialog dalam `.mm-panel` |
| Tombol keluar | `.mm-exit` | merah, pojok kiri-atas dipotong |
| Footer | `.mm-foot` + `.mm-ticker` | selalu di akhir |
| Input | `.mm-root input[type=text], textarea` | tenggelam, border kiri ink 3px, font mono |

Pola tile: **dark** = item aktif/terpilih atau aksi utama; **locked** = kosong/belum tersedia (hatch); **free/purple** = varian mode khusus.

---

## 5. Animasi

### 5.1 Masuk bertahap (default)
Tiap `.mm-cell` memakai `@keyframes mmUp` (.38s, naik 8px + fade), delay bertahap 0 / .04 / .08 / .12 / .16s.

### 5.2 Morph tile → judul (saat menekan tile di menu)
Prinsip utama: **semuanya serentak, tidak ada jeda tunggu.** Teks langsung terbang saat ditekan; menu lama memudar dan halaman baru menyapu masuk di waktu yang sama. Total teks ±0,5–0,65s (tergantung jarak), seluruh halaman selesai ±1,1s.
Spesifikasi (Web Animations API, transform-based):
1. Klik tile → hentikan event bawaan (listener capture di tombol), mainkan SFX klik, set cooldown navigasi, flag `_ipMorphBusy` mencegah klik ganda.
2. Ukur `.mm-label` tile (rect + computed font), lalu sembunyikan label asli (`visibility:hidden`).
3. **Simpan menu lama sebagai "hantu"** (`_ipGhost()`: `cloneNode` root, `position:fixed` di rect yang sama, id dibuang, `pointer-events:none`, latar transparan). Hantu hanya memudar 240ms (`ease-out`); semua animasi/transisi di dalamnya dimatikan (`.ip-ghost *{animation:none!important}`) — kalau tidak, `mmUp` main ulang di salinan = kedip.
4. **Langsung** (tanpa `setTimeout`) render halaman tujuan, `scrollTo(0,0)`, sembunyikan `.ip-t1`, ukur rect/font-nya. `ipEnter()` yang dipanggil di akhir render otomatis ikut mulai pada saat yang sama.
5. Buat **satu** clone teks `position:fixed;left:0;top:0;transform-origin:0 0;line-height:1` dengan **font judul (target)** dan animasikan **`transform`** `translate()+scale()` dari posisi/ukuran sumber → posisi/ukuran judul (`scale = fontSumber/fontJudul`, sejajarkan lewat **titik tengah vertikal**, bukan top). Bila lebar teks sumber ≠ lebar teks di font judul (label tool/badge), `scaleX` dikoreksi di awal lalu kembali ke 1. `letterSpacing` dan `color` ikut dianimasikan (tile gelap berteks putih → judul ink). **Jangan pernah memakai dua lapisan yang saling memudar** — itu terlihat sebagai dua teks bertumpuk.
6. **Durasi menyesuaikan jarak** (`ipMorphDur(jarak)` = 420ms + 0,2ms/px, maks 640ms) dan easing `cubic-bezier(.4,0,.15,1)` (ease-in-out lembut). Easing yang terlalu "front-loaded" membuat tile yang jauh (mis. VOCAB DATABASE di bawah layar) terlihat melompat; durasi tetap membuat tile jauh terasa lebih cepat daripada tile dekat.
7. Selesai — **tidak boleh ada dua teks tampil bersamaan**: teks sama → tukar di frame yang sama (judul asli tampil, clone dihapus); teks beda → clone memudar keluar 90ms dulu, baru judul asli memudar masuk 120ms (berurutan). Timer pengaman `durasi + 350ms`.
8. Baris 2 judul (`.mm-title em`) **ditahan** (`ipWipe` dengan delay `0,9 × durasi morph`, lewat CSS var `--mt` yang diisi `ipEnter`) supaya teks yang terbang tidak melintasi/menimpanya.
9. Lewati seluruh efek bila `prefers-reduced-motion`.
Syarat: judul halaman tujuan HARUS diawali teks yang sama dengan label tile ("NORMAL" → judul "NORMAL / OPERATOR"). `.ip-t1` wajib `display:block`.

### 5.3 Sapuan masuk kiri → kanan (`ipEnter`, serentak dengan morph)
- Garis cyan 3px `position:fixed` di atas layar, `scaleX 0→1` (origin kiri), **0.7s**, lalu memudar.
- Tiap blok (`.mm-k, .mm-toolbar, .mm-sum, .mm-sum-line, .mm-sec, .mm-cell, .mm-panel, .mm-btn, .mm-pills, .mm-exitrow, .mm-foot`) memakai `@keyframes ipWipe` (`clip-path: inset(0 100% 0 0)` → `inset(0)` + geser −14px → 0, **0.5s**), delay `30ms + indeks × 36ms` lewat CSS var `--d` (indeks dibatasi **maks 12** supaya halaman panjang tidak menunggu).
- Ikon watermark (`.mm-wm`, 0.55s, +120ms) dan ikon tools (`.mm-ti`, 0.5s, +100ms) memakai `ipIcon` (geser dari kiri −56px).
- Gunakan `animation-fill-mode:backwards` (bukan `both`) agar `clip-path` akhir tidak memotong drop-shadow.
- `ipEnter` **melepas `ip-done` di awal** (kalau tidak, `.mm-root.ip-done .mm-cell{animation:none}` menimpa sapuan), lalu memasang `ip-done` dan melepas `ip-enter` di akhir (±1,15s + indeks×36ms), supaya render ulang biasa (ganti bahasa) tidak mengulang animasi dan `mmUp` tidak "pop" lagi.

### 5.4 Ganti bahasa EN ↔ JP: teks "diproses" (scramble)
Bukan pop/fade. Setelah halaman dirender ulang dalam bahasa baru, tiap huruf/kanji **diacak berkali-kali lalu mengunci satu per satu** dari kiri ke kanan, seperti data yang sedang didekode.
- Satu pendengar global `click` di `document` untuk `#btn-lang-toggle` memanggil `ipScramble()` **setelah** handler halaman me-render ulang (event tetap sampai walau tombol lama sudah dibuang). Halaman baru cukup memakai tombol ber-`id="btn-lang-toggle"` — tanpa kode tambahan.
- Setiap text node: huruf Latin diacak dari `A–Z # % & @ / < > + * =`, kanji/kana dari kumpulan katakana + kanji umum; **angka, spasi, simbol tidak diacak** (data tetap terbaca). Teks berkedip tiap ±50ms (bukan 60fps) supaya terlihat seperti proses, bukan blur.
- Tiap karakter mengunci pada `140ms + indeks × langkah` (langkah ≤30ms, dibatasi supaya string panjang selesai ±0,5s); antar-node digeser `indeks × 16ms` (maks 340ms). Total ±1 detik.
- Selama diacak, elemen induk diberi `.ip-scr-t` → warna **cyan**; kembali normal begitu node itu terkunci.
- Frame pertama dijalankan sinkron dan node yang belum giliran tetap diacak penuh — teks final **tidak boleh sempat berkedip** sebelum efek mulai.
- Tombol bahasa (`.mm-lang`), `svg`, `input/textarea`, dan elemen ber-`data-noscr` dikecualikan.
- Token `_ipScrTok`: toggle lagi di tengah animasi membatalkan animasi lama. Node yang sudah lepas dari DOM (mis. dihitung ulang `_stCountUp`) dilewati.
- Dimatikan oleh `prefers-reduced-motion`.

---

### 5.5 Aturan Konsistensi Animasi (WAJIB untuk setiap halaman baru)

Tujuan: semua halaman terasa satu keluarga — kecepatan sama, urutan sama, tanpa jeda dan tanpa kedip.

**A. Anggaran waktu (jangan dilampaui)**
| Jenis | Durasi | Easing |
|---|---|---|
| Teks morph tile → judul | `ipMorphDur(jarak)` = 420ms + 0,2ms/px, maks 640ms | `cubic-bezier(.4,0,.15,1)` |
| Menu lama memudar (hantu) | 170ms | `ease-out` |
| Baris 2 judul (`em`) | `ipWipe` .4s, delay 0,9 × durasi morph | sama |
| Sapuan blok (`ipWipe`) | 500ms, delay `30 + i×36ms`, i ≤ 12 | `cubic-bezier(.2,.8,.2,1)` |
| Ikon masuk (`ipIcon`) | 500–550ms, +100–120ms | sama |
| Garis cyan (`ipSweep`) | 700ms | `cubic-bezier(.3,.7,.2,1)` |
| Ganti tab / filter (`ipWipe` di area isi saja) | 400–450ms, delay `i×45ms`, i ≤ 8–10 | sama |
| Balik fase 1: blok keluar (`ipWipeOut`) | 200ms, delay `(n−i)×10ms`, i ≤ 12; hantu hilang total di 330ms (`IP_BACK_OUT`) | `cubic-bezier(.4,0,.8,.4)` |
| Balik fase 2: judul terbang | `ipMorphDur(jarak)`, mulai tepat di 330ms | `cubic-bezier(.4,0,.15,1)` |
| Balik fase 2: halaman sebelumnya masuk (`ip-back`) | 260ms, delay 330ms | `ease-out` |
| Balik: garis cyan | 600ms | `cubic-bezier(.3,.7,.2,1)` |
| Feedback tekan (pulse, getar) | ≤ 500ms | — |
Total masuk halaman dari klik sampai selesai ≤ ±1,2 detik. Jangan menambah durasi/delay baru di luar tabel ini; kalau perlu animasi baru, pakai angka yang sudah ada.

**B. Urutan: SERENTAK, bukan berantai**
1. Dilarang menunggu animasi sebelumnya selesai (`setTimeout` penunda render, "fade out dulu baru render"). Render halaman tujuan **di tick klik yang sama**; fade-out menu lama berjalan *bersamaan* dengan morph dan sapuan masuk.
2. Teks morph harus mulai bergerak di frame pertama setelah klik. Tidak boleh ada fase diam.
3. Menu lama dipertahankan sebagai hantu (salinan) sampai memudar — layar tidak boleh sempat kosong/terpotong.

**C. Tanpa kedip (tiga sumber kedip yang harus dihindari)**
1. **Dua teks tampil bersamaan** (dua lapisan morph yang saling memudar, clone memudar di atas judul asli, teks terbang melintasi baris 2 judul): pakai satu lapisan; teks sama → tukar di frame yang sama; teks beda → berurutan (keluar dulu, baru masuk); tahan elemen yang dilintasi sampai teks tiba.
2. **Animasi bawaan ikut main ulang** di salinan atau setelah class dilepas (`mmUp`): salinan/hantu wajib `.ip-ghost *{animation:none!important}`; `ip-done` dipasang sebelum `ip-enter` dilepas.
3. **Animasi properti layout** (`font-size`, `top/left`) menimbulkan getar: gerakkan teks dengan `transform` (+ `letter-spacing`/`color` yang ringan), bukan `font-size`/`left`/`top`.

**D. Pola per situasi (pilih satu, jangan campur)**
| Situasi | Pola |
|---|---|
| Masuk dari tile menu | `ipMorphNavigate` (+ argumen ke-3 bila label bukan `.mm-label`) → `ipEnter()` |
| Masuk dari tombol non-tile (mis. START/DAILY REVIEW) | `ipMorphNavigate(btn, fn, labelEl)`; tetap serentak |
| Ganti tab / operator / filter | render ulang hanya area isi (`*-swap` + `ipWipe` .4s); header & pills diam |
| Render ulang biasa (ganti bahasa, beli, simpan) | tanpa animasi masuk (`ip-done`); bahasa → `ipScramble` |
| Aksi → halaman lain tanpa tile (mis. START ujian) | feedback tekan singkat (pulse ≤ .46s) → pindah; elemen lain meredup |
| Item terkunci | getar + SFX `wrong` + tunjukkan penyebab; bukan modal |

**D2. Simetri masuk ↔ balik (wajib)**
1. Setiap halaman yang dibuka dengan `ipMorphNavigate` HARUS bisa kembali dengan animasi balik (§5.6): tombol kembali memanggil `window._kotobaGoBack()`; jangan memanggil `renderMenu()`/`render*` langsung dari tombol kembali (animasi balik tidak jalan).
2. Durasi teks, easing, dan aturan "tidak ada dua teks bersamaan" SAMA untuk masuk dan balik. Jangan membuat varian kecepatan sendiri.
3. Balik BERURUTAN: halaman lama keluar penuh dulu (≤330ms), baru judul terbang + halaman sebelumnya memudar masuk. Halaman sebelumnya tetap dirender di tick klik (tidak ada `setTimeout` render) tetapi disembunyikan sampai fase 2. Tidak boleh ada momen halaman lama dan baru tampil bersamaan.
4. Halaman yang punya state internal (tab, filter) tetap kembali ke tile asal; scroll dipulihkan dari `scrollY` saat masuk.

**E. Checklist sebelum menyatakan halaman "selesai"**
- [ ] Judul diawali teks yang sama dengan label tile; `.ip-t1` ada & `display:block`.
- [ ] Tidak ada `setTimeout` penunda sebelum render halaman dari klik tile.
- [ ] `ipEnter()` dipanggil sesudah `innerHTML` terpasang; tidak ada animasi lain yang menunda masuk.
- [ ] Angka waktu hanya dari tabel A.
- [ ] Tombol kembali (UI **dan** hardware back) menjalankan animasi balik: judul turun ke tile, halaman lama menyapu keluar, tidak ada `.ip-morph`/`.ip-ghost-out`/`.ip-sweep-b` tersisa, label tile tampil kembali (tidak `visibility:hidden`).
- [ ] Diuji: klik tile → teks bergerak di frame pertama; tidak ada layar kosong; tidak ada kedip di akhir morph; `_ipMorphBusy` kembali `false`; tidak ada `.ip-morph` / `.ip-ghost` tersisa; EN & JP; 390px & 360px; `prefers-reduced-motion` (tanpa animasi, tetap berfungsi); tanpa error konsol.

---

### 5.6 Animasi Balik (reverse) — kebalikan morph masuk

Saat menekan tombol kembali dari halaman yang dibuka lewat `ipMorphNavigate`, animasinya **dibalik**: isi halaman menyapu keluar sampai hilang total, BARU judul terbang kembali ke label tile semula sambil halaman sebelumnya memudar masuk. **Berbeda dari masuk, balik itu BERURUTAN** (tampilan umum hilang dulu → judul balik) supaya halaman lama dan baru tidak pernah tampil bertumpuk. Berlaku otomatis untuk SEMUA halaman bertema `.mm-root` yang punya `.ip-t1` — **halaman baru tidak perlu kode tambahan** selama tombol kembalinya memanggil `window._kotobaGoBack()` (atau hardware back), dan halaman dibuka lewat `ipMorphNavigate`.

| Masuk (5.2/5.3) — serentak | Balik (5.6) — berurutan |
|---|---|
| Menu lama memudar 170ms (hantu) | **Fase 1 (0–330ms, `IP_BACK_OUT`):** halaman sekarang jadi hantu `.ip-ghost-out`, blok menyapu keluar kanan→kiri (`ipWipeOut` .2s, urutan terbalik, delay `--do` = (n−i)×10ms, maks 12), ikon geser keluar (`ipIconOut`), baris 2 judul ikut keluar; hantu memudar total di akhir fase. Judul (clone) diam di tempatnya |
| Teks tile terbang naik → judul | **Fase 2 (setelah 330ms):** judul terbang turun → label tile (`delay: IP_BACK_OUT`, durasi `ipMorphDur(jarak)`, easing sama) |
| Halaman baru dirender seketika | Halaman sebelumnya dirender seketika tapi **tak terlihat** (`opacity:0` sampai fase 2), lalu memudar masuk 260ms (`ip-back`), scroll dipulihkan |
| Garis cyan tumbuh kiri→kanan (`ipSweep` .7s) | Garis cyan menyusut kanan→kiri (`ipSweepB` .6s, `.ip-sweep-b`) sejak klik |
| Baris 2 judul ditahan sampai teks tiba | Baris 2 judul menyapu keluar paling awal |

Cara kerja:
1. **Jejak.** Tiap `ipMorphNavigate` mencatat ke `window._ipTrail`: `{depth, name, sel, text, scrollY}` — kedalaman & nama layar tujuan di nav stack (`window._kotobaNavInfo()`), selector struktural label sumber (`_ipSel`), teksnya, dan posisi scroll saat diklik. Entri dengan `depth` ≥ tujuan baru dibuang.
2. **Pencocokan.** Saat back, entri dipakai hanya bila `depth` + `name` halaman sekarang cocok. Tidak cocok (halaman dibuka tanpa morph, setelah reset nav) → back biasa tanpa animasi.
3. **Hook tunggal** di `navigation.js`: `_kotobaGoBack` dan handler `popstate` memanggil `_backAnimated()` → `ipBackNavigate(_goBack)`; gagal/false → `_goBack()` biasa. Tombol kembali per halaman TIDAK diubah. `history.scrollRestoration='manual'` agar hardware back tidak menimpa scroll.
4. Urutan di `ipBackNavigate`: ukur judul → sembunyikan di hantu → buat hantu keluar + clone teks (font judul) → `goFn()` render halaman sebelumnya → `scrollTo(scrollY)` → cari label (`_ipFindLab`: selector, lalu cari elemen daun bertulisan sama bila struktur berubah) → sembunyikan label → animasikan clone `translate+scale` (+`scaleX` koreksi lebar, `letterSpacing`, `color`) dengan `ipMorphDur(jarak)` dan easing `cubic-bezier(.4,0,.15,1)` yang sama dengan masuk.
5. Akhir: teks sama → label asli ditampilkan & clone dihapus di frame yang sama; beda (mis. EN↔JP diganti di halaman) → clone memudar 90ms dulu, baru label asli memudar masuk 120ms. Label tidak ketemu → clone memudar saja.
6. Halaman sebelumnya diberi `ip-done` (mmUp mati) + `ip-back` (dilepas ±0,8s) supaya tidak "pop" ulang.
7. Dilewati bila `prefers-reduced-motion`, bila `_ipMorphBusy` (cegah ganda), atau halaman tanpa `.ip-t1`.

## 6. Aturan Implementasi

1. **Scope.** Semua gaya dibatasi di bawah `.mm-root` (halaman baru). Layar lama yang belum diubah memakai tema gelap global dan tetap utuh. Tema bersama untuk layar lama: class `.ip-root` (opsional, lihat CSS dasar).
2. **Reset tombol.** Di dalam `.mm-root`, `button{all:unset}` + hilangkan `::before/::after` + `:focus-visible` outline cyan. Jadi **semua tombol di halaman harus diberi class gaya sendiri** (`mm-tile`, `mm-btn`, `mm-pill`, `mm-seg button`, `mm-exit`).
3. **Latar body.** `body:has(.mm-root){background:#d5d7d5}` dan sembunyikan scanline/grid/corner dekorasi tema lama.
4. **Struktur HTML wajib:** `<div class="mm-root[ mm-jp]"><div class="mm-wrap"> … </div></div>`.
5. **Navigasi.** Jangan hapus `id`/`data-action` lama. Event dipasang ulang setelah `app.innerHTML=...`. Tombol kembali pakai `window._kotobaGoBack`.
6. **Bahasa.** Setiap teks punya varian `isJP` / EN. Judul di JP diperkecil (`.mm-jp .mm-title{font-size:38px}`).
7. **Penomoran.** Tile pakai indeks urut (`01`, `02`…) atau huruf (`A/B/C`) untuk pilihan; seksi pakai `NN / JUDUL`.
8. **Escape.** Nama dari user wajib lewat `ipEsc()` sebelum masuk innerHTML.
9. **Jangan** menambah `border-radius`, glow, gradient, atau warna di luar token.
10. Setiap halaman diakhiri `ipFooter()` dan memanggil `ipEnter()` setelah `innerHTML` terpasang.

---

## 7. Resep Membuat Halaman Baru

1. Tentukan: nama halaman, label tile di menu asalnya (untuk morph), daftar seksi.
2. Susun HTML dengan urutan anatomi (bagian 3): `ipHeader` → `ipSummary` (opsional) → `ipSec` + `.mm-list` berisi `ipTile` → aksi utama (tile gelap) → `.mm-exitrow` (jika ada aksi berbahaya) → `ipFooter`.
3. Pilih varian tile: aktif → `dark`; kosong → `locked`; mode khusus → `free`; progres → `track:<persen>`; ikon → `wm:'<nama>'`.
4. Pasang event (id lama dipertahankan) lalu panggil `ipEnter()`.
5. Jika halaman dibuka dari tile menu, hubungkan: `tile.addEventListener('click',e=>{e.stopPropagation();ipMorphNavigate(tile,renderHalaman)},true)`.
6. Uji: layar 390px & 360px, EN & JP, state kosong, state banyak data, tombol kembali, `prefers-reduced-motion`.

Contoh minimal:
```js
app.innerHTML=`<div class="mm-root"><div class="mm-wrap">
  ${ipHeader({crumbL:'KOTOBA / STATISTIC',crumbR:'INDEX',title:'STATISTIC',em:'RECORDS',glyph:'S',backId:'btn-back'})}
  ${ipSummary([{v:'12',l:'RUNS'},{v:'94%',l:'ACCURACY'}])}
  ${ipSec('01','COMBAT RECORDS')}
  <div class="mm-list two">
    ${ipTile({id:'t1',idx:'01',label:'ACCURACY',sub:'LAST 7 DAYS',track:94,wm:'chart',wide:true})}
    ${ipTile({id:'t2',idx:'02',label:'STREAK',sub:'DAYS',dark:true,wide:true,wm:'target'})}
  </div>
  ${ipFooter('STATISTIC // READY')}
</div></div>`;
document.getElementById('btn-back').addEventListener('click',()=>window._kotobaGoBack());
ipEnter();
```

---

## 8. Jebakan yang Sudah Ditemui

- `clip-path` memotong `box-shadow` → bayangan harus `drop-shadow` di elemen pembungkus (`.mm-cell`).
- Animasi `clip-path` memakai `fill-mode:both` akan memotong drop-shadow selamanya → pakai `backwards`.
- Tombol global lama punya `::before/::after` (garis kiri + berlian pojok) → harus dimatikan di dalam `.mm-root`.
- Elemen inline tidak punya rect yang akurat untuk morph → `.ip-t1` harus `display:block`.
- Target morph harus diukur SETELAH halaman baru dirender dan `scrollTo(0,0)`.
- Variabel tema gelap (`--bg-card`, `--text`, `--accent`…) harus ditimpa di `.mm-root` bila ada potongan HTML lama yang masih memakainya.
- Teks Jepang lebih lebar: kecilkan label (`.mm-jp .mm-label`) agar tidak membungkus.
- Hormati `prefers-reduced-motion`.
- **Pop kedua setelah morph:** `.mm-cell` punya animasi bawaan `mmUp`. Saat `ip-enter` dilepas, nama animasi kembali ke `mmUp` dan tampilan "pop" lagi. Solusi: `ipEnter` menambah kelas `ip-done` (`.mm-root.ip-done .mm-cell{animation:none}`) SEBELUM melepas `ip-enter`.
- **Animasi balik tidak jalan:** tombol kembali memanggil `renderMenu()` langsung (bukan `_kotobaGoBack`), halaman dibuka tanpa `ipMorphNavigate`, atau layar tidak ada di `_screenNames` navigation.js (kedalaman/nama nav stack tidak cocok dengan jejak).
- **Posisi scroll hilang saat kembali:** hardware back membuat browser memulihkan scroll sendiri → `history.scrollRestoration='manual'` dan `scrollTo(scrollY)` oleh `ipBackNavigate`.
- **Halaman lama & baru tumpang tindih saat balik:** halaman sebelumnya memudar masuk selagi hantu masih memudar keluar → sembunyikan halaman sebelumnya (`opacity:0` via WAAPI `fill:'backwards'`) sampai `IP_BACK_OUT`, judul terbang juga baru mulai di waktu itu.
- **Hantu keluar ikut `ip-enter`:** bila back ditekan <1,1s setelah masuk, salinan membawa `ip-enter`/`ip-back` → dibuang dari hantu (`_ipGhost(true)`), dan CSS `.ip-ghost-out` tidak memakai `!important` supaya animasi keluar bisa menimpa `animation:none`.
- **Jeda sebelum teks naik:** morph yang menunggu fade-out menu (±200ms) sebelum render terasa "diam dulu" — render di tick klik, fade-out berjalan bersamaan (lihat 5.5).
- **Dua teks bertumpuk saat morph:** (a) dua lapisan font sumber/judul yang saling memudar, (b) clone memudar di atas judul asli yang posisinya beda sub-pixel, (c) teks terbang melintasi baris 2 judul yang sudah tampil. Solusi: satu lapisan berfont judul, tukar di frame yang sama bila teks sama, tahan `em` sampai morph hampir tiba.
- **Morph tile jauh terasa lebih cepat:** durasi tetap + easing front-loaded → pakai `ipMorphDur(jarak)` + easing ease-in-out lembut.
- **Hantu menu ikut animasi:** `cloneNode` membuat elemen baru, jadi `mmUp`/animasi lain main ulang → `.ip-ghost *{animation:none!important;transition:none!important}`. Buang juga semua `id` di salinan (duplikat id).
- **`ip-done` menimpa sapuan masuk:** halaman yang dirender saat root lama masih ada bisa terlanjur ber-`ip-done` → `ipEnter` harus `classList.remove('ip-done')` di awal.
- **Warna teks tile gelap:** clone yang tetap putih "hilang" di latar terang → animasikan `color` ke warna judul.

---

## 9. Prompt Siap Pakai untuk AI Lain

Salin ini ke AI lain, lalu lampirkan Lampiran A–D dari dokumen ini:

> Buat halaman `<NAMA HALAMAN>` untuk aplikasi web vanilla JS (tanpa framework, render lewat `app.innerHTML`) dengan gaya "Industrial Instrument Panel" persis seperti panduan terlampir. Wajib: pakai CSS Lampiran A tanpa diubah, bungkus dalam `.mm-root > .mm-wrap`, susun halaman memakai helper `ipHeader/ipSummary/ipSec/ipTile/ipFooter/ipEnter` (Lampiran B), ikuti anatomi halaman bagian 3, jangan memakai border-radius/glow/gradient/warna di luar token, semua tombol harus memakai class gaya (karena `button{all:unset}`), pertahankan semua `id` dan `data-action` lama, sediakan teks EN dan JP, dan jika halaman dibuka dari tile menu pasang `ipMorphNavigate`. Setelah selesai, uji di lebar 390px dan 360px, tampilkan screenshot, dan pastikan tidak ada error konsol.

---

---

## 10. Pola Halaman dengan Rail Kiri (contoh: SHOP)

Dipakai untuk halaman yang punya beberapa bagian setara (tab) dan isi panjang. Tab **tidak** ditaruh sebagai deret di atas, tapi sebagai **kolom vertikal di kiri** (rail) — isi di kanan. Contoh acuan lengkap: `renderShop()` di Lampiran G, gaya di Lampiran F (`css/theme-shop.css`, dimuat SETELAH `theme-industrial.css`).

```
┌ crumb · judul (SHOP / OPERATOR) · huruf raksasa · rule
├ toolbar: [◄ BACK] ………………… [ADM] [Language JP]
├ summary: LV + XP │ 5,000 COINS · 12/30 OWNED · 4 UPGRADE LV
├ ┌─rail kiri (sticky)─┐ ┌─isi kanan (.sp-body)──────────────────────┐
│ │ 01 EFFECT  (aktif) │ │ 01 / VISUAL EFFECTS ……………… 3/7            │
│ │ 02 DIAMOND         │ │ [tile][tile]                              │
│ │ 03 WEAPON          │ │ 02 / SPECIAL MODULES                      │
│ │ 04 UPGRADE         │ │ [tile lebar]                              │
│ └────────────────────┘ └───────────────────────────────────────────┘
└ foot + ticker
```

### Komponen tambahan (`.sp-`)
| Komponen | Class | Catatan |
|---|---|---|
| Cangkang | `.sp-shell` | grid `64px 1fr` (84px ≥640px, 56px ≤360px). `align-items:stretch` — rail yang `align-self:start` |
| Rail | `.sp-rail > .mm-cell > button.mm-tile.sp-tab` | `position:sticky`; tab aktif = `.dark` + garis cyan vertikal di kiri (`.mm-tbar`) |
| Isi | `.sp-body` | seksi `ipSec()` + `.mm-list.two` / `.mm-list.one`; di <420px otomatis 1 kolom |
| Saldo koin | `<span id="sp-bal-n">` di baris `ipSummary` | angka pertama di `.mm-sum-line`; **menghitung** ke nilai baru saat berubah (`spCountBalance`) |
| Switch | `.sp-sw(.on)` | kotak kecil di pojok kanan-atas tile (ON/OFF), geser 200ms |
| Harga | `.sp-price(.short)` | amber; merah (`.short`) bila koin tidak cukup |
| Kartu item | `.sp-card(.dark/.reb)` | `div` bersudut terpotong untuk item yang butuh >1 aksi (senjata). Tombol di dalamnya: `.sp-btn(.pri/.static)` |
| Segmen level | `.sp-segs > i(.on)` | 3 batang kecil, isi cyan |
| Slot kristal | `.mm-panel.sp-slot` + `.sp-slot-h` + `.mm-pills` | header ketuk = buka pemilih |
| Kendali FX | `.sp-fxrow` + `input.sp-range` | slider persegi (thumb ink), trek cyan/abu |
| Sapuan beli | `.sp-pulse` | `<i>` di dalam tile/kartu; cyan menyapu kiri→kanan 0.7s |

### Animasi khusus halaman ini
1. **Masuk dari menu**: tile SHOP di menu memakai `ipMorphNavigate(btn, ()=>renderShop('effect'))` — label `SHOP` terbang jadi judul, lalu `ipEnter()` (garis cyan + blok menyapu). Rail ikut tersapu karena sel-selnya `.mm-cell`.
2. **Ganti tab** (render ulang di dalam shop): kelas `sp-tabswap` di root (dilepas ±0,9s) → hanya `.sp-body` yang menyapu (`ipWipe .42s`, delay `i×45ms`, i ≤ 9 — sesuai tabel 5.5 A) dan garis cyan tab aktif tumbuh dari atas (`spBar`). Rail tidak ikut animasi ulang.
3. **Render ulang biasa (beli/pasang/ganti bahasa)**: root diberi `ip-done` (pola yang sama dengan Stats/Vocab) sehingga `.mm-cell` tidak main ulang `mmUp`; posisi scroll dipulihkan. Item yang baru diklik mendapat `.sp-pulse` (.46s). Ganti bahasa → `ipScramble` otomatis lewat `#btn-lang-toggle`.
4. **Saldo koin** menghitung ke angka baru 460ms (`spCountBalance`, `data-from`/`data-to`).
5. **Item terkunci / koin kurang** (aturan 5.5 D): `showShopToast(msg,"#cc4444")` memanggil `spDeny()` → bunyi `wrong` + item yang diketuk **bergetar** (`.sp-shake`, .42s) + penyebabnya tampil di toast (bukan modal). Tile Crown yang masih terkunci tetap bisa diketuk supaya penyebabnya muncul.
5b. **Toast** di dalam shop bergaya panel: gelap, mono, di bawah tengah; galat diberi `data-tone="err"` → garis kiri merah.
6. Semua dimatikan oleh `prefers-reduced-motion`.

### Aturan khusus
- Penentu "render ulang vs masuk baru": `document.querySelector('.sp-root')` sudah ada → render ulang (root `ip-done`); tab berbeda dari `window._spTab` → `sp-tabswap`.
- **Ilustrasi item (tab WEAPON & EFFECT)**: tiap kartu senjata (`.sp-card`, termasuk kartu EQ) dan tile efek (normal & special) memuat `<img class="sp-art">` dari `assets/shop/weapon/<id>.webp` / `assets/shop/effect/<id>.webp` — ditaruh **di belakang teks, di sisi kanan**, sangat transparan, sebagai gambaran saja. Dibuat lewat `spArt(kind,id)` di `shop.js`.
  - Aset = garis hitam + alpha (putih sheet asli → transparan), 17 senjata + 10 efek, ±375 KB total. Nama file = `id` item (`ak47`, `lightsaber`, `dualsword`, `glitchmode`, `crit`, …). Item baru tanpa file → gambar membuang diri (`onerror`), kartu tetap utuh.
  - Kekuatan diatur satu variabel: `--sp-art-o` pada `.sp-root` (0.14; 0 = hilang). Kartu/tile **gelap** (terpasang/aktif) otomatis membalik hitam → putih (`filter:invert(1)`, +0.04). Gambar bentuk padat (`void`, `glitchmode`, `crit`, `fire`, `slash`, `bomb`) dikalikan `--k` <1 per `data-id` agar sama samar dengan gambar garis.
  - `z-index:-1` hanya bekerja karena `.sp-card`/`.mm-tile` punya `clip-path` (stacking context). Jangan menghapus `clip-path` dari keduanya tanpa mengganti cara menaruh gambar.
  - Tile efek tidak lagi memakai watermark ikon (`wm`) — digantikan ilustrasi.
- **Tombol kembali** memanggil `window._kotobaGoBack()` → animasi balik (§5.6) berlaku otomatis; berpindah tab tidak menambah entri nav stack, jadi satu kali Back dari tab mana pun kembali ke tile SHOP.
- Toolbar kanan: `ADM` (`.mm-seg`) + `.mm-lang` dengan `#btn-lang-toggle` (handler: ganti `appLang`, `saveAll()`, `renderShop(window._spTab)`).
- Item yang baru diklik dicatat lewat listener **capture** di `document` (`window._spFlashKey`, dikosongkan `setTimeout 0` sesudah klik) — pembelian gagal tidak memicu sapuan karena tidak ada render ulang.
- Tile = satu aksi (efek, emblem, upgrade). Kartu `.sp-card` hanya untuk item dengan banyak aksi (beli/pasang/upgrade/evolve).
- Warna item di data lama (`item.color`, tier) **tidak dipakai** — status dibedakan lewat dark/hatch/chip/switch, bukan warna di luar token.
- Judul halaman = `mmT('shop')` (label tile di menu) supaya morph cocok.
- `ipIcon` ditambah: `coin`, `spark`, `gem`, `up`, `crown` (Lampiran B).

### Jebakan baru
- Rail `position:sticky` **tidak menempel** bila `.sp-shell` memakai `align-items:start` (area grid ikut menyusut). Pakai `stretch` di cangkang dan `align-self:start` di rail.
- Tile di dalam `.sp-rail` memakai `.mm-ti` untuk ikon agar ikut animasi `ipIcon` saat masuk.
- `ipEnter` dibatasi indeks 14 — tanpa batas, tab Weapon (±25 blok) baru selesai menyapu setelah >1,5 detik.
- Toast dipasang ke `document.body` (di luar `.mm-root`), jadi gayanya memakai `body:has(.sp-root)` dan nilai token ditulis literal.

---

## 11. Checklist Konversi Halaman ke "Industrial Instrument Panel"

✅ = sudah memakai `.mm-root` + helper `ip-parts.js` · ⬜ = belum, masih tema gelap lama (`.container` + `ark-*`)

### Halaman
- [x] Menu utama — `renderMenu` (`menu.js`)
- [x] Normal / Operator Select — `renderProfile` (`profile.js`, morph dari tile NORMAL)
- [x] **Shop** — `renderShop` (`shop/shop.js` + `css/theme-shop.css`, morph masuk & animasi balik dari/ke tile SHOP, **rail tab di kiri**, toggle bahasa + scramble)
- [x] Global Profile — `renderGlobalProfile` (`economy.js`)
- [x] **Statistic** — `renderStats` / `_stRender` (`stats.js` + `css/theme-stats.css`, tab pills OVERVIEW/CHARTS/BUFFS; morph dari tile STATISTIC; grafik/heatmap bisa diketuk → readout; buff = akordeon; profile switcher pakai pills)
- [x] Progress Hub / Achievements / Daily Missions — `renderProgressHub`, `renderAchievements`, `renderDailyMissions` (`progress-hub.js`, satu halaman `_phRender` dengan tab pills MISSIONS/ACHIEVE + filter ALL/DONE/TODO; morph dari tile DAILY MISSION lewat `ipMorphNavigate(btn,fn,labEl)`)
- [x] **Today Progress** — `renderTodayProgress` / `_tpRender` (`summary.js` + bagian `.tp-` di `css/theme-stats.css`; strip 7 hari = selector + grafik XP mingguan, chip kata ketuk → arti; morph dari tool TODAY di Statistic)
- [x] **Daily Review** — `renderDailyReviewSelect` / `_drRender` (`daily-review.js` + bagian `.dr-` di `css/theme-stats.css`; pool strength bar, 4 tile jumlah kata, tombol START; dibuka dari tombol DAILY REVIEW di Progress Hub dengan morph)
- [x] **Final Test Hub** — `renderFinalTestHub` (`final-test.js` + `css/theme-final.css`, dimuat setelah `theme-stats.css`; gauge bertanda 60/85/100 + syarat 50%, satu tombol aksi, tile A/B untuk grub 50 kata; dibuka dari tile FINAL TEST di Pilih Mode dengan morph). Layar soal & hasil (`ftRenderQuestion`, `ftRenderResult`, `ftViewHistory`) masih tema lama
- [x] **Kotoba List / Vocab Database** — `renderKotoba` / `_klRender` (`kotoba-list.js` + `css/theme-vocab.css`, dimuat setelah `theme-final.css`; satu operator per layar lewat pills, kartu operator = bar sebaran + 4 tombol tingkat yang sekaligus filter, cari + urutan, baris bisa dibuka (akordeon), dialog edit bertema terang; morph dari tool VOCAB DATABASE di menu)
- [x] History — `renderHistory` (`history.js`)
- [x] **Backup & Restore** — `renderShare` / `_bkRender` (`share-backup.js` + `css/theme-backup.css`, dimuat setelah `theme-history.css`; tile EXPORT .ktb/.json + tombol Drive, tile RESTORE .ktb/.json + dialog konfirmasi bertema terang, kartu snapshot, daftar profil, penyimpanan native Android, akordeon pratinjau/diagnostik; morph dari tool BACKUP & RESTORE di menu; lihat §14)
- [x] Settings / How To Play (`howto.js`, tab pills SETTINGS/GUIDE; panduan = indeks tile → satu topik per layar; slider `.mm-range`; morph dari tile SETTINGS)
- [x] **Pilih Grup / Mission Select** — `renderGroup` (`group-select.js`, `mission-blocks.js` + `css/theme-group.css`, dimuat setelah `theme-backup.css`; judul = nama operator, morph dari tile operator di Normal; cari kotoba, tampilan TILES/LIST, filter jenis kata (pills), ukuran deploy (pills), blok bernomor dengan paging SHOW MORE, Group Pick = tile bisa dicentang, Custom = stepper + slider persegi; lihat §15)
- [x] **Pilih Mode / Combat Config** — `renderMode` / `_mdRender` (`mode-select.js` + `css/theme-mode.css`, dimuat setelah `theme-group.css`; tab pills CHOICE/WRITE/SORT/ROW + 4 tile tipe (A–D), tile BRIEFING & FINAL TEST, panel stepper (pilihan, kata/sesi, delay), 7 modifier = baris toggle, HARDCORE merah + timer; morph dari tile blok di Pilih Grup & dari tile FINAL TEST; lihat §16). `renderCustomAmount` / `renderCustomGroupPick` / `renderCustomBlock` (layar lama di `group-select.js` / `daily-review.js`) tidak lagi bisa dibuka dari UI mana pun (Group Pick & Custom sudah inline di Pilih Grup) — kode mati, aman dihapus
- [x] **Pilih Step / Intel Briefing** — `renderCurrentStepKotoba` / `_bfRender` (`step-select.js` + `buildFinalTab` di `final-test.js` + `css/theme-step.css`, dimuat setelah `theme-mode.css`; 4 tab pills WORD LIST / LEVEL / CUSTOM / FINAL, baris kata akordeon (memakai ulang `.kl-`), gauge rata-rata skor, grup Custom Kotoba (toggle + Quick Create + builder), riwayat Final Test; morph dari tile BRIEFING di Pilih Mode; lihat §17)
- [x] **Kelola Grub & Kotoba (+ Free)** — `renderManageGrub`, `renderManageKotoba`, `renderManageGrubFree`, `renderAddFreeGrub`, `renderFreeGrubDupReview`, `renderManageKotobaFree` (`manage-grub.js` + `manage-free.js` + `css/theme-manage.css`, dimuat setelah `theme-step.css`; cangkang bersama `_mgShell`; dialog `ipConfirm` / `ipPrompt` baru; morph dari tombol MANAGE GROUPS & KOTOBA; lihat §18)
- [x] **Layar Game (+ Row Mode, Sort Mode, Game Over, dialog keluar)** — `renderGame` / `renderRowGame` / `renderSortGame` / `showGameOver` (`game-screen.js` + `row-mode.js` + `sort-mode.js` + `game-core.js` + `css/theme-game.css`, dimuat setelah `theme-summary.css`; helper bersama `_gmWrap/_gmHead/_gmStatusRow/_gmCard/_gmTimer`; lihat §20)
- [x] **Summary / Mission Report** — `renderSummary` / `_smRender` (`summary.js` + `css/theme-summary.css`, dimuat setelah `theme-shop.css`; kartu nilai S–D + gauge akurasi bertakik 35/55/75/90, ringkasan XP·koin·combo, 3 kartu statistik, catatan EVENTS (level up, Daily Review, Glitch, Lucky, senjata), Secret Answer reveal, tombol PLAY AGAIN / MAIN MENU; muncul otomatis setelah game (tanpa morph); lihat §19)
- [x] Benkyou Analyst (+ Profile) — `renderBenkyouAnalyst`, `renderBenkyouAnalystProfile`

### Perubahan Shop (sudah dikerjakan)
- [x] **Skins dihapus**: tab SKINS, katalog tema, `UI_THEMES` (`js/data/ui-themes.js`), `js/shop/theme-cards.js` (`SHOP_SHELLS`, `SHOP_RENDERS`, kartu per-skin), `buyUI`/`equipUI`, `applyTheme()`, field `shopData.ownedUIs`/`activeUI`
- [x] Data skins di save lama dibersihkan otomatis saat load, saat restore backup, dan saat reset
- [x] Achievement "Fashion Operator" dihapus; "Grand Completionist" tidak lagi mewajibkan skins
- [x] Efek tema `dmc` dibuang dari `_fx_slash` dan `showStylishRank` (Stylish Rank kini hanya muncul dengan senjata Rebellion)
- [x] Menu: tampilan emblem/senjata aktif tidak lagi bergantung pada `SHOP_SHELLS`
- [x] CSS lama `.shop-item`, `.shop-tab`, `.coin-display`, `.weapon-tier-grid` dihapus (juga aturan `.ip-root` terkait)
- [x] Tata letak: **rail tab di kiri (sticky)**, isi di kanan; 1 kolom di <420px
- [x] Tab: EFFECT, DIAMOND (emblem + crown), WEAPON (arsenal, slot kristal, kendali FX, 4 tier), UPGRADE
- [x] Semua kartu inline-style lama diganti komponen `.mm-`/`.sp-` (tile, kartu, panel, pill, switch, slider persegi)
- [x] Animasi mengikuti tabel 5.5 A: morph + animasi balik, sapuan masuk, ganti-tab menyapu isi (.42s), sapuan cyan saat beli (.46s), saldo menghitung (.46s), switch bergeser, item terkunci/koin kurang bergetar + `wrong`
- [x] Toolbar: tombol bahasa `#btn-lang-toggle` (EN ↔ JP dengan scramble) dan render ulang `ip-done` — sama seperti halaman lain
- [x] Pengecualian Shop di `ipBackNavigate` (`sp-root`) dihapus — Shop kini ikut animasi balik
- [x] Toast shop bergaya panel (gelap, mono, di bawah)
- [x] Slot kristal (`_crystalSlotHtml`) dan warna slider FX di `weapons.js` mengikuti token baru
- [x] Tes jsdom pada versi terbaru (termasuk Stats/Vocab/Final Test/dll.): 4 tab × JP/EN, beli/pasang/upgrade/evolve, toggle emblem & efek spesial, slot kristal, getar saat koin kurang, ganti bahasa, morph masuk + animasi balik (tanpa sisa `.ip-morph`/`.ip-ghost*`/`.ip-sweep-b`), migrasi save lama — tanpa error

> Setiap halaman yang selesai dikonversi: centang di sini, tambahkan hook morph dari tile asalnya (Lampiran E), dan pastikan judul diawali teks yang sama dengan label tile.

---

## 12. Pola Gauge Bertanda (contoh: FINAL TEST HUB)

Dipakai bila halaman harus menjelaskan **angka + ambang** (nilai lulus, syarat buka, tier). Jangan menulis paragraf aturan; tunjukkan ambangnya langsung di batang. Gaya: `css/theme-final.css` (`.ft-`), helper `ftGaugeHtml()` di `final-test.js`.

```
├ summary: LV + XP │ 75 QUESTIONS · 60% TO PASS · 38% MASTERY
├ st-ins: satu kalimat status, angka penting di-<b> (cyan)
├ 01 / BEST RESULT ……………… 3 ATTEMPTS
│  ┌ 72.5%  ▰▱▱ TIER 1/3                    [✓ CLEARED] ┐
│  │ ████████████████████│──────│───────                 │   takik 60 / 85
│  │ 0                  60★    85★★    100★★★             │   label hit = tebal
│  └────────────────────────────────────────────────────┘
├ 02 / ACCESS ……………… LOCKED        ← hanya tampil bila terkunci (hatch)
│  └ 38% MASTERY [12% TO GO]  gauge dengan takik 50 (MIN)
├ 03 / START
│  └ tombol gelap "START FINAL TEST · 75 Q"  (terkunci: ghost + gembok)
└ (grub 50 kata) 04 / OR SPLIT BY 25 → tile A | B, st-ins "HALF COMPLETE"
```

### Komponen `.ft-`
| Komponen | Class | Catatan |
|---|---|---|
| Kartu gauge | `.mm-cell > .ft-card(.locked)` | bersudut terpotong; `.locked` = hatch |
| Baris atas | `.ft-top` → `.ft-big` (angka mono 26px + label), `.ft-tier`, `.mm-chip` kanan | chip: hijau CLEARED, amber NOT CLEARED / TO GO |
| Tier | `.ft-seg > i(.on)` | 3 batang kecil, isi cyan, muncul berurutan |
| Gauge | `.ft-gauge > .ft-bar(.ft-track > .ft-fill + b, u*) + .ft-axis` | `u` = takik ink 2px di atas/bawah batang; `.ft-axis span.l/.c/.r` = label (angka + bintang di baris kedua supaya 85 & 100 tidak bertabrakan) |
| Tombol aksi | `.mm-btn.dark.ft-act` (`<em>` jumlah soal, cyan) / `.mm-btn.ghost.ft-act` (terkunci) | `data-ft-start` / `data-ft-locked` |

### Animasi khusus halaman ini (semua bermakna)
1. **Gauge terisi** kiri→kanan (`ftFill` .8s), lalu label ambang yang sudah tercapai muncul berurutan dan batang tier menyala satu per satu.
2. **Angka menghitung naik** lewat `_stCountUp` (`data-n`, `data-suf`) — root memakai `st-root` agar fungsi itu bekerja.
3. **Tekan START**: klik dicegat (`stopPropagation`, `data-action` tetap ada sebagai cadangan), cyan menyapu tombol (`.ft-pulse`, .46s), elemen lain meredup (`.ft-go`, `.mm-cell` dipaksa `animation:none` agar opacity tidak tertimpa fill `mmUp`), baru `startFinalTest()` dipanggil. Flag `_ftLaunching` + `_navCooldown` mencegah klik ganda.
4. **Tekan item terkunci**: bergetar (`ftShake`) + bunyi `wrong`; bila ada kartu ACCESS, kartu itu berkedip merah (`ftFlash`) dan digulir ke layar — jadi pemain langsung melihat *kenapa* terkunci. Tombol terkunci memakai `aria-disabled`, **bukan** `disabled`, supaya klik tetap tertangkap.
5. **Ganti bahasa**: render ulang tanpa animasi (`ip-done` + `.ft-root.ip-done` mematikan animasi gauge).
6. Semua dimatikan oleh `prefers-reduced-motion` (tombol START langsung masuk ujian).

### Aturan khusus
- Kalimat status (`.st-ins`) hanya satu, dan berganti sesuai keadaan: terkunci / siap / sudah clear.
- Kartu ACCESS **hanya** dirender saat terkunci; saat siap, syaratnya cukup tampil di baris ringkasan (`MASTERY`).
- Hasil gabungan 50 kata baru terisi bila A & B lulus (atau percobaan langsung); selama belum, chip kartu menunjukkan `1/2 HALVES`, bukan "NO ATTEMPT".
- Judul JP dipecah (`ファイナル` / `テスト 1–50`) karena `ファイナルテスト` melebihi lebar di 38px.

### Jebakan baru
- Playwright/tes otomatis menolak mengeklik `aria-disabled` → pakai `{force:true}` saat menguji item terkunci.
- `.mm-cell{animation:mmUp both}` menahan `opacity:1` selamanya; untuk meredupkan sel, matikan animasinya dulu.

---

## 13. Pola Daftar Data Panjang + Filter (contoh: VOCAB DATABASE)

Dipakai bila halaman menampilkan **ratusan–ribuan baris** yang perlu dicari/disaring. Prinsip: jangan tulis legenda atau paragraf penjelas — jadikan **kontrol itu sendiri yang menjelaskan** (angka di tombol filter, warna di tepi baris). Gaya: `css/theme-vocab.css` (`.kl-`), logika `js/screens/kotoba-list.js`.

```
├ crumb · judul 1 baris (VOCAB DATABASE) · huruf raksasa · rule · toolbar
├ summary: LV + XP │ 4 OPERATORS · 2.30K KOTOBA · 36 MASTERED (angka menghitung naik)
├ 01 / OPERATOR ……… 4 REGISTERED
│  pills operator (nama + jumlah kata)           ← hanya bila operator > 1
│  ┌ ALPHA OPERATOR                       26% ┐  kartu operator
│  │ ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰ (bar sebaran 4 tingkat)  │
│  │ [■22 UNLEARN][■33 CRITICAL][■20 LEARNING][■26 SOLID][■29 MASTERED]  ← tombol = filter
│  └────────────────────────────────────────────┘
├ 02 / KOTOBA ……… 39 / 130
│  [ cari…          ✕ ] [# ORDER | ▲ WEAKEST]
│  ┌ ▎1  A語0 ご0…            0 ▰▱▱ ┐   tepi kiri 3px = tingkat (abu/merah/amber/cyan/hijau)
│  │ ▎    arti kata …                │   ketuk → header menggelap + detail membuka
│  └──────────────────────────────────┘
├ [ + SHOW MORE  +40 · 90 LEFT ]        ← bukan ratusan baris sekaligus
└ foot + ticker
```

### Komponen `.kl-`
| Komponen | Class | Catatan |
|---|---|---|
| Kartu operator | `.mm-cell > .kl-op` | nama + persen cyan, `.st-stack.lt` (dipakai ulang dari Daily Review) untuk sebaran, `.kl-tiers > .kl-t.k1–k5` (5 kolom) |
| Tombol tingkat | `.kl-t(.on)` | angka + label; ketuk lagi = lepas filter; `.kl-op[data-t]` meredupkan segmen bar lain |
| Cari + urutan | `.kl-bar > .kl-qw(input.kl-q + button.kl-x)` + `.mm-seg[data-kl-sort]` | `✕` hanya tampil bila ada filter aktif |
| Daftar | `.kl-cell > .kl-list > .kl-it.k1–k5` | satu kartu, pembatas garis; **bukan** `.mm-cell` agar tidak ber-`mmUp` tiap filter |
| Baris | `button.kl-h` (`.kl-n .kl-k .kl-y .kl-m .kl-sn + .mm-mini`) | 2 tingkat: kanji (condensed 19px) + furigana mono redup / arti (condensed 14px); skor + bar mini di kanan |
| Detail | `.kl-bw > .kl-bi > .kl-dt` | akordeon `grid-template-rows 0fr→1fr`; isi: kanji + tag tingkat, arti, `.kl-sl` (satu baris mono: benar / salah / skor), chip info, catatan `.kl-ex`, tombol EDIT |
| Dialog edit | `.mm-root.kl-ov > .kl-box` | overlay membawa `.mm-root` sendiri (di body, di luar halaman) supaya reset tombol & token terang ikut; pasang lewat `_ktModalAttach` (back HP menutup dialog) |
| Toast | `.kl-toast` | di body → nilai token ditulis literal |

### Animasi khusus halaman ini
1. **Morph** dari tool menu: `ipMorphNavigate(btn, renderKotoba, btn.querySelector('.mm-tt b'))` (label sumber bukan `.mm-label`, jadi argumen ke-3 wajib). Judul = `mmT('vocab')`.
2. **Ganti operator**: `kl-swap` → hanya `.kl-body` yang menyapu (`ipWipe`); pills & header diam.
3. **Filter / cari / urut**: hanya `#kl-list` yang diganti (fokus ketik tidak hilang); baris masuk `stIn` bertahap (maks 10). **Tampilkan lagi**: hanya baris baru yang beranimasi.
4. **Tombol tingkat**: tombol menyala gelap + segmen bar lain meredup 0.25s — pemain langsung melihat bagian mana yang disaring.
5. **Baris**: header menggelap + detail membuka (tinggi 0.3s); membuka baris lain menutup yang sebelumnya; digulir bila terpotong di bawah layar.
6. **Simpan edit**: dialog tertutup, baris yang diubah disapu cyan (`klPulse`), toast gelap muncul. Validasi (kosong / duplikat) tampil di baris galat dalam dialog (bergetar) — **bukan** `alert()`.
7. Angka ringkasan & persen menghitung naik (`_stCountUp`, root memakai `st-root`). Semua dimatikan oleh `prefers-reduced-motion`.

### Aturan khusus
- State di `window._kl*` (`_klProf/_klTier/_klQ/_klSort/_klN/_klOpen`); **nama state dan nama fungsi tidak boleh sama** (fungsi tingkat = `_klTierOf`, state = `_klTier`).
- `renderKotoba()` = titik masuk (reset state, dipanggil nav/morph); render ulang internal pakai `_klRender(swap)` supaya back-stack tidak bertambah.
- Satu delegasi klik di `#kl-list` (dipasang tiap render halaman) — jangan `app.addEventListener` di dalam fungsi render (menumpuk tiap render).
- Daftar panjang dipotong per 40 baris + tombol "SHOW MORE"; jangan merender semua baris sekaligus.
- Kosakata bawaan (`isBuiltinProfile`) read-only: tombol EDIT diganti satu baris mono `BUILT-IN VOCAB · READ ONLY`.
- Semua teks dari user lewat `ipEsc()`; baris dirujuk lewat **indeks** (`data-i`), bukan `encodeURIComponent(kanji)`.
- Lima tingkat (`_klTierOf`): **1 UNLEARN** (abu `#a8aca9`) = belum pernah muncul sama sekali (`!isCoreDataKotoba`: benar+salah = 0; skor & bar ditampilkan `–`) · lalu dari `coreScore` kata yang sudah pernah muncul: **2 CRITICAL** <15 (merah) · **3 LEARNING** 15–24 (amber) · **4 SOLID** 25–36 (cyan) · **5 MASTERED** 37+ (hijau). Nomor tingkat = indeks `k1–k5`/`c1–c5`; `0` dipakai untuk "semua" pada filter.
- `ipIcon` ditambah: `edit`, `search`, `x`.

### Jebakan baru
- `.mm-stat span{display:block}` ikut mengenai `<span>` di dalam angka (mis. `/50`) → ke-wrap. Untuk baris ringkas pakai `.kl-sl`, bukan `.mm-stats`.
- Elemen `<i>` di dalam `.mm-mini` ikut terkena selector `.parent i` → pakai `<em>` untuk angka di dekat bar mini.
- Dialog di `body` tidak mewarisi tema `.mm-root` → beri class `mm-root` pada overlay, lalu timpa `position/min-height/background/padding` (`.mm-root.kl-ov`).
- Outline fokus global (oranye) masih menimpa input dialog → `outline:none!important` + `box-shadow` literal.

## 14. Pola Halaman Aksi + Konfirmasi (contoh: BACKUP & RESTORE)

Dipakai bila halaman isinya **aksi berdampak data** (ekspor, impor, hapus) dan harus menunjukkan *apa yang akan terjadi* sebelum pemain menyetujui. Prinsip: aksi = tile besar (bukan deretan tombol kecil), peringatan = satu baris merah, konfirmasi = dialog bertema, **bukan `alert()` / `confirm()`**. Gaya: `css/theme-backup.css` (`.bk-`), logika `js/screens/share-backup.js`.

```
├ crumb · judul 1 baris (BACKUP & RESTORE) · huruf raksasa · rule · toolbar (kembali + bahasa)
├ summary: LV + XP │ 4 PROFILES · 2.30K WORDS · 36 SESSIONS (angka menghitung naik)
├ st-ins: satu kalimat status, ukuran backup di-<b> (cyan)
├ 01 / EXPORT ……… .ktb · .json
│  [ A / .ktb  ENCRYPTED · RECOMMENDED (gelap) ] [ B / .json  PLAIN TEXT ]
│  [ ☁ BACKUP TO GOOGLE DRIVE ]  (ghost) + catatan mono
├ 02 / RESTORE ……… .ktb · .json
│  ▌IMPORT OVERWRITES ALL CURRENT DATA   (bk-warn, tepi merah)
│  [ A / .ktb  IMPORT ENCRYPTED ] [ B / .json  IMPORT PLAIN TEXT ]
├ 03 / SNAPSHOT ……… 12 KB        kartu: GLOBAL LV · ACHIEVE · COINS, chip data yang ikut (✓), chip pengaturan aktif
├ 04 / PROFILES ……… 4           satu kartu, tepi kiri = warna rank, bar = persen dikuasai
├ 05 / STORAGE ……… ANDROID | BROWSER
│  kartu NATIVE SAVE FILE (+ SYNC NOW, segmen lokasi ekspor di Android) · akordeon DIAGNOSTICS · akordeon ENCODED DATA PREVIEW
├ 06 / DANGER ZONE → tombol merah RESET ALL PROGRESS DATA
└ foot + ticker
```

### Komponen `.bk-`
| Komponen | Class | Catatan |
|---|---|---|
| Tile aksi | `ipTile({id,idx:'A'/'B',label:'.ktb',sub,dark,wide,wm})` | `.mm-list.two`; id lama dipertahankan (`btn-export-ktb`, `btn-import-json`, …) |
| Peringatan | `.bk-warn > b` | satu baris, tepi kiri merah; juga dipakai di dalam dialog |
| Kartu info | `.mm-cell > .bk-card` + `.bk-h` / `.kl-sl` / `.bk-kv` / `.bk-chips` | bersudut terpotong; `.bk-kv` = baris label + nilai (path memakai `text-transform:none`) |
| Chip | `.mm-chip(.on/.red/.cyan/.amber/.purple/.green)` | `.on` hijau = ikut backup; warna lain = pengaturan aktif |
| Kartu profil | `.bk-pl > .bk-pr(--rk) > .bk-pn .bk-pv .bk-pm .mm-mini` | `--rk` = warna rank dari `getRankTitle` |
| Segmen | `.mm-seg.bk-seg` | dua tombol selebar kartu; `.on` = ink |
| Akordeon | `.bk-acc(.open) > .bk-ah + .bk-aw > .bk-ai > .bk-ad` | `grid-template-rows 0fr→1fr` .3s; keadaan di `window._bkEnc/_bkDiag` |
| Dialog restore | `.mm-root.kl-ov > .kl-box` + `.bk-rows .bk-rw` | dipasang lewat `_ktModalAttach(ov,'bkimport')` (back HP menutup dialog); fokus awal di CANCEL, Esc menutup |
| Toast | `_bkToast(msg,tone,long)` → `.kl-toast` (`.bk-long` untuk galat) | `_bkNotify(msg)` = pengganti `alert()` galat; `_showShareToast` dipertahankan untuk pemanggil lama |

### Animasi khusus halaman ini
1. **Morph** dari tool menu: `ipMorphNavigate(btn, renderShare, btn.querySelector('.mm-tt b'))` (label tool bukan `.mm-label` → argumen ke-3 wajib). Judul = `ipEsc(mmT('backup'))`.
2. **Aksi berhasil** (ekspor, sinkron): tile disapu cyan (`_bkPulse` → `.kl-pulse`, .7s) + toast gelap. Tile bekerja → `disabled` (opacity .55) supaya tidak bisa diketuk dua kali.
3. **Restore**: tile → dialog (`klFade` .18s + `klBox` .26s) berisi tanggal, versi, jumlah profil/kata/progres/level/sesi backup; backup < v12 menampilkan baris `st-ins` bahwa dialog migrasi menyusul. RESTORE → `_applyFullBackupPayload` → toast → menu (800ms). CANCEL / Esc / back HP / ketuk luar = tutup tanpa mengubah data.
4. **Akordeon**: header menggelap + isi membuka (0.3s); bila terpotong di bawah layar, digulir.
5. **Ganti bahasa & ganti lokasi ekspor**: render ulang internal `_bkRender()` (`ip-done`, tanpa animasi masuk, back-stack tidak bertambah); bahasa → `ipScramble`. Semua dimatikan oleh `prefers-reduced-motion`.

### Aturan khusus
- `renderShare()` = titik masuk (reset state akordeon); render ulang internal **selalu** `_bkRender()` — memanggil `renderShare()` dari dalam halaman menumpuk back-stack.
- Tombol kembali = `window._kotobaGoBack()`; jangan `renderMenu()` langsung.
- `_applyFullBackupPayload` dipanggil juga oleh `boot.js` sebelum render pertama (cloud/native save) → galatnya lewat `_bkNotify` (toast), bukan `alert()`.
- Nama dari user (profil) lewat `ipEsc()`; `profiles[n]` yang `null` dilewati (backup rusak).
- Bagian TEMP DIAGNOSTIC lama (nilai `window.Capacitor`, `getPlatform()`, `Plugins`, URL) tidak dihapus tetapi dilipat jadi akordeon DIAGNOSTICS; hapus bila build native sudah dipastikan benar.
- RESET ALL memanggil `resetAllProgress()` (`progression.js`): dua dialog `ipConfirm()` berurutan (daftar yang dihapus → konfirmasi akhir, tombol merah `.mm-btn.dng`), lalu `_doResetAllProgress()` + toast. Tidak ada `confirm()`/`alert()` lagi.
- **Dialog migrasi save lama** (`showVocabMigrationPrompt`, `vocab-migration.js`, muncul setelah restore backup < v12) memakai `.mm-root.kl-ov.vm-ov` + gaya `.vm-` di `theme-backup.css`. Tidak bisa ditutup tanpa memilih (sengaja tidak memakai `_ktModalAttach`); "MULAI BERSIH" meminta konfirmasi lewat `ipConfirm()` di atasnya.
- `ipConfirm({title,sub,body,warn,ok,cancel,danger,onOk})` (`ip-parts.js`) = pengganti `confirm()` untuk semua halaman: fokus awal di BATAL, Esc / back HP / ketuk luar = batal.

### Jebakan baru
- Variabel `let` global (`shopData`, `appLang`, …) bukan properti `window` → di tes jsdom baca/tulis lewat `window.eval('shopData.coins')`.
- `localStorage` di jsdom butuh origin non-opaque (`url:'http://localhost/...'`), bukan `file://`.
- Teks path file (`Documents/...`) ikut `text-transform:uppercase` dari `.kl-sl` bila ditaruh di sana → pakai `.bk-kv b`.

---

## 15. Pola Halaman Pilih + Paging (contoh: PILIH GRUP / MISSION SELECT)

Dipakai bila pemain memilih **satu dari puluhan blok** (bisa ±90) dan ada beberapa mode ukuran. Prinsip: kontrol yang menjelaskan dirinya (angka di pill filter, tile gelap = terpilih), blok dirender **per 24** dengan tombol SHOW MORE. Gaya: `css/theme-group.css` (`.gs-`), logika `renderGroup()` di `js/screens/group-select.js`, bagian blok/filter di `js/screens/mission-blocks.js`.

```
├ crumb · judul = NAMA OPERATOR + "MISSION" · huruf raksasa M · rule · toolbar (kembali + bahasa)
├ summary: LV + XP │ 823 KOTOBA · 0 MASTERED · 0 PLAYED (angka menghitung naik)
├ 01 / SEARCH KOTOBA   [ cari… ✕ ]  → kartu hasil (ketuk = Intelligence Briefing kata itu)
├ 02 / VIEW · FILTER   [TILES|LIST]  pills KK 141 · KB 475 … · ≈ MIRIP · ✕   + st-ins "FILTER ACTIVE · 141 KOTOBA → 6 BLOCKS"
├ 03 / DEPLOYMENT SIZE pills 25 · 50 · ALL · CUSTOM · GROUP   (free mode: NORMAL · ALL · GROUP · CUSTOM)
├ 04 / <isi sesuai ukuran>   (.gs-body — satu-satunya area yang menyapu saat ukuran/filter berganti)
│    25/50/NORMAL : tile blok bernomor (progres, chip jenis, marquee kanji) + [+ SHOW MORE +9 · 9 LEFT]
│    GROUP        : tile yang bisa dicentang (dark + ✓ = terpilih) + tombol gelap DEPLOY SELECTION · n
│    CUSTOM       : panel stepper −10 −1 +1 +10 + slider persegi + DEPLOY
│    ALL          : satu tile gelap FULL DEPLOY
└ MANAGE GROUPS & KOTOBA (ghost) | catatan terkunci untuk kosakata bawaan · foot + ticker
```

### Komponen `.gs-`
| Komponen | Class | Catatan |
|---|---|---|
| Judul | `.ip-t1` = nama operator | morph dari label tile operator di `renderProfile` (`ipMorphNavigate(btn,()=>selectProfile(name))`, listener capture); nama >9 huruf → `.gs-long` (judul lebih kecil) |
| Cari | `.kl-bar > .kl-qw > input.kl-q + button.kl-x` (dipakai ulang dari Vocab) + `.gs-res > .gs-res-in > button.gs-hit` | hasil maks 30 + `+n MORE`; baris dua tingkat |
| Tampilan | `.gs-view > .mm-seg` | `#ms-view-tiles` / `#ms-view-list`, disimpan di `missionView` |
| Filter | `.mm-pill.gs-fp(.on)` + `<b>jumlah</b>`, `.gs-fp.rst` (✕ merah) | jenis = OR, jenis + MIRIP = AND; chip jenis di blok netral (outline ink), **tidak** memakai warna data `WORD_POS_TYPES` |
| Ukuran | `.mm-pills.gs-sz > .mm-pill#pill-<n>` | `.on` = ink |
| Blok | `ipTile({cls:'gs-blk',…})` via `msBlockTile` | `lv` = persen, `track` = bar, `dark` = 100% dikuasai, `.played` = label redup + ✓; grid `.gs-tl` (`auto-fill minmax(150px,1fr)`) atau `.gs-lv` (satu baris ringkas) |
| Pilih grup | `msPickTile` + `.gs-ck` | tile `dark` = terpilih; state di `window._gsSel` (Set id grup) |
| Jumlah kustom | `.mm-panel.mm-ctl.gs-amt` + `.gs-step` + `input.mm-range#amtSlider` | id lama (`amtDisplay`, `amtSlider`, `stepAmt:*`, `startCustomAmount`) dipertahankan; trek slider lewat `_gsSliderBg` |

### Animasi khusus halaman ini
1. **Morph** dari tile operator; judul tiba lalu `ipEnter()`. Back = animasi balik otomatis (§5.6).
2. **Ganti ukuran / filter / tampilan**: `msRerender(true)` → root `gs-swap`, hanya `.gs-body` menyapu (`ipWipe` .4s, delay `i×45ms`, i ≤ 9); header, cari, pills diam; scroll dipertahankan.
3. **SHOW MORE / ganti bahasa**: render ulang `ip-done` tanpa animasi masuk; bahasa → `ipScramble`.
4. **Group Pick**: tile menggelap + centang cyan tanpa render ulang; tombol DEPLOY aktif bila ada pilihan.
5. Semua dimatikan oleh `prefers-reduced-motion`.

### Aturan khusus
- `renderGroup(mSize)` = titik masuk **dan** render ulang; internal selalu lewat `msRerender()` (nav wrapper tidak menambah back-stack untuk layar yang sama).
- Jangan merender semua blok: `window._gsN` (default `GS_PAGE=24`) direset saat ukuran/filter/profil berganti.
- Aksi blok tetap `data-action="selectBlock:s:e"` / `selectPoolBlock:i` / `startAll` / `startPoolAll` / `startCustomAmount` (dispatcher di `navigation.js`). Fungsi toggle lama `cgpToggle` **dihapus** dari halaman ini (nama itu dipakai Daily Review).
- Filter bertahan selama app terbuka & di-reset saat ganti profil (`msEnsureFilterScope`).
- Gaya lama `.ms-*` dan `.vm-*` di `style.css` sudah dihapus.

### Jebakan baru
- `.mm-root button{all:unset}` → tombol stepper/pill harus diberi `display:block`/class sendiri, dan `white-space:nowrap` (JP 360px memecah "タイル" per huruf).
- Pill ukuran memakai `flex:1 1 auto` (bukan `1 1 0`) supaya label JP panjang tidak terpotong.


---

## 16. Pola Halaman Konfigurasi + Toggle (contoh: PILIH MODE / COMBAT CONFIG)

Dipakai bila halaman berisi **banyak pengaturan yang langsung tersimpan** (stepper, slider, saklar) dan satu aksi utama (mulai). Prinsip: aksi mulai = tile besar bernomor, pengaturan = panel `.mm-ctl` / baris toggle, **tidak ada render ulang saat mengubah pengaturan** (slider tidak boleh patah saat digeser), konfirmasi/peringatan = toast, **bukan `alert()`**. Gaya: `css/theme-mode.css` (`.md-`), logika `js/screens/mode-select.js`.

```
├ crumb · judul COMBAT / CONFIG · huruf raksasa C · rule · toolbar (kembali + bahasa)
├ summary: LV + XP │ 25 IN POOL · ∞ PER SESSION · 2 MODIFIERS (angka menghitung naik; MODIFIERS ikut berubah saat saklar diketuk)
├ 01 / GAME MODE ……… SELECT TYPE TO DEPLOY
│  pills [CHOICE|WRITE|SORT|ROW]  (sama lebar)
│  .md-body: [st-ins catatan SORT/ROW] + 4 tile A 漢→ひ · B 漢→意 · C ひ→漢 · D 意→漢   (id md-go-<tab>-<tipe>, data-action startGame:<prefix><tipe>)
├ 02 / TOOLS      tile 01 BRIEFING (→ Intelligence Briefing) · tile 02 FINAL TEST (gelap, hanya blok 25/50)
├ 03 / SESSION SETUP
│  [CHOICES 4–8 stepper+slider] [WORDS / SESSION stepper+slider]     (md-pair, tetap 2 kolom di 320px)
│  [RESPONSE DELAY input angka] [CUSTOM KOTOBA toggle]
├ 04 / MODIFIERS  7 baris toggle: RANDOM DISTRACTORS · BAMBOOZLE · SECOND CHANCE (+slider) · SRS · HARD FOCUS · SHOW QUESTION FIRST · SECRET ANSWER
├ 05 / ☠ HARDCORE MODE   toggle merah + panel timer 2–10 s (muncul saat ON)
└ foot + ticker
```

### Komponen `.md-`
| Komponen | Class | Catatan |
|---|---|---|
| Tab mode | `.mm-pills.md-tabs > .mm-pill[data-modtab]` | `.on` = ink; `aria-pressed` ikut |
| Isi tab | `#md-body.md-body` | satu-satunya area yang dirender ulang saat ganti tab (`_mdSwapBody`) |
| Tile tipe | `ipTile({id:'md-go-…',idx:'A'–'D',label:'漢 → ひ',sub,wm,wide,attr:'data-action="startGame:…"'})` | label JP/aksara tetap sama di EN/JP; sub berganti bahasa |
| Panel pasangan | `.md-pair > .mm-cell > .mm-panel.mm-ctl` | `.mm-ctl-h` (label + angka besar), `.md-step` (− / +), `input.mm-range`, `.mm-ctl-f` (min/maks) |
| Baris toggle | `.mm-cell > label.md-tg(.on/.hc) > input + .md-tt(b,i) + .md-st + .md-sw(u)` | `label#lbl-<id>` membungkus `input#inp-<id>`; warna aksen lewat `--tg` (token: cyan/amber/green/purple/blue/ink/red); tepi kiri 4px = status; saklar persegi bergeser .2s |
| Panel tambahan | `.mm-cell.md-ext > .mm-panel.mm-ctl(.hc)` | slider Second Chance & timer Hardcore; diberi atribut `hidden` saat OFF (CSS `[hidden]{display:none!important}` karena `.mm-cell` = flex) |
| Input angka | `.md-delay input[type=number]` | tenggelam, tepi kiri ink, 16px agar iOS tidak zoom |

### Animasi khusus halaman ini
1. **Morph masuk** dari tile blok / FULL DEPLOY di Pilih Grup: `ipMorphNavigate(tile, fn)` (`renderGroup`, listener capture). Label tile ("1–25") ≠ judul ("COMBAT") → aturan §5.2 butir 7: teks beda → clone memudar 90ms, judul memudar masuk 120ms. Back = animasi balik otomatis (§5.6).
2. **Morph ke Final Test**: `ipMorphNavigate(#md-final, …)` — EN: "FINAL TEST" = judul hub (teks sama, tukar di frame yang sama); JP: beda → fade berurutan.
3. **Ganti tab**: hanya `.md-body` menyapu (`ipWipe` .4s, delay `i×45ms`, i ≤ 8; root `md-swap`); header & bagian lain diam.
4. **Ubah pengaturan** (stepper/slider/saklar): tanpa render ulang — hanya kelas `.on`, teks ON/OFF, angka, dan isi trek slider yang diperbarui (`_mdPaint`, `_mdSliderBg`). Hardcore/Second Chance membuka panelnya (`hidden`) tanpa animasi layout.
5. **Mulai game** (tile tipe): feedback tekan singkat — tile menyala (`_bkPulse`), sel lain meredup (`.md-go`, .2s), pindah di 260ms (≤ .46s, tabel §5.5 D). Ketuk ganda diabaikan (`window._mdGo`).
6. **Ganti bahasa**: `_mdRender()` (`ip-done`) + `ipScramble`; tab terpilih dipertahankan.
7. Semua dimatikan oleh `prefers-reduced-motion` (mulai game langsung pindah).

### Aturan khusus
- `renderMode()` = titik masuk (menyegarkan `sessionWords` dari `sessionSourceWords` **hanya** di sini); render ulang internal **selalu** `_mdRender()` — memanggil `renderMode()` dari dalam halaman menyegarkan antrean dan menumpuk back-stack.
- Semua `id` lama dipertahankan: `choice-minus/plus/slider/display`, `limit-*`, `hct-*`, `sc-slider`, `sc-pct-display`, `sc-slider-wrap`, `hc-timer-wrap`, `inp-delay`, `inp-<mod>`, `lbl-<mod>`.
- Menambah modifier = satu entri di `MD_MODS` (`id`, `col` token, `get`, teks EN/JP); logika perubahannya ditambah di `_mdWire` (`simple[]` bila hanya mengubah satu variabel).
- Random Distractors ⟷ Bamboozle saling meniadakan (tetap seperti sebelumnya).
- Tombol kembali = `window._kotobaGoBack()`.
- Custom Kotoba tanpa grup aktif: toast (`_bkToast`), bukan `alert()`.
- Yang **dibuang** demi aturan gaya: gradient garis hardcore, animasi `hcDangerFlash` (glow) dan `hcSkullPulse`, warna di luar token (oranye `#e86438`, `#ff6040`, `#3ab8d8`), emoji di judul modifier.

### Jebakan baru
- `.mm-cell{display:flex}` mengalahkan atribut `hidden` → butuh `[hidden]{display:none!important}` di dalam `.mm-root`.
- Checkbox disembunyikan dengan `opacity:0` + `position:absolute;inset:0` (bukan `display:none`) supaya tetap bisa difokus keyboard; fokus digambar lewat `.md-tg:focus-within` (`box-shadow inset`, karena `outline` terpotong `clip-path`).
- Di jsdom, `Range.getBoundingClientRect` tidak ada → `ipBackNavigate` melempar error **setelah** `goFn()` berjalan dan `_backAnimated` memanggil `_goBack()` lagi (back melompat dua layar). Bukan bug app; beri polyfill di tes.

---

## 17. Pola Halaman Tab + Daftar Akordeon (contoh: PILIH STEP / BRIEFING)

Dipakai bila satu halaman punya **beberapa tampilan setara** (tab) atas data yang sama (di sini: satu blok/zone kotoba). Prinsip: header, ringkasan & pills tab **diam**; hanya `#bf-body` yang diganti dan menyapu. Hanya **tab aktif** yang dirender (tidak ada 4 tab tersembunyi). Gaya: `css/theme-step.css` (`.bf-`), logika `js/screens/step-select.js`, tab FINAL di `buildFinalTab()` (`systems/final-test.js`).

```
├ crumb · judul BRIEFING / ZONE 1–25 · huruf raksasa B · rule · toolbar (kembali + bahasa)
├ summary: LV + XP │ 25 KOTOBA · 3 MASTERED · 25 AVG SCORE (angka menghitung naik)
├ pills tab: [WORD LIST | LEVEL | CUSTOM | FINAL]  (sama lebar)
└ #bf-body (satu-satunya area yang menyapu)
   WORD LIST : 01 / KOTOBA LIST · n ENTRIES │ [★ FILTER][COPY][EXPORT] │ kartu baris akordeon + SHOW MORE
   LEVEL     : 01 aturan skor (st-ins) · kartu gauge rata-rata (ambang 15/25/37) · kartu sebaran 5 tingkat (tombol = filter)
               02 WEAKNESSES / 03 STRONG (3 baris ringkas) · 04 ALL KOTOBA + urutan HARDEST/EASIEST/MOST SEEN
   CUSTOM    : 01 grup (toggle ACTIVE + edit + hapus) · QUICK CREATE (pills jumlah & filter) · NEW CUSTOM GROUP → builder
   FINAL     : 01 HISTORY (kartu baris, tepi = tier) · 02 START → tile gelap FINAL TEST (morph ke hub)
```

### Komponen
| Komponen | Class | Catatan |
|---|---|---|
| Tab | `.mm-pills.bf-tabs > .mm-pill[data-bf-tab]` | id lama `tab-brief/tab-ul/tab-custom/tab-final` dipertahankan |
| Baris kata | `.kl-it.kN > button.kl-h + .kl-bw` | **dipakai ulang dari Vocab DB**; id `brief-item-<i>`; detail = skor, benar/salah, ACC, chip, penjelasan (`.kl-ex`), tombol MARK ★ + EDIT |
| Baris ringkas | `.kl-it.bf-cp > div.kl-h` | tanpa interaksi (spotlight) |
| Alat daftar | `.bf-tools` | 3 tombol `.mm-btn st-sm`; ★ FILTER `dark` saat aktif; id lama `brief-mark-filter-btn/-copy-btn/-export-btn` |
| Gauge | `ftGaugeHtml()` + `.ft-card` | dipakai ulang dari Final Test (§12); takik 15/25/37 pada skala 0–50 |
| Tombol tingkat | `.kl-op > .kl-tiers > .kl-t[data-bf-tier]` | dipakai ulang dari §13; ketuk lagi = lepas filter; tingkat 1 = kata belum pernah muncul |
| Kartu grup | `.bf-grp > .mm-cell(label.md-tg) + .bf-ib + .bf-ib` | toggle dari §16; hapus = ketuk 2× (merah `SURE?`, reset 3 dtk) |
| Quick Create | `.mm-panel.bf-qc` + `.bf-amt` + `.bf-flt` | `<select>` lama diganti pills; angka bebas = `input[type=number]` |
| Builder | `.bf-pkl > button.bf-pk(.on) > .bf-ck` | kotak centang persegi; maks 300 baris |
| Riwayat Final | `.bf-fl > button.bf-fh.tN` | tepi kiri = tier (amber/cyan/hijau), `.bf-tr` 3 batang, chip PASSED/FAILED |

### Animasi khusus halaman ini
1. **Morph** dari tile BRIEFING di Pilih Mode: `ipMorphNavigate(brf, renderCurrentStepKotoba)` (listener capture di `renderMode`). Judul = `BRIEFING` (sama dengan label tile → tukar di frame yang sama). Back = animasi balik otomatis (§5.6).
2. **Ganti tab**: `_bfSwapBody(true)` → root `bf-swap`, hanya `#bf-body` menyapu (`ipWipe` .4s, delay `i×45ms`, i ≤ 8); gauge terisi & label ambang muncul berurutan (animasi `.ft-` yang sama).
3. **Filter ★ / ganti tab dalam Custom**: `_bfSwapBody(false)` (tanpa sapuan, baris masuk `stIn` bertahap).
4. **Tingkat / urutan / SHOW MORE**: hanya `#bf-list` yang diganti (`_bfRefreshList`); tombol tingkat menyala gelap + segmen bar lain meredup.
5. **Baris**: header menggelap + detail membuka (0.3s); membuka baris lain menutup yang sebelumnya. **MARK**: bintang & tombol berubah di tempat (tanpa render ulang).
6. **Edit kata**: `openKotobaEditModal()` (dialog terang dari §13) → baris disapu cyan (`kl-pulse`) + toast. **Salin / ekspor**: tombol disapu cyan + toast. Galat = toast merah + `wrong`, bukan `alert()`.
7. **FINAL TEST**: tile `#bf-open-final` → `ipMorphNavigate` ke hub. Riwayat → `ftViewHistory` (layar detail lama). Keduanya mengisi `window._bfResume` sehingga **Back** kembali ke **tab FINAL** (berlaku 10 menit, hanya untuk blok yang sama).
8. Semua dimatikan oleh `prefers-reduced-motion`.

### Aturan khusus
- `renderCurrentStepKotoba()` = titik masuk (reset `window._bf`); render ulang internal **selalu** `_bfRender()` (bahasa) / `_bfSwapBody()` (isi) / `_bfRefreshList()` (daftar) — tidak menambah back-stack.
- Nama state (`window._bf.*`) ≠ nama fungsi. Satu delegasi klik/input/change dipasang di `#bf-body` tiap render halaman — jangan menambah listener per elemen.
- Mengetik di input angka Quick Create **tidak** me-render ulang panel (`_bfCkQuickSync`) supaya fokus tidak hilang.
- Mengaktifkan grup (toggle) hanya mengubah toggle di tempat; filter Custom Kotoba di WORD LIST terbaca ulang tiap tab dirender.
- Kosakata bawaan read-only: tombol EDIT diganti `BUILT-IN VOCAB · READ ONLY`; MARK tetap bisa.
- `_bfFocusWord(i)` dipakai `jumpToKotobaBriefing()` (hasil cari di Pilih Grup): membuka tab WORD LIST, melebarkan paging, membuka & menyapu baris itu.
- Tingkat pemahaman memakai 5 tingkat yang sama dengan Vocab DB (`_klTierOf`): UNLEARN / CRITICAL <15 / LEARNING 15–24 / SOLID 25–36 / MASTERED 37+ (menggantikan label lama CRITICAL/SHAKY/SOLID+/NEW).
- Judul grup custom dan semua teks user lewat `ipEsc()`.

### Jebakan baru
- Tombol di baris yang **tertutup** (`.bf-mk` di akordeon 0fr) ada di DOM tetapi tak bisa diklik — tes otomatis harus membuka baris dulu.
- `<b>` di dalam `.st-ins` perlu aturan sendiri di `.bf-body` (ukuran 13px, cyan) agar tampak seperti penekanan, bukan teks tebal biasa.
- Tombol yang diberi `_bkPulse()` harus `position:relative;overflow:hidden` (lihat `.bf-tools .mm-btn`).

---

## 18. Pola Halaman Kelola Data (contoh: KELOLA GRUB & KOTOBA)

Dipakai untuk halaman yang **mengubah data** (tambah, hapus, ganti nama) dalam beberapa layar bertingkat. Gaya: `css/theme-manage.css` (`.mg-`), logika `js/screens/manage-grub.js` (klasik + komponen bersama) dan `manage-free.js` (mode Free).

```
daftar grub ──► isi grub
  renderManageGrub        (akordeon per grub 25/50, ukuran 25|50)  ──► renderManageKotoba(idx)
  renderManageGrubFree    (kartu grub: EDIT · RENAME · ERASE)      ──► renderManageKotobaFree(idx)
                          └► renderAddFreeGrub (tempel teks) ──► renderFreeGrubDupReview (cek duplikat)
```

### Cangkang bersama `_mgShell(o)`
Satu fungsi membangun semua layar: `ipHeader` (kembali + bahasa + `o.tools`), ringkasan, `#mg-body`, footer. Ia memasang **satu** delegasi klik (`o.onClick`) dan input (`o.onInput`) pada `#mg-body`, tombol kembali (`o.onBack`) dan bahasa (`o.rerender`). Render ulang internal memakai `.ip-done` (tidak memutar ulang animasi masuk) dan **tidak** menambah back-stack: `_mgGrubRender()`, `_mgKotobaRender(idx)`, `_mgfRender()`, `_mgfKotobaRender(idx)`.

### Komponen
| Komponen | Class | Catatan |
|---|---|---|
| Kartu grub (akordeon) | `.mg-it > .mg-hd > button.mg-t + .bf-ib…` | header = tombol buka (rentang besar, `n/25`, bar) + ikon edit + ikon hapus (merah); terbuka → header gelap, isi `kl-bw` 0fr→1fr |
| Baris kata | `.mg-wr` | nomor · kanji/hira/arti · ✓ atau ×benar · ikon hapus; tepi kiri cyan = sudah dikuasai |
| Sub-grub (ukuran 50) | `.mg-sr` | rentang · n/25 · bar · tombol EDIT |
| Kartu kapasitas | `.ft-card` + `.mm-mini.mg-cap` | `n/25` + chip `FULL` (merah) / `n SLOTS LEFT`; mode Free: jumlah + % dikuasai |
| Form tambah kata | `.mm-panel.mg-form` | 3 input + `<details>` meta kata (`wi-*` diberi gaya di `.mg-form`); id lama `inp-kanji/hira/arti(-free)`, `btn-save-kotoba(-free)` |
| Kartu grub Free | `.mg-fc` + `.mg-three` | judul, jumlah · % dikuasai, bar, tombol EDIT (gelap) / RENAME / ERASE (garis merah, `.red-o`) |
| Cek duplikat | `.mg-dup(.rm)` + `.mg-dk` | tepi cyan = KEEP, merah = WILL REMOVE; daftar lokasi mono |

### Aturan
- **Tidak ada `confirm()` / `prompt()` / `alert()`**: hapus = `ipConfirm({danger:true})` (menampilkan jumlah/kata yang hilang), ganti nama = **`ipPrompt()`** (baru di `ip-parts.js`: dialog terang berinput, Enter = OK, kosong = galat bergetar), galat validasi = toast merah (`_mgErr`). Kata duplikat saat menambah ke grub Free = `ipConfirm` berisi lokasi + `SAVE ANYWAY`.
- Setelah **menambah kata**, halaman dirender ulang dan fokus kembali ke input kanji (mengetik beruntun); toast `✓ KOTOBA ADDED`.
- Nilai di form tempel Free (judul + teks) dipertahankan saat ganti bahasa & saat kembali dari cek duplikat.
- Kapasitas klasik selalu 25 per grub internal (`MG_SUB`); ukuran 50 hanya tampilan dua grub 25 yang digabung.
- Kosakata bawaan read-only: semua layar manage langsung kembali ke `renderGroup()`.
- Judul grub Free panjang (>9 huruf) memakai `.mg-long` (30px, `overflow-wrap:anywhere`); semua teks user lewat `ipEsc()`.
- Masuk dari tombol **MANAGE GROUPS & KOTOBA** di Pilih Grup memakai `ipMorphNavigate(btn, fn, labelEl)` (label `.gs-ml` terbang menjadi judul); sub-layar memakai navigasi biasa.

### Jebakan baru
- `.mm-cell` adalah flex: anak langsung (kartu `.mg-it`, `.mg-fc`, `.mg-dup`) **harus** `flex:1;min-width:0` atau kartu menyusut.
- `.mm-idx` di tile berposisi absolut; di kartu non-tile harus di-reset (`position:static`).
- Tombol hapus di dalam baris tertutup tidak bisa diklik — uji otomatis harus membuka akordeon dulu.

## 19. Pola Halaman Hasil Sesi (contoh: SUMMARY / MISSION REPORT)

Dipakai untuk halaman yang **muncul sendiri setelah sebuah proses selesai** (bukan dari tile menu) dan menampilkan hasil + hadiah + dua aksi lanjut. Gaya: `css/theme-summary.css` (`.sm-`), logika `js/screens/summary.js`.

```
game selesai ─► renderSummary()   logika akhir sesi, jalan SEKALI (riwayat, XP, koin, achievement, misi harian) → window._smState
                   └► _smRender(first)   tampilan murni dari _smState; ganti bahasa memanggil ini lagi (tanpa efek samping)
```

Urutan blok: `ipHeader` (glyph raksasa = huruf nilai) → `ipSummary` (XP · koin · max combo) → `01 / RESULT` kartu nilai + `ipStats` (CORRECT / WRONG / TOTAL) → `02 / EVENTS` catatan (hanya bila ada) → `03 / SECRET ANSWER` (hanya bila aktif) → tombol aksi → `ipFooter`.

### Komponen
| Komponen | Class | Catatan |
|---|---|---|
| Kartu nilai | `.sm-card.g-S…g-D` (di dalam `.mm-cell`) | tepi kiri 4px + huruf nilai + isi gauge memakai `--sm-c` (S amber · A hijau · B cyan · C dim · D merah); huruf Barlow 76px, akurasi mono 30px |
| Gauge akurasi | `ftGaugeHtml()` (`.ft-gauge`, `final-test.js`) | takik 35/55/75/90 berlabel C/B/A/S; dipakai ulang dari §12, hanya warna isi yang ditimpa |
| Catatan bergaris-kiri | `_smNote(cls,title,body,val)` → `.mm-panel.sm-note.<cy|ok|bad|pur|amb>` | judul mono 10px + nilai kanan (Barlow 20px) + isi mono; **satu-satunya** cara menampilkan hadiah/status di halaman ini. `_weaponSummaryHtml()` (`weapons.js`) kini memakai `_smNote('amb',…)` |
| Secret Answer | `.sm-secret` · `.sm-sq.ok/.no` · `.sm-wr` | urutan ✓/✗ persegi, lalu baris salah (kanji · bacaan — arti · jawabanmu merah · benar hijau) |
| Aksi | `.sm-acts` + `.mm-btn.dark#playAgainBtn` + `.mm-btn.ghost#backBtn` | id lama dipertahankan; PLAY AGAIN hilang bila `_dailyReviewJustFinished` |

### Aturan
- **Pisahkan logika dari tampilan.** Apa pun yang mengubah data (riwayat, XP, koin, `saveAllNow`, flag Daily Review) hanya boleh ada di `renderSummary()`. `_smRender()` hanya membaca `window._smState`; hasil sesi di-*snapshot* ke sana supaya render ulang tidak menghitung apa pun lagi.
- Tombol baru aktif setelah **500 ms** (`disabled` + `window._smLock`) agar ketukan hantu dari jawaban terakhir tidak langsung memicu PLAY AGAIN / kembali. Render ulang (`first=false`) tidak mengunci lagi.
- Tombol kembali (toolbar **dan** MAIN MENU) tetap lewat `window._kotobaGoBack()`; setelah Daily Review selesai langsung `_kotobaResetTo("renderMenu")` agar misi harian yang sudah terkunci tidak bisa dimasuki lagi.
- Halaman ini **tidak** ada di `_screenNames` dan tidak dibuka lewat `ipMorphNavigate`: tidak ada morph/animasi balik (jejak `_ipTrail` tidak cocok → back biasa), masuknya memakai `mmUp` bawaan `.mm-cell`. `ipEnter()` tetap dipanggil di akhir render (tidak berbuat apa-apa tanpa morph).
- Render ulang bahasa memakai `.ip-done` + `.sm-root.ip-done .ft-fill{animation:none}` supaya gauge tidak mengisi ulang; teks berubah lewat `ipScramble` global (tombol `#btn-lang-toggle`).
- Semua teks dari data sesi (kanji, arti, jawaban) lewat `ipEsc()`. Tidak ada emoji sebagai ikon; ikon memakai `ipIcon('play'|'back')`.
- Hanya token `.mm-`; warna per-senjata (`WEAPON_TIERS`) sengaja **tidak** dipakai lagi di sini.

### Jebakan baru
- `.mm-cell` adalah flex: `.sm-card` wajib `flex:1;min-width:0` (sama dengan §18).
- Kalau `renderSummary()` dipanggil dua kali, sesinya tercatat dua kali — jangan memanggilnya dari tombol bahasa/kembali; pakai `_smRender()`.
- `isCustomMode` di-reset di awal `renderSummary()`, sebelum `histEntry` dibuat, sehingga `histEntry.isCustom` selalu `false` (perilaku lama, belum diubah).

---

## 20. Pola Layar Permainan (contoh: LAYAR GAME / ROW / SORT)

Dipakai untuk layar yang **dirender ulang tiap soal** dan harus tetap ringkas (soal + pilihan muat satu layar HP). Gaya: `css/theme-game.css` (`.gm-`), logika `js/game/*.js`.

```
crumb · [◄ EXIT]  …… N LEFT  [★]      ← _gmHead (EXIT = button.back[data-action=exitGame], dipakai gamepad & navigation)
LV · COINS                              ← baris mono
batang progres miring (cyan)            ← .mm-mini.gm-prog (merah saat glitch, hijau saat lucky)
[LIVES] [bar ascend] [chip status]      ← .gm-lives / .gm-asc / .gm-chips (.mm-chip)
KARTU SOAL (chamfer, garis atas ink)    ← .gm-card (data-k = label mono)
chip jenis kata + MIRIP / PENJELASAN    ← .wi-bar (ditimpa warna terang di .mm-root)
[timer hardcore] pilihan A–D  atau  input + CONFIRM
footer
```

### Komponen
| Komponen | Class | Catatan |
|---|---|---|
| Pembungkus | `_gmWrap(inner)` → `.mm-root.gm-root` | render ulang (sudah ada `.gm-root` di `#app`) otomatis `.ip-done` → `mmUp` tidak main lagi tiap kata |
| Pilihan | `button.choiceBtn.gm-opt[data-idx][data-k=A..]` | benar/salah = kelas `.correct` / `.wrong` (hijau/merah, tepi kiri 4px) yang dipasang `checkChoice` |
| Tulis | `#ans.gm-in` · `#btnTyping.gm-go` · `#info` | info hasil memakai `.gm-ok` / `.gm-no` |
| Row Mode | `.gm-row > .gm-rt(.active/.correct/.wrong/.done)` | tile aktif = blok ink; Secret Answer tetap memakai `.done` |
| Sort Mode | `.gm-drop(.ok/.no)` · `.gm-pool` · `button.sort-tile.gm-tile` · `button.sort-placed.gm-tile.placed` · `.gm-split button(.on)` | id lama `#sort-*` dipertahankan |
| Timer hardcore | `.gm-timer > #timerFill` | lebar & transition tetap diatur JS (`answer-flow.js`) |
| Game Over / dialog keluar | `.gm-over` + `ipStats` · `.mm-root.gm-ov > .gm-dlg` | id `#gameover-*` & `#exit-confirm-btn` / `#exit-cancel-btn` dipertahankan (dipakai gamepad) |

### Aturan
- Tidak ada emoji sebagai ikon, tidak ada glow/gradient; warna per-status hanya dari token (hijau benar, merah salah, cyan progres, purple Laser/Ascend, amber leech/penjelasan).
- Secret Answer: chip status, persen ascend, warna benar/salah pada tombol/ubin/bar **tidak boleh** muncul (`isSecretActive()` dicek di tiap tempat seperti sebelumnya).
- Teks dari data kata selalu lewat `ipEsc()`.
- Layar ini tidak dibuka lewat `ipMorphNavigate` dan tidak ada di `_screenNames`; keluar = `exitGame` → dialog MISSION ABORT.

### Jebakan baru
- `.mm-root button::before{content:none!important}` mematikan label huruf A–D; `.gm-opt::before` memakai `!important` + spesifisitas lebih tinggi.
- `.wi-btn` bawaan memakai `!important`; override di `.mm-root .wi-btn` harus `!important` juga.
- `flashTooFast` mencari `#info` lalu `.gm-card` (bukan `.card` lagi).

---

# LAMPIRAN

## Lampiran A — CSS inti menu (`css/style.css`, bagian `.mm-`)
Ini sumber gaya asli. Tempel setelah CSS dasar.

```css
/* ══════════ MAIN MENU — industrial instrument panel (.mm-) ══════════ */
body:has(.mm-root){background:#d5d7d5;}
body:has(.mm-root)::before,body:has(.mm-root)::after,body:has(.mm-root) .corner-deco{display:none;}
.mm-root{
  --mm-bg:#dcdedc;--mm-panel:#e9ebe9;--mm-card:#f3f4f3;--mm-sunk:#c8cac8;--mm-ink:#121416;--mm-dim:#686d6b;--mm-line:#b3b6b3;
  --mm-cyan:#14a8d8;--mm-red:#d42b2b;--mm-amber:#c76a00;
  /* variabel tema ditimpa khusus layar ini agar potongan HTML lama (emblem/senjata) terbaca di latar terang */
  --bg-panel:#e9ebe9;--bg-card:#f3f4f3;--bg-card2:#e2e4e2;--border:#b3b6b3;--text:#1c1f21;--text-dim:#666b69;--text-bright:#000;
  --accent:#b96300;--accent-dim:#c9a26a;--green:#1f7a45;--blue:#2a62a8;--red:#c93030;--purple:#7a3fb0;
  min-height:100vh;background:var(--mm-bg);color:var(--mm-ink);
  padding:calc(14px + env(safe-area-inset-top,0px)) 14px calc(20px + env(safe-area-inset-bottom,0px));
  font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;
}
.mm-wrap{max-width:540px;margin:0 auto;}
/* reset tombol bawaan (gaya gelap) — hanya di dalam menu */
.mm-root button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.mm-root button::before,.mm-root button::after{content:none!important;display:none!important;}
.mm-root button:focus-visible{outline:2px solid var(--mm-cyan)!important;outline-offset:2px!important;box-shadow:none!important;}
/* kepala */
.mm-root .mm-crumb{display:flex;justify-content:space-between;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--mm-dim);}
.mm-root .mm-head{display:flex;align-items:flex-end;justify-content:space-between;margin-top:6px;}
.mm-root .mm-title{font-weight:700;font-size:44px;line-height:.95;letter-spacing:-.5px;text-transform:uppercase;color:var(--mm-ink);}
.mm-root .mm-title em{font-style:normal;}
.mm-root .mm-k{font-weight:700;font-size:56px;line-height:.8;color:var(--mm-ink);}
.mm-root .mm-rule{height:3px;background:var(--mm-ink);margin:8px 0 10px;}
.mm-root .mm-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;}
.mm-root .mm-seg{display:flex;border:1px solid var(--mm-ink);}
.mm-root .mm-seg button{padding:6px 11px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-ink);}
.mm-root .mm-seg button+button{border-left:1px solid var(--mm-ink);}
.mm-root .mm-seg button.on{background:var(--mm-ink);color:#fff;}
.mm-root .mm-lang{display:flex;align-items:center;gap:6px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:2px;color:var(--mm-dim);}
.mm-root .mm-lang button{padding:5px 11px;border:1px solid var(--mm-ink);font-size:11px;font-weight:700;letter-spacing:2px;color:var(--mm-ink);}
.mm-root .mm-reset{display:inline-block;margin:0 0 8px;padding:2px 8px;border:1px solid var(--purple);color:var(--purple);font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;}
.mm-root .mm-note{display:flex;flex-direction:column;gap:2px;border-left:3px solid var(--green);background:#e1ebe4;padding:7px 10px;margin-bottom:8px;}
.mm-root .mm-note b{font-size:14px;letter-spacing:2px;color:var(--green);}
.mm-root .mm-note span{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);line-height:1.6;}
/* hero: bar XP miring + ring level */
.mm-root .mm-hero{display:flex;align-items:flex-end;gap:12px;margin:8px 0 10px;}
.mm-root .mm-hero-l{flex:1;min-width:0;padding-bottom:4px;}
.mm-root .mm-hero-r{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;}
.mm-root .mm-xp-track{position:relative;height:30px;background:var(--mm-ink);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%);overflow:hidden;}
.mm-root .mm-xp-fill{position:absolute;left:0;top:0;bottom:0;background:var(--mm-cyan);transition:width .6s cubic-bezier(.2,.7,.2,1);}
.mm-root .mm-xp-ticks{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.3) 0 2px,transparent 2px 9px);}
.mm-root .mm-xp-txt{display:flex;align-items:baseline;gap:8px;margin-top:5px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;}
.mm-root .mm-xp-txt span{color:var(--mm-dim);}
.mm-root .mm-xp-txt b{font-weight:400;color:var(--mm-ink);}
.mm-root .mm-xp-txt em{font-style:normal;margin-left:auto;color:#0b7fa5;}
.mm-root .mm-ring{position:relative;width:124px;height:124px;}
.mm-root .mm-ring svg{width:100%;height:100%;display:block;}
.mm-root .mm-ring-bg,.mm-root .mm-ring-fg{fill:none;stroke-width:8;stroke-linecap:round;}
.mm-root .mm-ring-bg{stroke:#c1c4c1;}
.mm-root .mm-ring-fg{stroke:var(--mm-cyan);animation:mmRing .9s cubic-bezier(.2,.7,.2,1) both;}
@keyframes mmRing{from{stroke-dasharray:0 999;}to{stroke-dasharray:var(--len) 999;}}
.mm-root .mm-ring-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:6px;}
.mm-root .mm-ring-in b{font-weight:700;font-size:60px;line-height:.9;color:var(--mm-ink);}
.mm-root .mm-ring-in i{font-style:normal;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:4px;color:var(--mm-ink);}
.mm-root .mm-ring-in i::before{content:'';display:block;width:30px;height:2px;background:var(--mm-red);margin:3px auto 4px;}
.mm-root .mm-rank{display:flex;align-items:center;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:3px;color:#3d4240;text-transform:uppercase;margin-top:-6px;}
.mm-root .mm-rank::before{content:'';display:inline-block;width:7px;height:7px;background:var(--rk,#888);margin-right:6px;}
.mm-root .mm-crown{margin-left:8px;color:#9a7400;letter-spacing:1px;}
/* kartu statistik (tenggelam) */
.mm-root .mm-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 10px;}
.mm-root .mm-stat{background:var(--mm-sunk);border:1px solid #b0b3b0;box-shadow:inset 0 1px 3px rgba(0,0,0,.2);padding:8px 10px 7px;min-width:0;}
.mm-root .mm-stat span{display:block;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:#4d5250;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mm-root .mm-stat b{display:block;margin-top:4px;font-family:'Share Tech Mono',monospace;font-weight:400;font-size:26px;line-height:1.05;color:var(--mm-ink);white-space:nowrap;}
/* panel bonus */
.mm-root .mm-panel{background:var(--mm-panel);border:1px solid var(--mm-line);padding:8px 10px;margin:0 0 10px;}
.mm-root .mm-panel-h{display:flex;align-items:center;justify-content:space-between;cursor:pointer;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:#3d4240;}
.mm-root .mm-bgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px;}
.mm-root .mm-bcard{position:relative;display:flex;flex-direction:column;gap:6px;background:var(--mm-card);border:1px solid var(--mm-line);padding:8px 10px 9px;min-width:0;}
.mm-root .mm-bl{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:.5px;color:var(--mm-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mm-root .mm-bv{font-family:'Share Tech Mono',monospace;font-size:21px;color:var(--mm-ink);line-height:1.05;}
.mm-root .mm-bm{position:absolute;right:10px;bottom:9px;font-size:11px;color:#8a8f8d;font-family:'Share Tech Mono',monospace;}
.mm-root .mm-bm.up{color:var(--green);}
/* section label */
.mm-root .mm-sec{display:flex;align-items:center;justify-content:space-between;margin:14px 0 8px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--mm-dim);text-transform:uppercase;}
.mm-root .mm-help{padding:3px 4px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-dim);}
/* grid tile utama */
.mm-root .mm-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);grid-auto-rows:minmax(74px,auto);gap:8px;margin-bottom:8px;}
.mm-root .mm-grid .mm-c-shop{grid-column:1;grid-row:1 / span 3;}
.mm-root .mm-grid .mm-c-normal,.mm-root .mm-grid .mm-c-adv,.mm-root .mm-grid .mm-c-stat{grid-column:2;}
.mm-root .mm-grid.no-shop{grid-template-columns:minmax(0,1fr);}
.mm-root .mm-grid.no-shop .mm-c-normal,.mm-root .mm-grid.no-shop .mm-c-adv,.mm-root .mm-grid.no-shop .mm-c-stat{grid-column:1;}
.mm-root .mm-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:6px;}
.mm-root .mm-pair.solo{grid-template-columns:minmax(0,1fr);}
.mm-root .mm-cell{display:flex;min-width:0;filter:drop-shadow(0 2px 2px rgba(0,0,0,.18));animation:mmUp .38s both;}
.mm-root .mm-grid .mm-cell:nth-child(2){animation-delay:.04s;}.mm-root .mm-grid .mm-cell:nth-child(3){animation-delay:.08s;}
.mm-root .mm-grid .mm-cell:nth-child(4){animation-delay:.12s;}.mm-root .mm-pair .mm-cell{animation-delay:.16s;}
@keyframes mmUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.mm-root .mm-tile{position:relative;display:flex;flex-direction:column;justify-content:flex-end;flex:1;min-width:0;min-height:84px;padding:26px 12px 11px 18px;background:var(--mm-card);color:var(--mm-ink);text-align:left;overflow:hidden;
  clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%);transition:transform .08s,background .15s;}
.mm-root .mm-tile:active{transform:translateY(1px) scale(.985);}
@media (hover:hover){.mm-root .mm-tile:hover{background:#fff;}.mm-root .mm-tile.dark:hover{background:#1d2022;}}
.mm-root .mm-tile.dark{background:#121416;color:#fff;}
.mm-root .mm-idx{position:absolute;top:8px;left:18px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);}
.mm-root .mm-tile.dark .mm-idx{color:#8e9593;}
.mm-root .mm-tbar{position:absolute;left:8px;bottom:12px;width:2px;height:20px;background:var(--mm-ink);}
.mm-root .mm-tile.dark .mm-tbar{background:#fff;}
.mm-root .mm-label{position:relative;z-index:2;font-weight:700;font-size:clamp(20px,6.2vw,25px);line-height:1;letter-spacing:1.5px;text-transform:uppercase;overflow-wrap:anywhere;}
.mm-root .mm-sub{position:relative;z-index:2;display:block;margin-top:4px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;color:var(--mm-dim);text-transform:uppercase;}
.mm-root .mm-tile.dark .mm-sub{color:#aab1af;}
.mm-root .mm-wm{position:absolute;right:-8px;bottom:-10px;width:70px;height:70px;color:rgba(0,0,0,.1);transform:rotate(-6deg);pointer-events:none;}
.mm-root .mm-wm svg{width:100%;height:100%;stroke-width:2.2;}
.mm-root .mm-tile.dark .mm-wm{width:118px;height:118px;right:-14px;bottom:-14px;color:rgba(255,255,255,.12);}
.mm-root .mm-c-shop .mm-tile{min-height:236px;}
.mm-root .mm-c-shop .mm-label{font-size:30px;}
.mm-root .mm-receipt{position:absolute;top:32%;left:50%;width:52%;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;pointer-events:none;}
.mm-root .mm-receipt i{display:block;height:2px;background:#555b59;}
.mm-root .mm-receipt i:nth-child(2){width:86%;}.mm-root .mm-receipt i:nth-child(3){width:94%;}.mm-root .mm-receipt i:nth-child(4){width:60%;}
/* tile terkunci (Adventure) */
.mm-root .mm-tile.locked{background:repeating-linear-gradient(135deg,#eceeec 0 8px,#e3e5e3 8px 16px);color:#808684;}
.mm-root .mm-tile.locked .mm-sub{color:var(--mm-amber);}
.mm-root .mm-lockbadge{position:absolute;top:9px;right:22px;width:17px;height:17px;color:#808684;}
.mm-root .mm-lockbadge svg{width:100%;height:100%;stroke-width:3.4;}
/* tile achievement */
.mm-root .mm-c-ach .mm-label{display:none;}
.mm-root .mm-ach-k{position:relative;z-index:2;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;font-weight:700;color:var(--mm-amber);margin-bottom:5px;text-transform:uppercase;}
.mm-root .mm-ach-badge{position:relative;z-index:2;display:inline-flex;align-self:flex-start;align-items:stretch;background:var(--mm-ink);color:#fff;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:.5px;}
.mm-root .mm-ach-badge b{font-weight:700;padding:3px 7px;text-transform:uppercase;}
.mm-root .mm-ach-badge em{font-style:normal;padding:3px 7px;border-left:1px solid #555;}
.mm-root .mm-ach-segs{position:relative;z-index:2;display:flex;gap:3px;margin-top:6px;}
.mm-root .mm-ach-segs i{display:block;width:14px;height:4px;background:#bfc2bf;}
.mm-root .mm-ach-segs i.on{background:var(--mm-cyan);}
.mm-root .mm-c-ach .mm-sub{margin-top:5px;}
/* deret tools */
.mm-root .mm-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.mm-root .mm-tool{display:flex;align-items:center;gap:10px;flex:1;min-width:0;padding:10px 12px;background:var(--mm-card);color:var(--mm-ink);clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);transition:transform .08s,background .15s;}
.mm-root .mm-tool:active{transform:translateY(1px) scale(.985);}
@media (hover:hover){.mm-root .mm-tool:hover{background:#fff;}}
.mm-root .mm-ti{flex:none;width:26px;height:26px;color:var(--mm-ink);}
.mm-root .mm-ti svg{width:100%;height:100%;stroke-width:3;}
.mm-root .mm-tt{display:flex;flex-direction:column;min-width:0;}
.mm-root .mm-tt b{font-size:15px;font-weight:700;letter-spacing:1px;line-height:1.05;text-transform:uppercase;overflow-wrap:anywhere;}
.mm-root .mm-tt i{font-style:normal;margin-top:2px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);}
/* exit + footer */
.mm-root .mm-exitrow{display:flex;justify-content:flex-end;margin-top:14px;}
.mm-root .mm-exit{display:inline-flex;align-items:center;gap:10px;padding:9px 16px 9px 20px;background:var(--mm-red);color:#fff;font-weight:700;font-size:19px;letter-spacing:1px;clip-path:polygon(10px 0,100% 0,100% 100%,0 100%,0 10px);}
.mm-root .mm-exit:active{transform:scale(.97);}
.mm-root .mm-exit svg{width:20px;height:20px;stroke-width:3.4;}
.mm-root .mm-foot{display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding-top:8px;border-top:1px solid var(--mm-line);font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:2px;color:var(--mm-dim);}
.mm-root .mm-ticker{margin-top:6px;text-align:center;font-family:'Share Tech Mono',monospace;font-size:8px;letter-spacing:1px;color:#8d9290;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
@media (min-width:640px){
  .mm-root .mm-wrap{max-width:660px;}
  .mm-root .mm-title{font-size:58px;}.mm-root .mm-k{font-size:72px;}
  .mm-root .mm-tools{grid-template-columns:repeat(4,minmax(0,1fr));}
  .mm-root .mm-c-shop .mm-tile{min-height:250px;}
}
@media (max-width:360px){
  .mm-root .mm-title{font-size:38px;}.mm-root .mm-ring{width:108px;height:108px;}.mm-root .mm-ring-in b{font-size:52px;}
  .mm-root .mm-stat b{font-size:22px;}.mm-root .mm-label{font-size:22px;}
}
@media (prefers-reduced-motion:reduce){.mm-root *{animation:none!important;transition:none!important;}}

/* teks Jepang lebih lebar: kecilkan label agar tidak membungkus */
.mm-root.mm-jp .mm-label{font-size:clamp(17px,5.3vw,21px);letter-spacing:.5px;}
.mm-root.mm-jp .mm-c-shop .mm-label{font-size:clamp(19px,6vw,23px);}
.mm-root.mm-jp .mm-tt b{font-size:14px;letter-spacing:.5px;}
.mm-root .mm-em{font-size:.6em;vertical-align:.14em;}
.mm-root .mm-c-ach .mm-tile{padding-top:26px;}

@media (max-width:639px){.mm-root .mm-tools .mm-cell:last-child:nth-child(odd){grid-column:1 / -1;}}
@media (max-width:360px){.mm-root .mm-ach-badge b{font-size:9px;padding:3px 5px;}.mm-root .mm-ach-badge em{padding:3px 5px;}}

```

## Lampiran A2 — CSS komponen halaman & animasi (`css/theme-industrial.css`)
Tempel setelah Lampiran A. (Bagian "CSS dasar `.ip-root`" di file asli hanya untuk layar lama yang belum diubah; boleh dilewati di project baru.)

```css
/* ══════════ KOMPONEN HALAMAN (.mm-root, dipakai bersama semua halaman) ══════════ */
.mm-root .mm-list{display:grid;gap:8px;margin-bottom:8px;}
.mm-root .mm-list.two{grid-template-columns:repeat(2,minmax(0,1fr));}
.mm-root .mm-list.two .mm-cell:last-child:nth-child(odd){grid-column:1 / -1;}
.mm-root .mm-list .mm-cell:nth-child(2){animation-delay:.04s;}.mm-root .mm-list .mm-cell:nth-child(3){animation-delay:.08s;}
.mm-root .mm-list .mm-cell:nth-child(4){animation-delay:.12s;}.mm-root .mm-list .mm-cell:nth-child(5){animation-delay:.16s;}
.mm-root .mm-list .mm-cell:nth-child(n+6){animation-delay:.2s;}
.mm-root .mm-tile.wide{min-height:92px;}
.mm-root .mm-tile.free .mm-tbar{background:var(--purple);}
.mm-root .mm-tlv{position:absolute;top:8px;right:22px;padding:2px 6px;background:var(--mm-ink);color:#fff;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;}
.mm-root .mm-tile.dark .mm-tlv{background:var(--mm-cyan);color:#06222c;}
.mm-root .mm-chips{position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;}
.mm-root .mm-chip{display:inline-block;padding:2px 6px;border:1px solid currentColor;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;line-height:1.3;}
.mm-root .mm-chip.amber{color:var(--mm-amber);}.mm-root .mm-chip.purple{color:var(--purple);}.mm-root .mm-chip.green{color:var(--green);}
.mm-root .mm-mini{position:relative;z-index:2;display:block;height:8px;margin-top:9px;background:var(--mm-ink);clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%);overflow:hidden;}
.mm-root .mm-mini i{position:absolute;left:0;top:0;bottom:0;background:var(--mm-cyan);transition:width .6s cubic-bezier(.2,.7,.2,1);}
.mm-root .mm-mini b{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.28) 0 2px,transparent 2px 8px);}
.mm-root .mm-row{display:grid;grid-template-columns:minmax(0,1fr) 54px;gap:8px;}
.mm-root .mm-row>.mm-cell:nth-child(2) .mm-tile{padding:0;align-items:center;justify-content:center;min-height:0;}
.mm-root .mm-row>.mm-cell:nth-child(2) .mm-tile svg{width:22px;height:22px;stroke-width:2.6;}
.mm-root .mm-pills{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;}
.mm-root .mm-pill{padding:5px 10px;border:1px solid var(--mm-ink);font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-ink);}
.mm-root .mm-pill.on{background:var(--mm-ink);color:#fff;}
.mm-root .mm-note2{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);margin:-2px 0 8px;line-height:1.6;}
.mm-root .mm-empty{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1.5px;color:var(--mm-dim);}
.mm-root .mm-btn{display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px 12px 18px;margin:0 0 8px;background:var(--mm-card);color:var(--mm-ink);font-weight:700;font-size:18px;letter-spacing:1.5px;text-transform:uppercase;
  clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%);}
.mm-root .mm-btn svg{width:20px;height:20px;stroke-width:3;flex:none;}
.mm-root .mm-btn.dark{background:#121416;color:#fff;}
.mm-root .mm-btn.ghost{background:transparent;box-shadow:inset 0 0 0 1px var(--mm-ink);clip-path:none;}
.mm-root .mm-btn.free{background:#ece4f4;color:var(--purple);}
.mm-root .mm-btn:active{transform:translateY(1px) scale(.985);}
.mm-root input[type=text],.mm-root textarea{background:var(--mm-sunk);border:1px solid #b0b3b0;border-left:3px solid var(--mm-ink);border-radius:0;color:var(--mm-ink);box-shadow:inset 0 1px 3px rgba(0,0,0,.2);font-family:'Share Tech Mono',monospace;}
.mm-root input[type=text]:focus,.mm-root textarea:focus{border-color:var(--mm-cyan);border-left-color:var(--mm-cyan);}
.mm-root .mm-callout{border-left:3px solid var(--purple);background:var(--mm-panel);padding:9px 12px;margin-bottom:10px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:.5px;color:var(--mm-dim);line-height:1.7;}
.mm-root .mm-exitrow .mm-exit svg{width:20px;height:20px;}

/* ── judul: baris pertama = target morph ── */
.mm-root .mm-title .ip-t1{display:block;}
.mm-root .mm-title em{display:block;}
.mm-root.mm-jp .mm-title{font-size:38px;}

/* ── ringkasan ringkas (pengganti hero) ── */
.mm-root .mm-sum{display:flex;align-items:center;gap:12px;margin:2px 0 8px;}
.mm-root .mm-sum-lv{flex:none;display:flex;flex-direction:column;align-items:center;min-width:46px;padding-right:12px;border-right:2px solid var(--mm-ink);}
.mm-root .mm-sum-lv b{font-weight:700;font-size:38px;line-height:.9;color:var(--mm-ink);}
.mm-root .mm-sum-lv span{margin-top:3px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:3px;color:var(--mm-dim);}
.mm-root .mm-sum-bar{flex:1;min-width:0;}
.mm-root .mm-sum-top{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-dim);white-space:nowrap;}
.mm-root .mm-sum-rank{color:#3d4240;text-transform:uppercase;}
.mm-root .mm-sum-rank::before{content:'';display:inline-block;width:7px;height:7px;background:var(--rk,#888);margin-right:6px;}
.mm-root .mm-sum .mm-mini{margin-top:0;height:10px;}
.mm-root .mm-sum-line{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 4px;padding:8px 0 10px;border-bottom:1px solid var(--mm-line);font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1.5px;color:var(--mm-dim);text-transform:uppercase;}
.mm-root .mm-sum-line b{font-weight:400;font-size:15px;color:var(--mm-ink);margin-right:5px;letter-spacing:0;}

/* ── animasi masuk setelah morph: sapuan kiri → kanan ── */
.mm-root.ip-enter .mm-cell,.mm-root.ip-enter .mm-panel,.mm-root.ip-enter .mm-btn,.mm-root.ip-enter .mm-sum,.mm-root.ip-enter .mm-sum-line,
.mm-root.ip-enter .mm-sec,.mm-root.ip-enter .mm-toolbar,.mm-root.ip-enter .mm-pills,.mm-root.ip-enter .mm-exitrow,.mm-root.ip-enter .mm-foot,.mm-root.ip-enter .mm-k{
  animation:ipWipe .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:var(--d,0ms);
}
.mm-root.ip-enter .mm-wm{animation:ipIcon .55s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--d,0ms) + 120ms);}
.mm-root.ip-enter .mm-ti{animation:ipIcon .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--d,0ms) + 100ms);}
.mm-root.ip-enter .mm-title em{animation:ipWipe .4s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--mt,460ms) * .9);}  /* baris 2 judul tampil sesudah teks morph hampir tiba (kalau tidak, teks terbang melintasinya = bertumpuk) */
.mm-root.ip-done .mm-cell{animation:none;}  /* cegah mmUp main ulang setelah ip-enter dilepas */
@keyframes ipWipe{from{clip-path:inset(0 100% 0 0);opacity:0;transform:translateX(-14px);}to{clip-path:inset(0 0 0 0);opacity:1;transform:none;}}
@keyframes ipIcon{from{opacity:0;transform:translateX(-56px) rotate(-6deg);}}
.mm-root .ip-sweep{position:fixed;left:0;top:0;width:100%;height:3px;background:var(--mm-cyan);transform-origin:left;z-index:10040;pointer-events:none;animation:ipSweep .7s cubic-bezier(.3,.7,.2,1) both;}
@keyframes ipSweep{0%{transform:scaleX(0);opacity:1;}70%{transform:scaleX(1);opacity:1;}100%{transform:scaleX(1);opacity:0;}}
.ip-ghost,.ip-ghost *{animation:none!important;transition:none!important;}
.ip-morph{backface-visibility:hidden;-webkit-font-smoothing:antialiased;}

/* ── ANIMASI BALIK (kebalikan masuk) ── */
.ip-ghost-out,.ip-ghost-out *{animation:none;transition:none;}
.ip-ghost-out .mm-cell,.ip-ghost-out .mm-panel,.ip-ghost-out .mm-btn,.ip-ghost-out .mm-sum,.ip-ghost-out .mm-sum-line,.ip-ghost-out .mm-sec,.ip-ghost-out .mm-toolbar,
.ip-ghost-out .mm-pills,.ip-ghost-out .mm-exitrow,.ip-ghost-out .mm-foot,.ip-ghost-out .mm-k,.ip-ghost-out .mm-title em{
  animation:ipWipeOut .2s cubic-bezier(.4,0,.8,.4) forwards;animation-delay:var(--do,0ms);
}
.ip-ghost-out .mm-wm,.ip-ghost-out .mm-ti{animation:ipIconOut .2s cubic-bezier(.4,0,.8,.4) forwards;animation-delay:var(--do,0ms);}
@keyframes ipWipeOut{from{clip-path:inset(0 0 0 0);opacity:1;transform:none;}to{clip-path:inset(0 100% 0 0);opacity:0;transform:translateX(-14px);}}
@keyframes ipIconOut{to{opacity:0;transform:translateX(-56px) rotate(-6deg);}}
.mm-root.ip-back .mm-cell{animation:none;}
.ip-sweep-b{position:fixed;left:0;top:0;width:100%;height:3px;background:#14a8d8;transform-origin:left;z-index:10040;pointer-events:none;animation:ipSweepB .6s cubic-bezier(.3,.7,.2,1) both;}
@keyframes ipSweepB{0%{transform:scaleX(1);opacity:0;}25%{transform:scaleX(1);opacity:1;}100%{transform:scaleX(0);opacity:1;}}


/* ── ganti bahasa: teks yang sedang "diproses" berwarna cyan sampai terkunci ── */
.mm-root .ip-scr-t{color:var(--mm-cyan)!important;}
```

## Lampiran A3 — CSS dasar tema `.ip-root` (opsional, untuk layar lama)
Menimpa variabel & tombol global agar layar lama ikut terang tanpa ditulis ulang.

```css
/* ══════════ INDUSTRIAL PANEL THEME (.ip-) ══════════
   Tema terang yang sama dengan menu utama (.mm-), dipakai untuk semua layar lain.
   Cara pakai: tambahkan class "ip-root" di wadah layar:  <div class="container ip-root">
   Variabel tema (--bg-card, --accent, --text, dst) ditimpa di dalam .ip-root, jadi
   inline style lama yang memakai var(--...) otomatis ikut terang. */
body:has(.ip-root){background:#d5d7d5;}
body:has(.ip-root)::before,body:has(.ip-root)::after,body:has(.ip-root) .corner-deco{display:none;}

.ip-root{
  --mm-bg:#dcdedc;--mm-panel:#e9ebe9;--mm-card:#f3f4f3;--mm-sunk:#c8cac8;--mm-ink:#121416;--mm-dim:#686d6b;--mm-line:#b3b6b3;
  --mm-cyan:#14a8d8;--mm-red:#d42b2b;--mm-amber:#c76a00;
  --bg-deep:#d5d7d5;--bg-panel:#e9ebe9;--bg-card:#f3f4f3;--bg-card2:#e2e4e2;--border:#b3b6b3;
  --text:#1c1f21;--text-dim:#666b69;--text-bright:#000;
  --accent:#b96300;--accent2:#c76a00;--accent-dim:#c9a26a;
  --green:#1f7a45;--blue:#2a62a8;--red:#c93030;--purple:#7a3fb0;
  color:var(--mm-ink);
  font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;
}
.ip-root.container{max-width:540px;min-height:100vh;}
@media (min-width:640px){.ip-root.container{max-width:660px;}}

/* ── tombol bawaan → panel terang dengan sudut terpotong ── */
.ip-root button{
  background:var(--mm-card);color:var(--mm-ink);border:0;border-radius:0;
  box-shadow:none;text-shadow:none;
  clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);
  font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;letter-spacing:1.5px;
  transition:transform .08s,background .15s;
}
.ip-root button::before{content:none!important;display:none!important;}
.ip-root button::after{content:none!important;display:none!important;}
.ip-root button:hover{background:#fff;color:var(--mm-ink);border-color:transparent;}
.ip-root button:active{transform:translateY(1px) scale(.985);filter:none;}
.ip-root button:focus-visible,.ip-root input:focus-visible{outline:2px solid var(--mm-cyan)!important;outline-offset:2px!important;box-shadow:none!important;}
.ip-root button:disabled{opacity:.45;}
.ip-root button:disabled:hover{background:var(--mm-card);color:var(--mm-ink);}
.ip-root button.correct{background:#dcebe1!important;color:var(--green)!important;box-shadow:inset 3px 0 0 var(--green)!important;}
.ip-root button.wrong{background:#f1dede!important;color:var(--red)!important;box-shadow:inset 3px 0 0 var(--red)!important;}
.ip-root button.played{background:var(--mm-panel)!important;color:var(--mm-dim)!important;opacity:.6;}

/* tombol kembali */
.ip-root .back{
  position:static!important;width:auto!important;padding:6px 12px!important;margin:0!important;
  background:transparent!important;color:var(--mm-ink)!important;border:1px solid var(--mm-ink)!important;
  clip-path:none!important;font-family:'Share Tech Mono',monospace!important;font-size:10px!important;letter-spacing:2px!important;font-weight:400!important;
}
.ip-root .back::before{content:'◄ '!important;display:inline!important;position:static!important;width:auto!important;background:none!important;opacity:1!important;}
.ip-root .back:hover{background:var(--mm-ink)!important;color:#fff!important;}

/* ── kepala layar ── */
.ip-root .ark-header{
  display:flex;align-items:flex-end;gap:12px;padding:6px 0 0;margin:0 0 12px;
  border-bottom:3px solid var(--mm-ink);position:relative;
}
.ip-root .ark-header::after{display:none;}
.ip-root .ark-header>.back{margin-bottom:8px!important;}
.ip-root .ark-title{
  font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:32px;font-weight:700;line-height:.95;
  letter-spacing:-.3px;text-transform:uppercase;color:var(--mm-ink);padding-bottom:6px;
}
.ip-root .ark-title span{color:var(--mm-cyan);}
.ip-root .ark-badge{
  font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--mm-ink);border:1px solid var(--mm-ink);
  background:transparent;padding:2px 6px;letter-spacing:2px;
}

/* label seksi */
.ip-root .ark-section{
  font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--mm-dim);
  text-transform:uppercase;margin:14px 0 8px;display:flex;align-items:center;gap:8px;
}
.ip-root .ark-section::after{content:'';flex:1;height:1px;background:var(--mm-line);}

/* kartu statistik kecil */
.ip-root .ark-stat-row{gap:8px;margin-bottom:10px;}
.ip-root .ark-stat{
  background:var(--mm-sunk);border:1px solid #b0b3b0;box-shadow:inset 0 1px 3px rgba(0,0,0,.2);
  clip-path:none;padding:8px 10px 7px;
}
.ip-root .ark-stat-label{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4d5250;letter-spacing:1px;}
.ip-root .ark-stat-value{font-family:'Share Tech Mono',monospace;font-weight:400;font-size:24px;color:var(--mm-ink);}

/* bar XP / progres */
.ip-root .xp-bar-wrap{background:var(--mm-panel);border:1px solid var(--mm-line);clip-path:none;}
.ip-root .xp-bar-bg,.ip-root .ark-progress{background:#c1c4c1;}
.ip-root .xp-bar-fill,.ip-root .ark-progress-fill{background:var(--mm-cyan);box-shadow:none;}
.ip-root .xp-bar-shine{display:none;}
.ip-root .xp-nums{color:var(--mm-dim);}

/* kartu umum */
.ip-root .card{
  background:var(--mm-card);border:0;border-top:0;box-shadow:none;color:var(--mm-ink);
  clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%);
}
.ip-root .card::before{color:var(--mm-dim);opacity:1;}
.ip-root .ach-card{
  background:var(--mm-card);border:0;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,0 100%);
}
.ip-root .ach-card.unlocked{box-shadow:inset 3px 0 0 var(--mm-cyan);}
.ip-root .ach-card.unlocked::before{display:none;}
.ip-root .ach-card.locked{opacity:.55;filter:none;}
.ip-root .ach-name,.ip-root .daily-title{font-family:'Barlow Condensed',sans-serif;color:var(--mm-ink);letter-spacing:1px;text-transform:uppercase;}
.ip-root .ach-desc,.ip-root .daily-prog{color:var(--mm-dim);}
.ip-root .ach-reward,.ip-root .daily-reward{color:var(--mm-amber);}
.ip-root .daily-card{background:var(--mm-card);border:0;border-left:3px solid var(--mm-cyan);}
.ip-root .daily-card.done{border-left-color:var(--green);}

/* input */
.ip-root input[type=text],.ip-root input[type=number],.ip-root textarea{
  background:var(--mm-sunk);border:1px solid #b0b3b0;border-left:3px solid var(--mm-ink);color:var(--mm-ink);
  box-shadow:inset 0 1px 3px rgba(0,0,0,.18);
}
.ip-root input[type=text]:focus,.ip-root input[type=number]:focus,.ip-root textarea:focus{border-color:var(--mm-cyan);border-left-color:var(--mm-cyan);box-shadow:inset 0 1px 3px rgba(0,0,0,.18);}
.ip-root input[type=checkbox],.ip-root input[type=range]{accent-color:var(--mm-cyan);}
.ip-root label{color:var(--mm-ink);}
.ip-root hr{border-top:1px solid var(--mm-line);}
.ip-root .ark-ticker{color:#8d9290;border-top:1px solid var(--mm-line);}
.ip-root .ark-lives{background:#f1dede;border:0;border-left:3px solid var(--red);color:var(--red);}
.ip-root .ark-summary-big{color:var(--mm-ink);text-shadow:none;font-family:'Barlow Condensed',sans-serif;}

/* ── kelas pembantu baru untuk halaman yang ditulis ulang ── */
.ip-root .ip-panel{background:var(--mm-panel);border:1px solid var(--mm-line);padding:8px 10px;margin:0 0 10px;}
.ip-root .ip-tile{
  position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-width:0;min-height:74px;
  padding:24px 12px 10px 18px;background:var(--mm-card);color:var(--mm-ink);text-align:left;overflow:hidden;
  clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%);
}
.ip-root .ip-tile.dark{background:#121416;color:#fff;}
.ip-root .ip-tile.locked{background:repeating-linear-gradient(135deg,#eceeec 0 8px,#e3e5e3 8px 16px);color:#808684;}
.ip-root .ip-idx{position:absolute;top:8px;left:18px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);}
.ip-root .ip-tile.dark .ip-idx{color:#8e9593;}
.ip-root .ip-bar{position:absolute;left:8px;bottom:12px;width:2px;height:20px;background:var(--mm-ink);}
.ip-root .ip-tile.dark .ip-bar{background:#fff;}
.ip-root .ip-label{font-weight:700;font-size:clamp(18px,5.6vw,23px);line-height:1;letter-spacing:1.5px;text-transform:uppercase;overflow-wrap:anywhere;}
.ip-root .ip-sub{display:block;margin-top:4px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;color:var(--mm-dim);text-transform:uppercase;}
.ip-root .ip-tile.dark .ip-sub{color:#aab1af;}
.ip-root .ip-mono{font-family:'Share Tech Mono',monospace;}
.ip-root .ip-seg{display:flex;border:1px solid var(--mm-ink);}
.ip-root .ip-seg button{flex:1;padding:7px 10px;margin:0;clip-path:none;background:transparent;font-family:'Share Tech Mono',monospace;font-size:10px;font-weight:400;letter-spacing:1px;}
.ip-root .ip-seg button+button{border-left:1px solid var(--mm-ink);}
.ip-root .ip-seg button.on{background:var(--mm-ink);color:#fff;}
@media (prefers-reduced-motion:reduce){.ip-root *{animation:none!important;transition:none!important;}}


```

## Lampiran B — Helper halaman (`js/screens/ip-parts.js`)
Urutan muat: setelah `menu-parts.js` (butuh `mmIcon`, `mmXpBarHtml`, `mmRingHtml`, `getRankTitle`, `xpInCurrentLevel`, `xpForLevel`, `fmtNum`, `t()`).

```js
/* ══════════════════════════════════════════════════════════
   IP-PARTS — potongan tampilan bersama untuk SEMUA halaman (gaya "industrial instrument panel")
   Memakai gaya .mm- yang sama dengan menu utama (css/style.css + css/theme-industrial.css).
   Halaman memakai:  <div class="mm-root"><div class="mm-wrap"> ...ipHeader()... isi ... ipFooter() </div></div>
   ══════════════════════════════════════════════════════════ */

function ipEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* Ikon tambahan (selain mmIcon) */
function ipIcon(name){
  const P={
    plus:'<path d="M32 10v44M10 32h44"/>',
    user:'<circle cx="32" cy="20" r="11"/><path d="M10 56c2-14 12-20 22-20s20 6 22 20"/>',
    trash:'<path d="M10 16h44M24 16V8h16v8M16 16l3 40h26l3-40M27 26v22M37 26v22"/>',
    file:'<path d="M14 6h24l14 14v38H14z"/><path d="M38 6v14h14M22 34h20M22 44h20"/>',
    text:'<path d="M8 12h48M8 26h48M8 40h34M8 54h24"/>',
    free:'<path d="M32 4l24 14v28L32 60 8 46V18z"/><path d="M32 22v20M22 32h20"/>',
    tag:'<path d="M6 8h24l28 28-22 22L8 30z"/><circle cx="20" cy="22" r="3.5"/>',
    back:'<path d="M40 10L18 32l22 22"/>',
    star:'<path d="M32 6l8 18 20 2-15 13 5 19-18-10-18 10 5-19L4 26l20-2z"/>',
    list:'<path d="M20 14h40M20 32h40M20 50h40"/><circle cx="8" cy="14" r="3"/><circle cx="8" cy="32" r="3"/><circle cx="8" cy="50" r="3"/>',
    grid:'<rect x="6" y="6" width="22" height="22"/><rect x="36" y="6" width="22" height="22"/><rect x="6" y="36" width="22" height="22"/><rect x="36" y="36" width="22" height="22"/>',
    play:'<path d="M16 8l36 24-36 24z"/>',
    check:'<path d="M8 34l16 16L56 14"/>',
    edit:'<path d="M10 54l4-14L42 12l10 10L24 50z"/><path d="M36 18l10 10"/>',
    search:'<circle cx="28" cy="28" r="18"/><path d="M41 41l16 16"/>',
    x:'<path d="M14 14l36 36M50 14L14 50"/>',
    coin:'<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="14"/><path d="M32 25v14"/>',
    spark:'<path d="M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z"/>',
    gem:'<path d="M16 8h32l12 16-28 34L4 24z"/><path d="M4 24h56M24 8l-8 16 16 34M40 8l8 16-16 34"/>',
    up:'<path d="M32 56V12M14 30l18-18 18 18"/><path d="M14 58h36"/>',
    crown:'<path d="M6 50L10 18l16 16 6-22 6 22 16-16 4 32z"/><path d="M6 57h52"/>'
  };
  if(P[name]) return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
  return mmIcon(name);
}

/* Kepala halaman: crumb mono, judul besar + huruf raksasa, garis tebal, toolbar (tombol kembali + slot kanan).
   o: {crumbL, crumbR, title, em, glyph, backId, right} */
function ipHeader(o){
  let lvl=(typeof globalStats!=='undefined'&&globalStats.level)||0;
  return `<div class="mm-crumb"><span>${o.crumbL||'KOTOBA'}</span><span>${o.crumbR||('KT–'+String(lvl).padStart(2,'0'))}</span></div>
    <div class="mm-head"><div class="mm-title"><span class="ip-t1">${o.title}</span>${o.em?`<em>${o.em}</em>`:''}</div><div class="mm-k" aria-hidden="true">${o.glyph||''}</div></div>
    <div class="mm-rule"></div>
    <div class="mm-toolbar">
      <div class="mm-seg"><button id="${o.backId||'ip-back'}" aria-label="${ipEsc(t('back'))}">◄ ${ipEsc(t('back'))}</button></div>
      ${o.right||''}
    </div>`;
}

/* Footer protokol + ticker, sama seperti menu */
function ipFooter(tickerText){
  return `<div class="mm-foot"><span>KOTOBA TRAINER</span><span>PROTOCOL v3.7</span><span>+</span></div>
    <div class="mm-ticker">// ${tickerText||'TRAINING PROTOCOL ACTIVE'} //</div>`;
}

/* Label seksi bernomor: "01 / JUDUL" + slot kanan */
function ipSec(idx,label,right){
  return `<div class="mm-sec"><span>${idx?idx+' / ':''}${label}</span>${right?`<span>${right}</span>`:''}</div>`;
}

/* Hero level global: bar XP miring + ring level (sama dengan menu) */
function ipHero(){
  let lvl=globalStats.level||0, rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  return `<div class="mm-hero"><div class="mm-hero-l">${mmXpBarHtml(pct,cur,need)}</div>
    <div class="mm-hero-r">${mmRingHtml(lvl,pct)}<div class="mm-rank" style="--rk:${rank.color};">${rank.title}</div></div></div>`;
}

/* Kartu statistik tenggelam. items: [{l, v, color}] */
function ipStats(items){
  return `<div class="mm-stats">${items.map(s=>`<div class="mm-stat"><span>${s.l}</span><b${s.color?` style="color:${s.color}"`:''}>${s.v}</b></div>`).join('')}</div>`;
}

/* Tile besar/lebar. o: {id, idx, label, sub, wm, dark, locked, free, tag, lv, track, bar, extra, cls} */
function ipTile(o){
  let c='mm-tile'+(o.dark?' dark':'')+(o.locked?' locked':'')+(o.free?' free':'')+(o.wide?' wide':'');
  return `<div class="mm-cell ${o.cls||''}"><button class="${c}"${o.id?` id="${o.id}"`:''}${o.attr?' '+o.attr:''} aria-label="${ipEsc(o.aria||o.label)}">`
    +(o.idx?`<span class="mm-idx">${o.idx} /</span>`:'')
    +`<span class="mm-tbar"></span>`
    +(o.lv!=null?`<span class="mm-tlv">${o.lv}</span>`:'')
    +`<span class="mm-label">${o.label}</span>`
    +(o.sub?`<span class="mm-sub">${o.sub}</span>`:'')
    +(o.chips?`<span class="mm-chips">${o.chips}</span>`:'')
    +(o.track!=null?`<span class="mm-mini"><i style="width:${Math.max(0,Math.min(100,o.track))}%"></i><b></b></span>`:'')
    +(o.extra||'')
    +(o.wm?`<span class="mm-wm">${ipIcon(o.wm)}</span>`:'')
    +`</button></div>`;
}


/* Ringkasan ringkas (pengganti hero besar): level + bar XP tipis + statistik satu baris.
   items: [{v, l}] */
function ipSummary(items){
  let lvl=globalStats.level||0, rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  return `<div class="mm-sum">
      <div class="mm-sum-lv"><b>${lvl}</b><span>LV</span></div>
      <div class="mm-sum-bar">
        <div class="mm-sum-top"><span class="mm-sum-rank" style="--rk:${rank.color};">${rank.title}</span><span>XP ${fmtNum(cur)} / ${fmtNum(need)} · ${pct}%</span></div>
        <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span>
      </div>
    </div>
    <div class="mm-sum-line">${items.map(x=>`<span><b>${x.v}</b>${x.l}</span>`).join('')}</div>`;
}

/* ── TRANSISI MORPH ──────────────────────────────────────────
   Teks tile di menu (mis. "NORMAL") terbang ke atas & membesar menjadi judul halaman tujuan
   (elemen .ip-t1 dari ipHeader). Semuanya JALAN SERENTAK — tidak ada jeda tunggu:
     • klik → halaman tujuan langsung dirender, teks langsung bergerak (tanpa menunggu menu lama memudar)
     • menu lama dipertahankan sebagai "hantu" (salinan) yang memudar sambil teks terbang → tidak ada layar kosong / kedip
     • isi halaman baru menyapu masuk (ipEnter) bersamaan dengan teks yang terbang
   Teks digerakkan dengan transform (jalan di compositor, tetap mulus walau render halaman berat) dan
   di akhir ditukar ke .ip-t1 asli lewat crossfade, bukan potong mendadak.
   Pakai:  ipMorphNavigate(tombolTile, renderProfile)                                           */
/* ── JEJAK MORPH (untuk animasi balik) ─────────────────────
   Tiap ipMorphNavigate mencatat: halaman tujuan (kedalaman + nama di nav stack), selector label sumber, teks, scrollY.
   Tombol kembali (lewat _kotobaGoBack / hardware back, lihat navigation.js) memakai catatan ini untuk menerbangkan
   judul kembali ke label semula = kebalikan animasi masuk. */
window._ipTrail=window._ipTrail||[];
function _ipSel(el){
  const root=document.getElementById('app')||document.body, parts=[]; let n=el;
  while(n&&n!==root&&n.nodeType===1){
    if(n.id){ parts.unshift('#'+(window.CSS&&CSS.escape?CSS.escape(n.id):n.id)); n=null; break; }
    const pr=n.parentElement; if(!pr) break;
    parts.unshift(n.tagName.toLowerCase()+':nth-child('+([...pr.children].indexOf(n)+1)+')'); n=pr;
  }
  if(n===root) parts.unshift('#app');
  return parts.join('>');
}
function _ipNorm(x){ return String(x||'').replace(/\s+/g,' ').trim().toUpperCase(); }
function _ipFindLab(ent){
  let el=null; try{ el=ent.sel?document.querySelector(ent.sel):null; }catch(e){}
  if(el&&_ipNorm(el.textContent)===_ipNorm(ent.text)) return el;
  // struktur halaman berubah → cari elemen daun bertulisan sama
  const all=document.querySelectorAll('#app .mm-root button *, #app .mm-root .mm-label, #app .mm-root .mm-tt b');
  for(const c of all){ if(!c.children.length&&_ipNorm(c.textContent)===_ipNorm(ent.text)&&c.getClientRects().length) return c; }
  return null;
}

const IP_MORPH_MS=460;   // durasi dasar; durasi nyata = ipMorphDur(jarak) supaya kecepatan terasa sama di semua tile
function ipMorphDur(dist){ return Math.round(Math.min(640,IP_MORPH_MS-40+Math.min(Math.abs(dist),1000)*.2)); }
function _ipGhost(out){
  const root=document.querySelector('#app .mm-root')||document.querySelector('.mm-root'); if(!root) return null;
  const r=root.getBoundingClientRect();
  const g=root.cloneNode(true);
  if(out){ g.classList.remove('ip-enter','ip-back'); g.classList.add('ip-ghost-out'); } else g.classList.add('ip-ghost');
  g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',boxSizing:'border-box',
    minHeight:'0',overflow:'hidden',zIndex:'10030',pointerEvents:'none',background:'transparent',opacity:'1'});
  g.setAttribute('aria-hidden','true');
  document.body.appendChild(g);
  return g;
}
function ipMorphNavigate(srcBtn, fn, labEl){
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const lab=labEl||(srcBtn&&srcBtn.querySelector('.mm-label'));
  if(reduce||!lab||!lab.animate||window._ipMorphBusy){ if(!window._ipMorphBusy) fn(); return; }
  window._ipMorphBusy=true;
  if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
  if(typeof _setNavCooldown==='function') _setNavCooldown();

  /* 1) ukur sumber, sembunyikan label asli, simpan menu lama sebagai hantu */
  const sr=lab.getBoundingClientRect(), scs=getComputedStyle(lab);
  const DUR=window._ipMorphDur=ipMorphDur(sr.top-40);   // judul selalu di dekat atas layar
  const text=lab.textContent.trim();
  const sFs=parseFloat(scs.fontSize)||20, sLs=parseFloat(scs.letterSpacing)||0, sCy=sr.top+sr.height/2;
  const sFont={fam:scs.fontFamily,wt:scs.fontWeight,tt:scs.textTransform,col:scs.color};
  lab.style.visibility='hidden';
  const ghost=_ipGhost();
  const mk=(fs,ls,fam,wt,tt,col)=>{
    const d=document.createElement('div'); d.className='ip-morph'; d.textContent=text;
    Object.assign(d.style,{position:'fixed',left:'0',top:'0',margin:'0',zIndex:'10050',pointerEvents:'none',whiteSpace:'nowrap',transformOrigin:'0 0',willChange:'transform',
      fontFamily:fam,fontWeight:wt,fontSize:fs+'px',letterSpacing:ls+'px',lineHeight:'1',textTransform:tt,color:col});
    document.body.appendChild(d); return d;
  };
  const layers=[];
  let busyOff=false;
  const free=()=>{ if(!busyOff){ busyOff=true; window._ipMorphBusy=false; } };
  const killAll=()=>{ layers.forEach(l=>l.remove()); if(ghost) ghost.remove(); free(); };

  /* 2) render halaman tujuan SEKARANG (tanpa setTimeout) */
  window._ipEnterNext=true;
  const trailSel=_ipSel(lab), trailY=window.scrollY||0;
  try{ fn(); }catch(e){ lab.style.visibility=''; killAll(); throw e; }
  try{
    const info=window._kotobaNavInfo&&window._kotobaNavInfo();
    if(info){ window._ipTrail=window._ipTrail.filter(e=>e.depth<info.depth); window._ipTrail.push({depth:info.depth,name:info.name,sel:trailSel,text,scrollY:trailY}); }
  }catch(e){}
  window.scrollTo(0,0);
  if(ghost){
    const ga=ghost.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-out',fill:'forwards'});
    ga.onfinish=()=>ghost.remove(); setTimeout(()=>{ if(ghost.parentNode) ghost.remove(); },700);
  }
  const t1=document.querySelector('.ip-t1');
  if(!t1){ free(); return; }

  /* 3) ukur target & jalankan teks terbang (transform + sedikit letter-spacing/warna) */
  t1.style.visibility='hidden';
  const tr=t1.getBoundingClientRect(), tcs=getComputedStyle(t1);
  const tFs=parseFloat(tcs.fontSize)||44, tLs=parseFloat(tcs.letterSpacing)||0, tCy=tr.top+tr.height/2;
  const s=sFs/tFs;
  const opt={duration:DUR,easing:'cubic-bezier(.4,0,.15,1)',fill:'forwards'};
  /* SATU lapisan saja (font judul) — dua lapisan yang saling memudar terlihat sebagai dua teks bertumpuk.
     Bila lebar teks sumber ≠ lebar teks di font judul, skala X dikoreksi di awal lalu kembali ke 1. */
  const B=mk(tFs,sLs/s,tcs.fontFamily,tcs.fontWeight,tcs.textTransform,sFont.col);
  let sx=1;
  try{
    const rg=document.createRange(); rg.selectNodeContents(lab); const sw0=rg.getBoundingClientRect().width;
    const bw=B.getBoundingClientRect().width*s;
    if(sw0>0&&bw>0) sx=Math.max(.7,Math.min(1.4,sw0/bw));
  }catch(e){}
  if(Math.abs(sx-1)<.03) sx=1;
  layers.push(B);
  const mainAnim=B.animate([
    {transform:`translate(${sr.left}px,${sCy-sFs/2}px) scale(${s*sx},${s})`,letterSpacing:(sLs/s)+'px',color:sFont.col},
    {transform:`translate(${tr.left}px,${tCy-tFs/2}px) scale(1,1)`,letterSpacing:tLs+'px',color:tcs.color}
  ],opt);

  /* 4) selesai — TANPA dua teks bertumpuk:
     teks sama  → tukar langsung di frame yang sama (judul asli tampil, clone dihapus);
     teks beda  → clone memudar keluar dulu, baru judul asli memudar masuk (berurutan, tidak bersamaan). */
  const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toUpperCase();
  let ended=false;
  const fin=()=>{
    if(ended) return; ended=true; free();
    const same=norm(t1.firstChild&&t1.firstChild.nodeType===3?t1.firstChild.nodeValue:t1.textContent)===norm(text);
    if(same){ t1.style.visibility=''; layers.forEach(l=>l.remove()); return; }
    const f=B.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'});
    f.onfinish=()=>{
      layers.forEach(l=>l.remove()); t1.style.visibility='';
      if(t1.animate) t1.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out'});
    };
    setTimeout(()=>{ layers.forEach(l=>l.remove()); t1.style.visibility=''; },500);
  };
  mainAnim.onfinish=fin;
  setTimeout(fin,DUR+350);
}

/* ── ANIMASI BALIK (kebalikan morph masuk) ──────────────────
   Dipanggil dari tombol kembali / hardware back. Bila halaman saat ini dibuka lewat ipMorphNavigate:
     • halaman sekarang jadi "hantu" yang keluar: blok menyapu KELUAR (kanan→kiri, urutan terbalik), ikon geser ke kiri
     • judul terbang kembali ke posisi label semula (transform, durasi mengikuti jarak, easing sama)
     • halaman sebelumnya dirender seketika & memudar masuk; garis cyan menyusut kanan→kiri
   Semuanya serentak. Mengembalikan true bila animasi dijalankan (goFn sudah dipanggil), false bila tidak. */
const IP_BACK_OUT=330;   // lama halaman lama keluar; judul baru terbang SETELAH ini (berurutan, tidak bertumpuk)
function ipBackNavigate(goFn){
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce||window._ipMorphBusy) return false;
  const root=document.querySelector('#app .mm-root'), t1=document.querySelector('#app .ip-t1');
  const info=window._kotobaNavInfo&&window._kotobaNavInfo();
  if(!root||!t1||!t1.animate||!info) return false;
  const ent=[...window._ipTrail].reverse().find(e=>e.depth===info.depth&&e.name===info.name);
  if(!ent) return false;

  window._ipMorphBusy=true;
  if(typeof _setNavCooldown==='function') _setNavCooldown();
  const tr=t1.getBoundingClientRect(), tcs=getComputedStyle(t1), text=t1.textContent.trim();
  const tFs=parseFloat(tcs.fontSize)||44, tLs=parseFloat(tcs.letterSpacing)||0, tCy=tr.top+tr.height/2;
  t1.style.visibility='hidden';
  const ghost=_ipGhost(true);
  t1.style.visibility='';
  if(ghost){
    const els=[...ghost.querySelectorAll('.mm-k,.mm-toolbar,.mm-sum,.mm-sum-line,.mm-sec,.mm-cell,.mm-panel,.mm-btn,.mm-pills,.mm-exitrow,.mm-foot,.mm-title em')];
    const last=Math.min(els.length-1,12);
    els.forEach((el,i)=>el.style.setProperty('--do',((last-Math.min(i,12))*10)+'ms'));
    const ga=ghost.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:IP_BACK_OUT,fill:'forwards'});
    ga.onfinish=()=>ghost.remove(); setTimeout(()=>{ if(ghost.parentNode) ghost.remove(); },IP_BACK_OUT+300);
  }
  const B=document.createElement('div'); B.className='ip-morph'; B.textContent=text;
  Object.assign(B.style,{position:'fixed',left:'0',top:'0',margin:'0',zIndex:'10050',pointerEvents:'none',whiteSpace:'nowrap',transformOrigin:'0 0',willChange:'transform',
    fontFamily:tcs.fontFamily,fontWeight:tcs.fontWeight,fontSize:tFs+'px',letterSpacing:tLs+'px',lineHeight:'1',textTransform:tcs.textTransform,color:tcs.color,
    transform:`translate(${tr.left}px,${tCy-tFs/2}px)`});
  document.body.appendChild(B);
  const free=()=>{ window._ipMorphBusy=false; };
  const sw=document.createElement('div'); sw.className='ip-sweep-b'; document.body.appendChild(sw); setTimeout(()=>sw.remove(),800);

  /* halaman sebelumnya dirender SEKARANG */
  try{ goFn(); }catch(e){ B.remove(); if(ghost) ghost.remove(); sw.remove(); free(); throw e; }
  window._ipTrail=window._ipTrail.filter(e=>e.depth<info.depth);
  window.scrollTo(0,ent.scrollY||0);
  const nroot=document.querySelector('#app .mm-root');
  if(nroot){
    nroot.classList.add('ip-back','ip-done'); setTimeout(()=>nroot.classList.remove('ip-back'),IP_BACK_OUT+700);
    // halaman sebelumnya tetap tak terlihat sampai halaman lama hilang total, baru memudar masuk (tidak tumpang tindih)
    if(nroot.animate) nroot.animate([{opacity:0},{opacity:1}],{duration:260,delay:IP_BACK_OUT,easing:'ease-out',fill:'backwards'});
    else nroot.style.opacity='';
  }
  const lab=_ipFindLab(ent);
  const fadeOut=()=>{ const f=B.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}); f.onfinish=()=>B.remove(); setTimeout(()=>B.remove(),400); free(); };
  if(!lab){ fadeOut(); return true; }

  const rg=document.createRange(); rg.selectNodeContents(lab);
  let lr=rg.getBoundingClientRect(); if(!lr.width) lr=lab.getBoundingClientRect();
  const lcs=getComputedStyle(lab);
  const lFs=parseFloat(lcs.fontSize)||20, lLs=parseFloat(lcs.letterSpacing)||0, lCy=lr.top+lr.height/2;
  const s=lFs/tFs, DUR=ipMorphDur(tr.top-lr.top);
  lab.style.visibility='hidden';
  const bw=B.getBoundingClientRect().width;     // lebar teks judul pada ukuran penuh
  let sx=(lr.width>0&&bw>0)?Math.max(.7,Math.min(1.4,lr.width/(bw*s))):1; if(Math.abs(sx-1)<.03) sx=1;
  const a=B.animate([
    {transform:`translate(${tr.left}px,${tCy-tFs/2}px) scale(1,1)`,letterSpacing:tLs+'px',color:tcs.color},
    {transform:`translate(${lr.left}px,${lCy-tFs*s/2}px) scale(${s*sx},${s})`,letterSpacing:(lLs/s)+'px',color:lcs.color}
  ],{duration:DUR,delay:IP_BACK_OUT,easing:'cubic-bezier(.4,0,.15,1)',fill:'both'});   // judul menunggu halaman lama hilang dulu
  let ended=false;
  const fin=()=>{
    if(ended) return; ended=true; free();
    if(_ipNorm(lab.textContent)===_ipNorm(text)){ lab.style.visibility=''; B.remove(); return; }
    const f=B.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'});
    f.onfinish=()=>{ B.remove(); lab.style.visibility=''; if(lab.animate) lab.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out'}); };
    setTimeout(()=>{ B.remove(); lab.style.visibility=''; },500);
  };
  a.onfinish=fin; setTimeout(fin,IP_BACK_OUT+DUR+350);
  return true;
}

/* Animasi masuk halaman (serentak dengan teks yang terbang): garis cyan menyapu kiri→kanan, tiap blok + ikon
   menyapu masuk berurutan dari kiri ke kanan. Dipanggil di akhir render halaman; hanya jalan sesudah ipMorphNavigate. */
function ipEnter(){
  if(!window._ipEnterNext) return;
  window._ipEnterNext=false;
  const root=document.querySelector('.mm-root'); if(!root) return;
  root.classList.remove('ip-done');
  root.style.setProperty('--mt',(window._ipMorphDur||IP_MORPH_MS)+'ms');   // judul baris 2 menunggu teks morph tiba
  root.classList.add('ip-enter');
  let i=0;
  root.querySelectorAll('.mm-k,.mm-toolbar,.mm-sum,.mm-sum-line,.mm-sec,.mm-cell,.mm-panel,.mm-btn,.mm-pills,.mm-exitrow,.mm-foot').forEach(el=>{
    el.style.setProperty('--d',(30+Math.min(i,12)*36)+'ms'); i++;
  });
  const sw=document.createElement('div'); sw.className='ip-sweep'; root.appendChild(sw);
  setTimeout(()=>{
    sw.remove();
    // 'ip-done' mematikan animasi bawaan .mm-cell (mmUp) SEBELUM ip-enter dilepas —
    // kalau tidak, begitu ip-enter hilang nama animasi kembali ke mmUp dan tampilan "pop" lagi.
    root.classList.add('ip-done');
    root.classList.remove('ip-enter');
  },1150+Math.min(i,12)*36);
}

/* ── GANTI BAHASA: teks "diproses" ───────────────────────────────────────
   Setelah halaman dirender ulang dalam bahasa baru, tiap huruf/kanji diacak berkali-kali (berkedip ±50ms,
   warna cyan) lalu mengunci satu per satu dari kiri ke kanan — seperti data yang sedang didekode.
   Angka & simbol tidak diacak (data tetap terbaca). Satu pendengar global untuk semua halaman:
   cukup pakai tombol id="btn-lang-toggle" (handler halaman me-render ulang lebih dulu, lalu ini jalan). */
function ipScramble(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const root=document.querySelector('.mm-root'); if(!root) return;
  const tok=window._ipScrTok=(window._ipScrTok||0)+1;
  const KANA='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン日月火水木金土語学電';
  const LAT='ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@/<>+*=';
  const reCJK=/[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/, reLat=/[A-Za-z]/, reAny=/[A-Za-z\u3040-\u30ff\u3400-\u9fff]/;
  const rnd=s=>s.charAt(Math.floor(Math.random()*s.length));
  const items=[], pend=new Map();
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){
    const p=n.parentElement;
    if(!p||p.closest('script,style,svg,textarea,input,.mm-lang,[data-noscr]')||!reAny.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  let nd; while((nd=tw.nextNode())) items.push(nd);
  if(!items.length) return;
  const t0=performance.now();
  const jobs=items.map((n,i)=>{
    const fin=n.nodeValue, len=fin.length, step=Math.min(30,520/Math.max(1,len));
    const delay=Math.min(i*16,340), p=n.parentElement;
    pend.set(p,(pend.get(p)||0)+1); p.classList.add('ip-scr-t');
    return {n,p,fin,delay,step,done:false};
  });
  let last=0;
  const frame=now=>{
    if(tok!==window._ipScrTok) return;                  // ganti bahasa lagi → animasi lama dibatalkan
    if(now-last>=50){
      last=now; let left=0;
      jobs.forEach(j=>{
        if(j.done) return;
        if(!j.n.isConnected){ j.done=true; return; }
        const el=now-t0-j.delay;   // el<0 = belum giliran: tetap teracak penuh (tidak sempat tampil teks final)
        let out='', allDone=true;
        for(let k=0;k<j.fin.length;k++){
          const c=j.fin.charAt(k);
          if(!reCJK.test(c)&&!reLat.test(c)){ out+=c; continue; }
          if(el>=140+k*j.step){ out+=c; } else { allDone=false; out+=reCJK.test(c)?rnd(KANA):rnd(LAT); }
        }
        j.n.nodeValue=out;
        if(allDone){
          j.done=true; j.n.nodeValue=j.fin;
          const c=(pend.get(j.p)||1)-1; pend.set(j.p,c); if(c<=0) j.p.classList.remove('ip-scr-t');
        } else left++;
      });
      if(!left) return;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());   // frame pertama sinkron: teks final tidak sempat berkedip sebelum diacak
}
if(!window._ipLangFxBound){
  window._ipLangFxBound=true;
  document.addEventListener('click',function(e){
    const b=e.target&&e.target.closest&&e.target.closest('#btn-lang-toggle');
    if(b) ipScramble();
  });
}
```

## Lampiran C — Potongan tampilan menu (`js/screens/menu-parts.js`, bagian visual)
Ikon garis, ring level, bar XP miring, tile.

```js
/* Ikon garis sederhana (64×64). Dipakai sebagai watermark besar di tile & ikon kecil di tools. */
function mmIcon(name){
  const P={
    sword:'<path d="M52 8l4 4-28 28-4-4z"/><path d="M18 34l12 12"/><path d="M22 42L12 52"/><circle cx="10" cy="54" r="3"/>',
    pin:'<path d="M44 5c-7 0-12 5-12 11 0 9 12 20 12 20s12-11 12-20c0-6-5-11-12-11z"/><circle cx="44" cy="16" r="4"/><path d="M6 40l14-5 14 5 14-5v20l-14 5-14-5-14 5z"/><path d="M20 35v20M34 40v20"/>',
    chart:'<path d="M10 54V30M24 54V18M38 54V36M52 54V10"/><path d="M5 58h56"/>',
    cart:'<path d="M5 10h9l7 32h30l6-22H17"/><circle cx="26" cy="52" r="4"/><circle cx="46" cy="52" r="4"/>',
    target:'<circle cx="30" cy="34" r="24"/><circle cx="30" cy="34" r="14"/><circle cx="30" cy="34" r="4"/><path d="M30 34L56 8M49 8h7v7"/>',
    gear:'<circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="19"/><path d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l6 6M46 46l6 6M52 12l-6 6M12 52l6-6"/>',
    exit:'<path d="M26 8H10v48h16"/><path d="M26 32h30M44 20l12 12-12 12"/>',
    lock:'<rect x="12" y="28" width="40" height="28" rx="3"/><path d="M20 28v-8a12 12 0 0124 0v8"/><circle cx="32" cy="42" r="3"/>',
    book:'<path d="M6 12c9-4 17-3 26 3 9-6 17-7 26-3v40c-9-4-17-3-26 3-9-6-17-7-26-3z"/><path d="M32 15v40"/>',
    clock:'<circle cx="32" cy="32" r="25"/><path d="M32 16v16l11 7"/>',
    backup:'<path d="M20 24l12-12 12 12M32 12v32"/><path d="M10 44v12h44V44"/>',
    analyst:'<path d="M6 48l14-16 10 8 14-22 12 10"/><path d="M6 58h52"/><circle cx="20" cy="32" r="2.5"/><circle cx="44" cy="18" r="2.5"/>'
  };
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]||''}</svg>`;
}

/* Ring level 270° (terbuka di bawah). Busur biru = progres XP level ini. */
function mmRingHtml(lvl,pct){
  const R=50,C=2*Math.PI*R,arc=C*0.75;
  const fill=arc*Math.max(0,Math.min(100,pct))/100;
  return `<div class="mm-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(135 60 60)">`
    +`<circle cx="60" cy="60" r="${R}" class="mm-ring-bg" stroke-dasharray="${arc.toFixed(1)} ${C.toFixed(1)}"/>`
    +(fill>0.5?`<circle cx="60" cy="60" r="${R}" class="mm-ring-fg" style="--len:${fill.toFixed(1)}" stroke-dasharray="${fill.toFixed(1)} ${C.toFixed(1)}"/>`:'')
    +`</g></svg><div class="mm-ring-in"><b>${lvl}</b><i>${mmT('level')}</i></div></div>`;
}

/* Bar XP miring (hitam) dengan skala tick */
function mmXpBarHtml(pct,cur,need){
  return `<div class="mm-xp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">`
    +`<div class="mm-xp-track"><span class="mm-xp-fill" style="width:${pct}%"></span><span class="mm-xp-ticks"></span></div>`
    +`<div class="mm-xp-txt"><span>XP</span><b>${fmtNum(cur)} / ${fmtNum(need)}</b><em>${pct}%</em></div></div>`;
}

/* Satu tile menu. o: {cls, id, action, idx, label, sub, icon, wm, locked, dark, extra} */
function mmTile(o){
  const attrs=(o.id?` id="${o.id}"`:'')+(o.action?` data-action="${o.action}"`:'');
  return `<div class="mm-cell ${o.cls||''}"><button class="mm-tile${o.dark?' dark':''}${o.locked?' locked':''}"${attrs} aria-label="${(o.label||'').replace(/"/g,'&quot;')}">`
    +(o.idx?`<span class="mm-idx">${o.idx} /</span>`:'')
    +`<span class="mm-tbar"></span>`
    +(o.extraTop||'')
    +`<span class="mm-label">${o.label}</span>`
    +(o.sub?`<span class="mm-sub">${o.sub}</span>`:'')
    +(o.extra||'')
    +(o.wm?`<span class="mm-wm">${mmIcon(o.wm)}</span>`:'')
    +`</button></div>`;
}
/* Tile kecil untuk deret TOOLS */
function mmToolTile(o){
  const attrs=(o.id?` id="${o.id}"`:'')+(o.action?` data-action="${o.action}"`:'');
  return `<div class="mm-cell"><button class="mm-tool"${attrs} aria-label="${o.label.replace(/"/g,'&quot;')}"><span class="mm-ti">${mmIcon(o.icon)}</span><span class="mm-tt"><b>${o.label}</b><i>${o.sub}</i></span></button></div>`;
}

```

## Lampiran D — Contoh halaman lengkap (`js/screens/profile.js`)
Implementasi acuan: header, summary, tile bawaan dengan progres, daftar dengan baris ganda, state kosong, form multi-langkah, tombol bahaya, footer, `ipEnter()`, dan pemasangan event.

```js
function renderProfile(){
  let profileNames=Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'&&!profiles[n].builtin);   // Custom Grub
  let builtinNames=BUILTIN_LEVELS.map(builtinProfileName).filter(n=>profiles[n]&&profiles[n].builtin);                   // N5…N1 bawaan
  let isJP=appLang==='jp';

  // ── GROUPING: filter/sort operators by a free-text tag (profiles[name].group) ──
  if(typeof window._profGroupFilter!=='string') window._profGroupFilter='__all__';
  let allGroups=Array.from(new Set(profileNames.map(n=>((profiles[n]&&profiles[n].group)||'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'id'));
  let filteredNames=profileNames.filter(n=>{
    let g=((profiles[n]&&profiles[n].group)||'').trim();
    if(window._profGroupFilter==='__all__') return true;
    if(window._profGroupFilter==='__none__') return !g;
    return g===window._profGroupFilter;
  });
  let isJPx=isJP;
  let totalOps=profileNames.length+builtinNames.length;
  let totalWords=0,totalMastered=0;
  builtinNames.concat(profileNames).forEach(n=>{ let ws=(profiles[n]&&profiles[n].words)||[]; totalWords+=ws.length; ws.forEach(w=>{ if(isMasteredKotoba(w)) totalMastered++; }); });

  // ── filter grup (pill) ──
  let groupTabsHtml=allGroups.length?`<div class="mm-pills">
    ${[{key:'__all__',label:isJP?'すべて':'ALL'},{key:'__none__',label:isJP?'未分類':'UNGROUPED'}].concat(allGroups.map(g=>({key:g,label:g}))).map(tab=>{
      let active=window._profGroupFilter===tab.key;
      return `<button data-prof-filter="${ipEsc(tab.key)}" class="mm-pill${active?' on':''}">${ipEsc(tab.label)}</button>`;
    }).join('')}
  </div>`:'';

  // ── 01 / KOSAKATA BAWAAN (N5–N1) ──
  let builtinHtml='';
  if(builtinNames.length){
    builtinHtml=ipSec('01',isJP?'組み込み単語 (N5〜N1)':'KOSAKATA BAWAAN')+`<div class="mm-list two">`+builtinNames.map((name,i)=>{
      let p=profiles[name],ws=p.words||[];
      let mastered=ws.filter(w=>isMasteredKotoba(w)).length,pct=ws.length?Math.round(mastered/ws.length*100):0;
      let lv=calcLevel(typeof p.xp==='number'?p.xp:0);
      return ipTile({id:'bprof-btn-'+i,idx:String(i+1).padStart(2,'0'),label:ipEsc(name),wide:true,dark:(currentProfile===name),
        lv:'LV'+lv,sub:`✓ ${fmtNum(mastered)} / ${fmtNum(ws.length)} · ${pct}%`,track:pct,wm:'book',
        chips:`<span class="mm-chip">${isJP?'組み込み':'BAWAAN'}</span>`});
    }).join('')+`</div>`;
  }

  // ── 02 / CUSTOM GRUB ──
  let listHtml=filteredNames.length
    ? `<div class="mm-list">`+filteredNames.map((name,i)=>{
        let p=profiles[name];
        let lv=calcLevel((p&&typeof p.xp==='number'?p.xp:0));
        let totalC=(p&&p.words?(p.words).reduce((s,w)=>s+(w.correct||0),0):0);
        let grp=((p&&p.group)||'').trim();
        let chips=((p&&p.freeMode)?'<span class="mm-chip purple">⬡ FREE</span>':'')+(grp?`<span class="mm-chip amber">${ipEsc(grp)}</span>`:'');
        let nW=(p&&p.words?p.words.length:0);
        return `<div class="mm-row">`
          +ipTile({id:'prof-btn-'+i,idx:String(i+1).padStart(2,'0'),label:ipEsc(name),wide:true,free:!!(p&&p.freeMode),dark:(currentProfile===name),
              lv:'LV'+lv,sub:`${fmtNum(nW)} KOTOBA · ✓ ${fmtNum(totalC)}`,chips:chips,wm:'user'})
          +ipTile({id:'prof-grp-'+i,label:'',aria:isJP?'グループを設定':'Set group',wm:null,extra:`<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;">${ipIcon('tag')}</span>`})
          +`</div>`;
      }).join('')+`</div>`
    : `<div class="mm-list">${ipTile({label:window._profGroupFilter==='__all__'?(isJP?'未登録':'EMPTY'):(isJP?'該当なし':'NO MATCH'),locked:true,wide:true,wm:'user',
        sub:window._profGroupFilter==='__all__'?(isJP?'オペレーター未登録':'NO OPERATORS REGISTERED'):(isJP?'このグループには何もありません':'NO OPERATORS IN THIS GROUP')})}</div>`;
  let customHeaderHtml=ipSec('02','CUSTOM GRUB',`${profileNames.length}`)+`<div class="mm-note2">${isJP?'自分の単語を追加・編集できます':'Tambah & edit kosakata buatanmu sendiri di sini'}</div>`;

  // ── 03 / NEW OPERATOR — pintu masuk tunggal (CSV / Text / Free Mode) ──
  let regLabel=isJP?'新規オペレーター':'NEW OPERATOR';
  let newOperatorHtml='';
  if(_newOperatorStep==='closed'){
    newOperatorHtml=`<div class="mm-list">${ipTile({id:'btn-new-operator',idx:'03',label:regLabel,sub:isJP?'登録する':'REGISTER',dark:true,wide:true,wm:'plus'})}</div>`;
  } else if(_newOperatorStep==='choose'){
    newOperatorHtml=ipSec('03',regLabel)+`<div class="mm-list">
      ${ipTile({id:'opt-choose-csv',idx:'A',label:isJP?'CSVファイルから作成':'CSV FILE',sub:isJP?'ファイルを選択':'Import from file',wide:true,wm:'file'})}
      ${ipTile({id:'opt-choose-text',idx:'B',label:isJP?'テキストから作成':'TEXT',sub:isJP?'貼り付けて作成':'Import from pasted text',wide:true,wm:'text'})}
      ${ipTile({id:'opt-choose-free',idx:'C',label:isJP?'フリーモード':'FREE MODE',sub:isJP?'上限なしグループ':'No grub size limit',wide:true,free:true,wm:'free'})}
    </div><button id="opt-choose-cancel" class="mm-btn ghost">✕ ${isJP?'キャンセル':'CANCEL'}</button>`;
  } else if(_newOperatorStep==='csv'){
    newOperatorHtml=ipSec('03',isJP?'CSVファイルから作成':'CSV FILE')+`<div class="mm-panel">
      <input id="pname" placeholder="${isJP?'オペレーター名':'OPERATOR DESIGNATION'}" type="text">
      <input type="file" id="csvfile" accept=".csv,.txt" style="display:none;">
      <button id="btn-choose-csv" class="mm-btn">${ipIcon('file')} ${isJP?'CSVファイルを選択':'CHOOSE CSV FILE'}</button>
      <div id="csvFilename" class="mm-note2" style="margin:0 0 8px;">${isJP?'// ファイル未選択 //':'// NO FILE SELECTED //'}</div>
      <button id="btn-import-csv" class="mm-btn dark">${ipIcon('plus')} ${isJP?'CSVからインポート':'IMPORT FROM CSV'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  } else if(_newOperatorStep==='text'){
    newOperatorHtml=ipSec('03',isJP?'テキストから作成':'TEXT')+`<div class="mm-panel">
      <input id="pname" placeholder="${isJP?'オペレーター名':'OPERATOR DESIGNATION'}" type="text">
      <textarea id="txtImport" placeholder="Kanji,Furigana,Arti[,Penjelasan,Grub Kanji,Jenis,Kode Mirip] — satu kata per baris" style="height:110px;"></textarea>
      <button id="btn-import-text" class="mm-btn dark">${ipIcon('plus')} ${isJP?'テキストからインポート':'IMPORT FROM TEXT'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  } else if(_newOperatorStep==='free'){
    newOperatorHtml=ipSec('03','⬡ '+(isJP?'フリーモード':'FREE MODE'))+`<div class="mm-panel">
      <div class="mm-callout">${isJP
        ? 'グループごとに単語数を自由に設定できるオペレーターを作成します。上限なし・グループ名も自由に設定可能。作成後、貼り付けテキストでグループを追加します。'
        : 'Create an operator where each grub can hold any number of kotoba — no fixed limit — and every grub gets its own custom title. After creating, add grubs one at a time via paste text.'}</div>
      <input id="pnameFree" placeholder="${isJP?'オペレーター名（フリーモード）':'Operator name (Free Mode)'}" type="text">
      <button id="btn-create-free" class="mm-btn free">⬡ ${isJP?'フリーモード・オペレーターを作成':'CREATE FREE MODE OPERATOR'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  }

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'KOTOBA / OPERATOR SELECT',crumbR:'INDEX',title:mmT('normal'),em:isJP?'オペレーター':'OPERATOR',glyph:isJP?'選':'O',backId:'btn-back-profile',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${ipSummary([{v:fmtNum(totalOps),l:isJP?'オペレーター':'OPERATORS'},{v:fmtNum(totalWords),l:isJP?'単語':'KOTOBA'},{v:fmtNum(totalMastered),l:isJP?'習得':'MASTERED'}])}
    ${builtinHtml}
    ${customHeaderHtml}
    ${groupTabsHtml}
    ${listHtml}
    ${newOperatorHtml}
    <div class="mm-exitrow"><button id="btn-delete-profile" class="mm-exit" aria-label="${isJP?'オペレーターを削除':'Remove Operator'}"><span>${isJP?'オペレーターを削除':'REMOVE OPERATOR'}</span>${ipIcon('trash')}</button></div>
    ${ipFooter('OPERATOR REGISTRY // '+totalOps+' REGISTERED')}
  </div></div>`;

  ipEnter();
  document.getElementById("btn-lang-toggle").addEventListener("click",()=>{ appLang=appLang==="jp"?"en":"jp"; saveAll(); renderProfile(); });

  // Wire up events after render (avoids all quoting issues & PWA restrictions)
  document.getElementById("btn-back-profile").addEventListener("click", function(){ _newOperatorStep='closed'; if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderMenu(); });
  document.getElementById("btn-delete-profile").addEventListener("click", deleteProfileMenu);

  if(_newOperatorStep==='closed'){
    document.getElementById("btn-new-operator").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='choose'){
    document.getElementById("opt-choose-csv").addEventListener("click", function(){ _newOperatorStep='csv'; renderProfile(); });
    document.getElementById("opt-choose-text").addEventListener("click", function(){ _newOperatorStep='text'; renderProfile(); });
    document.getElementById("opt-choose-free").addEventListener("click", function(){ _newOperatorStep='free'; renderProfile(); });
    document.getElementById("opt-choose-cancel").addEventListener("click", function(){ _newOperatorStep='closed'; renderProfile(); });
  } else if(_newOperatorStep==='csv'){
    document.getElementById("btn-import-csv").addEventListener("click", createProfileCSV);
    let csvInput=document.getElementById("csvfile");
    csvInput.addEventListener("change", handleCsvFileSelected);
    document.getElementById("btn-choose-csv").addEventListener("click", function(){
      csvInput.value="";
      csvInput.click();
    });
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='text'){
    document.getElementById("btn-import-text").addEventListener("click", createProfileText);
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='free'){
    document.getElementById("btn-create-free").addEventListener("click", createFreeModeProfile);
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  }

  // Kartu kosakata bawaan
  builtinNames.forEach((name,i)=>{ let b=document.getElementById("bprof-btn-"+i); if(b) b.addEventListener("click",function(){ selectProfile(name); }); });
  // Group filter tabs
  document.querySelectorAll('[data-prof-filter]').forEach(btn=>{
    btn.addEventListener('click', function(){
      window._profGroupFilter=btn.getAttribute('data-prof-filter');
      renderProfile();
    });
  });
  // Profile select buttons + per-operator group tag
  filteredNames.forEach((name,i)=>{
    let btn=document.getElementById("prof-btn-"+i);
    if(btn) btn.addEventListener("click", function(){ selectProfile(name); });
    let gbtn=document.getElementById("prof-grp-"+i);
    if(gbtn) gbtn.addEventListener("click", function(e){
      e.stopPropagation();
      let current=(profiles[name]&&profiles[name].group)||'';
      let val=prompt(isJP?'グループ名を入力（空にすると解除）:':'Enter a group name (leave empty to remove):', current);
      if(val===null) return;
      if(!profiles[name]) return;
      profiles[name].group=val.trim();
      saveAll();
      renderProfile();
    });
  });
}

```

## Lampiran E — Cara menghubungkan morph dari menu (`js/screens/menu.js`)
```js
let _normalBtn=document.querySelector('.mm-c-normal .mm-tile');
if(_normalBtn) _normalBtn.addEventListener('click',function(e){
  e.stopPropagation();                       // cegah dispatcher data-action biasa
  ipMorphNavigate(_normalBtn,renderProfile); // render halaman tujuan setelah menu memudar
},true);                                      // true = fase capture, wajib
```

Contoh kedua — tile SHOP di menu (`.mm-c-shop`), halaman tujuan dirender dengan tab default:
```js
let _shopBtn=document.querySelector('.mm-c-shop .mm-tile');
if(_shopBtn) _shopBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_shopBtn,function(){ renderShop('effect'); }); },true);
```

## Lampiran F — CSS Shop (`css/theme-shop.css`)
Dimuat setelah `theme-industrial.css`. Rail kiri, kartu item, kendali FX, sapuan beli, toast.

```css
/* ══════════ SHOP (.sp-) — rail kolom kiri + panel isi, gaya industrial instrument panel ══════════
   Dimuat SETELAH css/theme-industrial.css. Semua di bawah .mm-root, hanya token dari UI guide. */

/* ── toolbar kanan: tombol admin + bahasa ── */
.mm-root .sp-tools{display:flex;align-items:center;gap:8px;}

/* ── cangkang: rail kiri (sticky) + isi kanan ── */
.mm-root .sp-shell{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:stretch;margin-top:2px;}
.mm-root .sp-rail{align-self:start;position:sticky;top:calc(8px + env(safe-area-inset-top,0px));display:flex;flex-direction:column;gap:8px;}
.mm-root .sp-rail .mm-cell{display:flex;}
.mm-root .sp-tab{align-items:center;justify-content:flex-end;min-height:80px;padding:21px 2px 8px;text-align:center;
  clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);}
.mm-root .sp-tab .mm-idx{left:9px;top:7px;}
.mm-root .sp-tab .mm-label{font-size:12px;letter-spacing:1px;text-align:center;overflow-wrap:normal;}
.mm-root.mm-jp .sp-tab .mm-label{font-size:11px;letter-spacing:0;}
.mm-root .sp-tab .mm-ti{width:24px;height:24px;margin-bottom:6px;color:currentColor;}
.mm-root .sp-tab .mm-tbar{left:0;top:0;bottom:0;width:3px;height:auto;background:transparent;transform-origin:top;}
.mm-root .sp-tab.dark .mm-tbar{background:var(--mm-cyan);}
.mm-root.sp-tabswap .sp-tab.dark .mm-tbar{animation:spBar .38s cubic-bezier(.2,.8,.2,1);}
@keyframes spBar{from{transform:scaleY(0);}to{transform:scaleY(1);}}
.mm-root .sp-body{min-width:0;}
.mm-root .sp-body>.mm-sec:first-child{margin-top:0;}
.mm-root .sp-body .mm-panel{position:relative;overflow:hidden;}
.mm-root .sp-body .mm-label{font-size:clamp(17px,5vw,22px);letter-spacing:1px;}
.mm-root .sp-body .mm-list.two{grid-template-columns:repeat(2,minmax(0,1fr));}
.mm-root .sp-body .mm-list.one{grid-template-columns:minmax(0,1fr);}
@media (max-width:419px){.mm-root .sp-body .mm-list.two{grid-template-columns:minmax(0,1fr);}}

/* ── render ulang di dalam shop: root memakai ip-done (tanpa animasi masuk); hanya isi yang berganti tab menyapu ── */
.mm-root.sp-tabswap .sp-body .mm-cell,.mm-root.sp-tabswap .sp-body .mm-sec,.mm-root.sp-tabswap .sp-body .mm-panel{
  animation:ipWipe .42s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:var(--d,0ms);}

/* ── isi tile ── */
.mm-root .sp-prev{position:relative;z-index:2;display:block;margin-top:6px;font-family:'Share Tech Mono',monospace;font-size:13px;letter-spacing:4px;color:var(--mm-dim);}
.mm-root .mm-tile.dark .sp-prev{color:#aab1af;}
.mm-root .sp-price{position:relative;z-index:2;display:inline-flex;align-items:center;gap:5px;margin-top:7px;font-family:'Share Tech Mono',monospace;font-size:11px;letter-spacing:1px;color:var(--mm-amber);}
.mm-root .sp-price svg{width:12px;height:12px;stroke-width:3.4;}
.mm-root .sp-price.short{color:var(--mm-red);}
.mm-root .sp-desc{position:relative;z-index:2;display:block;margin-top:6px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:.5px;line-height:1.65;color:var(--mm-dim);}
.mm-root .sp-desc b{font-weight:400;color:var(--mm-ink);}
.mm-root .mm-tile.dark .sp-desc,.mm-root .sp-card.dark .sp-desc{color:#aab1af;}
.mm-root .mm-tile.dark .sp-desc b,.mm-root .sp-card.dark .sp-desc b{color:#fff;}
.mm-root .mm-chip.cyan{color:var(--mm-cyan);}
.mm-root .sp-sw{position:absolute;z-index:3;top:8px;right:22px;width:30px;height:14px;border:1px solid currentColor;opacity:.75;}
.mm-root .sp-sw i{position:absolute;top:2px;left:2px;width:8px;height:8px;background:currentColor;transition:transform .2s cubic-bezier(.2,.8,.2,1);}
.mm-root .sp-sw.on{opacity:1;color:var(--mm-cyan);}
.mm-root .sp-sw.on i{transform:translateX(16px);}
.mm-root .mm-tile .mm-tlv{right:22px;}
.mm-root .sp-lockline{position:relative;z-index:2;display:block;margin-top:5px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);}

/* ── kartu item (dipakai senjata: butuh lebih dari satu aksi, jadi bukan satu tombol) ── */
.mm-root .sp-card{position:relative;display:flex;flex-direction:column;flex:1;min-width:0;padding:26px 12px 10px 18px;background:var(--mm-card);color:var(--mm-ink);overflow:hidden;
  clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%);}
.mm-root .sp-card.dark{background:#121416;color:#fff;}
.mm-root .sp-card .mm-idx{color:var(--mm-dim);}
.mm-root .sp-card.dark .mm-idx{color:#8e9593;}
.mm-root .sp-card .mm-tbar{background:var(--mm-ink);}
.mm-root .sp-card.dark .mm-tbar{background:#fff;}
.mm-root .sp-card.reb .mm-tbar{background:var(--mm-red);width:3px;}
.mm-root .sp-name{position:relative;z-index:2;font-weight:700;font-size:clamp(17px,5vw,21px);line-height:1;letter-spacing:1px;text-transform:uppercase;overflow-wrap:anywhere;}
.mm-root .sp-meta{position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;}
.mm-root .sp-meta .mm-chip{color:var(--mm-dim);}
.mm-root .sp-card.dark .sp-meta .mm-chip{color:#aab1af;}
.mm-root .sp-card .sp-meta .mm-chip.cyan{color:var(--mm-cyan);}
.mm-root .sp-card .sp-meta .mm-chip.purple{color:var(--purple);}
.mm-root .sp-card .sp-meta .mm-chip.red{color:var(--mm-red);}
.mm-root .sp-segs{position:relative;z-index:2;display:flex;align-items:center;gap:3px;margin-top:8px;font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--mm-dim);}
.mm-root .sp-segs i{display:block;width:16px;height:4px;background:#bfc2bf;}
.mm-root .sp-card.dark .sp-segs i{background:#3a3f42;}
.mm-root .sp-segs i.on{background:var(--mm-cyan);}
.mm-root .sp-segs em{font-style:normal;margin-left:6px;}
.mm-root .sp-evo{position:relative;z-index:2;margin-top:8px;padding:6px 8px;border:1px dashed var(--mm-line);font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:.5px;line-height:1.6;color:var(--mm-dim);}
.mm-root .sp-evo b{display:block;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-size:13px;letter-spacing:1.5px;color:var(--mm-ink);}
.mm-root .sp-card.dark .sp-evo{border-color:#3a3f42;color:#aab1af;}
.mm-root .sp-card.dark .sp-evo b{color:#fff;}
.mm-root .sp-acts{position:relative;z-index:2;display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:10px;}

/* ── tombol aksi kompak di dalam kartu ── */
.mm-root .sp-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 12px 8px 12px;background:transparent;color:var(--mm-ink);
  box-shadow:inset 0 0 0 1px var(--mm-ink);font-weight:700;font-size:15px;line-height:1.05;letter-spacing:1.2px;text-transform:uppercase;transition:transform .08s,background .15s;}
.mm-root .sp-btn.pri{background:#121416;color:#fff;box-shadow:none;clip-path:polygon(0 0,calc(100% - 9px) 0,100% 9px,100% 100%,0 100%);}
.mm-root .sp-card.dark .sp-btn{background:#f3f4f3;color:var(--mm-ink);box-shadow:none;clip-path:polygon(0 0,calc(100% - 9px) 0,100% 9px,100% 100%,0 100%);}
.mm-root .sp-btn.static{cursor:default;background:transparent;box-shadow:inset 0 0 0 1px var(--mm-line);color:var(--mm-dim);clip-path:none;}
.mm-root .sp-btn .sp-price{margin-top:0;color:inherit;}
.mm-root .sp-btn.pri .sp-price,.mm-root .sp-card.dark .sp-btn .sp-price{color:var(--mm-amber);}
.mm-root .sp-btn .sp-price.short,.mm-root .sp-card.dark .sp-btn .sp-price.short{color:var(--mm-red);}
.mm-root .sp-btn:active{transform:translateY(1px) scale(.985);}
@media (hover:hover){.mm-root .sp-btn:not(.pri):not(.static):hover{background:#fff;}.mm-root .sp-btn.pri:hover{background:#1d2022;}}

/* ── panel kendali FX senjata, slot kristal, kebutuhan crown ── */
.mm-root .sp-fxrow{display:grid;grid-template-columns:66px minmax(0,1fr) 42px;align-items:center;gap:8px;margin:0 0 9px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1.5px;color:var(--mm-dim);}
.mm-root .sp-fxrow b{font-weight:400;text-align:right;color:var(--mm-ink);}
.mm-root .sp-range{-webkit-appearance:none;appearance:none;width:100%;height:6px;margin:0;border-radius:0;background:linear-gradient(90deg,#14a8d8 100%,#c1c4c1 100%);outline:none;cursor:pointer;}
.mm-root .sp-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:18px;border-radius:0;background:var(--mm-ink);border:0;}
.mm-root .sp-range::-moz-range-thumb{width:12px;height:18px;border-radius:0;background:var(--mm-ink);border:0;}
.mm-root .sp-range::-moz-range-track{background:transparent;}
.mm-root .sp-panel-btn{margin-top:2px;}
.mm-root .sp-slot{padding:0;overflow:hidden;}
.mm-root .sp-slot-h{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--mm-dim);}
.mm-root .sp-slot-h .sp-slot-n{flex:1;min-width:0;font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;font-size:16px;letter-spacing:1px;color:var(--mm-ink);text-transform:uppercase;}
.mm-root .sp-slot-h .sp-slot-n.empty{font-family:'Share Tech Mono',monospace;font-weight:400;font-size:10px;letter-spacing:2px;color:var(--mm-dim);}
.mm-root .sp-slot-h i{font-style:normal;transition:transform .2s;}
.mm-root .sp-slot.open .sp-slot-h i{transform:rotate(180deg);}
.mm-root .sp-slot .mm-pills{margin:0;padding:8px 10px 10px;border-top:1px solid var(--mm-line);}
.mm-root .sp-need{margin:0 0 10px;}
.mm-root .sp-need-h{display:flex;justify-content:space-between;gap:8px;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-dim);}
.mm-root .sp-need-h b{font-weight:400;color:var(--mm-ink);}
.mm-root .sp-need-h b.short{color:var(--mm-red);}
.mm-root .sp-need-h b.ok{color:var(--green);}
.mm-root .sp-need .mm-mini{margin-top:5px;}
.mm-root .sp-list{margin:0 0 8px;padding:0;list-style:none;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;color:var(--mm-dim);}
.mm-root .sp-list li{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid var(--mm-line);}
.mm-root .sp-list li b{font-weight:400;color:var(--mm-ink);}

/* ── umpan balik pembelian: sapuan cyan melintasi item yang baru dibeli/dipasang ── */
.mm-root .sp-pulse{position:absolute;inset:0;z-index:6;pointer-events:none;background:var(--mm-cyan);opacity:0;transform-origin:left;animation:spPulse .46s cubic-bezier(.3,.7,.2,1);}
@keyframes spPulse{0%{opacity:.5;transform:scaleX(0);}55%{opacity:.35;transform:scaleX(1);}100%{opacity:0;transform:scaleX(1);}}

/* ── item terkunci / koin kurang: getar (dipicu spDeny) ── */
.mm-root .sp-shake{animation:spShake .42s cubic-bezier(.36,.07,.19,.97);}
@keyframes spShake{10%,90%{transform:translateX(-2px);}20%,80%{transform:translateX(3px);}30%,50%,70%{transform:translateX(-5px);}40%,60%{transform:translateX(5px);}}

/* ── toast dari showShopToast() di dalam shop: gelap, mono, sudut terpotong ── */
body:has(.sp-root) .ach-toast{top:auto;bottom:calc(18px + env(safe-area-inset-bottom,0px));right:50%;transform:translateX(50%);max-width:340px;background:#121416;border:0;
  border-left:3px solid #14a8d8!important;padding:10px 16px;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);animation:spToast .25s cubic-bezier(.2,.8,.2,1);}
body:has(.sp-root) .ach-toast[data-tone=err]{border-left-color:#d42b2b!important;}
body:has(.sp-root) .ach-toast-name{font-family:'Share Tech Mono',monospace;font-size:11px;font-weight:400;letter-spacing:1.5px;color:#fff!important;}
@keyframes spToast{from{opacity:0;transform:translateX(50%) translateY(14px);}to{opacity:1;transform:translateX(50%);}}

@media (min-width:640px){
  .mm-root .sp-shell{grid-template-columns:84px minmax(0,1fr);}
  .mm-root .sp-tab .mm-label{font-size:14px;}
}
@media (max-width:360px){
  .mm-root .sp-shell{grid-template-columns:56px minmax(0,1fr);}
  .mm-root .sp-tab .mm-label{font-size:11px;letter-spacing:.5px;}
}
@media (prefers-reduced-motion:reduce){body:has(.sp-root) .ach-toast{animation:none;}}
```

## Lampiran G — Halaman acuan rail kiri (`js/shop/shop.js`)
Render 4 tab, helper (`spPrice`, `spPulse`, `spSwitch`, `spCountBalance`) dan aksi beli/pasang. Butuh `ip-parts.js` (Lampiran B), `menu-parts.js` (`mmT`, `mmIcon`) dan data `EFFECT_ITEMS`, `EMBLEM_ITEMS`, `WEAPON_ITEMS`.

```js
/* ══════════════════════════════════════════════════════════════════════
   SHOP — gaya "industrial instrument panel" (.mm- / .sp-), lihat KOTOBA-UI-GUIDE.md
   Tata letak: rail tab di KIRI (sticky) + panel isi di kanan. Skin/tema UI sudah dihapus.
   Gaya: css/theme-shop.css · helper bersama: js/screens/ip-parts.js
   ══════════════════════════════════════════════════════════════════════ */

const SP_TABS=[
  {id:'effect', icon:'spark', en:'EFFECT',  jp:'効果'},
  {id:'diamond',icon:'gem',   en:'DIAMOND', jp:'ダイヤ'},
  {id:'weapon', icon:'sword', en:'WEAPON',  jp:'武器'},
  {id:'upgrade',icon:'up',    en:'UPGRADE', jp:'強化'}
];
const SP_UPGRADES=[
  {id:'coin',   name:'COIN BOOST',   base:300,  max:20, wm:'coin',   desc:'Each level adds +25% coins — max +500% at lv20. Stacks with all bonuses.',
   effect:lv=>lv===0?'No bonus yet':`+${lv*25}% coin (×${(1+lv*0.25).toFixed(2)})`},
  {id:'xp',     name:'XP AMPLIFIER', base:300,  max:20, wm:'chart',  desc:'Each level adds +25% XP — max +500% at lv20. Stacks with all sources.',
   effect:lv=>lv===0?'No bonus yet':`+${lv*25}% XP (×${(1+lv*0.25).toFixed(2)})`},
  {id:'crit',   name:'CRIT CHANCE',  base:2500, max:10, wm:'target', desc:'Each level adds +2% CRIT chance. Works even without the CRIT special effect.',
   effect:lv=>lv===0?'No bonus yet':`+${lv*2}% crit chance`},
  {id:'critDmg',name:'CRIT DAMAGE',  base:3000, max:10, wm:'sword',  desc:'Each CRIT hit: +200% XP & coins per level (lv1=×2 … lv10=×20). Super CRIT escalates again.',
   effect:lv=>lv===0?'No bonus (CRIT ×1)':`CRIT ×${lv*2} · Super CRIT ×${lv*lv*4}`}
];
const SP_TIER_ORDER=['C','B','A','S'];

/* ── helper kecil ── */
function spN(n){ return Number(n||0).toLocaleString('en-US'); }
function spPad(n){ return String(n).padStart(2,'0'); }
function spPrice(price,coins){ return `<span class="sp-price${coins<price?' short':''}">${ipIcon('coin')}${spN(price)}</span>`; }
function spPulse(key){ return window._spFlashKey&&window._spFlashKey===key?'<i class="sp-pulse"></i>':''; }
function spSwitch(on){ return `<span class="sp-sw${on?' on':''}" aria-hidden="true"><i></i></span>`; }
function spAct(action){ return action?`data-action="${action}"`:''; }

/* item terkunci / koin kurang: getar + bunyi wrong; penyebabnya sudah tampil di toast (bukan modal). Dipanggil dari showShopToast(...,"#cc4444") */
function spDeny(){
  if(!document.querySelector('.sp-root')) return;
  if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong();
  let el=window._spLastEl; if(!el||!document.body.contains(el)) return;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  el.classList.remove('sp-shake'); void el.offsetWidth; el.classList.add('sp-shake');
  setTimeout(function(){ el.classList.remove('sp-shake'); },460);
}

/* tangkap item yang baru diklik (fase capture) supaya render ulang bisa memberi sapuan cyan di item itu */
if(!window._spClickBound){
  window._spClickBound=true;
  document.addEventListener('click',function(e){
    if(!document.querySelector('.sp-root')) return;
    let b=e.target.closest&&e.target.closest('[data-action]'); if(!b) return;
    window._spLastEl=b;
    let p=b.getAttribute('data-action').split(':');
    if(/^(buy|equip|toggleSpecialEffect|toggleEmblem|upgrade|evolve|unlock|do)/.test(p[0])){
      window._spFlashKey=p[1]||p[0];
      setTimeout(function(){ window._spFlashKey=null; },0);
    }
  },true);
}

/* hitung mundur saldo koin (meaningful: menunjukkan uang berkurang/bertambah) */
function spCountBalance(){
  let el=document.getElementById('sp-bal-n'); if(!el) return;
  let from=Number(el.getAttribute('data-from')), to=Number(el.getAttribute('data-to'));
  if(!isFinite(from)||from===to||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){ el.textContent=spN(to); return; }
  let t0=performance.now(), dur=460;
  (function step(t){
    let k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3);
    el.textContent=spN(Math.round(from+(to-from)*e));
    if(k<1&&document.body.contains(el)) requestAnimationFrame(step); else el.textContent=spN(to);
  })(t0);
}

/* ══════════ TAB: EFFECT ══════════ */
function spEffectHtml(coins,isJP){
  let owned=shopData.ownedEffects||['slash'];
  let normals=EFFECT_ITEMS.filter(i=>!i.special), specials=EFFECT_ITEMS.filter(i=>i.special);
  let nOwn=normals.filter(i=>owned.includes(i.id)||i.auto).length;
  let tiles=normals.map((it,i)=>{
    let has=owned.includes(it.id)||it.auto, act=shopData.activeEffect===it.id;
    let action=act?'':has?`equipEffect:${it.id}`:`buyEffect:${it.id}`;
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),dark:act,wide:true,wm:'spark',
      sub:act?(isJP?'装備中':'ACTIVE'):has?(isJP?'所持':'OWNED'):'',
      extra:`<span class="sp-prev">${it.preview.join(' ')}</span>${has?'':spPrice(it.price,coins)}${spPulse(it.id)}`});
  }).join('');
  let nSpec=specials.filter(i=>(shopData.ownedSpecialEffects||[]).includes(i.id)).length;
  let critBase=(Math.min(0.31,0.01+(globalStats.level||0)*0.001)*100).toFixed(1);
  let specTiles=specials.map((it,i)=>{
    let has=(shopData.ownedSpecialEffects||[]).includes(it.id);
    let on=has&&!!(shopData.specialEffectsOn||{})[it.id];
    let note=it.id==='ascend'?'<br>▸ Works with any effect · fill bar → press ASCEND · +30% XP'
      :it.id==='glitchmode'?'<br>▸ 15% base · 30% to +5% per answer · resets on trigger'
      :it.id==='crit'?`<br>▸ Base <b>${critBase}%</b> (max 31%) · with Ascend <b>+8%</b>`:'';
    let action=has?`toggleSpecialEffect:${it.id}`:`buySpecialEffect:${it.id}`;
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),dark:on,wide:true,
      wm:it.id==='ascend'?'up':it.id==='crit'?'target':'gear',
      chips:'<span class="mm-chip purple">SPECIAL</span>',
      extra:(has?spSwitch(on):'')+`<span class="sp-desc">${ipEsc(it.desc)}${note}</span>`+(has?'':spPrice(it.price,coins))+spPulse(it.id)});
  }).join('');
  return ipSec('01',isJP?'ビジュアルエフェクト':'VISUAL EFFECTS',`${nOwn}/${normals.length}`)
    +`<div class="mm-list two">${tiles}</div>`
    +ipSec('02',isJP?'スペシャル':'SPECIAL MODULES',`${nSpec}/${specials.length}`)
    +`<div class="mm-list one">${specTiles}</div>`;
}

/* ══════════ TAB: DIAMOND (emblem + crown) ══════════ */
function spCrownHtml(coins,isJP){
  let ownedCount=(shopData.ownedEmblems||[]).filter(id=>EMBLEM_ITEMS.some(e=>e.id===id)).length, total=EMBLEM_ITEMS.length;
  if(!isCrownSectionUnlocked()){
    return ipSec('02','CROWN TITLE',isJP?'ロック中':'LOCKED')+`<div class="mm-list one">${ipTile({attr:'data-action="upgradeCrown"',label:'CROWN TITLE',locked:true,wide:true,wm:'crown',
      sub:isJP?'全てのダイヤエンブレムで解放':'OWN ALL EMBLEMS TO UNLOCK',extra:`<span class="sp-lockline">${ownedCount}/${total} EMBLEM</span>`})}</div>`;
  }
  let lv=shopData.crownLevel||0, cost=crownUpgradeCost(lv), bank=shopData.crownKotobaBank||0;
  let okC=coins>=cost.coin, okK=bank>=cost.kotoba, can=okC&&okK;
  let pC=Math.min(100,Math.round(coins/cost.coin*100)), pK=Math.min(100,Math.round(bank/cost.kotoba*100));
  let atMax=cost.coin>=CROWN_MAX_COIN&&cost.kotoba>=CROWN_MAX_KOTOBA;
  return ipSec('02','CROWN TITLE'+(lv>0?` · LV.${lv}`:''),lv>0?`+${lv*2}% XP · +${lv*2}% COIN`:'+2% / LV')
    +`<div class="mm-panel">
      <div class="mm-note2" style="margin:0 0 10px;">${atMax?'MAX COST REACHED — STILL UPGRADABLE':'NEXT LEVEL COST'} · ${isJP?'永続・無限に重なる':'PERMANENT, STACKS FOREVER'}</div>
      <div class="sp-need"><div class="sp-need-h"><span>COIN</span><b class="${okC?'ok':'short'}">${spN(coins)} / ${spN(cost.coin)}</b></div><span class="mm-mini"><i style="width:${pC}%"></i><b></b></span></div>
      <div class="sp-need"><div class="sp-need-h"><span>KOTOBA BENAR</span><b class="${okK?'ok':'short'}">${spN(bank)} / ${spN(cost.kotoba)}</b></div><span class="mm-mini"><i style="width:${pK}%"></i><b></b></span></div>
      <button class="mm-btn ${can?'dark':'ghost'} sp-panel-btn" data-action="upgradeCrown" style="margin-bottom:0;">${ipIcon('crown')} ${isJP?'クラウン強化':'UPGRADE CROWN'}</button>
      ${spPulse('upgradeCrown')}
    </div>`;
}
function spDiamondHtml(coins,isJP){
  if(!shopData.diamondUnlocked){
    let pct=Math.min(100,Math.round(coins/DIAMOND_UNLOCK_PRICE*100));
    return ipSec('01',isJP?'ダイヤモンドアクセス':'DIAMOND ACCESS',isJP?'ロック中':'LOCKED')
      +`<div class="mm-list one">${ipTile({label:'DIAMOND SECTION',locked:true,wide:true,wm:'gem',sub:isJP?'限定エンブレム・永続バフ':'EXCLUSIVE EMBLEMS · PERMANENT BUFFS',
        extra:`<span class="mm-mini" style="margin-top:10px;"><i style="width:${pct}%"></i><b></b></span><span class="sp-lockline">${spN(coins)} / ${spN(DIAMOND_UNLOCK_PRICE)}</span>`})}</div>`
      +`<div class="mm-panel"><ul class="sp-list">${EMBLEM_ITEMS.map(e=>`<li><span>${ipEsc(e.name.toUpperCase())}</span><b>${ipEsc(e.buff)}</b></li>`).join('')}</ul></div>`
      +`<div class="mm-list one">${ipTile({attr:'data-action="unlockDiamond"',label:isJP?'ダイヤ解放':'UNLOCK DIAMOND',dark:true,wide:true,wm:'gem',extra:spPrice(DIAMOND_UNLOCK_PRICE,coins)+spPulse('unlockDiamond')})}</div>`;
  }
  let nOwn=(shopData.ownedEmblems||[]).length;
  let tiles=EMBLEM_ITEMS.map((it,i)=>{
    let has=(shopData.ownedEmblems||[]).includes(it.id), on=has&&!!(shopData.activeEmblems||{})[it.id];
    let action=has?`toggleEmblem:${it.id}`:`buyEmblem:${it.id}`;
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),dark:on,wide:true,wm:'gem',
      chips:`<span class="mm-chip amber">${ipEsc(it.tag)}</span><span class="mm-chip">${ipEsc(it.buff)}</span>`,
      extra:(has?spSwitch(on):'')+`<span class="sp-desc">${ipEsc(it.desc)}</span>`+(has?'':spPrice(it.price,coins))+spPulse(it.id)});
  }).join('');
  return ipSec('01',isJP?'エンブレム':'EMBLEMS',`${nOwn}/${EMBLEM_ITEMS.length}`)+`<div class="mm-list two">${tiles}</div>`+spCrownHtml(coins,isJP);
}

/* ══════════ TAB: WEAPON ══════════ */
function spWeaponCard(item,idx,coins,isJP){
  let owned=shopData.ownedWeapons.includes(item.id), eq=shopData.equippedWeapon===item.id;
  let inCrystal=(shopData.crystalSlots||[]).includes(item.id), tc=WEAPON_TIERS[item.tier], reb=item.id==='rebellion';
  let h=`<div class="mm-cell"><div class="sp-card${eq?' dark':''}${reb?' reb':''}">`
    +`<span class="mm-idx">${idx} /</span><span class="mm-tbar"></span>`
    +`<span class="sp-name">${ipEsc(item.name)}</span>`
    +`<span class="sp-meta"><span class="mm-chip">${item.tier} · ${tc.name}</span>${eq?'<span class="mm-chip cyan">EQUIPPED</span>':''}${inCrystal?'<span class="mm-chip purple">CRYSTAL</span>':''}${reb?'<span class="mm-chip red">DMC</span>':''}</span>`
    +`<span class="sp-desc">${ipEsc(item.desc)}</span>`;
  if(reb){
    h+=`<span class="sp-meta">${[['C','+15%'],['B','+40%'],['A','+90%'],['S','+150%'],['SS','+220%'],['SSS','+300%']].map(x=>`<span class="mm-chip red">${x[0]} ${x[1]}</span>`).join('')}</span>`;
  }
  let acts='';
  if(owned){
    let lvl=wpnLevel(item.id), evolved=wpnEvolved(item.id), ev=WEAPON_EVOLVE_DEF[item.id];
    let pctNow=Math.round((wpnMult(item.id)-1)*100);
    h+=`<span class="sp-segs">${[0,1,2].map(i=>`<i class="${i<lvl?'on':''}"></i>`).join('')}<em>LV.${lvl}/3${pctNow>0?' · +'+pctNow+'%':''}</em></span>`;
    if(evolved){
      h+=`<span class="sp-evo"><b>✦ ${ipEsc(ev?ev.name:'EVOLVED')}</b>${ipEsc(ev?ev.desc:'')}</span>`;
    } else if(lvl<3){
      let cost=wpnUpgradeCost(item);
      acts+=`<button class="sp-btn" data-action="upgradeWeaponLevel:${item.id}"><span>${isJP?'強化':'UPGRADE'} LV.${lvl+1}</span>${spPrice(cost,coins)}</button>`;
    } else {
      let ecost=wpnEvolveCost(item);
      h+=`<span class="sp-evo">✦ ${ipEsc(ev?ev.name:'EVOLVE')}: ${ipEsc(ev?ev.desc:'')}</span>`;
      acts+=`<button class="sp-btn" data-action="evolveWeaponNow:${item.id}"><span>${isJP?'進化':'EVOLVE'}</span>${spPrice(ecost,coins)}</button>`;
    }
    acts+=eq?`<div class="sp-btn static"><span>${isJP?'装備中':'EQUIPPED'}</span><span>✓</span></div>`
      :`<button class="sp-btn pri" data-action="equipWeapon:${item.id}"><span>${isJP?'装備':'EQUIP'}</span><span>▸</span></button>`;
  } else {
    acts=`<button class="sp-btn pri" data-action="buyWeapon:${item.id}"><span>${isJP?'購入':'BUY'}</span>${spPrice(item.price,coins)}</button>`;
  }
  return h+`<div class="sp-acts">${acts}</div>${spPulse(item.id)}</div></div>`;
}
function spWeaponHtml(coins,isJP){
  let eq=shopData.equippedWeapon, owned=shopData.ownedWeapons;
  let crystalEquipped=eq==='crystal'&&owned.includes('crystal'), slots=shopData.crystalSlots||[];
  // — 01 ARSENAL: senjata terpasang —
  let eItem=eq?WEAPON_ITEMS.find(i=>i.id===eq):null, top='';
  if(eItem){
    top=`<div class="mm-cell"><div class="sp-card dark"><span class="mm-idx">EQ /</span><span class="mm-tbar"></span>
      <span class="sp-name">${ipEsc(eItem.name)}</span>
      <span class="sp-meta"><span class="mm-chip cyan">${isJP?'装備中':'EQUIPPED'}</span><span class="mm-chip">${ipEsc(eItem.buff)}</span></span>
      <div class="sp-acts"><button class="sp-btn" data-action="unequipWeapon"><span>${isJP?'外す':'UNEQUIP'}</span><span>✕</span></button></div></div></div>`;
  } else {
    top=ipTile({label:isJP?'未装備':'NO WEAPON',locked:true,wide:true,wm:'sword',sub:isJP?'武器を1つ装備できます':'ONE WEAPON CAN BE EQUIPPED'});
  }
  let crystalHtml=''; if(crystalEquipped){ for(let si=0;si<(wpnEvolved('crystal')?4:3);si++) crystalHtml+=_crystalSlotHtml(si,slots,owned); }
  // — 02 FX CONTROL —
  let op=Math.round((shopData.weaponFxOpacity??1)*100), sz=Math.round((shopData.weaponFxSize??1)*100), szPos=Math.round((sz-50)/150*100);
  let fxEnabled=shopData.weaponFxEnabled||{};
  let fxPills=owned.length?`<div class="mm-note2" style="margin:6px 0 6px;">FX TOGGLE — ${isJP?'武器ごとに切替':'PER WEAPON'}</div><div class="mm-pills" style="margin:0 0 4px;">${owned.map(id=>{
      let w=WEAPON_ITEMS.find(x=>x.id===id), on=fxEnabled[id]!==false;
      return `<button class="mm-pill${on?' on':''}" data-action="toggleWpnFx:${id}">${w?ipEsc(w.name.toUpperCase()):id}</button>`;}).join('')}</div>`:'';
  let jiggle=(hasWeapon('rebellion')||shopData.equippedWeapon==='rebellion')
    ?`<div class="sp-fxrow" style="margin:8px 0 0;"><span>JIGGLE</span><span>REBELLION</span><button id="wpn-jiggle-btn" class="mm-pill${shopData.rebellionJiggle?' on':''}" style="text-align:center;">${shopData.rebellionJiggle?'ON':'OFF'}</button></div>`:'';
  let fx=ipSec('02','FX CONTROL')+`<div class="mm-panel">
      <div class="sp-fxrow"><span>OPACITY</span><input type="range" class="sp-range" id="wpn-opacity-slider" min="10" max="100" value="${op}" style="background:linear-gradient(90deg,#14a8d8 ${op}%,#c1c4c1 ${op}%)"><b id="wpn-opacity-val">${op}%</b></div>
      <div class="sp-fxrow"><span>SIZE</span><input type="range" class="sp-range" id="wpn-size-slider" min="50" max="200" value="${sz}" style="background:linear-gradient(90deg,#14a8d8 ${szPos}%,#c1c4c1 ${szPos}%)"><b id="wpn-size-val">${sz}%</b></div>
      <button id="wpn-preview-btn" class="sp-btn sp-panel-btn"><span>${isJP?'プレビュー':'PREVIEW FX'}</span><span>▶</span></button>
      ${fxPills}${jiggle}</div>`;
  // — 03.. TIER —
  let n=0, tiers=SP_TIER_ORDER.map(tier=>{
    let items=WEAPON_ITEMS.filter(i=>i.tier===tier), tc=WEAPON_TIERS[tier];
    let own=items.filter(i=>owned.includes(i.id)).length;
    return ipSec(tier,`${tc.name}`,`${own}/${items.length}`)+`<div class="mm-list two">${items.map(it=>spWeaponCard(it,spPad(++n),coins,isJP)).join('')}</div>`;
  }).join('');
  return ipSec('01',isJP?'アーセナル':'ARSENAL',`${owned.length}/${WEAPON_ITEMS.length}`)+`<div class="mm-list one">${top}</div>`+crystalHtml+fx+tiers;
}

/* ══════════ TAB: UPGRADE ══════════ */
function spUpgradeHtml(coins,isJP){
  let tiles=SP_UPGRADES.map((cfg,i)=>{
    let lvl=(shopData.upgrades&&shopData.upgrades[cfg.id])||0, maxed=lvl>=cfg.max;
    let price=maxed?0:upgradePrice(cfg.base,lvl);
    return ipTile({attr:maxed?'':`data-action="doUpgrade:${cfg.id}"`,idx:spPad(i+1),label:cfg.name,dark:maxed,wide:true,wm:cfg.wm,lv:`${lvl}/${cfg.max}`,
      sub:cfg.effect(lvl),track:Math.round(lvl/cfg.max*100),
      extra:`<span class="sp-desc">${ipEsc(cfg.desc)}</span>`+(maxed?'<span class="sp-price">★ MAX</span>':spPrice(price,coins))+spPulse(cfg.id)});
  }).join('');
  return ipSec('01',isJP?'永続アップグレード':'PERMANENT UPGRADES',`${spN(coins)}`)
    +`<div class="mm-note2">${isJP?'永続・全ボーナスと重複。レベルごとに価格が2倍。':'Permanent — stacks with all bonuses. Price doubles each level. Tap a block to buy the next level.'}</div>`
    +`<div class="mm-list two">${tiles}</div>`;
}

/* ══════════ RENDER ══════════ */
function renderShop(tab){
  if(!tab||tab==='ui') tab='effect';
  if(!SP_TABS.some(t=>t.id===tab)) tab='effect';
  let isJP=appLang==='jp', coins=shopData.coins||0;
  let still=!!document.querySelector('.sp-root');   // render ulang di dalam shop (beli, ganti tab, bahasa)
  let swap=still&&window._spTab!==tab;
  let prevY=window.scrollY||0;
  window._spTab=tab;

  let body=tab==='diamond'?spDiamondHtml(coins,isJP):tab==='weapon'?spWeaponHtml(coins,isJP):tab==='upgrade'?spUpgradeHtml(coins,isJP):spEffectHtml(coins,isJP);

  let owned=(shopData.ownedEffects||['slash']).filter(id=>EFFECT_ITEMS.some(e=>e.id===id&&!e.special)).length
    +(shopData.ownedSpecialEffects||[]).length+(shopData.ownedEmblems||[]).length+(shopData.ownedWeapons||[]).length;
  let total=EFFECT_ITEMS.length+EMBLEM_ITEMS.length+WEAPON_ITEMS.length;
  let upLv=Object.keys(shopData.upgrades||{}).reduce((s,k)=>s+(shopData.upgrades[k]||0),0);
  let tabInfo=SP_TABS.find(t=>t.id===tab);

  let rail=SP_TABS.map((t,i)=>`<div class="mm-cell"><button class="mm-tile sp-tab${t.id===tab?' dark':''}" data-action="renderShop:${t.id}" aria-label="${t.en}" aria-pressed="${t.id===tab}">`
    +`<span class="mm-idx">${spPad(i+1)}</span><span class="mm-tbar"></span><span class="mm-ti sp-ti">${ipIcon(t.icon)}</span><span class="mm-label">${isJP?t.jp:t.en}</span></button></div>`).join('');

  let from=(window._spBal==null||!still)?coins:window._spBal;
  let right=`<div class="sp-tools"><div class="mm-seg"><button onclick="openAdminPanel()" aria-label="admin">ADM</button></div>`
    +`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div></div>`;
  let balHtml=`<span id="sp-bal-n" data-from="${from}" data-to="${coins}">${spN(from)}</span>`;

  app.innerHTML=`<div class="mm-root sp-root${isJP?' mm-jp':''}${still?' ip-done':''}${swap?' sp-tabswap':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'KOTOBA / SHOP',crumbR:'INDEX',title:mmT('shop'),em:isJP?'オペレーター':'OPERATOR',glyph:isJP?'店':'S',backId:'btn-back-shop',right:right})}
    ${ipSummary([{v:balHtml,l:isJP?'コイン':'COINS'},{v:`${owned}/${total}`,l:isJP?'所持':'OWNED'},{v:fmtNum(upLv),l:isJP?'強化Lv':'UPGRADE LV'}])}
    <div class="sp-shell"><nav class="sp-rail" aria-label="shop">${rail}</nav><section class="sp-body" id="sp-body">${body}</section></div>
    ${ipFooter('PROCUREMENT // '+tabInfo.en)}
  </div></div>`;
  window._spBal=coins;

  document.getElementById('btn-back-shop').addEventListener('click',function(){ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',function(){ appLang=appLang==='jp'?'en':'jp'; saveAll(); renderShop(window._spTab); });
  ipEnter();
  spCountBalance();
  if(swap){
    document.querySelectorAll('#sp-body .mm-cell,#sp-body .mm-sec,#sp-body .mm-panel').forEach((el,i)=>el.style.setProperty('--d',Math.min(i,9)*45+'ms'));
    setTimeout(function(){ let r=document.querySelector('.sp-root'); if(r) r.classList.remove('sp-tabswap'); },900);
    let sh=document.querySelector('.sp-shell'); window.scrollTo(0,Math.min(prevY,sh?Math.max(0,sh.offsetTop-8):0));
  } else if(still){ window.scrollTo(0,prevY); }
  window._spFlashKey=null;

  if(tab==='weapon'){
    if(typeof _wireWeaponShopControls==='function') _wireWeaponShopControls();
    let szsl=document.getElementById('wpn-size-slider'), szvl=document.getElementById('wpn-size-val');
    if(szsl&&szvl) szsl.addEventListener('input',function(){
      shopData.weaponFxSize=parseInt(this.value)/100; szvl.textContent=this.value+'%';
      let pos=Math.round((parseInt(this.value)-50)/150*100);
      this.style.background='linear-gradient(90deg,#14a8d8 '+pos+'%,#c1c4c1 '+pos+'%)'; saveAll();
    });
    let jb=document.getElementById('wpn-jiggle-btn');
    if(jb) jb.addEventListener('click',function(){
      shopData.rebellionJiggle=!shopData.rebellionJiggle;
      jb.textContent=shopData.rebellionJiggle?'ON':'OFF'; jb.classList.toggle('on',!!shopData.rebellionJiggle); saveAll();
    });
  }
}

/* ══════════ AKSI BELI / PASANG ══════════ */
function buyEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id); if(!item) return;
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price;
  if(!shopData.ownedEffects) shopData.ownedEffects=["slash"];
  if(!shopData.ownedEffects.includes(id)) shopData.ownedEffects.push(id);
  shopData.activeEffect=id; saveAll();
  showShopToast(`✓ ${item.name} EQUIPPED`);
  setTimeout(()=>showSlashEffect(),200);
  renderShop("effect");
}
function equipEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id); if(!item) return;
  shopData.activeEffect=id; saveAll();
  showShopToast(`✓ ${item.name} EQUIPPED`);
  setTimeout(()=>showSlashEffect(),200);
  renderShop("effect");
}
function buySpecialEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id&&i.special); if(!item) return;
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price;
  if(!shopData.ownedSpecialEffects) shopData.ownedSpecialEffects=[];
  if(!shopData.ownedSpecialEffects.includes(id)) shopData.ownedSpecialEffects.push(id);
  if(!shopData.specialEffectsOn) shopData.specialEffectsOn={};
  shopData.specialEffectsOn[id]=true;
  shopData.activeSpecialEffect=id; shopData.specialEffectOn=true; // legacy compat
  saveAll();
  showShopToast(`◈ ${item.name} UNLOCKED`);
  renderShop("effect");
}
function toggleSpecialEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id&&i.special); if(!item) return;
  if(!(shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes(id))) return;
  if(!shopData.specialEffectsOn) shopData.specialEffectsOn={};
  shopData.specialEffectsOn[id]=!shopData.specialEffectsOn[id];
  shopData.specialEffectOn=!!shopData.specialEffectsOn["ascend"]; // sinkronkan field lama
  saveAll();
  showShopToast(`◈ ${item.name} ${shopData.specialEffectsOn[id]?'ENABLED':'DISABLED'}`);
  renderShop("effect");
}
function unlockDiamond(){
  if(shopData.diamondUnlocked){ renderShop("diamond"); return; }
  if(shopData.coins<DIAMOND_UNLOCK_PRICE){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=DIAMOND_UNLOCK_PRICE; shopData.diamondUnlocked=true; saveAll();
  showShopToast("◈ DIAMOND SECTION UNLOCKED");
  renderShop("diamond");
}
function upgradeCrown(){
  if(!isCrownSectionUnlocked()){ showShopToast("⚠ UNLOCK ALL DIAMOND EMBLEMS FIRST","#cc4444"); return; }
  let cost=crownUpgradeCost(shopData.crownLevel||0);
  if((shopData.coins||0)<cost.coin){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  if((shopData.crownKotobaBank||0)<cost.kotoba){ showShopToast("⚠ NOT ENOUGH CORRECT ANSWERS BANKED","#cc4444"); return; }
  shopData.coins-=cost.coin; shopData.crownKotobaBank-=cost.kotoba;
  shopData.crownLevel=(shopData.crownLevel||0)+1; saveAll();
  showShopToast(`◈ CROWN TITLE — LV.${shopData.crownLevel}`);
  renderShop("diamond");
}
function buyEmblem(id){
  let item=EMBLEM_ITEMS.find(i=>i.id===id); if(!item) return;
  if(!shopData.diamondUnlocked){ showShopToast("⚠ UNLOCK DIAMOND FIRST","#cc4444"); return; }
  if(shopData.ownedEmblems.includes(id)){ showShopToast("◈ ALREADY OWNED"); return; }
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price; shopData.ownedEmblems.push(id);
  shopData.activeEmblems[id]=true; // aktif otomatis saat dibeli
  saveAll();
  showShopToast(`◈ ${item.name} ACQUIRED`);
  renderShop("diamond");
}
function toggleEmblem(id){
  let item=EMBLEM_ITEMS.find(i=>i.id===id);
  if(!item||!shopData.ownedEmblems.includes(id)) return;
  if(!shopData.activeEmblems) shopData.activeEmblems={};
  shopData.activeEmblems[id]=!shopData.activeEmblems[id]; saveAll();
  showShopToast(`◈ ${item.name} ${shopData.activeEmblems[id]?'ENABLED':'DISABLED'}`);
  renderShop("diamond");
}
```

## Lampiran H — Hook animasi balik (`js/app/navigation.js`)
Tambahkan di dalam IIFE navigasi (setelah `_goBack`), lalu ganti pemanggilan `_goBack()` di `popstate` dan `_kotobaGoBack` dengan `_backAnimated()`.

```js
  window._kotobaNavInfo = function(){
    let last = _navStack[_navStack.length - 1];
    return last ? {depth:_navStack.length, name:last.name} : null;
  };
  function _backAnimated(){
    if(typeof ipBackNavigate === "function"){
      try{ if(ipBackNavigate(_goBack)) return; }catch(e){ console.warn("[Kotoba] ipBackNavigate:", e); }
    }
    _goBack();
  }
  try{ history.scrollRestoration = "manual"; }catch(e){}
  // popstate:        _inPopstate = true; _backAnimated(); _inPopstate = false;
  // _kotobaGoBack:   _inUIBack = true;   _backAnimated(); _inUIBack = false;
```


---

## Update: Header seragam (`ipHeader`)

Semua layar (kecuali menu utama & HUD game) memakai satu model header: crumb mono di atas; di bawahnya kiri = LV + rank/XP + bar miring, statistik inline (opsional); kanan = judul besar rata kanan (huruf raksasa jadi watermark 7%). Statistik dikirim lewat `ipHeader({sum:[{v,l},…]})`; tanpa `sum` baris statistik tidak dirender. `ipSummary()` tidak dipakai lagi. Wrapper = `.mm-top` (`.nost`, `.long`); `noBack:true` menyembunyikan tombol kembali (Game Over).

Revisi: baris statistik (`sum`) DIHAPUS dari header. Nama rank sekarang di bawah level (`.mm-rank-row`), font tetap 10px, 1 baris dicadangkan; nama panjang membungkus ke bawah tanpa menggeser elemen di atasnya.
