/* ══════════════════════════════════════════════════════════════
   GOOGLE LOGIN + GOOGLE DRIVE (drive.file) MODULAR 3-SLOT SYNC
   - Uses each player's own Google Drive (0 server storage cost).
   - Persistent access token cache + silent refresh (no repeated login
     popup on every Sync).
   - Modular delta sync (modular-v2) inside player's Drive:
       ANKI ATTACK - Save Data/
         ├── ANKI_ATTACK_SlotsIndex.json   (manifest + module hashes)
         ├── Slot1/
         │     ├── core.ktb
         │     ├── shop.ktb
         │     ├── history.ktb
         │     ├── vocab_custom.ktb        (only re-uploaded when edited!)
         │     ├── progress_custom.ktb
         │     └── progress_N5..N1.ktb     (only changed levels upload!)
         ├── Slot2/ ...
         └── Slot3/ ...
   - Backward-compatible with legacy v1 monolithic ANKI_ATTACK_Slot1–3.ktb.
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
  slotFolderPrefix: 'Slot',
  scope: 'https://www.googleapis.com/auth/drive.file'
};

const GOOGLE_ACCOUNT_KEY = 'kotobaGoogleAccount_v1';
const GOOGLE_TOKEN_CACHE_KEY = 'kotobaDriveToken_v1';
const GOOGLE_TOKENS_MAP_KEY = 'kotobaDriveTokens_v2';
const GOOGLE_CLIENT_ID_OVERRIDE_KEY = 'ankiGoogleClientId';
const DRIVE_MANIFEST_VERSION = 2;

const CUSTOM_PROFILE_META_KEYS = ['xp', 'group', 'finalTest', 'customGroups'];
const CUSTOM_WORD_PROGRESS_KEYS = [
  'correct', 'wrong', 'streak', 'coreScore', 'interval', 'nextReview',
  'lastSeenAt', 'lastCorrectAt', 'lastWrongAt', 'ease', 'reps', 'lapses',
  'leechCount', 'isLeech', 'mastered', 'mark', 'studyDates', 'history',
  'wrongCount', 'rightCount', 'difficulty', 'stage', 'box', 'srsLevel',
  'due', 'seen', 'attempts', 'bestStreak', 'lastPlayedAt', 'reviewCount'
];
const _BUILTIN_LEVEL_NAMES = ['N5', 'N4', 'N3', 'N2', 'N1'];
const _BUILTIN_EDIT_KEY_SET = new Set(['artiUserId', 'artiUserIdAt', 'artiUserEn', 'artiUserEnAt', 'explUser', 'explUserAt']);
const _CUSTOM_WORD_PROG_SET = new Set(CUSTOM_WORD_PROGRESS_KEYS);
const _CUSTOM_META_KEY_SET = new Set(CUSTOM_PROFILE_META_KEYS);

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

function _accountCacheKey(acct) {
  if (!acct) return '';
  return String(acct.sub || acct.email || '').trim().toLowerCase();
}

function _identitiesMatch(acctA, acctB) {
  if (!acctA || !acctB) return false;
  const subA = String(acctA.sub || '').trim();
  const subB = String(acctB.sub || '').trim();
  if (subA && subB) return subA === subB;
  const emailA = String(acctA.email || '').trim().toLowerCase();
  const emailB = String(acctB.email || '').trim().toLowerCase();
  if (emailA && emailB) return emailA === emailB;
  return false;
}

function _parseJwtPayload(jwt) {
  if (!jwt || typeof jwt !== 'string') return {};
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return {};
    let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const raw = atob(b64);
    try {
      const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
      return JSON.parse(new TextDecoder('utf-8').decode(bytes));
    } catch (e) {
      return JSON.parse(raw);
    }
  } catch (e) {
    return {};
  }
}

function _readTokenCacheMap() {
  try {
    const raw = localStorage.getItem(GOOGLE_TOKENS_MAP_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
  } catch (e) {
    return {};
  }
}

function _writeTokenCacheMap(map) {
  try {
    if (map && Object.keys(map).length > 0) {
      localStorage.setItem(GOOGLE_TOKENS_MAP_KEY, JSON.stringify(map));
    } else {
      localStorage.removeItem(GOOGLE_TOKENS_MAP_KEY);
    }
    localStorage.removeItem(GOOGLE_TOKEN_CACHE_KEY);
  } catch (e) {}
}

function _loadCachedDriveToken(targetKey) {
  try {
    const acct = _googleAccount || _loadGoogleAccount();
    const curKey = String(targetKey || _accountCacheKey(acct) || '').trim().toLowerCase();
    if (!curKey) return false;
    const map = _readTokenCacheMap();
    let obj = map[curKey] || null;
    // Migrate legacy single-account token cache if it matches curKey
    if (!obj) {
      const legacyRaw = localStorage.getItem(GOOGLE_TOKEN_CACHE_KEY);
      if (legacyRaw) {
        const leg = JSON.parse(legacyRaw);
        if (leg && leg.token && (!leg.accountKey || leg.accountKey === curKey)) {
          obj = leg;
        }
      }
    }
    if (!obj || typeof obj.token !== 'string' || !obj.token) return false;
    const exp = Number(obj.expiresAt) || 0;
    if (Date.now() >= exp - 60000) {
      if (map[curKey]) { delete map[curKey]; _writeTokenCacheMap(map); }
      return false;
    }
    if (obj.accountKey && obj.accountKey !== curKey) return false;
    _driveAccessToken = obj.token;
    _driveTokenExpiresAt = exp;
    return true;
  } catch (e) {
    return false;
  }
}

function _saveCachedDriveToken(token, expiresAt, acct) {
  const targetAcct = acct || getGoogleAccount();
  const key = _accountCacheKey(targetAcct);
  const exp = Number(expiresAt) || 0;
  _driveAccessToken = token || '';
  _driveTokenExpiresAt = exp;
  if (!key) return;
  try {
    const map = _readTokenCacheMap();
    if (_driveAccessToken && exp > Date.now()) {
      map[key] = {
        token: _driveAccessToken,
        expiresAt: exp,
        email: (targetAcct && targetAcct.email) || '',
        sub: (targetAcct && targetAcct.sub) || '',
        accountKey: key
      };
    } else {
      delete map[key];
    }
    _writeTokenCacheMap(map);
  } catch (e) {}
}

function _clearCachedDriveToken(targetKey) {
  const curAcct = getGoogleAccount();
  const key = String(targetKey || _accountCacheKey(curAcct) || '').trim().toLowerCase();
  if (!targetKey || key === _accountCacheKey(curAcct)) {
    _driveAccessToken = '';
    _driveTokenExpiresAt = 0;
  }
  try {
    if (key) {
      const map = _readTokenCacheMap();
      if (map[key]) {
        delete map[key];
        _writeTokenCacheMap(map);
      }
    }
    localStorage.removeItem(GOOGLE_TOKEN_CACHE_KEY);
  } catch (e) {}
}

function _buildAccountMismatchError(expectedAcct, actualAcct, actualToken, actualExpiresAt) {
  const err = new Error(`Signed in as ${expectedAcct.email || 'Account A'}, but Google returned ${actualAcct.email || 'a different account'}.`);
  err.code = 'ACCOUNT_MISMATCH';
  err.expectedEmail = (expectedAcct && expectedAcct.email) || '';
  err.expectedName = (expectedAcct && expectedAcct.name) || '';
  err.actualEmail = (actualAcct && actualAcct.email) || '';
  err.actualName = (actualAcct && actualAcct.name) || '';
  err.actualAccount = actualAcct || null;
  err.actualToken = actualToken || '';
  err.actualExpiresAt = Number(actualExpiresAt) || 0;
  return err;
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
  if (_googleAccount && _googleAccount.signedIn) {
    _loadCachedDriveToken();
  }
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
  if (_driveAccessToken && Date.now() < (_driveTokenExpiresAt - 60000)) return true;
  if (!_driveAccessToken && isGoogleSignedIn()) {
    return _loadCachedDriveToken();
  }
  return false;
}

function _isNativeSocialLoginAvailable() {
  return !!(typeof HAS_CAPACITOR !== 'undefined' && HAS_CAPACITOR && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SocialLogin);
}

function _slotDriveFileName(slotId) {
  return `${GOOGLE_DRIVE_CONFIG.slotFilePrefix}${slotId}.ktb`;
}

function _slotDriveFolderName(slotId) {
  return `${GOOGLE_DRIVE_CONFIG.slotFolderPrefix}${slotId}`;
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

async function _resolveTokenIdentity(token, rawProfile, idToken) {
  const prof = (rawProfile && typeof rawProfile === 'object') ? rawProfile : {};
  const claims = _parseJwtPayload(idToken);
  let email = prof.email || claims.email || '';
  let name = prof.name || claims.name || '';
  let picture = prof.imageUrl || prof.picture || claims.picture || '';
  let sub = prof.id || prof.sub || claims.sub || '';
  if (token && (!email || !sub || !name)) {
    const info = await _fetchWebUserInfo(token).catch(() => ({}));
    if (info && typeof info === 'object') {
      email = email || info.email || '';
      name = name || info.name || '';
      picture = picture || info.picture || '';
      sub = sub || info.sub || '';
    }
  }
  return {
    signedIn: true,
    email: String(email || '').trim(),
    name: String(name || (email ? email.split('@')[0] : '') || '').trim(),
    picture: String(picture || '').trim(),
    sub: String(sub || '').trim()
  };
}

async function _requestWebToken(clientId, promptMode, loginHint) {
  await _loadGisScript();
  return new Promise((resolve, reject) => {
    const initCfg = {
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
        const expiresAt = Date.now() + expiresInSec * 1000;
        resolve({ token: resp.access_token, expiresAt });
      },
      error_callback: err => {
        reject(new Error((err && (err.message || err.type)) || 'Google sign-in popup was closed or blocked.'));
      }
    };
    if (loginHint) initCfg.hint = loginHint;
    _driveTokenClient = window.google.accounts.oauth2.initTokenClient(initCfg);
    const reqCfg = { prompt: promptMode };
    if (loginHint) {
      reqCfg.hint = loginHint;
      reqCfg.login_hint = loginHint;
    }
    _driveTokenClient.requestAccessToken(reqCfg);
  });
}

function _extractNativeAccessToken(res) {
  if (!res) return '';
  const direct = res.accessToken;
  if (typeof direct === 'string' && direct) return direct;
  if (direct && typeof direct.token === 'string' && direct.token) return direct.token;
  if (res.result) return _extractNativeAccessToken(res.result);
  return '';
}

function _extractNativeIdToken(res) {
  if (!res) return '';
  if (typeof res.idToken === 'string' && res.idToken) return res.idToken;
  if (typeof res.jwt === 'string' && res.jwt) return res.jwt;
  if (res.result) return _extractNativeIdToken(res.result);
  return '';
}

async function _acquireDriveAuth(interactive, opts) {
  opts = opts || {};
  const expectedAcct = (!opts.forceAccountSelect && isGoogleSignedIn()) ? getGoogleAccount() : null;
  const expectedKey = _accountCacheKey(expectedAcct);

  if (!opts.forceRefresh && !opts.forceAccountSelect && expectedAcct && hasValidDriveToken()) {
    return { token: _driveAccessToken, expiresAt: _driveTokenExpiresAt, account: expectedAcct };
  }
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

    if (!opts.forceAccountSelect) {
      // 1) Try reusing the plugin's persisted access token silently (ONLY if identity matches!)
      if (!opts.forceRefresh && typeof SocialLogin.getAuthorizationCode === 'function') {
        try {
          const authRes = await SocialLogin.getAuthorizationCode({ provider: 'google' });
          const existing = _extractNativeAccessToken(authRes);
          const idTok = _extractNativeIdToken(authRes);
          if (existing) {
            const ident = await _resolveTokenIdentity(existing, null, idTok);
            if (!expectedAcct || _identitiesMatch(expectedAcct, ident)) {
              const exp = Date.now() + 45 * 60 * 1000;
              const merged = expectedAcct ? Object.assign({}, expectedAcct, {
                email: ident.email || expectedAcct.email,
                name: ident.name || expectedAcct.name,
                picture: ident.picture || expectedAcct.picture,
                sub: ident.sub || expectedAcct.sub
              }) : ident;
              _saveGoogleAccount(merged);
              _saveCachedDriveToken(existing, exp, merged);
              return { token: existing, expiresAt: exp, account: merged };
            }
          }
        } catch (e) {}
      }
      // 2) Try silent token refresh via Credential Manager (strictly verify identity!)
      if (typeof SocialLogin.refresh === 'function') {
        try {
          await SocialLogin.refresh({ provider: 'google' });
          if (typeof SocialLogin.getAuthorizationCode === 'function') {
            const refreshedRes = await SocialLogin.getAuthorizationCode({ provider: 'google' });
            const refreshed = _extractNativeAccessToken(refreshedRes);
            const idTok = _extractNativeIdToken(refreshedRes);
            if (refreshed) {
              const exp = Date.now() + 50 * 60 * 1000;
              const ident = await _resolveTokenIdentity(refreshed, null, idTok);
              if (expectedAcct && !_identitiesMatch(expectedAcct, ident)) {
                _clearCachedDriveToken(expectedKey);
                throw _buildAccountMismatchError(expectedAcct, ident, refreshed, exp);
              }
              const merged = expectedAcct ? Object.assign({}, expectedAcct, {
                email: ident.email || expectedAcct.email,
                name: ident.name || expectedAcct.name,
                picture: ident.picture || expectedAcct.picture,
                sub: ident.sub || expectedAcct.sub
              }) : ident;
              _saveGoogleAccount(merged);
              _saveCachedDriveToken(refreshed, exp, merged);
              return { token: refreshed, expiresAt: exp, account: merged };
            }
          }
        } catch (e) {
          if (e && e.code === 'ACCOUNT_MISMATCH') throw e;
        }
      }
      if (!interactive) {
        const err = new Error('TOKEN_EXPIRED');
        err.code = 'TOKEN_EXPIRED';
        throw err;
      }
    }

    // 3) Interactive account picker
    const loginOpts = opts.forceAccountSelect
      ? { scopes: [GOOGLE_DRIVE_CONFIG.scope], forcePrompt: true }
      : {
          scopes: [GOOGLE_DRIVE_CONFIG.scope],
          style: 'bottom',
          filterByAuthorizedAccounts: true,
          autoSelectEnabled: true
        };
    const loginRes = await SocialLogin.login({
      provider: 'google',
      options: loginOpts
    });
    const r = loginRes && loginRes.result ? loginRes.result : {};
    const token = _extractNativeAccessToken(r);
    if (!token) {
      throw new Error('Google Sign-In did not grant Drive access token. Ensure MainActivity & OAuth consent screen are configured.');
    }
    const exp = Date.now() + 50 * 60 * 1000;
    const idTok = _extractNativeIdToken(r);
    const resolved = await _resolveTokenIdentity(token, r.profile || {}, idTok);

    if (expectedAcct && !_identitiesMatch(expectedAcct, resolved)) {
      _clearCachedDriveToken(expectedKey);
      throw _buildAccountMismatchError(expectedAcct, resolved, token, exp);
    }

    const prev = getGoogleAccount();
    const sameAsPrev = !!(prev && _identitiesMatch(prev, resolved));
    const acct = {
      signedIn: true,
      email: resolved.email || (sameAsPrev ? prev.email : ''),
      name: resolved.name || (sameAsPrev ? prev.name : ''),
      picture: resolved.picture || (sameAsPrev ? prev.picture : ''),
      sub: resolved.sub || (sameAsPrev ? prev.sub : ''),
      lastSyncAt: sameAsPrev ? (prev.lastSyncAt || 0) : 0,
      folderId: sameAsPrev ? (prev.folderId || '') : ''
    };
    if (!opts.forceAccountSelect) {
      _saveGoogleAccount(acct);
      _saveCachedDriveToken(token, exp, acct);
    }
    return { token, expiresAt: exp, account: acct };
  }

  // Web browser flow (GIS)
  const hint = (expectedAcct && expectedAcct.email) || '';
  let webAuth;
  if (opts.forceAccountSelect) {
    webAuth = await _requestWebToken(clientId, 'select_account', '');
  } else {
    try {
      webAuth = await _requestWebToken(clientId, '', hint);
    } catch (e) {
      if (!interactive) {
        const err = new Error('TOKEN_EXPIRED');
        err.code = 'TOKEN_EXPIRED';
        throw err;
      }
      webAuth = await _requestWebToken(clientId, 'select_account', hint);
    }
  }
  const resolved = await _resolveTokenIdentity(webAuth.token, null, '');
  if (expectedAcct && !_identitiesMatch(expectedAcct, resolved)) {
    _clearCachedDriveToken(expectedKey);
    throw _buildAccountMismatchError(expectedAcct, resolved, webAuth.token, webAuth.expiresAt);
  }
  const prev = getGoogleAccount();
  const sameAsPrev = !!(prev && _identitiesMatch(prev, resolved));
  const acct = {
    signedIn: true,
    email: resolved.email || (sameAsPrev ? prev.email : ''),
    name: resolved.name || (sameAsPrev ? prev.name : ''),
    picture: resolved.picture || (sameAsPrev ? prev.picture : ''),
    sub: resolved.sub || (sameAsPrev ? prev.sub : ''),
    lastSyncAt: sameAsPrev ? (prev.lastSyncAt || 0) : 0,
    folderId: sameAsPrev ? (prev.folderId || '') : ''
  };
  if (!opts.forceAccountSelect) {
    _saveGoogleAccount(acct);
    _saveCachedDriveToken(webAuth.token, webAuth.expiresAt, acct);
  }
  return { token: webAuth.token, expiresAt: webAuth.expiresAt, account: acct };
}

async function ensureDriveAccessToken(interactive, opts) {
  const auth = await _acquireDriveAuth(interactive, opts);
  return auth.token;
}

async function _withDriveToken(interactive, fn) {
  let token = await ensureDriveAccessToken(interactive);
  try {
    return await fn(token);
  } catch (e) {
    if (e && e.code === 'TOKEN_EXPIRED') {
      _clearCachedDriveToken();
      token = await ensureDriveAccessToken(interactive, { forceRefresh: true });
      return await fn(token);
    }
    throw e;
  }
}

async function driveSignIn(opts) {
  opts = opts || {};
  const clientId = getGoogleClientId();
  if (!clientId && !opts.preAuth) {
    return { ok: false, code: 'GOOGLE_CLIENT_ID_MISSING' };
  }
  if (navigator.onLine === false) {
    return { ok: false, code: 'OFFLINE' };
  }

  try {
    let auth;
    if (opts.preAuth && opts.preAuth.token && opts.preAuth.account) {
      auth = {
        token: opts.preAuth.token,
        expiresAt: Number(opts.preAuth.expiresAt) || (Date.now() + 45 * 60 * 1000),
        account: opts.preAuth.account
      };
    } else {
      auth = await _acquireDriveAuth(true, { forceAccountSelect: true });
    }

    const prevAcct = getGoogleAccount();
    const prevOwner = (typeof getSaveSlotsState === 'function' && getSaveSlotsState().ownerKey) || 'guest';
    const sameAsPrev = !!(prevAcct && _identitiesMatch(prevAcct, auth.account));

    // Fresh account object — NEVER inherit folderId/lastSyncAt from a different Google account!
    const newAcct = {
      signedIn: true,
      email: auth.account.email || '',
      name: auth.account.name || '',
      picture: auth.account.picture || '',
      sub: auth.account.sub || '',
      lastSyncAt: sameAsPrev ? (prevAcct.lastSyncAt || 0) : 0,
      folderId: sameAsPrev ? (prevAcct.folderId || '') : ''
    };

    // Archive previous owner's local slots BEFORE switching active account identity
    if (!sameAsPrev && typeof archiveActiveSaveSlotsToVault === 'function') {
      archiveActiveSaveSlotsToVault(prevOwner);
    }

    _saveGoogleAccount(newAcct);
    _saveCachedDriveToken(auth.token, auth.expiresAt, newAcct);

    // Inspect the newly signed-in account's own Google Drive
    let remote = null;
    try {
      remote = await driveInspectRemoteSlots({ interactive: false });
    } catch (inspectErr) {
      console.warn('[Drive] remote inspect failed:', inspectErr);
    }

    // Switch local save vault strictly to this account
    let switchRes = { switched: false, restoredFromVault: false, carriedGuest: false, needsRemotePull: false };
    const newOwnerKey = 'acct:' + _accountCacheKey(newAcct);
    if (typeof switchSaveSlotsAccount === 'function') {
      switchRes = switchSaveSlotsAccount(newOwnerKey, {
        allowCarryGuest: prevOwner === 'guest',
        hasRemoteSaves: !!(remote && remote.slotsCount > 0),
        defaultPlayerName: newAcct.name || 'Player'
      });
    }

    // Automatically pull this account's Drive saves into its clean local vault when switching to an account with Drive data
    let autoPulled = false;
    if (switchRes.needsRemotePull && remote && remote.index && remote.index.slots) {
      const idx = remote.index;
      const targetLoadId = (idx.activeSlot && idx.slots[String(idx.activeSlot)])
        ? Number(idx.activeSlot)
        : (remote.newestSlot && remote.newestSlot.id ? Number(remote.newestSlot.id) : 1);
      for (const sid of SAVE_SLOT_IDS) {
        const rSlot = idx.slots[String(sid)];
        if (!rSlot) continue;
        const pulled = await drivePullSlot(sid, { loadNow: sid === targetLoadId });
        if (pulled && pulled.ok) autoPulled = true;
      }
      if (autoPulled) {
        const cur = getGoogleAccount();
        if (cur) { cur.lastSyncAt = Date.now(); _saveGoogleAccount(cur); }
      }
    }

    return { ok: true, account: getGoogleAccount(), remote, switchRes, autoPulled };
  } catch (e) {
    return { ok: false, code: e && e.code ? e.code : 'SIGNIN_FAILED', error: (e && e.message) ? e.message : String(e) };
  }
}

async function driveSignOut() {
  const prevAcct = getGoogleAccount();
  const prevKey = _accountCacheKey(prevAcct);
  const prevOwner = (typeof getSaveSlotsState === 'function' && getSaveSlotsState().ownerKey) || 'guest';

  // Archive signed-in account's 3 slots safely & return device to Guest vault
  if (typeof switchSaveSlotsAccount === 'function' && prevOwner !== 'guest') {
    switchSaveSlotsAccount('guest', { allowCarryGuest: false, hasRemoteSaves: false });
  } else if (typeof archiveActiveSaveSlotsToVault === 'function' && prevOwner !== 'guest') {
    archiveActiveSaveSlotsToVault(prevOwner);
  }

  try {
    if (_isNativeSocialLoginAvailable()) {
      await window.Capacitor.Plugins.SocialLogin.logout({ provider: 'google' }).catch(() => {});
    }
  } catch (e) {}
  // Do NOT revoke global Google grant on web so signing back in later stays frictionless
  _clearCachedDriveToken(prevKey);
  _saveGoogleAccount(null);
  return true;
}

/* ══════════════════════════════════════════════════════════════
   MODULAR PAYLOAD SPLITTER, HASHER & REASSEMBLER (modular-v2)
   Splits full save payloads into small independent modules so
   unchanged data (like custom vocabulary) is never re-uploaded.
   ══════════════════════════════════════════════════════════════ */
