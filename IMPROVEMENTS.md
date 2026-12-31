# Daftar perbaikan (hasil audit update 25 · dikerjakan sampai update 28)

Status: [x] selesai · [ ] belum. Dikerjakan satu per satu.

## Gameplay & belajar
- [x] 1. Pencocokan jawaban mode ketik: arti ganda, varian Jepang, katakana↔hiragana, typo kecil (`js/game/answer-match.js`)
- [x] 2. Input romaji → kana otomatis di mode ketik hiragana
- [x] 3. Feedback saat salah: penjelasan kata otomatis terbuka + jeda +1,8 dtk (tombol apa saja = lanjut) + tombol ≈ MIRIP disorot
- [x] 4. Tombol "Tidak tahu" di mode ketik (seperti mode pilihan)
- [x] 5. Antrean "Due hari ini" (`spDueWords`, `js/systems/study-plus.js`): kata yang pernah dimainkan dan `nextReview` ≤ sekarang, paling telat dulu, maks 30; tombol di menu + di Statistik
- [x] 6. Pengecoh pilihan ganda dari kata sekode (`w.sim`): `getOptions` dibungkus di study-plus.js; biasa = sisakan 1 pengecoh acak, mode bedakan-mirip = semua dari sekode
- [x] 7. Akhir sesi: daftar kata salah (dari `sessionAnswerLog`) + tombol "ULANGI HANYA YANG SALAH" di Summary

## UI / aksesibilitas
- [x] 8. Font minimum 10px di semua halaman, 11px di layar game; `--mm-dim` #686d6b→#4d5250
- [x] 9. Teks cyan #0f86ad→#095f7d, amber #c76a00→#8f4a00; opsi benar/salah diberi ikon ✓/✗
- [x] 10. Layar soal: crumb/footer/ticker disembunyikan (class `gm-live`) — pengelompokan chip status belum
- [x] 11. Badge Laser Super Question → chip di kartu soal (bukan overlay fixed)

## Teknis & rasa game
- [x] 12a. Loading 1,9 dtk hanya buka pertama/setelah update (±0,7 dtk berikutnya, `BOOT_VER` di index.html)
- [x] 12b. Font Google → lokal (woff2): `fonts/` + `css/fonts.css` (subset latin; huruf Jepang pakai font sistem)
- [x] 13. Haptic benar/salah (`js/game/feel.js`, `KOTOBA_HAPTIC`) + shortcut keyboard 1–9 / A–F di pilihan ganda (haptic crit belum)
- [x] 14. Pecah fungsi raksasa: `processAnswer` 365→151 baris (8 fungsi `_pa*` di answer-flow.js), `_stRender` dipecah (`_stBuffsTab`, `_stBindEvents`); `_wpnTouchFx` sudah < 100 baris. Tab Overview/Charts di `_stRender` masih satu fungsi (banyak variabel lokal bersama)

## Fitur baru
- [x] 15. Target harian (10/20/30/50/100 kata) + cincin di menu + baris di Summary; pengingat = toast/Notification saat app dibuka setelah 17:00 bila target belum tercapai (pengingat saat app tertutup butuh plugin Capacitor LocalNotifications — belum)
- [x] 16. Mode "bedakan yang mirip": tombol TELL APART di menu → pool kata bersekode (yang pernah salah diutamakan, maks 30) → Pilih Mode; pengecoh hanya dari sekode (paling terasa di mode pilihan ganda)
- [x] 17. Statistik yang bisa ditindaklanjuti: kartu "ACT ON IT" di Statistik › Overview (jumlah due + tombol, 10 kata terlemah + tombol latih)

