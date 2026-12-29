/* ══════════════════════════════════════════════════════════════
   GOOGLE LOGIN + GOOGLE DRIVE (drive.file) 3-SLOT SYNC
   - Uses each player's own Google Drive (0 server storage cost).
   - Visible, clearly named folder & files inside the player's Drive:
       ANKI ATTACK - Save Data/
         ├── ANKI_ATTACK_SlotsIndex.json
         ├── ANKI_ATTACK_Slot1.ktb
         ├── ANKI_ATTACK_Slot2.ktb
         └── ANKI_ATTACK_Slot3.ktb
   - Android APK (Capacitor 8): @capgo/capacitor-social-login
   - Web browser: Google Identity Services (lazy-loaded only on demand)
   ══════════════════════════════════════════════════════════════ */
const GOOGLE_DRIVE_CONFIG = {
  // Paste your Google Cloud Web OAuth Client ID here (xxx.apps.googleusercontent.com)
  // See docs/GOOGLE_DRIVE_SETUP.md for step-by-step instructions.
  webClientId: '38912770004-0ho9h46e4u84cqgv8cbpqlukbdmf6ln5.apps.googleusercontent.com',
  folderName: 'ANKI ATTACK - Save Data',
  indexFileName: 'ANKI_ATTACK_SlotsIndex.json',
  slotFilePrefix: 'ANKI_ATTACK_Slot',
  scope: 'https://www.googleapis.com/auth/drive.file'
};

const GOOGLE_ACCOUNT_KEY = 'kotobaGoogleAccount_v1';
const GOOGLE_CLIENT_ID_OVERRIDE_KEY = 'ankiGoogleClientId';

let _googleAccount = null;
let _driveAccessToken = '';
let _driveTokenExpiresAt = 0;
let _driveTokenClient = null;
let _gisLoadPromise = null;
let _socialLoginInitClientId = '';
let _driveSyncBusy = false;

function getGoogleClientId() {
  try {
    const ov = (localStorage.getItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY) || '').trim();
    if (ov) return ov;
  } catch (e) {}
  return String(GOOGLE_DRIVE_CONFIG.webClientId || '').trim();
}

function setGoogleClientIdOverride(clientId) {
  const val = String(clientId || '').trim();
  try {
    if (val) localStorage.setItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY, val);
    else localStorage.removeItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY);
  } catch (e) {}
  _driveTokenClient = null;
  _socialLoginInitClientId = '';
  return val;
}

function _loadGoogleAccount() {
  try {
    const raw = localStorage.getItem(GOOGLE_ACCOUNT_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || !obj.signedIn) return null;
    return {
      signedIn: true,
      email: obj.email || '',
      name: obj.name || '',
      picture: obj.picture || '',
      sub: obj.sub || '',
      lastSyncAt: Number(obj.lastSyncAt) || 0,
      folderId: obj.folderId || ''
    };
  } catch (e) {
    return null;
  }
}

function _saveGoogleAccount(acct) {
  _googleAccount = acct;
  try {
    if (acct && acct.signedIn) localStorage.setItem(GOOGLE_ACCOUNT_KEY, JSON.stringify(acct));
    else localStorage.removeItem(GOOGLE_ACCOUNT_KEY);
  } catch (e) {}
}

function initDriveSync() {
  _googleAccount = _loadGoogleAccount();
  return _googleAccount;
}

function getGoogleAccount() {
  if (_googleAccount === null) _googleAccount = _loadGoogleAccount();
  return _googleAccount;
}

function isGoogleSignedIn() {
  const a = getGoogleAccount();
  return !!(a && a.signedIn);
}

function hasValidDriveToken() {
  return !!(_driveAccessToken && Date.now() < (_driveTokenExpiresAt - 60000));
}

function _isNativeSocialLoginAvailable() {
  return !!(typeof HAS_CAPACITOR !== 'undefined' && HAS_CAPACITOR && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SocialLogin);
}

function _slotDriveFileName(slotId) {
  return `${GOOGLE_DRIVE_CONFIG.slotFilePrefix}${slotId}.ktb`;
}

