# Kotoba Trainer Pro — struktur proyek

Sebelumnya: 1 file `index.html` (±16.600 baris). Sekarang dipecah menjadi 4 CSS + 48 file JS
berdasarkan fungsinya. Isi kodenya **tidak diubah** (hanya dipindah), jadi perilaku game sama persis.

## Cara menjalankan
Buka `index.html` seperti biasa (double-click / server lokal / Capacitor). Tidak perlu build tool.

## Struktur
```
index.html            ← kerangka + daftar <script> (URUTAN PENTING)
data/csv/             ← SUMBER kosakata bawaan: n5.csv … n1.csv (edit di sini)
tools/build_vocab.py  ← CSV → js/data/vocab-bundle.js
css/style.css         ← style dasar + menu (.mm-)
css/theme-industrial.css ← komponen halaman bersama (.mm-/.ip-)
css/theme-shop.css    ← gaya shop (.sp-): rail kiri, kartu, toast
css/theme-backup.css  ← gaya halaman Backup & Restore (.bk-): tile aksi, kartu snapshot, akordeon, dialog restore, ipConfirm & dialog migrasi (.vm-)
css/theme-group.css   ← gaya Pilih Grup / Mission Select (.gs-): cari, filter, tile blok, group pick, jumlah kustom
css/theme-mode.css    ← gaya Pilih Mode / Combat Config (.md-): tab mode, tile tipe, panel stepper, baris toggle modifier, hardcore
css/theme-manage.css  ← gaya Kelola Grub & Kotoba (.mg-): kartu grub akordeon, baris kata, form tambah, kartu grub Free, cek duplikat
css/theme-step.css    ← gaya Pilih Step / Intel Briefing (.bf-): tab pills, alat daftar, grup custom (toggle, quick create, builder), riwayat final test
css/theme-summary.css ← gaya Summary / Mission Report (.sm-): kartu nilai + gauge akurasi, catatan EVENTS, Secret Answer, tombol aksi
css/theme-game.css    ← gaya Layar Game / Row / Sort / Game Over / dialog keluar (.gm-): bilah atas, kartu soal, pilihan A–D, input tulis, kotak baris, ubin sort
css/theme-tutorial.css ← gaya halaman Tutorial (.tt-): kartu topik akordeon, tombol pembuka (.tt-open)
css/theme-tutorial-run.css ← gaya tutorial interaktif (.ttr-): layar gelap, lingkaran sorot, kartu popup
js/
  core/               ← fondasi: audio, core-score, word-model (data kata v2), state, vocab-builtin (kosakata bawaan) & localStorage, teks bahasa (T/t), simpan/backup, XP & level
  data/               ← data besar: vocab-bundle.js (HASIL build, jangan diedit)
  assets/shop/        ← ilustrasi item Shop: weapon/<id>.webp (17) & effect/<id>.webp (10), garis hitam transparan (lihat §10 panduan UI)
  systems/            ← logika game: item/achievement/misi, senjata, ekonomi, marks (★), word-info (info kata),
                        SRS & kosakata, daily review, final test
  shop/               ← layar toko (shop.js): rail tab kiri + 4 tab (effect, diamond, weapon, upgrade). Skin/tema UI sudah dihapus
  screens/            ← layar/menu: menu utama, cara main, progress hub, profil, pilih grup/mode/step,
                        ringkasan, statistik, daftar kotoba (kotoba-list), kelola grup (manage-grub / manage-free), share/backup, riwayat
  game/               ← inti permainan: mulai/next/cek jawaban, alur jawaban, opsi pilihan, layar game,
                        row mode, sort mode
  effects/            ← efek visual: efek jawaban & animasi senjata, crit/lucky/glitch, ascend & _fx_*
  app/                ← navigasi/tombol back, gamepad, boot (jalan paling akhir)
```