## Update 29 — Achievement & hadiah dirombak
- [x] 18. Semua achievement diganti (`js/systems/items-achievements-missions.js`): 12 resetable + 57 fixed = 69 achievement. Tidak ada lagi "jawab N kali benar" kecil; syarat terkecil ≈ 10+ jam.
- [x] 19. Lantai waktu main: tiap achievement baru terbuka bila `totalPlayMs` ≥ `minHours` (default `ACH_MIN_HOURS`=10 jam; skill-based sampai 100 jam). Bar progres menampilkan ⏱ bila syarat sudah penuh tapi jam belum cukup.
- [x] 20. Achievement baru: penguasaan level JLPT 80% & 100% (N5–N1, + capstone semua level), Final Test (grub lulus / ★★★), total jam main (50 → 3.000 jam), hari aktif berturut-turut (≥150 benar/hari), jam main sehari/seminggu/sebulan, combo 60–500, sesi sempurna, kemenangan Hardcore, Word Sort, sesi marathon, level 150/200, Crown, Upgrade.
- [x] 21. Hadiah = XP **dan koin** (≈ XP 1.000/jam, koin 25–40/jam kerja). Toast & Progress Hub menampilkan keduanya.
- [x] 22. Statistik baru di `globalStats`: `qualSessions`, `perfectSessions`, `hardcoreWins`, `sortWins`, `bestCombo`, `bestSessionCorrect`, `activeStreak`, `bestActiveStreak`, `lastActiveDay`.
- [x] 23. Migrasi save (`achVer` = 2, di `core/state.js`): status achievement lama dibuang kecuali 4 koleksi shop; XP/koin yang sudah diterima tetap. Yang sudah memenuhi syarat baru terbuka otomatis (dan menerima hadiah barunya).
- [x] 24. Menu utama: kotak PLAYTIME (total waktu main). Layar game: tombol COPY di kartu soal menyalin teks soal (`_gmCopyText`, game-screen.js).

## Update 31
- [x] 25. Group Select (mis. grup N4): tombol **VIEW ALL KOTOBA** (全単語を見る) di bawah ringkasan → membuka daftar seluruh kosakata grup itu (halaman Vocab Database terkunci ke satu profil: tanpa pilihan profil lain, cari, filter tingkat, urut, tombol back kembali ke Group Select). `js/screens/group-select.js` (`btn-gs-vocab`, flag `_klFromGroup`) + `js/screens/kotoba-list.js` (`_klLock`)
- [x] 26. Setelan Android (Capacitor): lihat `ANDROID.md` — font lokal, splash polos, ikon, portrait, release minify
- [x] 27. Daftar kata (Vocab Database & VIEW ALL KOTOBA): pilihan tampilan **LIST / TILES** (`kotobaView`, disimpan di localStorage). Tiles = kotak kanji + bacaan + arti + garis tingkat; ketuk kotak → melebar penuh menampilkan detail & tombol edit seperti di LIST. `js/screens/kotoba-list.js` + bagian akhir `css/theme-vocab.css`
- [x] 28. TILES: ketuk kotak → **popup** (kanji besar, bacaan, arti, statistik, chip jenis, penjelasan, tombol edit, ◄ PREV / NEXT ► dalam daftar yang terfilter). Mode LIST tetap membuka detail di baris. `_klPopup()` di `js/screens/kotoba-list.js`
- [x] 29. Khusus VIEW ALL KOTOBA (Group Select): daftar dipecah **per 100 kosakata** — tiap bagian toggle (1–100, 101–200, …) berisi jumlah, % mastered, dan bar tingkat; isi baru dibuat saat dibuka. Ditambah **filter jenis kata** KK/KB/KS/KKET/KSB/UNG/HIT (boleh lebih dari satu), ≈ (kode mirip), dan tombol ? (penjelasan jenis). Vocab Database dari menu tidak berubah. `_klChunksHtml()`, `_klFiltered()` (`_klPos`, `_klSim`), gaya `.kl-ck` di `css/theme-vocab.css`

## Update 32 — Perbaikan minor UI & efek
- [x] Tombol header alat: MIRIP → ikon `≈` + jumlah, EXPLANATION → `?` (teks tidak lagi terpotong; kode mirip & nama ada di tooltip/aria-label). `word-info.js`, `theme-game.css`
- [x] ASCEND dibuat tenang: tanpa glitch/skew/hue-rotate pada layar, tanpa kilat & percikan; hanya semburat ungu tipis di tepi, garis waktu 2px, badge kecil 1,6 dtk. Chip "ASCEND +30%" tidak berkedip. `ascend-and-fx.js`
- [x] Rebellion (peringkat D–SSS): lencana kecil gelap di pojok kanan-bawah kartu soal (tidak menutup soal), warna senada tema industrial, tanpa ikon pedang. Gaya `.reb-rank` di `theme-game.css`; ukuran/warna/durasi per peringkat di `showStylishRank` (`answer-flow.js`)
- [x] SUPER CRIT: tanpa kilat layar penuh, 1 cincin tipis, teks kecil di bagian atas, selesai 0,9 dtk. `crit-lucky-glitch.js`