function _canonicalJson(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(v => v === undefined ? 'null' : _canonicalJson(v)).join(',') + ']';
  const keys = Object.keys(val).filter(k => val[k] !== undefined).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + _canonicalJson(val[k])).join(',') + '}';
}

function _hashModuleObj(obj) {
  const str = _canonicalJson(obj);
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = ((Math.imul(h2, 33)) ^ c) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function _deepCloneVal(v) {
  if (v === undefined) return undefined;
  return JSON.parse(JSON.stringify(v));
}

function _buildBuiltinWordLevelMap() {
  const map = {};
  if (typeof profiles !== 'object' || !profiles) return map;
  _BUILTIN_LEVEL_NAMES.forEach(lvl => {
    const p = profiles[lvl];
    if (!p || !Array.isArray(p.words)) return;
    p.words.forEach(w => {
      if (!w) return;
      const wid = (w.kanji || '') + '|' + (w.hira || '');
      if (wid !== '|') map[wid] = lvl;
    });
  });
  return map;
}

function _makeModuleEntry(key, dataObj) {
  return {
    key,
    fileName: `${key}.ktb`,
    data: dataObj,
    hash: _hashModuleObj(dataObj)
  };
}

function splitPayloadIntoModules(payload) {
  const p = payload && typeof payload === 'object' ? payload : {};
  const modules = {};

  // 1) Core (stats, settings, achievements, missions — excludes _exportedAt & derived seen/mastered maps)
  const coreData = {};
  const reservedTop = new Set(['_exportedAt', 'profiles', 'wordProgress', 'builtinMeta', 'shopData', 'sessionHistory']);
  Object.keys(p).forEach(k => {
    if (!reservedTop.has(k) && p[k] !== undefined) coreData[k] = _deepCloneVal(p[k]);
  });
  if (coreData.globalProfile && typeof coreData.globalProfile === 'object') {
    coreData.globalProfile = { name: coreData.globalProfile.name || 'Player' };
  }
  modules.core = _makeModuleEntry('core', coreData);

  // 2) Shop / cosmetics / coins
  modules.shop = _makeModuleEntry('shop', {
    shopData: p.shopData !== undefined ? _deepCloneVal(p.shopData) : {}
  });

  // 3) Session history
  modules.history = _makeModuleEntry('history', {
    sessionHistory: Array.isArray(p.sessionHistory) ? _deepCloneVal(p.sessionHistory) : []
  });

  // 4 & 5) Custom profiles split into static vocab vs dynamic progress/meta
  const customDefs = {};
  const customMeta = {};
  const customWordProg = {};
  let hasCustomDef = false;
  let hasCustomProg = false;
  const rawProfiles = p.profiles && typeof p.profiles === 'object' ? p.profiles : {};
  Object.keys(rawProfiles).forEach(name => {
    const pr = rawProfiles[name];
    if (!pr || typeof pr !== 'object' || pr.builtin) return;
    hasCustomDef = true;
    const def = {};
    const meta = {};
    let hasMeta = false;
    Object.keys(pr).forEach(k => {
      if (k === 'words' || pr[k] === undefined) return;
      if (_CUSTOM_META_KEY_SET.has(k)) {
        meta[k] = _deepCloneVal(pr[k]);
        hasMeta = true;
      } else {
        def[k] = _deepCloneVal(pr[k]);
      }
    });
    const rawWords = Array.isArray(pr.words) ? pr.words : [];
    const cleanWords = [];
    const profWordProg = {};
    let hasProfWordProg = false;
    rawWords.forEach((w, idx) => {
      if (!w || typeof w !== 'object') {
        cleanWords.push(w);
        return;
      }
      const wDef = {};
      const wProg = {};
      let hasWProg = false;
      Object.keys(w).forEach(k => {
        if (w[k] === undefined) return;
        if (_CUSTOM_WORD_PROG_SET.has(k)) {
          wProg[k] = _deepCloneVal(w[k]);
          hasWProg = true;
        } else {
          wDef[k] = _deepCloneVal(w[k]);
        }
      });
      cleanWords.push(wDef);
      if (hasWProg) {
        profWordProg[String(idx)] = {
          id: (w.kanji || '') + '|' + (w.hira || ''),
          prog: wProg
        };
        hasProfWordProg = true;
      }
    });
    def.words = cleanWords;
    customDefs[name] = def;
    if (hasMeta) {
      customMeta[name] = meta;
      hasCustomProg = true;
    }
    if (hasProfWordProg) {
      customWordProg[name] = profWordProg;
      hasCustomProg = true;
    }
  });
  if (hasCustomDef) {
    modules.vocab_custom = _makeModuleEntry('vocab_custom', { profiles: customDefs });
  }
  if (hasCustomProg) {
    modules.progress_custom = _makeModuleEntry('progress_custom', { meta: customMeta, words: customWordProg });
  }

  // 6) Built-in JLPT progress partitioned by level (N5–N1 + other safety bucket)
  //    AND user edits to built-in meanings/explanations isolated in tiny `vocab_edits.ktb`
  const levelMap = _buildBuiltinWordLevelMap();
  const buckets = {};
  const vocabEdits = {};
  const ensureBucket = lvl => {
    if (!buckets[lvl]) buckets[lvl] = { level: lvl, wordProgress: {}, builtinMeta: {} };
    return buckets[lvl];
  };
  const wp = p.wordProgress && typeof p.wordProgress === 'object' ? p.wordProgress : {};
  Object.keys(wp).forEach(wid => {
    const entry = wp[wid];
    if (!entry || typeof entry !== 'object') return;
    const progOnly = {};
    const editOnly = {};
    let hasProg = false;
    let hasEdit = false;
    Object.keys(entry).forEach(k => {
      if (entry[k] === undefined) return;
      if (_BUILTIN_EDIT_KEY_SET.has(k)) {
        editOnly[k] = _deepCloneVal(entry[k]);
        hasEdit = true;
      } else {
        progOnly[k] = _deepCloneVal(entry[k]);
        hasProg = true;
      }
    });
    if (hasEdit) vocabEdits[wid] = editOnly;
    if (hasProg) {
      const lvl = levelMap[wid] || 'other';
      ensureBucket(lvl).wordProgress[wid] = progOnly;
    }
  });
  const bm = p.builtinMeta && typeof p.builtinMeta === 'object' ? p.builtinMeta : {};
  Object.keys(bm).forEach(name => {
    if (bm[name] === undefined) return;
    const lvl = _BUILTIN_LEVEL_NAMES.includes(name) ? name : 'other';
    ensureBucket(lvl).builtinMeta[name] = _deepCloneVal(bm[name]);
  });
  [..._BUILTIN_LEVEL_NAMES, 'other'].forEach(lvl => {
    const b = buckets[lvl];
    if (!b) return;
    if (Object.keys(b.wordProgress).length === 0 && Object.keys(b.builtinMeta).length === 0) return;
    const key = `progress_${lvl}`;
    modules[key] = _makeModuleEntry(key, b);
  });
  if (Object.keys(vocabEdits).length > 0) {
    modules.vocab_edits = _makeModuleEntry('vocab_edits', { edits: vocabEdits });
  }

  return modules;
}

function reassembleSlotModules(modulesDataMap, exportedAtIso) {
  const m = modulesDataMap && typeof modulesDataMap === 'object' ? modulesDataMap : {};
  const core = (m.core && typeof m.core === 'object') ? _deepCloneVal(m.core) : {};
  const payload = Object.assign({}, core);
  payload._exportedAt = exportedAtIso || new Date().toISOString();

  // Shop & history
  if (m.shop && m.shop.shopData !== undefined) payload.shopData = _deepCloneVal(m.shop.shopData);
  else if (payload.shopData === undefined) payload.shopData = {};
  if (m.history && Array.isArray(m.history.sessionHistory)) payload.sessionHistory = _deepCloneVal(m.history.sessionHistory);
  else if (!Array.isArray(payload.sessionHistory)) payload.sessionHistory = [];

  // Built-in progress & meta
  const wordProgressOut = {};
  const builtinMetaOut = {};
  Object.keys(m).forEach(key => {
    if (key.indexOf('progress_') !== 0 || key === 'progress_custom') return;
    const mod = m[key];
    if (!mod || typeof mod !== 'object') return;
    if (mod.wordProgress && typeof mod.wordProgress === 'object') {
      Object.keys(mod.wordProgress).forEach(wid => {
        wordProgressOut[wid] = Object.assign({}, wordProgressOut[wid] || {}, _deepCloneVal(mod.wordProgress[wid]));
      });
    }
    if (mod.builtinMeta && typeof mod.builtinMeta === 'object') {
      Object.keys(mod.builtinMeta).forEach(name => {
        builtinMetaOut[name] = _deepCloneVal(mod.builtinMeta[name]);
      });
    }
  });
  // Overlay per-word user meaning/explanation edits from vocab_edits.ktb
  if (m.vocab_edits && m.vocab_edits.edits && typeof m.vocab_edits.edits === 'object') {
    Object.keys(m.vocab_edits.edits).forEach(wid => {
      const ed = m.vocab_edits.edits[wid];
      if (!ed || typeof ed !== 'object') return;
      wordProgressOut[wid] = Object.assign({}, wordProgressOut[wid] || {}, _deepCloneVal(ed));
    });
  }
  payload.wordProgress = wordProgressOut;
  payload.builtinMeta = builtinMetaOut;

  // Custom profiles & progress
  const profilesOut = {};
  const vCustom = m.vocab_custom && m.vocab_custom.profiles && typeof m.vocab_custom.profiles === 'object'
    ? m.vocab_custom.profiles
    : {};
  const pCustomMeta = m.progress_custom && m.progress_custom.meta && typeof m.progress_custom.meta === 'object'
    ? m.progress_custom.meta
    : {};
  const pCustomWords = m.progress_custom && m.progress_custom.words && typeof m.progress_custom.words === 'object'
    ? m.progress_custom.words
    : {};

  Object.keys(vCustom).forEach(name => {
    const def = _deepCloneVal(vCustom[name]);
    if (!def || typeof def !== 'object') return;
    const meta = pCustomMeta[name];
    if (meta && typeof meta === 'object') {
      Object.keys(meta).forEach(k => { def[k] = _deepCloneVal(meta[k]); });
    }
    const words = Array.isArray(def.words) ? def.words : [];
    const wProgMap = pCustomWords[name];
    if (wProgMap && typeof wProgMap === 'object') {
      Object.keys(wProgMap).forEach(idxKey => {
        const entry = wProgMap[idxKey];
        if (!entry || !entry.prog || typeof entry.prog !== 'object') return;
        const idx = Number(idxKey);
        let target = null;
        if (!isNaN(idx) && words[idx] && typeof words[idx] === 'object') {
          const curId = (words[idx].kanji || '') + '|' + (words[idx].hira || '');
          if (!entry.id || entry.id === curId) target = words[idx];
        }
        if (!target && entry.id) {
          target = words.find(w => w && typeof w === 'object' && ((w.kanji || '') + '|' + (w.hira || '')) === entry.id) || null;
        }
        if (target) {
          Object.keys(entry.prog).forEach(k => { target[k] = _deepCloneVal(entry.prog[k]); });
        }
      });
    }
    def.words = words;
    profilesOut[name] = def;
  });
  payload.profiles = profilesOut;

  return payload;
}

async function _runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const count = Math.min(Math.max(1, limit), items.length);
  const runners = Array.from({ length: count }, async () => {
    while (nextIdx < items.length) {
      const i = nextIdx++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

function _moduleHashesFromMap(modules) {
  const out = {};
  Object.keys(modules || {}).forEach(k => {
    if (modules[k] && modules[k].hash) out[k] = modules[k].hash;
  });
  return out;
}

function _hashesEqual(a, b) {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  if (ka.length !== kb.length) return false;
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i] || a[ka[i]] !== b[kb[i]]) return false;
  }
  return true;
}

function _isEmptyStarterSlotMeta(slot) {
  const m = (slot && slot.meta) || {};
  return (m.xp || 0) === 0
    && (m.totalCorrect || 0) === 0
    && (m.sessions || 0) === 0
    && (m.totalMastered || 0) === 0
    && (m.customProfiles || 0) === 0
    && (m.coins || 0) === 0;
}

function _remoteModuleHashes(remoteSlot) {
  const out = {};
  if (!remoteSlot || !remoteSlot.modules || typeof remoteSlot.modules !== 'object') return out;
  Object.keys(remoteSlot.modules).forEach(k => {
    const m = remoteSlot.modules[k];
    if (m && m.hash) out[k] = m.hash;
  });
  return out;
}

function _mergeEditPair(out, lEntry, rEntry, valKey, tsKey) {
  const hasL = Object.prototype.hasOwnProperty.call(lEntry, valKey) || Object.prototype.hasOwnProperty.call(lEntry, tsKey);
  const hasR = Object.prototype.hasOwnProperty.call(rEntry, valKey) || Object.prototype.hasOwnProperty.call(rEntry, tsKey);
  if (!hasL && !hasR) return;
  if (hasL && !hasR) {
    if (lEntry[valKey] !== undefined) out[valKey] = _deepCloneVal(lEntry[valKey]);
    if (lEntry[tsKey] !== undefined) out[tsKey] = Number(lEntry[tsKey]) || 0;
    return;
  }
  if (!hasL && hasR) {
    if (rEntry[valKey] !== undefined) out[valKey] = _deepCloneVal(rEntry[valKey]);
    if (rEntry[tsKey] !== undefined) out[tsKey] = Number(rEntry[tsKey]) || 0;
    return;
  }
  const lTs = Number(lEntry[tsKey]) || 0;
  const rTs = Number(rEntry[tsKey]) || 0;
  if (rTs > lTs) {
    out[valKey] = rEntry[valKey] !== undefined ? _deepCloneVal(rEntry[valKey]) : '';
    out[tsKey] = rTs;
  } else if (lTs > rTs) {
    out[valKey] = lEntry[valKey] !== undefined ? _deepCloneVal(lEntry[valKey]) : '';
    out[tsKey] = lTs;
  } else {
    const lVal = typeof lEntry[valKey] === 'string' ? lEntry[valKey] : '';
    const rVal = typeof rEntry[valKey] === 'string' ? rEntry[valKey] : '';
    out[valKey] = (rVal && !lVal) ? rVal : (lVal && !rVal) ? lVal : rVal;
    if (lTs || rTs) out[tsKey] = Math.max(lTs, rTs);
  }
}

function mergeVocabEditsModuleData(localMod, remoteMod) {
  const lEdits = (localMod && localMod.edits && typeof localMod.edits === 'object') ? localMod.edits : {};
  const rEdits = (remoteMod && remoteMod.edits && typeof remoteMod.edits === 'object') ? remoteMod.edits : {};
  const allWids = new Set([...Object.keys(lEdits), ...Object.keys(rEdits)]);
  const merged = {};
  allWids.forEach(wid => {
    const le = (lEdits[wid] && typeof lEdits[wid] === 'object') ? lEdits[wid] : {};
    const re = (rEdits[wid] && typeof rEdits[wid] === 'object') ? rEdits[wid] : {};
    const out = {};
    _mergeEditPair(out, le, re, 'artiUserId', 'artiUserIdAt');
    _mergeEditPair(out, le, re, 'artiUserEn', 'artiUserEnAt');
    _mergeEditPair(out, le, re, 'explUser', 'explUserAt');
    if (Object.keys(out).length > 0) merged[wid] = out;
  });
  return { edits: merged };
}

function mergeProgressModuleData(localMod, remoteMod) {
  const lMod = (localMod && typeof localMod === 'object') ? localMod : {};
  const rMod = (remoteMod && typeof remoteMod === 'object') ? remoteMod : {};
  const lWp = (lMod.wordProgress && typeof lMod.wordProgress === 'object') ? lMod.wordProgress : {};
  const rWp = (rMod.wordProgress && typeof rMod.wordProgress === 'object') ? rMod.wordProgress : {};
  const mergedWp = {};
  const allWids = new Set([...Object.keys(lWp), ...Object.keys(rWp)]);
  allWids.forEach(wid => {
    const le = lWp[wid];
    const re = rWp[wid];
    if (le && !re) { mergedWp[wid] = _deepCloneVal(le); return; }
    if (!le && re) { mergedWp[wid] = _deepCloneVal(re); return; }
    if (!le && !re) return;
    const lSeen = Number(le.lastSeenAt) || 0;
    const rSeen = Number(re.lastSeenAt) || 0;
    const lTot = (Number(le.correct) || 0) + (Number(le.wrong) || 0);
    const rTot = (Number(re.correct) || 0) + (Number(re.wrong) || 0);
    const base = (rSeen > lSeen || (rSeen === lSeen && rTot >= lTot)) ? _deepCloneVal(re) : _deepCloneVal(le);
    const dates = Array.from(new Set([
      ...(Array.isArray(le.studyDates) ? le.studyDates : []),
      ...(Array.isArray(re.studyDates) ? re.studyDates : [])
    ]));
    if (dates.length) base.studyDates = dates;
    // Also reconcile any legacy inline edit fields by timestamp
    _mergeEditPair(base, le, re, 'artiUserId', 'artiUserIdAt');
    _mergeEditPair(base, le, re, 'artiUserEn', 'artiUserEnAt');
    _mergeEditPair(base, le, re, 'explUser', 'explUserAt');
    mergedWp[wid] = base;
  });

  const lBm = (lMod.builtinMeta && typeof lMod.builtinMeta === 'object') ? lMod.builtinMeta : {};
  const rBm = (rMod.builtinMeta && typeof rMod.builtinMeta === 'object') ? rMod.builtinMeta : {};
  const mergedBm = {};
  const allMeta = new Set([...Object.keys(lBm), ...Object.keys(rBm)]);
  allMeta.forEach(name => {
    const lm = lBm[name];
    const rm = rBm[name];
    if (lm && !rm) { mergedBm[name] = _deepCloneVal(lm); return; }
    if (!lm && rm) { mergedBm[name] = _deepCloneVal(rm); return; }
    if (!lm && !rm) return;
    const out = Object.assign({}, _deepCloneVal(lm), _deepCloneVal(rm));
    if (typeof lm.xp === 'number' || typeof rm.xp === 'number') out.xp = Math.max(Number(lm.xp) || 0, Number(rm.xp) || 0);
    if (Array.isArray(lm.customGroups) || Array.isArray(rm.customGroups)) {
      const byName = new Map();
      [...(Array.isArray(lm.customGroups) ? lm.customGroups : []), ...(Array.isArray(rm.customGroups) ? rm.customGroups : [])].forEach(g => {
        if (g && g.name) byName.set(g.name, _deepCloneVal(g));
      });
      out.customGroups = Array.from(byName.values());
    }
    mergedBm[name] = out;
  });

  return {
    level: lMod.level || rMod.level || 'other',
    wordProgress: mergedWp,
    builtinMeta: mergedBm
  };
}

function classifySlotThreeWay(slotId, localSlot, remoteSlot, localModules) {
  if (!localSlot && !remoteSlot) return { action: 'empty', slotId };
  if (localSlot && !remoteSlot) return { action: 'upload', slotId };
  if (!localSlot && remoteSlot) return { action: 'download', slotId };

  const remoteIsModular = !!(remoteSlot.format === 'modular-v2' && remoteSlot.modules && typeof remoteSlot.modules === 'object');
  if (!remoteIsModular) {
    const lEmpty = _isEmptyStarterSlotMeta(localSlot);
    const rEmpty = _isEmptyStarterSlotMeta(remoteSlot);
    if (lEmpty && !rEmpty) return { action: 'download', slotId };
    if (rEmpty && !lEmpty) return { action: 'upload', slotId };
    const lTs = Number(localSlot.updatedAt) || 0;
    const rTs = Number(remoteSlot.updatedAt) || 0;
    if (rTs > lTs + 2000) return { action: 'download', slotId };
    return { action: 'upload', slotId };
  }

  const localHashes = _moduleHashesFromMap(localModules);
  const remoteHashes = _remoteModuleHashes(remoteSlot);
  if (_hashesEqual(localHashes, remoteHashes)) {
    return { action: 'inSync', slotId, remoteHashes };
  }

  const baseHashes = (localSlot.moduleHashes && typeof localSlot.moduleHashes === 'object' && !Array.isArray(localSlot.moduleHashes))
    ? localSlot.moduleHashes
    : null;

  if (baseHashes) {
    const allKeys = new Set([
      ...Object.keys(localHashes),
      ...Object.keys(remoteHashes),
      ...Object.keys(baseHashes)
    ]);
    const localOnly = [];
    const remoteOnly = [];
    const bothChanged = [];
    allKeys.forEach(k => {
      const lH = localHashes[k] || '';
      const rH = remoteHashes[k] || '';
      const bH = baseHashes[k] || '';
      if (lH === rH) return;
      if (lH !== bH && rH === bH) localOnly.push(k);
      else if (lH === bH && rH !== bH) remoteOnly.push(k);
      else bothChanged.push(k);
    });
    const isAutoMergeKey = k => k === 'vocab_edits' || (k.indexOf('progress_') === 0 && k !== 'progress_custom');
    const autoMergeKeys = bothChanged.filter(isAutoMergeKey);
    const hardConflicts = bothChanged.filter(k => !isAutoMergeKey(k));
    if (hardConflicts.length === 0 && autoMergeKeys.length === 0 && localOnly.length > 0 && remoteOnly.length === 0) {
      return { action: 'upload', slotId, localOnly };
    }
    if (hardConflicts.length === 0 && autoMergeKeys.length === 0 && localOnly.length === 0 && remoteOnly.length > 0) {
      return { action: 'download', slotId, remoteOnly };
    }
    if (hardConflicts.length === 0 && (autoMergeKeys.length > 0 || (localOnly.length > 0 && remoteOnly.length > 0))) {
      return { action: 'merge', slotId, localOnly, remoteOnly, autoMergeKeys };
    }
    return { action: 'conflict', slotId, conflictKeys: hardConflicts, localOnly, remoteOnly, autoMergeKeys };
  }

  // No shared base snapshot yet (e.g. brand-new device or offline .ktb import)
  const lEmpty = _isEmptyStarterSlotMeta(localSlot);
  const rEmpty = _isEmptyStarterSlotMeta(remoteSlot);
  if (lEmpty && !rEmpty) return { action: 'download', slotId };
  if (rEmpty && !lEmpty) return { action: 'upload', slotId };
  const diffKeys = Array.from(new Set([...Object.keys(localHashes), ...Object.keys(remoteHashes)]))
    .filter(k => (localHashes[k] || '') !== (remoteHashes[k] || ''));
  return { action: 'conflict', slotId, conflictKeys: diffKeys, localOnly: [], remoteOnly: [], noBase: true };
}

/* ── Google Drive REST API v3 helpers ── */
async function _driveFetch(url, options, token) {
  const opts = Object.assign({}, options || {});
  opts.headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
  const res = await fetch(url, opts);
  if (res.status === 401) {
    _clearCachedDriveToken();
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
      description: 'Modular cloud save data folder managed by ANKI ATTACK.'
    })
  }, token);
  if (!createRes.ok) throw new Error('Failed to create ANKI ATTACK folder in Google Drive.');
  const created = await createRes.json();
  if (acct && created.id) { acct.folderId = created.id; _saveGoogleAccount(acct); }
  return created.id;
}