## Mau memperbaiki sesuatu? Cari di sini
| Mau ubah…                         | Buka file                                   |
|-----------------------------------|---------------------------------------------|
| Teks / terjemahan UI              | `js/core/i18n.js`                           |
| Simpan data, backup, enkripsi     | `js/core/storage.js`                        |
| Halaman Backup & Restore (UI)     | `js/screens/share-backup.js` + `css/theme-backup.css` |
| Rumus XP, level, streak           | `js/core/progression.js`                    |
| Daftar item, achievement, misi    | `js/systems/items-achievements-missions.js` |
| Tampilan daftar kata LIST / TILES | `kotobaView` + `_klListHtml` di `js/screens/kotoba-list.js`, gaya `.kl-tiles` di `css/theme-vocab.css` |
| Popup kata (TILES), toggle per 100 + filter KK/KS di VIEW ALL KOTOBA | `_klPopup`, `_klChunksHtml`, `_klFiltered` di `js/screens/kotoba-list.js`; gaya `.kl-ck` / `.kl-pop` di `css/theme-vocab.css` |
| Tombol VIEW ALL KOTOBA di Group Select (daftar kosakata satu grup) | `js/screens/group-select.js` (`btn-gs-vocab`) + mode `_klLock` di `js/screens/kotoba-list.js` |
| Layar toko (UI + aksi beli/pasang)| `js/shop/shop.js` + `css/theme-shop.css`    |
| Senjata & upgrade                 | `js/systems/weapons.js`                     |
| Harga, upgrade, coin softcap      | `js/systems/economy.js`                     |
| Pilih Mode (tab, tile tipe, modifier, hardcore) | `js/screens/mode-select.js` (`MD_MODS` = daftar modifier) + `css/theme-mode.css` |
| Tampilan blok (tiles/list), filter, indikator jenis | `js/screens/mission-blocks.js` + `renderGroup` di `js/screens/group-select.js` + `css/theme-group.css` |
| SRS, leech, confidence            | `js/systems/words-srs.js`                   |
| Info kata di game (chip, penjelasan, panel mirip) | `js/systems/word-info.js`       |
| Field kata, label jenis (kk/kb/…), migrasi data   | `js/core/word-model.js`         |
| Kosakata bawaan: bangun profil, simpan progres    | `js/core/vocab-builtin.js`      |
| Migrasi save lama → bawaan (dialog pilihan)       | `js/systems/vocab-migration.js` |
| Tambah/ubah tabel N5–N1                           | `data/csv/` + `tools/build_vocab.py` |
| Format & parser CSV impor         | `js/systems/words-srs.js` (`parseKotobaLines`) |
| Menu utama (isi & logika / potongan tampilan / gaya) | `js/screens/menu.js` / `js/screens/menu-parts.js` / bagian `.mm-` di `css/style.css` |
| Tutorial: daftar topik & tombol pembuka (Settings, Daily) | `js/screens/tutorial.js` (`TT_TOPICS` = katalog topik, `TT_START` = pemicu tutorial per topik) + `css/theme-tutorial.css` |
| Tutorial interaktif: engine (overlay, sorotan, popup) / isi langkah per topik | `js/tutorial/tutorial-engine.js` / `js/tutorial/tutorial-data.js` (`TT_FLOWS`) + `css/theme-tutorial-run.css` |
| Pilih Step / Intel Briefing (tab list, level, custom, final) | `js/screens/step-select.js` + `buildFinalTab` di `js/systems/final-test.js` + `css/theme-step.css` |
| Layar hasil sesi (Mission Report: nilai, hadiah, Secret Answer) | `js/screens/summary.js` (`renderSummary` = logika sekali jalan, `_smRender` = tampilan) + `css/theme-summary.css`; catatan senjata: `_weaponSummaryHtml` di `js/systems/weapons.js` |
| Layar game (soal, pilihan, tulis), Row Mode, Sort Mode, Game Over | `js/game/game-screen.js` (bagian bersama `_gm*`) / `row-mode.js` / `sort-mode.js` / `showGameOver` di `game-core.js` + `css/theme-game.css` |
| Pencocokan jawaban mode ketik (arti ganda, varian, typo) | `js/game/answer-match.js` (`matchTypedAnswer`, `AM_TYPO_TOLERANCE`) |
| Proses jawaban benar/salah (`processAnswer` + `_pa*`) | `js/game/answer-flow.js`        |
| Antrean Due, pengecoh sekode, kata salah, target harian, bedakan-mirip, kata terlemah | `js/systems/study-plus.js` + `css/theme-study.css` (tombol memakai `data-sp-act`; panel menu = `spMenuHtml`, kartu Statistik = `spWeakCardHtml`, Summary = `spWrongHtml`) |
| Generator pilihan ganda           | `js/game/options-srs.js`                    |
| Efek crit / lucky / glitch        | `js/effects/crit-lucky-glitch.js`           |
| Tombol back / navigasi            | `js/app/navigation.js`                      |