## Update 33 — Anti-stutter & Ascend border
- [x] Penyebab utama lemot: tiap jawaban memicu (a) `checkAchievements` yang me-loop SEMUA kata di semua profil + membangun ulang daftar achievement, dan (b) `saveAll` yang menulis ±36 key localStorage (JSON besar) 200 ms setelah jawaban, tepat saat soal berganti. Sekarang: konteks achievement di-cache 20 dtk saat bermain (`checkAchievements(flags,{live:true})`; menu & ringkasan tetap menghitung segar), daftar achievement di-cache, simpan ditunda 1,5 dtk + dijalankan saat idle, hanya key yang berubah yang ditulis (`_lsSet`), flush paksa saat app disembunyikan/ditutup/sesi selesai, salinan file Android ditunda 6 dtk.
- [x] Fit teks soal/opsi memakai pencarian biner (`_gmShrink`) → jauh lebih sedikit reflow paksa saat soal dirender.
- [x] Loop gamepad (rAF 60×/dtk) hanya jalan bila ada gamepad terhubung.
- [x] Animasi shine XP/progres pindah dari `left` (layout) ke `transform`; api streak tidak lagi menganimasikan text-shadow terus-menerus.
- [x] ASCEND: border ungu tipis (1,5 px) mengelilingi kotak soal, statis; overlay layar penuh, kilatan, dan pulsa dihapus; garis waktu pakai `transform`.

## Update 34 — Respons sentuhan
- [x] Tombol jawaban pilihan ganda dipicu saat jari menyentuh (`pointerdown`), bukan saat dilepas (`click`); keyboard tetap lewat `click` (`game-screen.js`).
- [x] Ekor `processAnswer` (SRS, level, simpan, achievement, jadwal soal berikut) dijalankan setelah frame pertama tergambar, jadi efek & warna jawaban muncul tanpa menunggu pembukuan (`answer-flow.js`, `_paFinish`).
- [x] AudioContext disiapkan pada sentuhan pertama (`_SFX.warm`); `touch-action:manipulation` + tap-highlight dimatikan.

## Update 35 — Performa untuk APK
- [x] Build `npm run sync` kini membundel + meminify: 57 file JS → 1 file (`js/app.min.js`, 1,87 MB → ±1,17 MB) dan 22 file CSS → 1 file (`css/app.min.css`, 274 → ±238 KB). Urutan = urutan index.html; nama global tidak diubah. Butuh `npm install` (devDependency `esbuild`); tanpa esbuild, build jatuh kembali ke menyalin file asli. `scripts/build-www.js`
- [x] Loading buka-ulang dipersingkat (min 700 → 400 ms; jeda antar-tahap 120–220 → 60–90 ms). Animasi penuh saat buka pertama/setelah update tetap.
- [x] Kanvas efek senjata memakai DPR maks 1,5 (sebelumnya 2).
- Diuji (jsdom): build ter-bundel boot sampai menu tanpa error, dan alur jawaban (pointerdown → kunci → ekor setelah frame → soal berikut) jalan tanpa error / tanpa pemrosesan ganda.

## Update 36 (v1.1.0 — Account Management, Google Drive Sync, EN Vocab & Mobile UI)
- [x] **Account Management (menggantikan Backup & Restore):**
  - Login Google opsional di **Web** (Google Identity Services) dan **Android APK** (`@capgo/capacitor-social-login@^8.7.13`, `MainActivity.java` implements `ModifiedMainActivityForSocialLoginPlugin`).
  - Sinkronisasi cloud langsung ke **Google Drive pribadi masing-masing pemain** (`drive.file`, tanpa biaya server developer) dengan folder & nama file jelas: `ANKI ATTACK - Save Data/` berisi `ANKI_ATTACK_SlotsIndex.json`, `ANKI_ATTACK_Slot1.ktb`, `ANKI_ATTACK_Slot2.ktb`, dan `ANKI_ATTACK_Slot3.ktb` (`js/core/drive-sync.js`).
  - Sistem **3 Save Slot** (Slot 1 otomatis terisi untuk Guest awal / migrasi save lama) dengan aksi **Save / Load / Delete**, penyimpanan ganda di `localStorage` + mirror Android (`Documents/KotobaTrainer/kotoba_saveslots.json`), serta tombol **Sync to Account** dan **Check Drive** (`js/core/save-slots.js`).
  - Pengaturan **Auto-Save Interval** (`OFF / 3M / 5M / 10M / 15M / 30M`) berbasis dirty-flag (hanya menyimpan & sync bila ada perubahan progres, ditunda saat sesi kuis aktif).
  - Kolom **Statistik Saat Ini** (Level, Coins, Mastered, Achievements, Sessions, Streak), ringkasan **Koleksi** (Weapons, Effects, Special FX, Emblems, Click SFX, Gacha Badges, Crown), dan progres ringkas per level **N5–N1** + **Custom Grub**.
  - **Import & Export Offline khusus `.ktb`** dengan pemilih target **Slot 1 / 2 / 3** dan opsi langsung muat setelah impor. Format `.json`, share Drive manual, **Diagnostics**, dan **Encoded Data Preview** dihapus.
