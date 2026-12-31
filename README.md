<div align="center">

<img src="assets/icon-only.png" width="112" alt="ANKI ATTACK Icon" />

# ANKI ATTACK

**Kotoba Trainer Pro — RPG-Style Japanese Vocabulary Trainer**

*Game belajar kosakata Jepang (JLPT N5–N1) bergaya RPG dengan Spaced Repetition, Study Plan, Shop Senjata, dan Gacha — main langsung di Web atau unduh APK Android.*
*An RPG-style Japanese vocabulary trainer (JLPT N5–N1) featuring Spaced Repetition, Study Plans, a Weapon Shop, and Gacha — play directly on the Web or download the Android APK.*

<br />

<!-- Direct Action Buttons -->
<a href="https://forthem0339.github.io/Anki-Attack/">
  <img src="https://img.shields.io/badge/PLAY_WEB_NOW-Direct_Play-14A8D8?style=for-the-badge&logo=googlechrome&logoColor=white" height="44" alt="Play Web Now" />
</a>
&nbsp;
<a href="https://github.com/forthem0339/Anki-Attack/releases/download/v1.1.3/Anki-Attack-v1.1.3.apk">
  <img src="https://img.shields.io/badge/DOWNLOAD_APK-v1.1.3_(9.0_MB)-1F7A45?style=for-the-badge&logo=android&logoColor=white" height="44" alt="Download Android APK v1.1.3" />
</a>
&nbsp;
<a href="https://github.com/forthem0339/Anki-Attack/releases">
  <img src="https://img.shields.io/badge/ALL_RELEASES-GitHub-121416?style=for-the-badge&logo=github&logoColor=white" height="44" alt="All Releases" />
</a>

<br /><br />

<!-- Metadata Badges -->
<img src="https://img.shields.io/badge/Version-1.1.3-121416?style=flat-square" alt="Version 1.1.3" />
<img src="https://img.shields.io/badge/JLPT_Vocab-9%2C021_Unique_(N5–N1)-095F7D?style=flat-square" alt="JLPT Vocabulary" />
<img src="https://img.shields.io/badge/Gacha-100_Heroes_%2B_20_UNIQUE-E0245E?style=flat-square" alt="100 Gacha Heroes + 20 UNIQUE" />
<img src="https://img.shields.io/badge/Platforms-Web_%26_Android-14A8D8?style=flat-square" alt="Web and Android" />
<img src="https://img.shields.io/badge/Offline-Ready-1F7A45?style=flat-square" alt="Offline Ready" />
<img src="https://img.shields.io/badge/Tech-Vanilla_JS_%2B_Capacitor-121416?style=flat-square" alt="Vanilla JS + Capacitor" />

<br />