## Model data kata (v2) & format CSV
Satu kata menyimpan semua informasinya:

| Field   | Isi                                              | Contoh        |
|---------|--------------------------------------------------|---------------|
| `kanji` `hira` `arti` | field dasar                        | 学習する / がくしゅうする / belajar |
| `expl`  | penjelasan (pengganti sistem note, sudah dihapus)| lebih formal/akademis daripada 勉強 |
| `lvl`   | grub kanji / level (label, huruf kecil)          | `n3`          |
| `pos`   | jenis kosakata (array kode)                      | `["kk"]`, `["kb","kket"]` |
| `sim`   | kode kotoba mirip (huruf besar)                  | `SP024`       |

CSV: `kanji,furigana,arti,penjelasan,grub_kanji,jenis,kode_mirip`. Kolom dibaca **berdasarkan nama header**
(bukan posisi), jadi urutan boleh berubah dan isi yang mengandung `;` aman. Tanpa header, 4+ kolom dibaca
berurutan seperti di atas. Format lama 3 kolom (`kanji,hira,arti`) tetap bisa diimpor. Kanji+bacaan yang sama
dalam satu impor digabung (jenis digabung, arti berbeda digabung dengan `; `).

Jenis: `kk` Kata Kerja, `kb` Kata Benda, `ks` Kata Sifat, `ung` Ungkapan (dari spesifikasi) dan
`kket` Kata Keterangan, `ksb` Kata Sambung, `hit` Hitungan (ada di CSV N3; label ini perkiraan — ubah di
`WORD_POS_TYPES`, `core/word-model.js`). Kode tak dikenal tetap tampil apa adanya.

Di game: chip grub kanji + jenis, tombol "TAMPILKAN PENJELASAN" (tersembunyi sampai ditekan), dan tombol
"≈ MIRIP" bila kata punya kode — membuka kotak-kotak yang bisa digeser berisi kata dengan kode sama
(kartu soal yang sedang dimainkan diburamkan, ketuk untuk membuka). Data lama: `note` otomatis dipindah ke
`expl` saat app dibuka / backup dipulihkan (`migrateWordModel`).

## Kosakata bawaan (N5–N1) & Custom Grub
- Isi kata bawaan adalah bagian **app** (read-only), diambil dari `js/data/vocab-bundle.js`. Tiap level muncul sebagai
  profil `N5`…`N1` (`builtin:true`), jadi semua mode permainan yang ada tetap jalan. Edit/hapus/tambah kata di profil
  bawaan dikunci; ★ mark dan progres belajar tetap bisa.
- **Custom Grub** = profil biasa buatan sendiri (impor CSV/teks, grup bebas, tambah/edit/hapus seperti sebelumnya).
  Nama `N1`–`N5` dicadangkan untuk bawaan.
- **Save** hanya berisi progres per kata (`wordProgress`, kunci `kanji|furigana`) + data tingkat-profil (`builtinMeta`),
  bukan seluruh daftar kata → jauh lebih kecil, dan perbaikan data di update app tidak merusak progres. Format backup v12.
- Kata yang sama di dua level hanya dipakai di level paling mudah (progres tunggal).

### Menambah / memperbarui tabel level
1. Taruh CSV di `data/csv/` — nama harus mengandung level: `n5.csv`, `n4.csv`, `n2.csv`, `n1.csv` (format kolom sama seperti N3).
2. Jalankan `python tools/build_vocab.py` (tambah `--check` untuk hanya memeriksa). Skrip melaporkan baris duplikat,
   kode jenis tak dikenal, dst., lalu menulis ulang `js/data/vocab-bundle.js`.
3. Muat ulang app. Tidak ada langkah impor.
Catatan: progres terikat ke `kanji|furigana`. Mengubah furigana sebuah kata di CSV = progres kata itu terputus
(tetap tersimpan di save, tapi tidak terpasang ke kata barunya). Mengubah arti/penjelasan/jenis/kode aman.