- [x] **Save Rollback dihapus** (digantikan Account Management + 3 Save Slot + Google Drive), termasuk pembersihan key lama `kotobaRollbackSlots` saat boot.
- [x] **Terjemahan Inggris 100% Kosakata Utama N5–N1 + Setting `vocabLang` terpisah:**
  - `tools/build_vocab_en.py` + `data/vocab_en_overrides.json` menghasilkan `data/vocab_en.json` & `js/data/vocab-en.js` dengan cakupan **9.021 / 9.021 kata unik (100%)** (`8.662` JMdict + `359` override manual).
  - Setting **`04 / BAHASA KOSAKATA UTAMA`** (`INDONESIA (ID)` | `ENGLISH (EN)`) di **Settings**, independen dari bahasa antarmuka (`appLang`). Pencarian kosakata mendukung arti ID maupun EN sekaligus.
- [x] **Perbaikan Layout In-Game HP:**
  - Bug kotak **Mark `☆`** turun baris di HP diperbaiki (dikunci rapi di kanan atas `.gm-meta-top`).
  - Proporsi vertikal layar HP dikunci rapi **35% Soal / 25% Informasi & Catatan / 40% Jawaban** (`css/theme-game.css`, `js/game/game-screen.js`, `js/systems/word-info.js`).
- [x] **Format Guide Popup:** Tombol `? FORMAT GUIDE` lengkap (format singkat 3 kolom & lengkap 7 kolom, penjelasan fungsi tiap kolom, kode POS `kk/kb/ks/kket/ksb/ung/hit`, cara pakai, & salin contoh) di **Manage New Group** dan **Profile Import** (`openFormatGuideModal()`).
- [x] **Legal & Verifikasi Google/Play Store:** Menambahkan halaman dwibahasa `privacy.html` dan `terms.html` (EN/ID, kepatuhan Google API Limited Use & atribusi JMdict CC BY-SA 4.0) beserta tautan di footer menu utama & `index.html`.
- [x] **Versi:** `package.json` & `build.gradle` dinaikkan ke **v1.1.0** (`versionCode 10100`), versi in-app **V3.8**, `BOOT_VER='u36'`.

## Update 37 (v1.1.1 — Gacha Overhaul, 20 UNIQUE, 3-Slot Passives, Akashic Mirror & Compact Drive Sync)
- [x] **100-Character Gacha Overhaul (`js/shop/gacha.js`, `assets/shop/gacha/`):**
  - Seluruh koleksi karakter diganti dengan **80 RPG fantasy heroes** (`Common` → `Legendary`, 20 per tier) + **20 karakter `UNIQUE`** baru yang tersedia di semua gerbang (tanpa kode internal; tiap karakter memiliki nama, job, dan region sendiri).
  - Sistem **Unique Resonance Points**: Frontier Gate (`5 / 30 PT`), Adventurer Gate (`22 / 120 PT`), Arcane Sanctuary (`70 / 365 PT`), Sovereign Altar (`200 / 1.100 PT`); **`+2%` rate UNIQUE tiap `1.000 PT`** (mulai dari `1%`), reset ke `0` saat mendapat `UNIQUE`, dan dijamin **BARU tanpa duplikat** selama masih ada item `UNIQUE` yang belum dimiliki.
  - Harga asli gacha dipertahankan (`1.250 / 5.000 / 15.000 / 42.500`).