function _loadGisScript() {
  if (window.google && window.google.accounts && window.google.accounts.oauth2) {
    return Promise.resolve();
  }
  if (_gisLoadPromise) return _gisLoadPromise;
  _gisLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      _gisLoadPromise = null;
      reject(new Error('Failed to load Google Sign-In script. Check your internet connection.'));
    };
    document.head.appendChild(s);
  });
  return _gisLoadPromise;
}

async function _ensureNativeSocialLogin(clientId) {
  if (_socialLoginInitClientId === clientId) return;
  const SocialLogin = window.Capacitor.Plugins.SocialLogin;
  await SocialLogin.initialize({
    google: {
      webClientId: clientId,
      mode: 'online'
    }
  });
  _socialLoginInitClientId = clientId;
}

async function _fetchWebUserInfo(token) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: 'Bearer ' + token }
  });
  if (!res.ok) return {};
  return await res.json();
}

async function _requestWebToken(clientId, promptMode) {
  await _loadGisScript();
  return new Promise((resolve, reject) => {
    _driveTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: `openid email profile ${GOOGLE_DRIVE_CONFIG.scope}`,
      callback: resp => {
        if (resp && resp.error) {
          reject(new Error(resp.error_description || resp.error));
          return;
        }
        if (!resp || !resp.access_token) {
          reject(new Error('Google did not return an access token.'));
          return;
        }
        const expiresInSec = Number(resp.expires_in) || 3500;
        _driveAccessToken = resp.access_token;
        _driveTokenExpiresAt = Date.now() + expiresInSec * 1000;
        resolve(_driveAccessToken);
      },
      error_callback: err => {
        reject(new Error((err && (err.message || err.type)) || 'Google sign-in popup was closed or blocked.'));
      }
    });
    _driveTokenClient.requestAccessToken({ prompt: promptMode });
  });
}

async function ensureDriveAccessToken(interactive) {
  if (hasValidDriveToken()) return _driveAccessToken;
  const clientId = getGoogleClientId();
  if (!clientId) {
    const err = new Error('GOOGLE_CLIENT_ID_MISSING');
    err.code = 'GOOGLE_CLIENT_ID_MISSING';
    throw err;
  }
  if (navigator.onLine === false) {
    const err = new Error('OFFLINE');
    err.code = 'OFFLINE';
    throw err;
  }

  if (_isNativeSocialLoginAvailable()) {
    await _ensureNativeSocialLogin(clientId);
    const SocialLogin = window.Capacitor.Plugins.SocialLogin;
    const loginRes = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: [GOOGLE_DRIVE_CONFIG.scope],
        forceRefreshToken: !interactive ? false : true
      }
    });
    const r = loginRes && loginRes.result ? loginRes.result : {};
    const tokenObj = r.accessToken;
    const token = typeof tokenObj === 'string' ? tokenObj : (tokenObj && tokenObj.token ? tokenObj.token : '');
    if (!token) {
      throw new Error('Google Sign-In did not grant Drive access token. Ensure MainActivity & OAuth consent screen are configured.');
    }
    _driveAccessToken = token;
    _driveTokenExpiresAt = Date.now() + 50 * 60 * 1000;
    const prof = r.profile || {};
    const prev = getGoogleAccount() || {};
    _saveGoogleAccount({
      signedIn: true,
      email: prof.email || prev.email || '',
      name: prof.name || prev.name || '',
      picture: prof.imageUrl || prev.picture || '',
      sub: prof.id || prev.sub || '',
      lastSyncAt: prev.lastSyncAt || 0,
      folderId: prev.folderId || ''
    });
    return _driveAccessToken;
  }

  // Web browser flow (GIS)
  if (!interactive) {
    try {
      return await _requestWebToken(clientId, '');
    } catch (e) {
      // Fallback requires explicit user action
      const err = new Error('TOKEN_EXPIRED');
      err.code = 'TOKEN_EXPIRED';
      throw err;
    }
  }
  return await _requestWebToken(clientId, 'select_account');
}