async function _driveEnsureSlotFolder(token, rootFolderId, slotId, cachedFolderId) {
  if (cachedFolderId) {
    const check = await _driveFetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cachedFolderId)}?fields=id,name,trashed`,
      {},
      token
    );
    if (check.ok) {
      const data = await check.json();
      if (data && data.id && !data.trashed) return data.id;
    }
  }
  const folderName = _slotDriveFolderName(slotId);
  const q = encodeURIComponent(`'${rootFolderId}' in parents and name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const listRes = await _driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5&spaces=drive`,
    {},
    token
  );
  if (listRes.ok) {
    const listData = await listRes.json();
    if (listData.files && listData.files.length > 0) return listData.files[0].id;
  }
  const createRes = await _driveFetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [rootFolderId],
      description: `ANKI ATTACK modular save slot ${slotId}.`
    })
  }, token);
  if (!createRes.ok) throw new Error(`Failed to create ${folderName} folder in Google Drive.`);
  const created = await createRes.json();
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
  const boundary = 'anki_attack_boundary_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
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

/* ── Modular Upload & Download helpers ── */
async function _driveUploadSlotModular(token, rootFolderId, slotId, localSlot, remoteSlot, syncTs) {
  const decoded = _decodeData(localSlot.encoded.trim());
  if (!decoded || typeof decoded !== 'object') {
    throw new Error(`Invalid local save data in Slot ${slotId}.`);
  }
  const localModules = splitPayloadIntoModules(decoded);
  const localKeys = Object.keys(localModules);
  const remoteIsModular = !!(remoteSlot && remoteSlot.format === 'modular-v2' && remoteSlot.modules && typeof remoteSlot.modules === 'object');
  const remoteModules = remoteIsModular ? remoteSlot.modules : {};
  const cachedFolderId = (remoteSlot && remoteSlot.folderId) || localSlot.driveSlotFolderId || '';
  const slotFolderId = await _driveEnsureSlotFolder(token, rootFolderId, slotId, cachedFolderId);

  const outModules = {};
  let uploadedModules = 0;
  let skippedModules = 0;
  let uploadedBytes = 0;

  await _runWithConcurrency(localKeys, 3, async key => {
    const mod = localModules[key];
    const rMod = remoteModules[key];
    if (rMod && rMod.hash === mod.hash && rMod.driveFileId && (!rMod.size || rMod.size < 100000 || key === 'vocab_custom')) {
      outModules[key] = Object.assign({}, rMod);
      skippedModules++;
      return;
    }
    const encoded = (typeof _encodeDataCompressed === 'function')
      ? await _encodeDataCompressed(mod.data)
      : _encodeData(mod.data);
    if (!encoded) throw new Error(`Failed to encode module ${key}.`);
    let fId = (rMod && rMod.driveFileId) || '';
    if (!fId) {
      const found = await _driveFindFile(token, slotFolderId, mod.fileName);
      if (found) fId = found.id;
    }
    const up = await _driveUploadFile(token, slotFolderId, mod.fileName, encoded, 'application/octet-stream', fId || '');
    outModules[key] = {
      fileName: mod.fileName,
      driveFileId: up.id,
      hash: mod.hash,
      size: encoded.length,
      updatedAt: syncTs
    };
    uploadedModules++;
    uploadedBytes += encoded.length;
  });

  // Clean up remote module files that no longer exist locally
  const staleKeys = Object.keys(remoteModules).filter(k => !localModules[k]);
  for (const key of staleKeys) {
    const rMod = remoteModules[key];
    if (rMod && rMod.driveFileId) {
      await _driveDeleteFile(token, rMod.driveFileId).catch(() => {});
    }
  }

  // Delete legacy v1 monolithic file after modular upload succeeds
  if (remoteSlot && !remoteIsModular) {
    const legacyId = remoteSlot.driveFileId || '';
    if (legacyId) {
      await _driveDeleteFile(token, legacyId).catch(() => {});
    } else {
      const legacyFound = await _driveFindFile(token, rootFolderId, _slotDriveFileName(slotId));
      if (legacyFound && legacyFound.id) await _driveDeleteFile(token, legacyFound.id).catch(() => {});
    }
  }

  const moduleHashes = _moduleHashesFromMap(localModules);
  const moduleSizes = {};
  Object.keys(outModules).forEach(k => { moduleSizes[k] = Number(outModules[k].size) || 0; });
  updateSaveSlotDriveMeta(slotId, '', syncTs, { driveSlotFolderId: slotFolderId, moduleHashes, moduleSizes });

  const totalSize = Object.values(outModules).reduce((s, m) => s + (Number(m.size) || 0), 0);
  const slotManifestEntry = {
    id: slotId,
    format: 'modular-v2',
    folderName: _slotDriveFolderName(slotId),
    folderId: slotFolderId,
    label: localSlot.label || _defaultSaveSlotLabel(slotId),
    updatedAt: Number(localSlot.updatedAt) || syncTs,
    totalSize,
    meta: localSlot.meta || {},
    modules: outModules
  };

  const changed = uploadedModules > 0 || staleKeys.length > 0 || !remoteIsModular;
  return { slotManifestEntry, uploadedModules, skippedModules, uploadedBytes, changed };
}

async function _driveDownloadSlotModular(token, rootFolderId, slotId, remoteSlot, localSlot, syncTs, loadNow) {
  if (remoteSlot && remoteSlot.format === 'modular-v2' && remoteSlot.modules && typeof remoteSlot.modules === 'object') {
    let localModules = {};
    if (localSlot && localSlot.encoded) {
      const localDecoded = _decodeData(localSlot.encoded.trim());
      if (localDecoded && typeof localDecoded === 'object') {
        localModules = splitPayloadIntoModules(localDecoded);
      }
    }
    const rModules = remoteSlot.modules;
    const keys = Object.keys(rModules);
    const dataMap = {};
    let downloadedModules = 0;
    let skippedModules = 0;
    let downloadedBytes = 0;

    await _runWithConcurrency(keys, 3, async key => {
      const rMod = rModules[key];
      if (!rMod) return;
      if (localModules[key] && localModules[key].hash === rMod.hash) {
        dataMap[key] = localModules[key].data;
        skippedModules++;
        return;
      }
      let fId = rMod.driveFileId || '';
      if (!fId && remoteSlot.folderId) {
        const found = await _driveFindFile(token, remoteSlot.folderId, rMod.fileName || `${key}.ktb`);
        if (found) fId = found.id;
      }
      if (!fId) throw new Error(`Missing Drive file for module ${key}.`);
      const encoded = await _driveDownloadFile(token, fId);
      const decodedMod = (typeof _decodeDataCompressed === 'function')
        ? await _decodeDataCompressed(encoded.trim())
        : _decodeData(encoded.trim());
      if (!decodedMod || typeof decodedMod !== 'object') {
        throw new Error(`Corrupt module ${key} in Google Drive.`);
      }
      dataMap[key] = decodedMod;
      downloadedModules++;
      downloadedBytes += encoded.length;
    });

    const remoteTs = Number(remoteSlot.updatedAt) || syncTs;
    const fullPayload = reassembleSlotModules(dataMap, new Date(remoteTs).toISOString());
    const moduleHashes = {};
    const moduleSizes = {};
    keys.forEach(k => {
      if (rModules[k] && rModules[k].hash) moduleHashes[k] = rModules[k].hash;
      if (rModules[k] && rModules[k].size) moduleSizes[k] = Number(rModules[k].size) || 0;
    });

    const imported = importDecodedToSlot(slotId, fullPayload, {
      label: remoteSlot.label || _defaultSaveSlotLabel(slotId),
      isGuest: false,
      updatedAt: remoteTs,
      syncedAt: syncTs,
      driveFileId: '',
      driveSlotFolderId: remoteSlot.folderId || '',
      moduleHashes,
      moduleSizes,
      loadNow: !!loadNow
    });
    return { slot: imported, downloadedModules, skippedModules, downloadedBytes };
  }

  // Legacy v1 monolithic fallback
  let fId = (remoteSlot && remoteSlot.driveFileId) || '';
  if (!fId && rootFolderId) {
    const found = await _driveFindFile(token, rootFolderId, _slotDriveFileName(slotId));
    if (found) fId = found.id;
  }
  if (!fId) return { slot: null, downloadedModules: 0, skippedModules: 0, downloadedBytes: 0 };
  const encoded = await _driveDownloadFile(token, fId);
  const decodedLegacy = (typeof _decodeDataCompressed === 'function')
    ? await _decodeDataCompressed(encoded.trim())
    : _decodeData(encoded.trim());
  const imported = decodedLegacy ? importDecodedToSlot(slotId, decodedLegacy, {
    label: (remoteSlot && remoteSlot.label) || _defaultSaveSlotLabel(slotId),
    isGuest: false,
    updatedAt: (remoteSlot && remoteSlot.updatedAt) || syncTs,
    syncedAt: syncTs,
    driveFileId: fId,
    loadNow: !!loadNow
  }) : null;
  return { slot: imported, downloadedModules: imported ? 1 : 0, skippedModules: 0, downloadedBytes: encoded.length };
}

async function _driveMergeSlotModular(token, rootFolderId, slotId, localSlot, localModules, remoteSlot, plan, syncTs, loadNow) {
  const rModules = (remoteSlot && remoteSlot.modules) || {};
  const slotFolderId = await _driveEnsureSlotFolder(
    token,
    rootFolderId,
    slotId,
    (remoteSlot && remoteSlot.folderId) || (localSlot && localSlot.driveSlotFolderId) || ''
  );

  // Start merged payload with local modules except keys updated/removed on remote
  const remoteOnlySet = new Set(plan.remoteOnly || []);
  const mergedDataMap = {};
  Object.keys(localModules).forEach(k => {
    if (!remoteOnlySet.has(k)) mergedDataMap[k] = localModules[k].data;
  });

  // Download remote-only changed modules
  let downloadedModules = 0;
  let downloadedBytes = 0;
  const remoteToFetch = (plan.remoteOnly || []).filter(k => !!rModules[k]);
  await _runWithConcurrency(remoteToFetch, 3, async key => {
    const rMod = rModules[key];
    let fId = rMod.driveFileId || '';
    if (!fId && slotFolderId) {
      const found = await _driveFindFile(token, slotFolderId, rMod.fileName || `${key}.ktb`);
      if (found) fId = found.id;
    }
    if (!fId) throw new Error(`Missing Drive file for module ${key}.`);
    const encoded = await _driveDownloadFile(token, fId);
    const decodedMod = (typeof _decodeDataCompressed === 'function')
      ? await _decodeDataCompressed(encoded.trim())
      : _decodeData(encoded.trim());
    if (!decodedMod || typeof decodedMod !== 'object') {
      throw new Error(`Corrupt module ${key} in Google Drive.`);
    }
    mergedDataMap[key] = decodedMod;
    downloadedModules++;
    downloadedBytes += encoded.length;
  });

  // Carry forward remote entries, then apply local-only uploads/deletes AND per-word auto-merges
  const outModules = {};
  Object.keys(rModules).forEach(k => { outModules[k] = Object.assign({}, rModules[k]); });

  let uploadedModules = 0;
  let uploadedBytes = 0;
  const localOnly = plan.localOnly || [];
  const autoMergeKeys = plan.autoMergeKeys || [];

  // Per-word timestamp auto-merge for vocab_edits & progress_N5..N1
  await _runWithConcurrency(autoMergeKeys, 3, async key => {
    const lMod = localModules[key] ? localModules[key].data : null;
    const rMeta = rModules[key];
    let rMod = null;
    let fId = (rMeta && rMeta.driveFileId) || '';
    if (!fId && slotFolderId) {
      const found = await _driveFindFile(token, slotFolderId, (rMeta && rMeta.fileName) || `${key}.ktb`);
      if (found) fId = found.id;
    }
    if (fId) {
      const encodedR = await _driveDownloadFile(token, fId);
      const decodedR = (typeof _decodeDataCompressed === 'function')
        ? await _decodeDataCompressed(encodedR.trim())
        : _decodeData(encodedR.trim());
      if (decodedR && typeof decodedR === 'object') {
        rMod = decodedR;
        downloadedModules++;
        downloadedBytes += encodedR.length;
      }
    }
    const mergedMod = key === 'vocab_edits'
      ? mergeVocabEditsModuleData(lMod, rMod)
      : mergeProgressModuleData(lMod, rMod);
    mergedDataMap[key] = mergedMod;
    const mergedEntry = _makeModuleEntry(key, mergedMod);
    const encoded = (typeof _encodeDataCompressed === 'function')
      ? await _encodeDataCompressed(mergedEntry.data)
      : _encodeData(mergedEntry.data);
    if (!encoded) throw new Error(`Failed to encode merged module ${key}.`);
    const up = await _driveUploadFile(token, slotFolderId, mergedEntry.fileName, encoded, 'application/octet-stream', fId || '');
    outModules[key] = {
      fileName: mergedEntry.fileName,
      driveFileId: up.id,
      hash: mergedEntry.hash,
      size: encoded.length,
      updatedAt: syncTs
    };
    uploadedModules++;
    uploadedBytes += encoded.length;
  });

  await _runWithConcurrency(localOnly, 3, async key => {
    const mod = localModules[key];
    const rMod = rModules[key];
    if (!mod) {
      if (rMod && rMod.driveFileId) {
        await _driveDeleteFile(token, rMod.driveFileId).catch(() => {});
      }
      delete outModules[key];
      return;
    }
    const encoded = (typeof _encodeDataCompressed === 'function')
      ? await _encodeDataCompressed(mod.data)
      : _encodeData(mod.data);
    if (!encoded) throw new Error(`Failed to encode module ${key}.`);
    let fId = (rMod && rMod.driveFileId) || '';
    if (!fId) {
      const found = await _driveFindFile(token, slotFolderId, mod.fileName);
      if (found) fId = found.id;
    }
    const up = await _driveUploadFile(token, slotFolderId, mod.fileName, encoded, 'application/octet-stream', fId || '');
    outModules[key] = {
      fileName: mod.fileName,
      driveFileId: up.id,
      hash: mod.hash,
      size: encoded.length,
      updatedAt: syncTs
    };
    uploadedModules++;
    uploadedBytes += encoded.length;
  });

  const mergedPayload = reassembleSlotModules(mergedDataMap, new Date(syncTs).toISOString());
  const finalHashes = _moduleHashesFromMap(splitPayloadIntoModules(mergedPayload));
  const moduleSizes = {};
  Object.keys(outModules).forEach(k => { moduleSizes[k] = Number(outModules[k].size) || 0; });
  const totalSize = Object.values(outModules).reduce((s, m) => s + (Number(m.size) || 0), 0);
  const imported = importDecodedToSlot(slotId, mergedPayload, {
    label: (localSlot && localSlot.label) || (remoteSlot && remoteSlot.label) || _defaultSaveSlotLabel(slotId),
    isGuest: false,
    updatedAt: syncTs,
    syncedAt: syncTs,
    driveFileId: '',
    driveSlotFolderId: slotFolderId,
    moduleHashes: finalHashes,
    moduleSizes,
    loadNow: !!loadNow
  });

  const skippedModules = Math.max(0, Object.keys(outModules).length - uploadedModules - downloadedModules);
  const slotManifestEntry = {
    id: slotId,
    format: 'modular-v2',
    folderName: _slotDriveFolderName(slotId),
    folderId: slotFolderId,
    label: (imported && imported.label) || _defaultSaveSlotLabel(slotId),
    updatedAt: syncTs,
    totalSize,
    meta: (imported && imported.meta) || {},
    modules: outModules
  };

  return { slot: imported, slotManifestEntry, uploadedModules, downloadedModules, skippedModules, uploadedBytes, downloadedBytes };
}

/* ── Index helper (pure, testable) ── */
function buildDriveSlotsIndexObject(slotsState, manifestSlotsMap) {
  const acct = getGoogleAccount();
  const outSlots = {};
  SAVE_SLOT_IDS.forEach(id => {
    const key = String(id);
    if (manifestSlotsMap && Object.prototype.hasOwnProperty.call(manifestSlotsMap, key)) {
      outSlots[key] = manifestSlotsMap[key] || null;
      return;
    }
    const s = slotsState && slotsState.slots && slotsState.slots[key];
    if (s && s.encoded) {
      outSlots[key] = {
        id,
        format: 'modular-v2',
        folderName: _slotDriveFolderName(id),
        folderId: s.driveSlotFolderId || '',
        label: s.label || _defaultSaveSlotLabel(id),
        updatedAt: Number(s.updatedAt) || 0,
        meta: s.meta || {},
        modules: {}
      };
    } else {
      outSlots[key] = null;
    }
  });
  return {
    app: 'ANKI ATTACK',
    source: 'Google Drive (drive.file)',
    version: DRIVE_MANIFEST_VERSION,
    format: 'modular-v2',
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
      else if (remote.format !== 'modular-v2') result.upload.push(id);
      else result.inSync.push(id);
    }
  });
  return result;
}

async function driveInspectRemoteSlots(opts) {
  opts = opts || {};
  if (!isGoogleSignedIn()) return null;
  return await _withDriveToken(!!opts.interactive, async token => {
    const folderId = await _driveEnsureFolder(token);
    const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
    if (!idxFile) return { folderId, indexFileId: '', index: null, slotsCount: 0, newestSlot: null };
    const raw = await _driveDownloadFile(token, idxFile.id);
    let index = null;
    try { index = JSON.parse(raw); } catch (e) {}
    const acct = getGoogleAccount();
    if (index && index.accountEmail && acct && acct.email && index.accountEmail.trim().toLowerCase() !== acct.email.trim().toLowerCase()) {
      throw _buildAccountMismatchError(acct, { signedIn: true, email: index.accountEmail, name: '' }, '', 0);
    }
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
  });
}

async function driveSyncAllSlots(opts) {
  opts = opts || {};
  if (_driveSyncBusy) return { ok: false, code: 'BUSY' };
  if (!isGoogleSignedIn()) return { ok: false, code: 'NOT_SIGNED_IN' };
  if (navigator.onLine === false) return { ok: false, code: 'OFFLINE' };

  _driveSyncBusy = true;
  try {
    return await _withDriveToken(!opts.silent, async token => {
      const acct = getGoogleAccount();
      const stCheck = getSaveSlotsState();
      if (typeof getCurrentSaveOwnerKey === 'function' && stCheck.ownerKey && stCheck.ownerKey !== getCurrentSaveOwnerKey()) {
        return { ok: false, code: 'OWNER_MISMATCH', error: 'Local save slot owner does not match the signed-in Google account.' };
      }

      const folderId = await _driveEnsureFolder(token);
      const activeSlotId = getActiveSaveSlotId();

      // Snapshot active slot ONLY if real content changed (prevents untouched HP B from bumping updatedAt!)
      if (!opts.skipLocalSave) {
        saveCurrentToSlot(activeSlotId, { setActive: true, onlyIfChanged: true });
      }

      const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
      let remoteIndex = null;
      if (idxFile) {
        try {
          const raw = await _driveDownloadFile(token, idxFile.id);
          remoteIndex = JSON.parse(raw);
        } catch (e) {}
      }
      if (remoteIndex && remoteIndex.accountEmail && acct && acct.email && remoteIndex.accountEmail.trim().toLowerCase() !== acct.email.trim().toLowerCase()) {
        throw _buildAccountMismatchError(acct, { signedIn: true, email: remoteIndex.accountEmail, name: '' }, '', 0);
      }

      const st = getSaveSlotsState();
      const resolutions = opts.resolutions || {};
      const uploaded = [];
      const downloaded = [];
      const merged = [];
      const conflicts = [];
      let uploadedModules = 0;
      let downloadedModules = 0;
      let skippedModules = 0;
      let uploadedBytes = 0;
      let downloadedBytes = 0;
      let indexChanged = !idxFile || !remoteIndex || remoteIndex.version !== DRIVE_MANIFEST_VERSION;

      const manifestSlots = {};
      SAVE_SLOT_IDS.forEach(id => {
        const key = String(id);
        manifestSlots[key] = (remoteIndex && remoteIndex.slots && remoteIndex.slots[key]) || null;
      });

      const syncTs = Date.now();
      for (const id of SAVE_SLOT_IDS) {
        const key = String(id);
        let lSlot = st.slots[key] || null;
        const rSlot = manifestSlots[key] || null;
        let localModules = null;
        if (lSlot && lSlot.encoded) {
          const decoded = _decodeData(lSlot.encoded.trim());
          if (decoded && typeof decoded === 'object') {
            localModules = splitPayloadIntoModules(decoded);
          }
        }

        const resChoice = resolutions[id] || resolutions[key] || '';
        let plan;
        if (opts.forceUploadAll) {
          plan = lSlot && lSlot.encoded ? { action: 'upload', slotId: id } : { action: 'empty', slotId: id };
        } else if (resChoice === 'local') {
          plan = { action: 'upload', slotId: id };
        } else if (resChoice === 'remote') {
          plan = { action: 'download', slotId: id };
        } else if (resChoice === 'keep_both') {
          const backupId = (typeof findEmptySaveSlotId === 'function') ? findEmptySaveSlotId(id) : null;
          if (!backupId) {
            return { ok: false, code: 'NO_EMPTY_SLOT', error: 'No empty save slot available to keep both copies.' };
          }
          if (lSlot && lSlot.encoded) {
            const bkSlot = importEncodedToSlot(backupId, lSlot.encoded, {
              label: `${lSlot.label || _defaultSaveSlotLabel(id)} (LOCAL)`,
              isGuest: false,
              updatedAt: lSlot.updatedAt || syncTs,
              loadNow: false
            });
            if (bkSlot) {
              const bkUp = await _driveUploadSlotModular(token, folderId, backupId, bkSlot, manifestSlots[String(backupId)], syncTs);
              manifestSlots[String(backupId)] = bkUp.slotManifestEntry;
              uploadedModules += bkUp.uploadedModules;
              skippedModules += bkUp.skippedModules;
              uploadedBytes += bkUp.uploadedBytes;
              indexChanged = true;
              uploaded.push(backupId);
            }
          }
          plan = { action: 'download', slotId: id };
        } else {
          plan = classifySlotThreeWay(id, lSlot, rSlot, localModules);
        }

        if (plan.action === 'empty') continue;

        if (plan.action === 'inSync') {
          const rSizes = {};
          if (rSlot && rSlot.modules) {
            Object.keys(rSlot.modules).forEach(k => { rSizes[k] = Number(rSlot.modules[k].size) || 0; });
          }
          if (lSlot && (!lSlot.moduleHashes || !_hashesEqual(lSlot.moduleHashes, plan.remoteHashes) || !lSlot.moduleSizes)) {
            updateSaveSlotDriveMeta(id, '', syncTs, {
              driveSlotFolderId: (rSlot && rSlot.folderId) || lSlot.driveSlotFolderId || '',
              moduleHashes: plan.remoteHashes,
              moduleSizes: Object.keys(rSizes).length ? rSizes : (lSlot.moduleSizes || null)
            });
          }
          skippedModules += Object.keys(plan.remoteHashes || {}).length;
          continue;
        }

        if (plan.action === 'upload') {
          if (!lSlot || !lSlot.encoded) continue;
          const up = await _driveUploadSlotModular(token, folderId, id, lSlot, rSlot, syncTs);
          manifestSlots[key] = up.slotManifestEntry;
          uploadedModules += up.uploadedModules;
          skippedModules += up.skippedModules;
          uploadedBytes += up.uploadedBytes;
          if (up.changed) indexChanged = true;
          if (up.uploadedModules > 0 || up.changed) uploaded.push(id);
          continue;
        }

        if (plan.action === 'download') {
          if (!rSlot) continue;
          const loadNow = (id === activeSlotId);
          const dl = await _driveDownloadSlotModular(token, folderId, id, rSlot, lSlot, syncTs, loadNow);
          downloadedModules += dl.downloadedModules;
          skippedModules += dl.skippedModules;
          downloadedBytes += dl.downloadedBytes;
          if (dl.slot) downloaded.push(id);
          continue;
        }

        if (plan.action === 'merge') {
          const loadNow = (id === activeSlotId);
          const mg = await _driveMergeSlotModular(token, folderId, id, lSlot, localModules, rSlot, plan, syncTs, loadNow);
          manifestSlots[key] = mg.slotManifestEntry;
          uploadedModules += mg.uploadedModules;
          downloadedModules += mg.downloadedModules;
          skippedModules += mg.skippedModules;
          uploadedBytes += mg.uploadedBytes;
          downloadedBytes += mg.downloadedBytes;
          indexChanged = true;
          if (mg.slot) merged.push(id);
          continue;
        }

        if (plan.action === 'conflict') {
          conflicts.push({
            slotId: id,
            conflictKeys: plan.conflictKeys || [],
            localOnly: plan.localOnly || [],
            remoteOnly: plan.remoteOnly || [],
            noBase: !!plan.noBase,
            localLabel: (lSlot && lSlot.label) || _defaultSaveSlotLabel(id),
            localMeta: (lSlot && lSlot.meta) || {},
            localUpdatedAt: (lSlot && lSlot.updatedAt) || 0,
            remoteLabel: (rSlot && rSlot.label) || _defaultSaveSlotLabel(id),
            remoteMeta: (rSlot && rSlot.meta) || {},
            remoteUpdatedAt: (rSlot && rSlot.updatedAt) || 0,
            backupSlotId: (typeof findEmptySaveSlotId === 'function') ? findEmptySaveSlotId(id) : null
          });
        }
      }

      if (indexChanged) {
        const updatedIndex = buildDriveSlotsIndexObject(getSaveSlotsState(), manifestSlots);
        await _driveUploadFile(
          token,
          folderId,
          GOOGLE_DRIVE_CONFIG.indexFileName,
          JSON.stringify(updatedIndex, null, 2),
          'application/json',
          idxFile ? idxFile.id : ''
        );
      }

      if (conflicts.length === 0) {
        const acct = getGoogleAccount();
        if (acct) {
          acct.lastSyncAt = syncTs;
          _saveGoogleAccount(acct);
        }
      }

      return {
        ok: true,
        uploaded,
        downloaded,
        merged,
        conflicts,
        uploadedModules,
        downloadedModules,
        skippedModules,
        uploadedBytes,
        downloadedBytes,
        indexUpdated: indexChanged,
        syncedAt: syncTs,
        folderId
      };
    });
  } catch (e) {
    if (e && e.code === 'ACCOUNT_MISMATCH') {
      return {
        ok: false,
        code: 'ACCOUNT_MISMATCH',
        error: e.message,
        expectedEmail: e.expectedEmail || '',
        expectedName: e.expectedName || '',
        actualEmail: e.actualEmail || '',
        actualName: e.actualName || '',
        actualAccount: e.actualAccount || null,
        actualToken: e.actualToken || '',
        actualExpiresAt: e.actualExpiresAt || 0
      };
    }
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

  // Fast skip before hitting Drive if every module hash matches last synced base hashes
  const decoded = _decodeData(slot.encoded.trim());
  if (!decoded || typeof decoded !== 'object') return false;
  const localModules = splitPayloadIntoModules(decoded);
  const localHashes = _moduleHashesFromMap(localModules);
  if (slot.moduleHashes && _hashesEqual(localHashes, slot.moduleHashes)) {
    return true;
  }

  _driveSyncBusy = true;
  try {
    return await _withDriveToken(!opts.silent, async token => {
      const folderId = await _driveEnsureFolder(token);
      const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
      let remoteIndex = null;
      if (idxFile) {
        try { remoteIndex = JSON.parse(await _driveDownloadFile(token, idxFile.id)); } catch (e) {}
      }
      const manifestSlots = {};
      SAVE_SLOT_IDS.forEach(id => {
        const key = String(id);
        manifestSlots[key] = (remoteIndex && remoteIndex.slots && remoteIndex.slots[key]) || null;
      });
      const rSlot = manifestSlots[String(activeId)];
      const plan = classifySlotThreeWay(activeId, slot, rSlot, localModules);
      if (plan.action === 'inSync') return true;
      // Never blindly overwrite Drive during background auto-save if remote also changed!
      if (plan.action !== 'upload') return false;

      const syncTs = Date.now();
      const up = await _driveUploadSlotModular(token, folderId, activeId, slot, rSlot, syncTs);
      manifestSlots[String(activeId)] = up.slotManifestEntry;

      if (up.changed || !idxFile || !remoteIndex || remoteIndex.version !== DRIVE_MANIFEST_VERSION) {
        const updatedIndex = buildDriveSlotsIndexObject(getSaveSlotsState(), manifestSlots);
        await _driveUploadFile(
          token,
          folderId,
          GOOGLE_DRIVE_CONFIG.indexFileName,
          JSON.stringify(updatedIndex, null, 2),
          'application/json',
          idxFile ? idxFile.id : ''
        );
      }

      const acct = getGoogleAccount();
      if (acct) {
        acct.lastSyncAt = syncTs;
        _saveGoogleAccount(acct);
      }
      return true;
    });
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
    return await _withDriveToken(true, async token => {
      const folderId = await _driveEnsureFolder(token);
      const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
      let rMeta = null;
      if (idxFile) {
        try {
          const idx = JSON.parse(await _driveDownloadFile(token, idxFile.id));
          rMeta = idx && idx.slots && idx.slots[String(id)] || null;
        } catch (e) {}
      }
      const syncTs = Date.now();
      const lSlot = getSaveSlot(id);
      const dl = await _driveDownloadSlotModular(token, folderId, id, rMeta, lSlot, syncTs, !!opts.loadNow);
      if (!dl.slot) return { ok: false, code: 'NOT_FOUND' };
      return {
        ok: true,
        slot: dl.slot,
        downloadedModules: dl.downloadedModules,
        skippedModules: dl.skippedModules,
        downloadedBytes: dl.downloadedBytes
      };
    });
  } catch (e) {
    if (e && e.code === 'ACCOUNT_MISMATCH') {
      return {
        ok: false,
        code: 'ACCOUNT_MISMATCH',
        error: e.message,
        expectedEmail: e.expectedEmail || '',
        actualEmail: e.actualEmail || '',
        actualAccount: e.actualAccount || null,
        actualToken: e.actualToken || '',
        actualExpiresAt: e.actualExpiresAt || 0
      };
    }
    return { ok: false, code: (e && e.code) ? e.code : 'PULL_FAILED', error: (e && e.message) ? e.message : String(e) };
  }
}

async function driveDeleteRemoteSlot(slotId) {
  const id = _normalizeSaveSlotId(slotId);
  if (!isGoogleSignedIn() || navigator.onLine === false) return false;
  try {
    return await _withDriveToken(true, async token => {
      const folderId = await _driveEnsureFolder(token);
      const idxFile = await _driveFindFile(token, folderId, GOOGLE_DRIVE_CONFIG.indexFileName);
      let remoteIndex = null;
      if (idxFile) {
        try { remoteIndex = JSON.parse(await _driveDownloadFile(token, idxFile.id)); } catch (e) {}
      }
      const rSlot = remoteIndex && remoteIndex.slots && remoteIndex.slots[String(id)];
      if (rSlot && rSlot.folderId) {
        await _driveDeleteFile(token, rSlot.folderId).catch(() => {});
      } else {
        const subFolder = await _driveFindFile(token, folderId, _slotDriveFolderName(id));
        if (subFolder && subFolder.id) await _driveDeleteFile(token, subFolder.id).catch(() => {});
      }
      const legacyFound = await _driveFindFile(token, folderId, _slotDriveFileName(id));
      if (legacyFound && legacyFound.id) await _driveDeleteFile(token, legacyFound.id).catch(() => {});

      const manifestSlots = {};
      SAVE_SLOT_IDS.forEach(sid => {
        const key = String(sid);
        manifestSlots[key] = sid === id ? null : ((remoteIndex && remoteIndex.slots && remoteIndex.slots[key]) || null);
      });
      const updatedIndex = buildDriveSlotsIndexObject(getSaveSlotsState(), manifestSlots);
      await _driveUploadFile(
        token,
        folderId,
        GOOGLE_DRIVE_CONFIG.indexFileName,
        JSON.stringify(updatedIndex, null, 2),
        'application/json',
        idxFile ? idxFile.id : ''
      );
      return true;
    });
  } catch (e) {
    return false;
  }
}