- [x] **3-Slot Gacha Passive Skill System:**
  - 18 arketipe skill pasif tersebar di seluruh 100 karakter (`Slot 1` gratis, `Slot 2` `15.000`, `Slot 3` `45.000`), terintegrasi di `game-core.js`, `game-screen.js`, `answer-flow.js`, dan `summary.js`.
- [x] **Unique Weapon Baru — Akashic Mirror (`gc_wpn_u1`, Tier `U`):**
  - Senjata ke-26 di pool `UNIQUE` dengan 4 segel elemen Kotodama, resonansi Trinity/Monolith, parry Karma Reversal Aegis, amplifikasi semua pasif gacha aktif `+25%` (`+40%` saat Evolve), dan efek visual Yata-mirror kustom.
- [x] **Animasi Character Summon Baru (`css/theme-gacha.css`, `js/core/audio.js`):**
  - Stage kompak ~1:1 di tengah layar dengan backdrop frosted-blur transparan, pedestal karakter tanpa kotak gelap, SFX WebAudio bertingkat per tier, serta action dock kaca non-shifting (`✦ SUMMON` → `SKIP` → `×1` / `×5` / `DONE`).
- [x] **Sinkronisasi Drive & Mobile Polish (sejak v1.1.0):**
  - Silent re-auth Google Drive, sync modular v2 dengan 3-way auto-merge & dialog konflik, kompresi UTF-8 `KTB2` + gzip `KTBZ` (ukuran save `~570 KB` → `< 10 KB`), perbaikan layout kuis HP `30/20/50` bold JP, dan script build APK satu perintah `npm run apk:debug` (auto-detect JDK 21).
- [x] **Versi:** `package.json` & `build.gradle` dinaikkan ke **v1.1.1** (`versionCode 10101`), versi in-app **V3.9**, `BOOT_VER='u37'`.

## Update 38 (v1.1.2 — 90 FPS Engine, Main Kotoba Editing, Group Select Hold Popup & Gacha Roster Showcase)
- [x] **90 FPS & Instant Menu Transitions (`MainActivity.java`, `audio.js`, `navigation.js`, `ip-parts.js`, `kotoba-list.js`, `shop.js`, `weapon-fx.js`, `stats.js`, `theme-gacha.css`):**
  - Native Android **90Hz display refresh mode** (`enableHighRefreshRate()` di `onCreate` & `onResume`, hapus `setSustainedPerformanceMode`).
  - Menghilangkan freeze ~250–1000ms saat menekan tombol menu lewat deferred cold `AudioContext` (`_SFX.click()`), refactor **Frame-0 two-phase** `ipMorphNavigate` / `ipBackNavigate` dengan kurva halus `cubic-bezier(.4, 0, .15, 1)` (`500ms`), lazy drawer `kotoba-list.js`, ganti tab `shop.js` in-place, zero-GC compaction `weapon-fx.js`, batched `_stCountUp()`, dan single-blur overlay Gacha Summon.
- [x] **Edit Arti Kosakata Utama (ID & EN) + Latest-Timestamp Drive Sync (`vocab-builtin.js`, `word-info.js`, `kotoba-list.js`, `drive-sync.js`, `save-slots.js`):**
  - Pengguna kini bisa mengedit arti **ID** & **EN** kosakata bawaan N5–N1 dari Vocab Database (`LIST` & `TILES`) serta langsung di dalam game lewat `openExplEditor()`.
  - Disimpan terpisah dalam modul kecil `vocab_edits.ktb` dengan **auto-merge per-kata per-field timestamp terbaru** (tanpa dialog konflik antar HP A & HP B) dan tombstone reset-to-default.
- [x] **Group Select Clean Tiles & Hardened Hold Popup (`group-select.js`, `mission-blocks.js`, `theme-group.css`):**
  - Menghapus teks bergerak (marquee) di tampilan `TILES` untuk UI lebih rapi & performa HP lebih ringan.
  - Memperbaiki hold / long-press blok grup di HP & web (`window._gsHoldActive` + suppress 450ms pasca-lepas, toleransi gerak 16px, blokir `contextmenu`/`dragstart`/`user-select`, progress bar cyan `.gs-holding::after`), serta memperbaiki bug `getCoreScore(w)` dan menambah indikator bintang mark `★`.