async function driveSignIn() {
  const clientId = getGoogleClientId();
  if (!clientId) {
    return { ok: false, code: 'GOOGLE_CLIENT_ID_MISSING' };
  }
  if (navigator.onLine === false) {
    return { ok: false, code: 'OFFLINE' };
  }

  try {
    const token = await ensureDriveAccessToken(true);
    let acct = getGoogleAccount() || { signedIn: true, email: '', name: '', picture: '', sub: '', lastSyncAt: 0, folderId: '' };

    if (!_isNativeSocialLoginAvailable()) {
      const info = await _fetchWebUserInfo(token).catch(() => ({}));
      acct = {
        signedIn: true,
        email: info.email || acct.email || '',
        name: info.name || acct.name || '',
        picture: info.picture || acct.picture || '',
        sub: info.sub || acct.sub || '',
        lastSyncAt: acct.lastSyncAt || 0,
        folderId: acct.folderId || ''
      };
      _saveGoogleAccount(acct);
    }

    // Check existing saves on the player's Google Drive right after login
    let remote = null;
    try {
      remote = await driveInspectRemoteSlots();
    } catch (inspectErr) {
      console.warn('[Drive] remote inspect failed:', inspectErr);
    }

    return { ok: true, account: getGoogleAccount(), remote };
  } catch (e) {
    return { ok: false, code: e && e.code ? e.code : 'SIGNIN_FAILED', error: (e && e.message) ? e.message : String(e) };
  }
}

async function driveSignOut() {
  try {
    if (_isNativeSocialLoginAvailable()) {
      await window.Capacitor.Plugins.SocialLogin.logout({ provider: 'google' }).catch(() => {});
    } else if (_driveAccessToken && window.google && window.google.accounts && window.google.accounts.oauth2) {
      try { window.google.accounts.oauth2.revoke(_driveAccessToken, () => {}); } catch (e) {}
    }
  } catch (e) {}
  _driveAccessToken = '';
  _driveTokenExpiresAt = 0;
  _saveGoogleAccount(null);
  return true;
}

/* ── Google Drive REST API v3 helpers ── */
async function _driveFetch(url, options, token) {
  const opts = Object.assign({}, options || {});
  opts.headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
  const res = await fetch(url, opts);
  if (res.status === 401) {
    _driveAccessToken = '';
    _driveTokenExpiresAt = 0;
    const err = new Error('Google session expired. Please sign in or click Sync to reconnect.');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }
  return res;
}

async function _driveEnsureFolder(token) {
  const acct = getGoogleAccount();
  if (acct && acct.folderId) {
    const check = await _driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(acct.folderId)}?fields=id,name,trashed`,
      {},
      token
    );
    if (check.ok) {
      const data = await check.json();
      if (data && data.id && !data.trashed) return data.id;
    }
  }

  const q = encodeURIComponent(`name='${GOOGLE_DRIVE_CONFIG.folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const listRes = await _driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5&spaces=drive`,
    {},
    token
  );
  if (!listRes.ok) throw new Error('Failed to search Google Drive folder.');
  const listData = await listRes.json();
  if (listData.files && listData.files.length > 0) {
    const folderId = listData.files[0].id;
    if (acct) { acct.folderId = folderId; _saveGoogleAccount(acct); }
    return folderId;
  }

  const createRes = await _driveFetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: GOOGLE_DRIVE_CONFIG.folderName,
      mimeType: 'application/vnd.google-apps.folder',
      description: 'Cloud save data folder managed by ANKI ATTACK.'
    })
  }, token);
  if (!createRes.ok) throw new Error('Failed to create ANKI ATTACK folder in Google Drive.');
  const created = await createRes.json();
  if (acct && created.id) { acct.folderId = created.id; _saveGoogleAccount(acct); }
  return created.id;
}

async function _driveFindFile(token, folderId, fileName) {
  const safeName = String(fileName).replace(/'/g, "\\'");
  const q = encodeURIComponent(`'${folderId}' in parents and name='${safeName}' and trashed=false`);
  const res = await _driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,size)&pageSize=5&spaces=drive`,
    {},
    token
  );
  if (!res.ok) return null;
  const data = await res.json();
  return (data.files && data.files.length > 0) ? data.files[0] : null;
}

async function _driveUploadFile(token, folderId, fileName, contentStr, mimeType, existingFileId) {
  const boundary = 'anki_attack_boundary_' + Date.now().toString(36);
  const metadata = existingFileId
    ? { name: fileName, mimeType }
    : { name: fileName, mimeType, parents: [folderId], description: `ANKI ATTACK save file (${fileName})` };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n` +
    `${contentStr}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,modifiedTime`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime`;

  const res = await _driveFetch(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body
  }, token);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Drive upload failed (${res.status}): ${txt.slice(0, 140)}`);
  }
  return await res.json();
}