### Migrasi save lama (sekali, saat app dibuka pertama kali setelah update)
Dialog menawarkan:
- **Bawa progres (disarankan)** — progres kata yang cocok dengan kosakata bawaan (kanji+furigana; cadangan: kanji saja
  bila unik) dipindah. Profil yang ≥50% katanya cocok dilebur (kata yang tidak cocok → profil `Custom Grub`);
  profil yang isinya kebanyakan kata sendiri dipertahankan utuh. Struktur grub lama (potongan 25, judul, custom group
  lama, playedGroups) dibuang. Level, XP, uang, item, achievement, pengaturan tidak disentuh.
- **Mulai bersih** — semua profil dan progres kata lama dihapus; hanya level/xp/uang/item dst. yang tinggal.
- **Unduh backup dulu** — file JSON data lama. Salinan juga disimpan otomatis di `localStorage["savedata_pre_v3"]`.
Backup lama (< v12) yang dipulihkan memicu dialog yang sama. Flag selesai: `localStorage["vocabV3"]`.
XP per-profil (angka LV di kartu profil) ikut dipindah hanya bila nama profil lama sama dengan level (mis. "N3").

## Mission Select (layar pilih grup)
- **Tampilan**: `TILES` (grid otomatis menyesuaikan lebar layar — HP kecil 2 kolom, HP besar/tablet 3 atau lebih;
  `minmax(150px,1fr)` di `.gs-tl`, `css/theme-group.css`) atau `LIST` (satu baris ringkas per blok: judul · bar · % · chip jenis; tanpa
  marquee kanji). Pilihan disimpan (`missionView`, ikut backup).
- **Filter** (di bawah kolom pencarian): chip per jenis kata (KK, KB, KS, KKET, KSB, UNG, HIT — hanya yang ada di
  profil, dengan jumlahnya; boleh pilih lebih dari satu = OR) dan chip `≈ MIRIP` (hanya kata ber-kode mirip).
  Jenis + MIRIP digabung = AND. `✕` menghapus filter.
  Filter bekerja di tingkat **kata**: blok dibentuk ulang hanya dari kata yang lolos (mis. filter KK → 628 kata → 26 blok
  berisi kata kerja saja), dan klik blok memulai sesi custom hanya dengan kata itu. Berlaku juga untuk ALL, CUSTOM
  (MAX = jumlah hasil filter), GROUP, dan mode free (grup asli: yang tampil hanya grup yang punya kata cocok, "x/y").
  Filter hanya bertahan selama app terbuka dan di-reset saat ganti profil.
- **Indikator jenis kata** di tiap blok: chip berwarna per jenis dengan jumlahnya (mis. `KK 12 · KB 9 · UNG 2`) dan
  `≈ n` untuk jumlah kata ber-kode mirip. Tiles menampilkan sampai 6 chip, list sampai 4 (+n).
- Blok hasil filter tidak menandai "played" dan tidak punya Final Test (karena bukan rentang tetap).

## Fitur yang sudah dihapus
Language/Global mode, mode Quiz, Sentence Test, dan fitur contoh kalimat (reveal example + pengaturannya) beserta
importer/editornya. Data lama `quiz`/`example`/`note` di save dibuang otomatis saat app dibuka (`migrateWordModel`).

## Menu utama (desain "industrial instrument panel")
Layar depan didesain ulang: dasar gaya = referensi 1 (ring level, bar XP miring hitam, tile bersudut dengan ikon
watermark, tile Shop hitam, tile Achievement + badge Daily Mission, tombol Exit merah), diperkaya elemen referensi 2
(breadcrumb "KOTOBA / FIELD DOSSIER", kartu statistik tenggelam, Bonus Overview 2×2, penomoran tile, footer panel),
plus tambahan sendiri (ring beranimasi, bar XP bertick, progres misi harian per segmen, tile Adventure terkunci,
deret TOOLS untuk menu lama, grid responsif 320px–tablet, safe-area, `prefers-reduced-motion`).
- **Isi menu tidak diubah**: Normal (= Deploy/Start Game), Statistic (= Combat Records), Shop, Missions & Achievements,
  Settings & How to Play, Benkyou Analyst, Vocab Database, Session History, Backup & Restore, Exit (hanya di app native),
  mode SIMPLE/ADVANCED, toggle bahasa, panel bonus yang bisa dilipat, emblem & senjata. Di mode SIMPLE tile/menu yang dulu
  disembunyikan tetap disembunyikan (Shop, Achievement, Session History, panel bonus) dan nomor tile menyesuaikan.