- [x] **Gacha Roster Character Showcase & Native Clean Sprites (`gacha.js`, `shop.js`, `theme-gacha.css`, `assets/shop/gacha/`):**
  - Tab **Roster / Koleksi** dirombak menjadi stage **Character Showcase** beranimasi di tengah (spotlight beam ber-mask, cincin orbital, panah `◄`/`►`, swipe, tombol langsung `PASANG PASIF`) dengan **filter tier saja** (`T1`–`T4` + `UNIQUE`) dan strip karakter bergulir horizontal di bawahnya (touch / click-drag / wheel / keyboard).
  - Seluruh **100 sprite karakter** diganti langsung dari sheet transparan & hitam asli milik user (resolusi native 1:1, lossless untuk `c01–c80`, un-premultiplied pure-black matte untuk `u01–u20`, total hanya **`0.89 MB`**) dengan cache-buster `?v=3`.
- [x] **Versi:** `package.json` & `build.gradle` dinaikkan ke **v1.1.2** (`versionCode 10102`), versi in-app **V4.0**, `BOOT_VER='u38'`.

## Update 39 (v1.1.3 — Multi-Account Isolation, Per-Account Vaults & Drive Token Identity Guard)
- [x] **Per-Account Local Save Vaults (`js/core/save-slots.js`):**
  - Menambahkan brankas save lokal terpisah per akun (`kotobaSaveVaults_v1`) dengan `ownerKey` (`guest` / `acct:<sub|email>`) serta fungsi `getCurrentSaveOwnerKey()`, `archiveActiveSaveSlotsToVault()`, `_buildFreshStarterPayload()`, dan `switchSaveSlotsAccount()`.
  - Saat berpindah akun Google, 3 slot milik pemilik sebelumnya diarsipkan dengan aman ke vault-nya; slot Guest hanya dibawa ke akun yang benar-benar baru (0 save di Google Drive); vault akun lama dipulihkan bersih tanpa tabrakan antar Akun A & Akun B.
- [x] **Per-Account Token Cache & Drive Token Identity Guard (`js/core/drive-sync.js`):**
  - Mengganti cache token tunggal menjadi peta per akun `kotobaDriveTokens_v2` (menghapus `revoke` OAuth global saat sign-out sehingga token Akun A & Akun B tetap valid saat berganti akun tanpa login ulang berulang kali).
  - Menambahkan `_parseJwtPayload()`, `_resolveTokenIdentity()` (dengan fallback `/oauth2/v3/userinfo` di Web & Android), dan `_identitiesMatch()`.
  - Memverifikasi identitas token pada native `getAuthorizationCode`, `refresh`, `login`, maupun Web GIS; menolak akun yang tidak cocok dengan error terstruktur `code: 'ACCOUNT_MISMATCH'` (tanpa menyentuh save aktif atau memunculkan konflik Import/Export lintas akun).
  - Mencegah pewarisan `folderId` / `lastSyncAt` antar akun berbeda, memverifikasi `remoteIndex.accountEmail` dan `st.ownerKey === getCurrentSaveOwnerKey()`, serta auto-pull save Drive Akun B saat berpindah akun.
- [x] **Account Management UI & Mismatch Guard Modal (`js/screens/share-backup.js`, `css/theme-backup.css`):**
  - Memanggil `_bkRender()` segera setelah `driveSignIn()` selesai agar nama, email, dan avatar langsung tampil.
  - Menambahkan tombol **`SWITCH ACCOUNT` / `GANTI AKUN`** (`#btn-google-switch`) dan merapikan `.am-acct-acts` menjadi grid `2×2` di layar HP (`4` kolom pada `>= 580px`).
  - Menambahkan modal **`_amShowAccountMismatchModal()`** (`#am-mismatch-ov`) dengan pilihan **`COBA LAGI`** untuk akun aktif atau **`GANTI KE <email>`** secara instan memakai `preAuth` tanpa popup login tambahan, serta menangani `ACCOUNT_MISMATCH` pada tombol cek Drive (`btn-drive-check`).
- [x] **Versi:** `package.json` & `build.gradle` dinaikkan ke **v1.1.3** (`versionCode 10103`), versi in-app **V4.1**, `BOOT_VER='u39'`.