async function _driveDownloadFile(token, fileId) {
  const res = await _driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {},
    token
  );
  if (!res.ok) throw new Error(`Drive download failed (${res.status})`);
  return await res.text();
}

async function _driveDeleteFile(token, fileId) {
  const res = await _driveFetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' },
    token
  );
  return res.ok || res.status === 404;
}

/* ── Index helper (pure, testable) ── */
function buildDriveSlotsIndexObject(slotsState, fileIdsMap) {
  const acct = getGoogleAccount();
  const outSlots = {};
  SAVE_SLOT_IDS.forEach(id => {
    const s = slotsState && slotsState.slots && slotsState.slots[String(id)];
    if (s && s.encoded) {
      outSlots[String(id)] = {
        id,
        fileName: _slotDriveFileName(id),
        driveFileId: (fileIdsMap && fileIdsMap[id]) || s.driveFileId || '',
        label: s.label || _defaultSaveSlotLabel(id),
        updatedAt: Number(s.updatedAt) || 0,
        meta: s.meta || {}
      };
    } else {
      outSlots[String(id)] = null;
    }
  });
  return {
    app: 'ANKI ATTACK',
    source: 'Google Drive (drive.file)',
    version: 1,
    updatedAt: Date.now(),
    accountEmail: (acct && acct.email) || '',
    activeSlot: (slotsState && slotsState.activeSlot) || 1,
    slots: outSlots
  };
}

function compareLocalAndRemoteSlots(localState, remoteIndex) {
  const rSlots = (remoteIndex && remoteIndex.slots) || {};
  const result = {
    upload: [],
    download: [],
    inSync: [],
    newestRemoteSlot: null
  };
  let bestRemoteTs = -1;

  SAVE_SLOT_IDS.forEach(id => {
    const local = localState && localState.slots && localState.slots[String(id)] || null;
    const remote = rSlots[String(id)] || null;
    if (remote && remote.updatedAt > bestRemoteTs) {
      bestRemoteTs = remote.updatedAt;
      result.newestRemoteSlot = remote;
    }
    if (local && !remote) {
      result.upload.push(id);
    } else if (!local && remote) {
      result.download.push(id);
    } else if (local && remote) {
      const lTs = Number(local.updatedAt) || 0;
      const rTs = Number(remote.updatedAt) || 0;
      if (lTs > rTs + 2000) result.upload.push(id);
      else if (rTs > lTs + 2000) result.download.push(id);
      else result.inSync.push(id);
    }
  });
  return result;
}

async function driveInspectRemoteSlots() {
  if (!isGoogleSignedIn()) return null;
  const token = await ensureDriveAccessToken(false);
  const folderId = await _driveEnsureFolder(token);
  const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
  if (!idxFile) return { folderId, indexFileId: '', index: null, slotsCount: 0, newestSlot: null };
  const raw = await _driveDownloadFile(token, idxFile.id);
  let index = null;
  try { index = JSON.parse(raw); } catch (e) {}
  const diff = compareLocalAndRemoteSlots(getSaveSlotsState(), index);
  const slotsCount = SAVE_SLOT_IDS.filter(id => index && index.slots && index.slots[String(id)]).length;
  return {
    folderId,
    indexFileId: idxFile.id,
    index,
    diff,
    slotsCount,
    newestSlot: diff.newestRemoteSlot
  };
}