**[What's New](#-apa-yang-baru-di-v113--whats-new-in-v113)** · **[Screenshots](#-screenshots)** · **[Tentang / About](#-tentang-game--about-the-game)** · **[Kosakata / Vocab](#-kosakata-bawaan--built-in-vocabulary)** · **[Fitur / Features](#-fitur-utama--key-features)** · **[Cara Main / Install](#-cara-main--instalasi--how-to-play--install)** · **[Build & Dev](#-pengembangan--build--development--build)** · **[Privacy](https://forthem0339.github.io/Anki-Attack/privacy.html)** · **[Terms](https://forthem0339.github.io/Anki-Attack/terms.html)**

</div>

---

## 🆕 Apa yang Baru di v1.1.3 / What's New in v1.1.3

| 🇮🇩 Bahasa Indonesia | 🇬🇧 English |
| :--- | :--- |
| **Isolasi Multi-Akun & Brankas Save per Akun** — Setiap akun Google dan Guest kini memiliki **vault save lokal terpisah** (`kotobaSaveVaults_v1` + `ownerKey`). Berpindah akun mengarsipkan & memulihkan 3 slot dengan bersih; save Guest hanya dibawa ke akun baru yang belum punya save di Drive. | **Multi-Account Isolation & Per-Account Save Vaults** — Each Google account and Guest now has its own **isolated local save vault** (`kotobaSaveVaults_v1` + `ownerKey`). Switching accounts cleanly archives & restores 3 slots; Guest slots only carry into a brand-new account with 0 Drive saves. |
| **Cache Token per Akun (Tanpa Login Ulang)** — Token Drive disimpan per akun (`kotobaDriveTokens_v2`) dan tidak dicabut secara global saat sign-out, sehingga berpindah antara Akun A dan Akun B tetap lancar tanpa terus-menerus diminta login ulang. | **Per-Account Drive Token Cache (No Repeated Logins)** — Drive tokens are cached per account (`kotobaDriveTokens_v2`) without global OAuth revocation on sign-out, letting you switch between Account A and Account B smoothly without repeated sign-in prompts. |
| **Penjaga Identitas Token Drive & Modal Akun Berbeda** — Memverifikasi identitas JWT / `userinfo` sebelum sync. Jika Google mengembalikan token akun yang berbeda, sync dihentikan dengan error `ACCOUNT_MISMATCH` dan modal pilihan (**Coba Lagi** atau **Ganti Akun Instan**) — mencegah konflik Import/Export antar akun. | **Drive Token Identity Guard & Account Mismatch Modal** — Verifies JWT / `userinfo` identity before syncing. If Google returns a token for a different account, sync halts with `ACCOUNT_MISMATCH` and shows a guard modal (**Retry** or **Instant Switch**) — preventing cross-account Import/Export collisions. |
| **UI Profil Langsung Tampil & Tombol `GANTI AKUN`** — Informasi akun (nama, email, avatar) langsung ter-render segera setelah login selesai, ditambah tombol **`SWITCH ACCOUNT` / `GANTI AKUN`** dan tata letak grid `2×2` yang rapi di layar HP. | **Instant Post-Login Profile Render & `SWITCH ACCOUNT` Button** — Account details (name, email, avatar) render immediately after sign-in, paired with a dedicated **`SWITCH ACCOUNT`** button and a clean `2×2` action grid on mobile. |

---

### Sebelumnya di v1.1.2 / Previously in v1.1.2

| 🇮🇩 Bahasa Indonesia | 🇬🇧 English |
| :--- | :--- |
| **Support 90 FPS & Transisi Menu Instan** — Refresh rate native Android **90Hz**, eliminasi freeze saat menekan tombol menu (`AudioContext` deferred + transisi morph Frame-0 `500ms`), lazy drawer `kotoba-list`, ganti tab `shop` in-place, serta optimasi GPU/CPU mobile. | **90 FPS Support & Instant Menu Transitions** — Native Android **90Hz** display refresh mode, cold menu-button freeze removed (deferred `AudioContext` + Frame-0 `500ms` morph transitions), lazy `kotoba-list` drawer, in-place `shop` tab swap, and mobile GPU/CPU optimizations. |
| **Edit Arti Kosakata Utama (ID & EN) + Sync Terbaru** — Edit arti **ID** & **EN** kosakata bawaan N5–N1 dari Vocab Database maupun langsung di dalam game (`?`), tersinkron via modul kecil `vocab_edits.ktb` dengan **auto-merge timestamp terbaru** antar perangkat tanpa konflik. | **Built-in Main Kotoba Editing (ID & EN) + Latest-Wins Sync** — Edit **ID** & **EN** meanings for built-in N5–N1 words from Vocab Database or in-game (`?`), synced via a compact `vocab_edits.ktb` module with **per-field latest-timestamp auto-merge** across devices. |
| **Group Select Bersih & Hold Popup Daftar Kosakata** — Teks bergerak (marquee) di tampilan `TILES` dihapus; tekan-tahan blok grup di HP & web kini stabil menampilkan popup daftar kosakata lengkap dengan skor `Core Score` asli, indikator bintang mark `★`, dan progress bar hold. | **Clean Group Select Tiles & Hardened Hold Popup** — Removed scrolling marquee text from `TILES` view; long-pressing any group block on mobile or web reliably opens its vocabulary list popup with accurate `Core Score`, `★` mark indicator, and cyan hold-charge bar. |
| **Gacha Roster Character Showcase & Sprite Native** — Tab **Roster / Koleksi** dirombak menjadi **stage showcase karakter beranimasi** di tengah dengan filter tier saja (`T1`–`T4` + `UNIQUE`), tombol pasang pasif langsung, strip kartu bergulir horizontal, dan seluruh **100 sprite asli native** tajam tanpa halo putih (`0.89 MB`). | **Gacha Roster Character Showcase & Native Sprites** — **Roster** tab redesigned into a centered **animated character showcase** with tier-only filters (`T1`–`T4` + `UNIQUE`), quick passive equip, horizontally scrollable strip, and all **100 crisp native sprites** (`0.89 MB`, zero white halos). |

---

## 📸 Screenshots

### Mobile Portrait View

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-main-menu.png" alt="Main Menu" width="240" /><br />
      <sub><b>Main Menu / Menu Utama</b><br />Level ring, XP bar, Account Management &amp; V4.1</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-jlpt-profiles.png" alt="JLPT Profiles" width="240" /><br />
      <sub><b>JLPT Profiles (N5–N1)</b><br />Built-in packs, mastery % &amp; Learned Pool</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-gameplay-quiz.png" alt="Gameplay Quiz" width="240" /><br />
      <sub><b>Active Quiz / Layar Kuis</b><br />30/20/50 mobile layout, Combo &amp; Akashic Seals</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/04-shop-weapons.png" alt="Shop Weapons" width="240" /><br />
      <sub><b>Shop — Arsenal / Toko Senjata</b><br />26 weapons incl. UNIQUE <i>Akashic Mirror</i> (Evolved)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/05-gacha.png" alt="Character Summon Gates" width="240" /><br />
      <sub><b>Character Summon Gates</b><br />Sovereign Altar &amp; Unique Resonance (+2% / 1,000 PT)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/08-gacha-summon.png" alt="UNIQUE Character Summon" width="240" /><br />
      <sub><b>UNIQUE Summon Reveal</b><br />Frosted-blur 1:1 stage, Nidhogg &amp; passive card</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/09-gacha-passives.png" alt="Gacha Passive Skill Slots" width="240" /><br />
      <sub><b>3-Slot Passive Skills</b><br />Nidhogg, Velkhana &amp; Musashi (×1.40 Mirror)</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/06-vocab-database.png" alt="Vocab Database" width="240" /><br />
      <sub><b>Vocab Database (EN · Tiles)</b><br />EN meanings, Marks &amp; 5-tier Core Score bar</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/10-account-management.png" alt="Account Management" width="240" /><br />
      <sub><b>Account Management</b><br />Google Drive 3-slot sync, 1.59 KB gzip &amp; Auto-Save</sub>
    </td>
  </tr>
</table>

### Tablet &amp; Desktop Landscape View

<p align="center">
  <img src="docs/screenshots/07-tablet-landscape.png" alt="Tablet and Desktop Landscape View" width="820" /><br />
  <sub><b>Tablet Landscape Layout (4:3 · Android APK / Touch Tablet)</b> — Mendukung keyboard shortcuts &amp; gamepad / Supports keyboard shortcuts &amp; gamepad</sub>
</p>

---

## 🎮 Tentang Game / About the Game

| 🇮🇩 Bahasa Indonesia | 🇬🇧 English |
| :--- | :--- |
| **ANKI ATTACK** mengubah latihan hafalan kosakata bahasa Jepang menjadi pengalaman game bergaya **RPG industrial**. Setiap jawaban benar memberi **XP, koin, combo, dan CRIT** — kamu naik level, mengoleksi senjata & efek visual, menjalankan **Study Plan** dengan kalender interaktif, hingga melacak penguasaan tiap kata dengan sistem **SRS (SM-2)** dan **Core Score**. | **ANKI ATTACK** transforms Japanese vocabulary drills into an **industrial RPG experience**. Every correct answer awards **XP, coins, combos, and CRITs** — level up, collect weapons and visual effects, follow a rolling **Study Plan** with an interactive calendar, and track mastery per word via **SRS (SM-2)** and **Core Score**. |
| Berjalan **100% lokal/offline** tanpa server eksternal: seluruh font, database kosakata **JLPT N5–N1**, dan aset toko sudah dibundel di dalam aplikasi (baik versi Web maupun APK Android). | Runs **100% locally & offline** with zero external servers required: fonts, **JLPT N5–N1** vocabulary data, and shop assets are fully bundled inside both the Web build and the Android APK. |

---

## 📚 Kosakata Bawaan / Built-in Vocabulary

Seluruh daftar kata sudah tertanam di dalam aplikasi dan terdeduplikasi otomatis (kata yang muncul di dua level ditempatkan pada level yang lebih mudah agar progres tidak terduplikasi).

*All word lists are built right into the app and automatically deduplicated (words appearing in two levels live in the easier level so mastery progress stays unified).*

| Level | Deskripsi / Description | Kata Unik / Unique Words | Baris CSV Sumber / Source Rows |
| :---: | :--- | :---: | :---: |
| **N5** | Pemula / Beginner | **823** | 823 |
| **N4** | Dasar / Basic | **1,241** | 1,350 |
| **N3** | Menengah / Intermediate | **1,506** | 2,164 |
| **N2** | Menengah Atas / Upper-Intermediate | **2,489** | 3,434 |
| **N1** | Mahir / Advanced | **2,962** | 3,911 |
| **Total** | **JLPT N5–N1 Complete Pool** | **9,021** | **11,682** |

- **Custom Grub (CSV / Text Import):** Buat profil sendiri dengan format `kanji,furigana,arti,penjelasan,grub_kanji,jenis,kode_mirip` atau format simpel 3 kolom (`kanji,furigana,arti`).
- **Filter Jenis Kata & Kata Mirip / POS & Similar-Word Filters:** `KK` (Kata Kerja / Verb), `KB` (Kata Benda / Noun), `KS` (Kata Sifat / Adjective), `KKET` (Adverb), `KSB` (Conjunction), `UNG` (Expression), `HIT` (Counter), serta penanda `≈ MIRIP` untuk membandingkan kosakata yang mirip.
- **Core Score 5-Tier Mastery:** `UNLEARN` → `CRITICAL` (≤14) → `LEARNING` (15–24) → `SOLID` (25–36) → `MASTERED` (37–50).

---

## ✨ Fitur Utama / Key Features

### 1. Mode Permainan / Game Modes
| Mode | 🇮🇩 Bahasa Indonesia | 🇬🇧 English |
| :--- | :--- | :--- |
| **Quiz (Choice)** | Pilihan ganda 4 opsi dengan 4 arah soal: Kanji→Hiragana, Kanji→Arti, Hiragana→Kanji, Arti→Kanji. | 4-option multiple choice across 4 question directions. |
| **Typing (Input Manual)** | Ketik jawaban sendiri dengan **Romaji → Kana live**, dukungan arti ganda (`; , /`), varian Jepang, dan toleransi typo. | Type answers with **live Romaji → Kana**, multi-meaning support, Japanese variants, and typo tolerance. |
| **Word Sort** | Susun huruf acak menjadi kata yang tepat. | Arrange shuffled characters into the correct word. |
| **Row Mode** | Seluruh antrean soal tampil berbaris dan dijawab berurutan. | Solve the entire question queue sequentially in a single row. |
| **Hardcore** | Timer ketat + 4 nyawa; salah mengurangi XP. | Strict timer + 4 lives; wrong answers penalize XP. |
| **Tell Apart (≈ Similar)** | Latihan khusus membedakan kata-kata ber-kode mirip dengan pengecoh sekode. | Focused drill distinguishing similar-looking words using same-code distractors. |
| **Study Plan & Free Game** | Jadwal belajar bergulir (*rolling schedule*), kalender bulanan interaktif, serta Free Game 6 pilihan dengan filter Mark (`★ / ◈ / ▲ / ≈`). | Rolling study schedules, interactive monthly calendar, and 6-choice Free Game with Mark filters. |

### 2. Modifier Sesi / Session Modifiers
- 🎲 **Random Distractors (+30% XP)** — pengecoh diambil dari kata paling mirip di seluruh kosakata / *distractors pulled from similar words across all decks*.
- 🌀 **Bamboozle (+20% XP)** — semua opsi dibuat sangat mirip jawaban benar / *options mutated to closely resemble the right answer*.
- 🔄 **Second Chance** — kata yang salah diulang kembali di sesi yang sama / *missed words re-queued in the same session*.
- 🧠 **Spaced Repetition (SRS / SM-2)** — penjadwalan ulang otomatis + antrean **Due Hari Ini** / *automatic review scheduling & daily Due queue*.
- 🎯 **Hard Focus (4× weight)** — kata terlemah muncul lebih sering / *weakest words appear 4× more frequently*.
- 👁 **Show Question First** · 🕶 **Secret Answer** · 💡 **Auto Show Meaning**

### 3. Progres RPG, Shop & Gacha / RPG Progression, Shop & Gacha
- **XP, Level, Rank, Combo, CRIT & Ascend** + **Daily Target** & **Streak Login**.
- **69 Achievements** (dengan hadiah XP & koin) + **Daily Missions** & **Final Test** per blok.
- **26 Senjata / Weapons** (`Common` → `Legendary` → `UNIQUE`, termasuk **`Akashic Mirror`**) lengkap dengan animasi sentuh khusus, level upgrade, dan evolusi.
- **12 Efek Visual / Visual Effects** (Slash, Beam, Sakura, Neon, Fire, Void, Ascend, Glitch Mode, dll.).
- **4 Character Summon Gates** dengan **100 karakter RPG** (`80` Common–Legendary + `20` `UNIQUE` tanpa duplikat), **3 Slot Passive Skill**, **Unique Resonance Points** (`+2%` per `1.000 PT`, reset saat dapat `UNIQUE`), serta animasi summon frosted-blur bertingkat.

### 4. Analitik, Database & Account Management / Analytics, Database & Cloud Sync
- **Benkyou Analyst & Game Records:** statistik mendalam, grafik, dan kartu aksi kata terlemah.
- **Vocab Database:** tampilan `TILES` & `LIST`, popup detail kata, pencarian live (ID & EN), dan pembagian per 100 kata.
- **Antarmuka Multi-Bahasa & Bahasa Kosakata Terpisah:** UI dalam English, 日本語 (Japanese), dan Bahasa Indonesia; arti kosakata utama N5–N1 dapat dipilih **`ID` / `EN`** secara independen.
- **Account Management & Google Drive 3-Slot Modular Cloud Sync:** login Google opsional (Web & Android APK), sinkronisasi modular hemat kuota ke Drive pribadi pemain (kompresi **gzip `.ktb` / `KTBZ`**, `< 10 KB`, **3-way auto-merge** & dialog konflik), auto-save interval, serta import/export offline khusus `.ktb`.
- **Kontrol Cepat / Fast Controls:** dukungan sentuhan responsif, shortcut keyboard (`1–9` / `A–F`), dan gamepad.

---

## 🕹️ Cara Main & Instalasi / How to Play & Install

### 🌐 Direct Play (Web)
1. Klik tombol **[PLAY WEB NOW](https://forthem0339.github.io/Anki-Attack/)** di atas.
2. Pilih **Normal → N5** (atau level JLPT pilihanmu), lalu pilih blok kata dan mode permainan.
3. Progres tersimpan otomatis di `localStorage` browser — gunakan **Account Management** (Google Drive 3-Slot Sync atau export `.ktb` offline) untuk memindahkan data antar perangkat.
4. *Desktop tip:* gunakan tombol angka `1–9` atau `A–F` di keyboard untuk menjawab pilihan ganda lebih cepat.

### 📱 Direct Download (Android APK)
1. Klik tombol **[DOWNLOAD APK v1.1.3](https://github.com/forthem0339/Anki-Attack/releases/download/v1.1.3/Anki-Attack-v1.1.3.apk)** (`8.99 MB`).
2. Buka file `Anki-Attack-v1.1.3.apk` di HP/tablet Android.
3. Izinkan **Install from Unknown Sources / Instal dari sumber tidak dikenal** jika diminta oleh Android.
4. Buka **Anki Attack** dan mainkan secara **offline** (mode potret otomatis untuk HP, lanskap 4:3 untuk tablet).

> **Catatan / Note:** APK `v1.1.3` ini adalah build terbaru (`debug` signed, `versionCode 10103`, `SHA-256: 8fcfdda537ae40be6840b6e2f4f499c1e4f973e31227a090933ef9f26427b8aa`) yang sudah sinkron dengan seluruh kode sumber dan aset terbaru. Jika sebelumnya kamu menginstal versi dengan `applicationId` berbeda (`com.game.kotoba`), silakan ekspor backup `.ktb` terlebih dahulu sebelum memasang `com.ankiattack.app`.
> *This `v1.1.3` APK is the latest debug-signed build synced with the current codebase. If upgrading from an older package ID (`com.game.kotoba`), export a `.ktb` backup before installing `com.ankiattack.app`.*

---

## 🛠️ Pengembangan & Build / Development & Build

```bash
# 1. Jalankan di browser lokal / Run locally in a browser
npx serve .
# atau buka index.html langsung / or open index.html directly

# 2. Pasang dependensi & sinkronisasi Android (Capacitor)
npm install
npm run sync       # bundel & minify ke www/ lalu sync ke android/
npm run apk:debug  # build APK debug satu perintah (auto-detect JDK 21)
npm run android    # buka proyek di Android Studio

# 3. Rebuild bundle kosakata dari data/csv/ (opsional)
npm run vocab
```

### Dokumentasi Teknis / Technical Docs
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — struktur folder, urutan `<script>`, model data kata v2, dan catatan pengembangan.
- [`ANDROID.md`](ANDROID.md) — panduan build & konfigurasi APK Android (Capacitor).
- [`IMPROVEMENTS.md`](IMPROVEMENTS.md) — riwayat audit dan daftar perbaikan gameplay/UI.

---

<div align="center">

<sub>Built with Vanilla HTML/CSS/JS &amp; Capacitor · Hosted on GitHub Pages &amp; GitHub Releases</sub><br />
<sub><a href="https://forthem0339.github.io/Anki-Attack/">Play Web</a> · <a href="https://github.com/forthem0339/Anki-Attack/releases/download/v1.1.3/Anki-Attack-v1.1.3.apk">Download APK v1.1.3</a> · <a href="https://github.com/forthem0339">forthem0339</a></sub>

</div>