- **Adventure** hanya tile terkunci ("COMING SOON", toast saat diketuk) sebagai tempat mode yang akan datang. Hapus/aktifkan
  di `renderMenu()` (variabel `advTile`, id `btn-mm-adventure`).
- Label tile ada dua bahasa di `MM_STR` (`menu-parts.js`); warna & ukuran ada di variabel `--mm-*` pada `.mm-root`.
- Layar menu memakai palet terang sendiri (variabel tema ditimpa hanya di dalam `.mm-root`); layar lain masih memakai
  tema gelap yang sekarang sampai tahap UI/UX berikutnya.

## Aturan penting
1. **Semua file JS memakai scope global** (script biasa, bukan ES module), seperti aslinya. Fungsi di satu file
   bisa dipanggil dari file lain, termasuk `onclick="..."` di HTML. Ini sengaja agar tetap jalan lewat
   `file://` dan Capacitor tanpa bundler.
2. **Urutan `<script>` di `index.html` jangan diubah.** `state.js` harus sebelum yang memakainya, dan
   `app/boot.js` harus paling akhir.
3. File baru: buat di folder yang sesuai, lalu tambahkan satu baris `<script src="...">` di `index.html`
   sebelum `boot.js`.
4. **Kode yang jalan saat load (di luar fungsi) hanya boleh memanggil fungsi dari file yang dimuat SEBELUMNYA.**
   Di file tunggal semua `function` otomatis ter-hoist ke atas; setelah dipecah tidak lagi. Inilah penyebab layar
   kosong (hanya background) yang sempat terjadi: `state.js` memanggil `isMasteredKotoba` yang waktu itu masih
   ada di file belakangan. Sekarang fungsi itu ada di `core/core-score.js`, dimuat sebelum `state.js`.
5. Hindari nama `const`/`let` global yang sama di dua file (akan error "already declared").

## Catatan UI
Pilih Grup sudah dikonversi: blok dirender per 24 (tombol SHOW MORE), jadi level ±2.000 kata tidak lagi memuat ±87 blok sekaligus.
Konfirmasi (reset data, mulai bersih) memakai `ipConfirm()` (`ip-parts.js`), bukan `confirm()`. Pilih Mode (Combat Config) sudah dikonversi (`mode-select.js` + `css/theme-mode.css`, §16 panduan UI). Kelola Grub & Kotoba (klasik + Free) sudah dikonversi (`manage-grub.js` + `manage-free.js` + `theme-manage.css`, cangkang `_mgShell`, §18 panduan UI). Pilih Step / Intel Briefing sudah dikonversi (`step-select.js` dipecah jadi fungsi tingkat-atas `_bf*`, state di `window._bf`, §17 panduan UI). Summary / Mission Report sudah dikonversi (`summary.js` dipecah jadi `renderSummary` + `_smRender`, `theme-summary.css`, §19 panduan UI). Layar Game + Row Mode + Sort Mode + Game Over + dialog keluar sudah dikonversi (`game-screen.js` dengan helper `_gm*`, `row-mode.js`, `sort-mode.js`, `theme-game.css`, §20 panduan UI). Semua halaman di checklist §11 kini sudah dikonversi.

## Yang masih besar (sengaja belum dipecah)
Satu fungsi raksasa tidak bisa dipecah per file tanpa refaktor karena memakai variabel lokal bersama:
- `_wpnTouchFx` (±650 baris, `effects/answer-fx.js`), `renderStats` (±540 baris, `screens/stats.js`),
  `processAnswer` (±370 baris, `game/answer-flow.js`).
Langkah aman: ubah variabel bersama menjadi parameter/objek state, baru pindahkan fungsi bersarangnya.

## Kalau game dipasang di web
Upload **seluruh folder** (`index.html` + `css/` + `js/`), bukan `index.html` saja. Setelah update, tekan
Ctrl+F5 (hard refresh) agar browser tidak memakai versi lama dari cache.

---

## Nama, istilah UI & loading (update 13)

- Judul aplikasi: **ANKI ATTACK** (menu, crumb `ANKI ATTACK / …`, footer, `<title>`). Awalan angka level di pojok crumb: `AA–xx`.
- Istilah bertema Arknights sudah diganti ke istilah biasa — hanya **teks tampilan** (nama fungsi/variabel/id/key save TIDAK diubah, mis. `renderMission…`, `_newOperatorStep`, `btn-new-operator`, `_ENC_KEY`):