async function driveSyncAllSlots(opts) {
  opts = opts || {};
  if (_driveSyncBusy) return { ok: false, code: 'BUSY' };
  if (!isGoogleSignedIn()) return { ok: false, code: 'NOT_SIGNED_IN' };
  if (navigator.onLine === false) return { ok: false, code: 'OFFLINE' };

  _driveSyncBusy = true;
  try {
    const token = await ensureDriveAccessToken(!opts.silent);
    const folderId = await _driveEnsureFolder(token);

    // Save current live progress into active slot first
    if (!opts.skipLocalSave) {
      saveCurrentToSlot(getActiveSaveSlotId(), { setActive: true });
    }

    const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
    let remoteIndex = null;
    if (idxFile) {
      try {
        const raw = await _driveDownloadFile(token, idxFile.id);
        remoteIndex = JSON.parse(raw);
      } catch (e) {}
    }

    const st = getSaveSlotsState();
    const diff = compareLocalAndRemoteSlots(st, remoteIndex);
    const uploaded = [];
    const downloaded = [];
    const fileIds = {};

    // Carry forward known drive file IDs
    SAVE_SLOT_IDS.forEach(id => {
      const r = remoteIndex && remoteIndex.slots && remoteIndex.slots[String(id)];
      const l = st.slots[String(id)];
      fileIds[id] = (r && r.driveFileId) || (l && l.driveFileId) || '';
    });

    // Force upload all populated local slots when user clicks explicit push, else diff
    const toUpload = opts.forceUploadAll
      ? SAVE_SLOT_IDS.filter(id => !!(st.slots[String(id)] && st.slots[String(id)].encoded))
      : diff.upload;
    const toDownload = opts.forceUploadAll ? [] : diff.download;

    const syncTs = Date.now();
    for (const id of toUpload) {
      const slot = st.slots[String(id)];
      if (!slot || !slot.encoded) continue;
      let fId = fileIds[id];
      if (!fId) {
        const found = await _driveFindFile(token, folderId, _slotDriveFileName(id));
        if (found) fId = found.id;
      }
      const up = await _driveUploadFile(token, folderId, _slotDriveFileName(id), slot.encoded, 'application/octet-stream', fId || '');
      fileIds[id] = up.id;
      updateSaveSlotDriveMeta(id, up.id, syncTs);
      uploaded.push(id);
    }

    for (const id of toDownload) {
      const r = remoteIndex && remoteIndex.slots && remoteIndex.slots[String(id)];
      if (!r) continue;
      let fId = r.driveFileId;
      if (!fId) {
        const found = await _driveFindFile(token, folderId, _slotDriveFileName(id));
        if (found) fId = found.id;
      }
      if (!fId) continue;
      const encoded = await _driveDownloadFile(token, fId);
      const imported = importEncodedToSlot(id, encoded, {
        label: r.label || _defaultSaveSlotLabel(id),
        isGuest: false,
        updatedAt: r.updatedAt || syncTs,
        syncedAt: syncTs,
        driveFileId: fId,
        loadNow: false
      });
      if (imported) {
        fileIds[id] = fId;
        downloaded.push(id);
      }
    }

    const updatedIndex = buildDriveSlotsIndexObject(getSaveSlotsState(), fileIds);
    await _driveUploadFile(
      token,
      folderId,
      GOOGLE_DRIVE_CONFIG.indexFileName,
      JSON.stringify(updatedIndex, null, 2),
      'application/json',
      idxFile ? idxFile.id : ''
    );

    const acct = getGoogleAccount();
    if (acct) {
      acct.lastSyncAt = syncTs;
      _saveGoogleAccount(acct);
    }

    return { ok: true, uploaded, downloaded, syncedAt: syncTs, folderId };
  } catch (e) {
    return { ok: false, code: (e && e.code) ? e.code : 'SYNC_FAILED', error: (e && e.message) ? e.message : String(e) };
  } finally {
    _driveSyncBusy = false;
  }
}

