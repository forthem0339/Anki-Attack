# Panduan Setup Google Login & Google Drive Sync (`ANKI ATTACK`)

Sistem **Account Management** menyimpan 3 slot save langsung ke Google Drive masing-masing pemain (tanpa biaya server/database developer):

```text
Google Drive/
└── ANKI ATTACK - Save Data/
    ├── ANKI_ATTACK_SlotsIndex.json
    ├── ANKI_ATTACK_Slot1.ktb
    ├── ANKI_ATTACK_Slot2.ktb
    └── ANKI_ATTACK_Slot3.ktb
```

Scope yang dipakai adalah **`https://www.googleapis.com/auth/drive.file`** (*non-sensitive scope*: aplikasi hanya bisa mengakses folder & file yang dibuat oleh ANKI ATTACK sendiri).

---

## 1. Buat Project & Aktifkan Google Drive API
1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Buat project baru, misalnya **`ANKI ATTACK`**.
3. Masuk ke **APIs & Services → Library**.
4. Cari **`Google Drive API`** lalu klik **Enable**.

---

## 2. Atur OAuth Consent Screen
1. Masuk ke **APIs & Services → OAuth consent screen** (atau **Google Auth Platform**).
2. Pilih tipe **External**.
3. Isi **App name** (`Anki Attack`), **User support email**, dan **Developer contact email**.
4. Di bagian **Scopes / Data Access**, tambahkan:
   - `openid`
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`
   - `https://www.googleapis.com/auth/drive.file`
5. Selama status masih **Testing**, tambahkan email Google Anda (dan tester lain, maks 100 email) di **Test users**.
   - Jika nanti ingin dibuka untuk publik luas (>100 user), klik **Publish App** lalu lengkapi verifikasi brand standar Google (nama, logo, privacy policy — gratis).

---

## 3. Buat **Web Application** OAuth Client ID (Dipakai Web & Android)
1. Masuk ke **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Application type: **Web application**.
3. Name: `Anki Attack Web`.
4. Di **Authorized JavaScript origins**, tambahkan origin tempat game dibuka:
   - `http://localhost`
   - `http://localhost:8080` *(jika pakai server lokal port 8080)*
   - `https://forthem0339.github.io` *(sesuaikan dengan domain GitHub Pages / hosting Anda)*
5. Klik **Create**, lalu salin **Client ID** (berakhiran `.apps.googleusercontent.com`).

---

## 4. Buat **Android** OAuth Client ID (Untuk APK Android)
1. Di halaman **Credentials**, klik **Create Credentials → OAuth client ID**.
2. Application type: **Android**.
3. **Package name:** `com.ankiattack.app` *(sesuai `capacitor.config.json`)*.
4. **SHA-1 certificate fingerprint:**
   - Untuk **debug** keystore (saat testing lewat Android Studio):
     ```powershell
     keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android
     ```
   - Untuk **release** keystore (saat rilis APK/AAB signed):
     ```powershell
     keytool -list -v -keystore path\ke\keystore-release.jks -alias nama_alias
     ```
5. Salin nilai **SHA1** ke Google Cloud Console lalu klik **Create**. *(Anda boleh membuat 2 Android Client ID: satu untuk debug SHA-1 dan satu lagi untuk release SHA-1 dengan package name yang sama.)*

---

## 5. Pasang Web Client ID ke Proyek
Buka [`js/core/drive-sync.js`](../js/core/drive-sync.js) dan tempel **Web Client ID** (dari Langkah 3 — bukan Android Client ID!) ke:

```js
const GOOGLE_DRIVE_CONFIG = {
  webClientId: 'PASTE_WEB_CLIENT_ID_DISINI.apps.googleusercontent.com',
  ...
};
```

> **Tips testing cepat:** Di halaman **Account Management** dalam aplikasi, jika `webClientId` masih kosong akan muncul tombol **SETUP GUIDE** yang memungkinkan Anda menempel Web Client ID langsung di `localStorage` tanpa edit kode.

---

## 6. Build & Sync ke Android
Setelah mengisi `webClientId`:
```powershell
npm.cmd run sync
```
Lalu build / jalankan ulang APK dari Android Studio (`npm.cmd run android`).

---

## Catatan Teknis
- **`MainActivity.java`** sudah dipatch untuk mengimplementasikan `ModifiedMainActivityForSocialLoginPlugin` agar izin scope `drive.file` berjalan mulus di Android.
- Di **Web murni**, access token Google berlaku ~1 jam. Saat token kedaluwarsa, cukup ketuk **SYNC TO ACCOUNT** untuk menyambungkan ulang dengan 1 klik.