| Dulu | Sekarang |
|---|---|
| Operator / オペレーター | Profile / プロフィール |
| Mission Select · Mission Report · Mission Complete · Mission Abort | Group Select · Session Result · Session Complete · Quit Session |
| Intel Briefing / Briefing | Word List / 単語リスト |
| Field Op · Sort Op · Row Op | Quiz · Sort · Row |
| Operator Data · Operator Down | Question · Out of Lives |
| Deploy / Full Deploy / Deployment Size | Play / Play All / Question Count |
| Combat Config · Combat Records | Game Settings · Game Records |
| Field Dossier · Return to Base | Profile · Back to Menu |
| Field/Elite Operator · Recruit · Cadet | Advanced/Expert Player · Beginner · Learner |
| Elite Promotion · Field Promotion · Supreme Class | Expert Rank · Advanced Rank · Master Rank |
| Rhodes Island… Protocol | ANKI ATTACK // Training Active · Version 3.7 |

  Istilah baru yang dipakai di UI sebaiknya mengikuti tabel ini. "Missions" (misi harian) dan "Ascend" sengaja dipertahankan (istilah umum).
- **Loading optimalisasi**: `#ak-boot` di `index.html` (CSS + JS inline, muncul sebelum script lain dimuat). `js/app/boot.js` memanggil `window.AkBoot.set(persen,label,log)` di tiap tahap (baca save → migrasi data → bangun indeks kosakata → render menu) lalu `AkBoot.done()` (minimal ±1,9 dtk agar animasi terlihat; sapuan keluar ke kiri → menu masuk dengan sapuan). `prefers-reduced-motion` memperpendek loading. Judul di-scramble seperti animasi ganti bahasa.


---

## Update 26 — perbaikan #1: pencocokan jawaban mode ketik
`checkTyping` (dipakai juga Row Mode) tidak lagi memakai perbandingan persis. Modul baru `js/game/answer-match.js`:
- **Arti ganda** (`Anda; kamu`, `Bapak/Ibu/Saudara`): satu arti saja sudah benar; boleh beberapa dipisah `; , /`. Isi kurung dan `...`/`〜` boleh dilewati.
- **Varian Jepang** (`あく / すく`, `きす・きする`): salah satu varian benar; `、。` dan spasi diabaikan; jawaban hiragana murni juga menerima katakana.
- **Typo kecil pada arti**: 1 huruf (kata ≥6 huruf) atau 2 huruf (≥11 huruf) → benar, ejaan yang benar ditampilkan. Tidak berlaku untuk jawaban Jepang. Matikan lewat `AM_TYPO_TOLERANCE=false`.
- Catatan di samping ✓ CORRECT: `FULL: …` (masih ada arti lain) atau `SPELLING: …` (typo).
Daftar perbaikan lengkap dan statusnya: `IMPROVEMENTS.md`.

## Update 27 — perbaikan #2, #3, #4, #8–#13 (lihat `IMPROVEMENTS.md`)
- `js/game/answer-match.js`: + romaji→kana live (hanya bila jawaban hiragana murni; IME tetap jalan), `_amOnWrong` (penjelasan terbuka saat salah), `_amWrongExtra` (jeda +1,8 dtk bila ada penjelasan; tidak di hardcore/Secret Answer).
- Mode ketik: tombol "DON'T KNOW" (hasil `◆ SKIPPED`, dihitung salah).
- `js/game/feel.js` (baru, dimuat setelah answer-match): `kotobaHaptic()` dan shortcut 1–9 / A–F untuk pilihan ganda.
- Layar soal memakai class `gm-live` (crumb/footer/ticker disembunyikan; hapus argumen `'gm-live'` di `renderGame` untuk mengembalikan). Badge Laser Super Question kini chip `LASER SUPER +100` di kartu soal.
- CSS: font 7–9px → 10px (game 9–10px → 11px); token teks `--mm-dim`, cyan teks, `--mm-amber` digelapkan agar kontras ≥ ±4,3–6; ikon ✓/✗ di opsi.
- Loading: animasi penuh (1,9 dtk) hanya saat pertama kali / setelah `BOOT_VER` berubah; selanjutnya ±0,7 dtk.