async function driveSyncActiveSlot(opts) {
  opts = opts || {};
  if (_driveSyncBusy || !isGoogleSignedIn() || navigator.onLine === false) return false;
  if (!hasValidDriveToken() && opts.silent) return false;
  const activeId = getActiveSaveSlotId();
  const slot = getSaveSlot(activeId);
  if (!slot || !slot.encoded) return false;

  _driveSyncBusy = true;
  try {
    const token = await ensureDriveAccessToken(!opts.silent);
    const folderId = await _driveEnsureFolder(token);
    let fId = slot.driveFileId || '';
    if (!fId) {
      const found = await _driveFindFile(token, folderId, _slotDriveFileName(activeId));
      if (found) fId = found.id;
    }
    const syncTs = Date.now();
    const up = await _driveUploadFile(token, folderId, _slotDriveFileName(activeId), slot.encoded, 'application/octet-stream', fId || '');
    updateSaveSlotDriveMeta(activeId, up.id, syncTs);

    const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
    const st = getSaveSlotsState();
    const fileIds = {};
    SAVE_SLOT_IDS.forEach(id => {
      const s = st.slots[String(id)];
      fileIds[id] = (s && s.driveFileId) || '';
    });
    fileIds[activeId] = up.id;
    const updatedIndex = buildDriveSlotsIndexObject(st, fileIds);
    await _driveUploadFile(
      token,
      folderId,
      GOOGLE_DRIVE_CONFIG.indexFileName,
      JSON.stringify(updatedIndex, null, 2),
      'application/json',
      idxFile ? idxFile.id : ''
    );

    const acct = getGoogleAccount();
    if (acct) {
      acct.lastSyncAt = syncTs;
      _saveGoogleAccount(acct);
    }
    return true;
  } catch (e) {
    return false;
  } finally {
    _driveSyncBusy = false;
  }
}

async function drivePullSlot(slotId, opts) {
  opts = opts || {};
  const id = _normalizeSaveSlotId(slotId);
  if (!isGoogleSignedIn()) return { ok: false, code: 'NOT_SIGNED_IN' };
  if (navigator.onLine === false) return { ok: false, code: 'OFFLINE' };
  try {
    const token = await ensureDriveAccessToken(true);
    const folderId = await _driveEnsureFolder(token);
    const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
    let rMeta = null;
    if (idxFile) {
      try {
        const idx = JSON.parse(await _driveDownloadFile(token, idxFile.id));
        rMeta = idx && idx.slots && idx.slots[String(id)] || null;
      } catch (e) {}
    }
    let fId = (rMeta && rMeta.driveFileId) || '';
    if (!fId) {
      const found = await _driveFindFile(token, folderId, _slotDriveFileName(id));
      if (found) fId = found.id;
    }
    if (!fId) return { ok: false, code: 'NOT_FOUND' };
    const encoded = await _driveDownloadFile(token, fId);
    const now = Date.now();
    const slot = importEncodedToSlot(id, encoded, {
      label: (rMeta && rMeta.label) || _defaultSaveSlotLabel(id),
      isGuest: false,
      updatedAt: (rMeta && rMeta.updatedAt) || now,
      syncedAt: now,
      driveFileId: fId,
      loadNow: !!opts.loadNow
    });
    if (!slot) return { ok: false, code: 'INVALID_DATA' };
    return { ok: true, slot };
  } catch (e) {
    return { ok: false, code: (e && e.code) ? e.code : 'PULL_FAILED', error: (e && e.message) ? e.message : String(e) };
  }
}

async function driveDeleteRemoteSlot(slotId) {
  const id = _normalizeSaveSlotId(slotId);
  if (!isGoogleSignedIn() || navigator.onLine === false) return false;
  try {
    const token = await ensureDriveAccessToken(true);
    const folderId = await _driveEnsureFolder(token);
    const found = await _driveFindFile(token, folderId, _slotDriveFileName(id));
    if (found && found.id) await _driveDeleteFile(token, found.id);
    const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
    const st = getSaveSlotsState();
    const fileIds = {};
    SAVE_SLOT_IDS.forEach(sid => {
      if (sid === id) fileIds[sid] = '';
      else fileIds[sid] = (st.slots[String(sid)] && st.slots[String(sid)].driveFileId) || '';
    });
    const updatedIndex = buildDriveSlotsIndexObject(st, fileIds);
    await _driveUploadFile(
      token,
      folderId,
      GOOGLE_DRIVE_CONFIG.indexFileName,
      JSON.stringify(updatedIndex, null, 2),
      'application/json',
      idxFile ? idxFile.id : ''
    );
    return true;
  } catch (e) {
    return false;
  }
}
