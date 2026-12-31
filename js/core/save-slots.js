/* ══════════════════════════════════════════════════════════════
   SAVE SLOTS ENGINE (3 SLOTS + NATIVE MIRROR + AUTO-SAVE TIMER)
   - Slot 1 is always initialized automatically for initial Guest play
     (and seamlessly migrates existing pre-update saves).
   - Stores encoded .ktb payloads in localStorage and mirrors them to
     Android Documents/KotobaTrainer/kotoba_saveslots.json.
   - Auto-save interval timer only writes/syncs when real progress changed
     (dirty flag) and defers while a live quiz session is running.
   ══════════════════════════════════════════════════════════════ */
const SAVE_SLOTS_KEY = 'kotobaSaveSlots_v1';
const NATIVE_SLOTS_FILE = 'kotoba_saveslots.json';
const SAVE_SLOT_IDS = [1, 2, 3];
const AUTO_SAVE_OPTIONS = [0, 3, 5, 10, 15, 30];

let _saveSlotsCache = null;
let _saveSlotDirty = false;
let _saveSlotInitializing = false;
let _autoSaveTimer = null;
let _lastAutoSaveAt = 0;
let _lastAutoSaveStatus = 'idle'; // 'idle' | 'saved' | 'synced' | 'skipped' | 'error'

function _defaultSaveSlotLabel(slotId) {
  if (slotId === 1) return 'MAIN SAVE';
  if (slotId === 2) return 'SAVE SLOT 2';
  return 'SAVE SLOT 3';
}

function _emptySaveSlotsState() {
  return {
    version: 1,
    activeSlot: 1,
    slots: { '1': null, '2': null, '3': null }
  };
}

function _normalizeSaveSlotId(slotId) {
  const n = Number(slotId);
  return SAVE_SLOT_IDS.includes(n) ? n : 1;
}

function _extractSaveSlotMeta(payload, encodedStr) {
  const p = payload && typeof payload === 'object' ? payload : {};
  const gs = p.globalStats || {};
  const sd = p.shopData || {};
  const customProfMap = p.profiles && typeof p.profiles === 'object' ? p.profiles : {};
  const customProfiles = Object.keys(customProfMap).filter(k => customProfMap[k] && typeof customProfMap[k] === 'object' && !customProfMap[k].builtin).length;

  let totalWords = 0;
  let totalMastered = 0;
  if (p.wordProgress && typeof p.wordProgress === 'object') {
    Object.values(p.wordProgress).forEach(entry => {
      if (!entry || typeof entry !== 'object') return;
      if (typeof entry.coreScore === 'number' || typeof entry.s === 'number' || entry.m === 1 || entry.mastered === true) {
        const sc = typeof entry.coreScore === 'number' ? entry.coreScore : (typeof entry.s === 'number' ? entry.s : 0);
        if (sc >= 37 || entry.m === 1 || entry.mastered === true) totalMastered++;
      } else {
        // Fallback for nested legacy shape if ever encountered
        Object.values(entry).forEach(sub => {
          if (!sub || typeof sub !== 'object') return;
          const sc = typeof sub.coreScore === 'number' ? sub.coreScore : (typeof sub.s === 'number' ? sub.s : 0);
          if (sc >= 37 || sub.m === 1 || sub.mastered === true) totalMastered++;
        });
      }
    });
  }
  Object.values(customProfMap).forEach(pr => {
    const ws = (pr && Array.isArray(pr.words)) ? pr.words : [];
    totalWords += ws.length;
    ws.forEach(w => {
      if (w && typeof isMasteredKotoba === 'function' && isMasteredKotoba(w)) totalMastered++;
      else if (w && (typeof w.coreScore === 'number' && w.coreScore >= 37)) totalMastered++;
    });
  });
  if (p.globalProfile && p.globalProfile.masteredKotoba && typeof p.globalProfile.masteredKotoba === 'object') {
    const gpCount = Object.keys(p.globalProfile.masteredKotoba).filter(k => p.globalProfile.masteredKotoba[k]).length;
    if (gpCount > totalMastered) totalMastered = gpCount;
  }

  const level = typeof gs.level === 'number' ? gs.level : (typeof calcLevel === 'function' ? calcLevel(gs.xp || 0) : 0);
  const rankTitle = (typeof getRankTitle === 'function') ? getRankTitle(level).title : '';
  const sizeBytes = encodedStr ? encodedStr.length : JSON.stringify(p).length;

  return {
    level,
    rankTitle,
    xp: gs.xp || 0,
    coins: sd.coins || 0,
    totalCorrect: gs.totalCorrect || 0,
    totalMastered,
    totalWords,
    customProfiles,
    sessions: Array.isArray(p.sessionHistory) ? p.sessionHistory.length : 0,
    sizeKB: Math.max(1, Math.round(sizeBytes / 1024))
  };
}

function _readSaveSlotsRaw() {
  try {
    const raw = localStorage.getItem(SAVE_SLOTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const state = _emptySaveSlotsState();
    state.activeSlot = _normalizeSaveSlotId(parsed.activeSlot);
    SAVE_SLOT_IDS.forEach(id => {
      const s = parsed.slots && parsed.slots[String(id)];
      if (s && typeof s === 'object' && typeof s.encoded === 'string' && s.encoded.length > 0) {
        state.slots[String(id)] = {
          id,
          label: typeof s.label === 'string' && s.label.trim() ? s.label.trim() : _defaultSaveSlotLabel(id),
          isGuest: s.isGuest !== undefined ? !!s.isGuest : true,
          updatedAt: Number(s.updatedAt) || 0,
          syncedAt: Number(s.syncedAt) || 0,
          driveFileId: typeof s.driveFileId === 'string' ? s.driveFileId : '',
          driveSlotFolderId: typeof s.driveSlotFolderId === 'string' ? s.driveSlotFolderId : '',
          moduleHashes: (s.moduleHashes && typeof s.moduleHashes === 'object' && !Array.isArray(s.moduleHashes)) ? s.moduleHashes : null,
          moduleSizes: (s.moduleSizes && typeof s.moduleSizes === 'object' && !Array.isArray(s.moduleSizes)) ? s.moduleSizes : null,
          meta: (s.meta && typeof s.meta === 'object') ? s.meta : {},
          encoded: s.encoded
        };
      }
    });
    return state;
  } catch (e) {
    console.warn('[Kotoba] readSaveSlotsRaw failed:', e);
    return null;
  }
}

function _writeSaveSlotsState(state) {
  _saveSlotsCache = state;
  try {
    localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('[Kotoba] localStorage saveSlots write failed:', e);
    return false;
  }
  if (typeof HAS_CAPACITOR !== 'undefined' && HAS_CAPACITOR && typeof _fsPlugin === 'function') {
    const FS = _fsPlugin();
    if (FS && typeof initNativeSaveDir === 'function') {
      initNativeSaveDir().then(dir => {
        const p = dir === 'DOCUMENTS' ? (NATIVE_SAVE_SUBDIR + '/' + NATIVE_SLOTS_FILE) : NATIVE_SLOTS_FILE;
        FS.writeFile({ path: p, directory: dir, data: JSON.stringify(state), encoding: 'utf8', recursive: true }).catch(() => {});
      }).catch(() => {});
    }
  }
  return true;
}

async function _readNativeSaveSlots() {
  if (typeof HAS_CAPACITOR === 'undefined' || !HAS_CAPACITOR || typeof _fsPlugin !== 'function') return null;
  const FS = _fsPlugin();
  if (!FS || typeof initNativeSaveDir !== 'function') return null;
  try {
    const dir = await initNativeSaveDir();
    const p = dir === 'DOCUMENTS' ? (NATIVE_SAVE_SUBDIR + '/' + NATIVE_SLOTS_FILE) : NATIVE_SLOTS_FILE;
    const res = await FS.readFile({ path: p, directory: dir, encoding: 'utf8' });
    const parsed = JSON.parse(res.data);
    if (!parsed || typeof parsed !== 'object' || !parsed.slots) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

function getSaveSlotsState() {
  if (!_saveSlotsCache) {
    _saveSlotsCache = _readSaveSlotsRaw() || _emptySaveSlotsState();
  }
  return _saveSlotsCache;
}

function getSaveSlot(slotId) {
  const id = _normalizeSaveSlotId(slotId);
  const st = getSaveSlotsState();
  return st.slots[String(id)] || null;
}

function getActiveSaveSlotId() {
  return _normalizeSaveSlotId(getSaveSlotsState().activeSlot);
}

function findEmptySaveSlotId(excludeId) {
  const ex = Number(excludeId) || 0;
  const st = getSaveSlotsState();
  for (const id of SAVE_SLOT_IDS) {
    if (id === ex) continue;
    const s = st.slots[String(id)];
    if (!s || !s.encoded) return id;
  }
  return null;
}

function setActiveSaveSlotId(slotId) {
  const id = _normalizeSaveSlotId(slotId);
  const st = getSaveSlotsState();
  st.activeSlot = id;
  _writeSaveSlotsState(st);
  return id;
}

function _hasAnyPopulatedSlot(state) {
  if (!state || !state.slots) return false;
  return SAVE_SLOT_IDS.some(id => !!(state.slots[String(id)] && state.slots[String(id)].encoded));
}

async function initSaveSlots() {
  _saveSlotInitializing = true;
  try {
    let st = _readSaveSlotsRaw();
    if (!st && typeof HAS_CAPACITOR !== 'undefined' && HAS_CAPACITOR) {
      const nativeState = await _readNativeSaveSlots();
      if (nativeState) {
        try {
          localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(nativeState));
          st = _readSaveSlotsRaw();
        } catch (e) {}
      }
    }
    if (!st) st = _emptySaveSlotsState();
    _saveSlotsCache = st;

    // Auto-compact any legacy bloated local slot (non-KTB2 or polluted seenKotoba) without losing timestamps/hashes
    let compacted = false;
    if (typeof _decodeData === 'function' && typeof _encodeData === 'function') {
      SAVE_SLOT_IDS.forEach(id => {
        const key = String(id);
        const s = st.slots[key];
        if (!s || !s.encoded) return;
        const isLegacyEnc = !s.encoded.startsWith('KTB2:');
        try {
          const dec = _decodeData(s.encoded.trim());
          if (!dec || typeof dec !== 'object') return;
          const gp = dec.globalProfile;
          const hasBloatedGp = !!(gp && (gp.seenKotoba || gp.masteredKotoba));
          if (!isLegacyEnc && !hasBloatedGp) return;
          if (hasBloatedGp) {
            dec.globalProfile = { name: (gp && gp.name) || 'Player' };
          }
          const reenc = _encodeData(dec);
          if (reenc && (isLegacyEnc || reenc.length < s.encoded.length)) {
            s.encoded = reenc;
            s.meta = _extractSaveSlotMeta(dec, reenc);
            compacted = true;
          }
        } catch (e) {}
      });
      if (compacted) _writeSaveSlotsState(st);
    }

    // Guarantee Slot 1 is initialized for initial Guest / migrated pre-update players
    if (!_hasAnyPopulatedSlot(st) && typeof _buildFullBackupPayload === 'function') {
      const isSigned = (typeof isGoogleSignedIn === 'function') ? isGoogleSignedIn() : false;
      saveCurrentToSlot(1, { label: isSigned ? 'MAIN SAVE' : 'GUEST / MAIN', isGuest: !isSigned, silent: true });
    }
    _saveSlotDirty = false;
    restartAutoSaveTimer();
    return _saveSlotsCache;
  } finally {
    _saveSlotInitializing = false;
  }
}

function saveCurrentToSlot(slotId, opts) {
  opts = opts || {};
  const id = _normalizeSaveSlotId(slotId);
  if (typeof _buildFullBackupPayload !== 'function' || typeof _encodeData !== 'function') return null;
  try {
    const payload = _buildFullBackupPayload();
    const st = getSaveSlotsState();
    const prev = st.slots[String(id)] || null;
    if (opts.onlyIfChanged && prev && prev.encoded && typeof _decodeData === 'function'
      && typeof splitPayloadIntoModules === 'function' && typeof _moduleHashesFromMap === 'function' && typeof _hashesEqual === 'function') {
      try {
        const prevDecoded = _decodeData(prev.encoded.trim());
        if (prevDecoded && typeof prevDecoded === 'object') {
          const prevHashes = _moduleHashesFromMap(splitPayloadIntoModules(prevDecoded));
          const nextHashes = _moduleHashesFromMap(splitPayloadIntoModules(payload));
          if (_hashesEqual(prevHashes, nextHashes)) {
            _saveSlotDirty = false;
            return prev;
          }
        }
      } catch (e) {}
    }
    const encoded = _encodeData(payload);
    if (!encoded) return null;
    const isSigned = (typeof isGoogleSignedIn === 'function') ? isGoogleSignedIn() : false;
    const slot = {
      id,
      label: typeof opts.label === 'string' && opts.label.trim()
        ? opts.label.trim()
        : (prev && prev.label ? prev.label : _defaultSaveSlotLabel(id)),
      isGuest: opts.isGuest !== undefined ? !!opts.isGuest : !isSigned,
      updatedAt: Date.now(),
      syncedAt: prev ? (Number(prev.syncedAt) || 0) : 0,
      driveFileId: prev ? (prev.driveFileId || '') : '',
      driveSlotFolderId: prev ? (prev.driveSlotFolderId || '') : '',
      moduleHashes: prev && prev.moduleHashes ? prev.moduleHashes : null,
      moduleSizes: prev && prev.moduleSizes ? prev.moduleSizes : null,
      meta: _extractSaveSlotMeta(payload, encoded),
      encoded
    };
    st.slots[String(id)] = slot;
    if (opts.setActive !== false) st.activeSlot = id;
    if (!_writeSaveSlotsState(st)) return null;
    _saveSlotDirty = false;
    if (opts.isAuto) {
      _lastAutoSaveAt = slot.updatedAt;
      _lastAutoSaveStatus = 'saved';
    }
    return slot;
  } catch (e) {
    console.warn('[Kotoba] saveCurrentToSlot failed:', e);
    if (opts.isAuto) _lastAutoSaveStatus = 'error';
    return null;
  }
}

function loadFromSlot(slotId, opts) {
  opts = opts || {};
  const id = _normalizeSaveSlotId(slotId);
  const slot = getSaveSlot(id);
  if (!slot || !slot.encoded) return false;
  if (typeof _decodeData !== 'function' || typeof _applyFullBackupPayload !== 'function') return false;
  const decoded = _decodeData(slot.encoded);
  if (!decoded || typeof decoded !== 'object') return false;
  const ok = _applyFullBackupPayload(decoded, appLang === 'jp');
  if (!ok) return false;
  const st = getSaveSlotsState();
  st.activeSlot = id;
  _writeSaveSlotsState(st);
  _saveSlotDirty = false;
  return true;
}

function deleteSaveSlot(slotId) {
  const id = _normalizeSaveSlotId(slotId);
  const st = getSaveSlotsState();
  st.slots[String(id)] = null;
  return _writeSaveSlotsState(st);
}

function resetAllSaveSlots() {
  const st = _emptySaveSlotsState();
  _saveSlotsCache = st;
  _saveSlotDirty = false;
  _writeSaveSlotsState(st);
  if (typeof _buildFullBackupPayload === 'function') {
    const isSigned = (typeof isGoogleSignedIn === 'function') ? isGoogleSignedIn() : false;
    saveCurrentToSlot(1, { label: isSigned ? 'MAIN SAVE' : 'GUEST / MAIN', isGuest: !isSigned, silent: true });
  }
  restartAutoSaveTimer();
  return _saveSlotsCache;
}

function updateSaveSlotDriveMeta(slotId, driveFileId, syncedAt, extra) {
  const id = _normalizeSaveSlotId(slotId);
  const st = getSaveSlotsState();
  const slot = st.slots[String(id)];
  if (!slot) return false;
  if (typeof driveFileId === 'string') slot.driveFileId = driveFileId;
  if (typeof syncedAt === 'number') slot.syncedAt = syncedAt;
  if (extra && typeof extra === 'object') {
    if (typeof extra.driveSlotFolderId === 'string') slot.driveSlotFolderId = extra.driveSlotFolderId;
    if (extra.moduleHashes && typeof extra.moduleHashes === 'object' && !Array.isArray(extra.moduleHashes)) {
      slot.moduleHashes = Object.assign({}, extra.moduleHashes);
    } else if (extra.moduleHashes === null) {
      slot.moduleHashes = null;
    }
    if (extra.moduleSizes && typeof extra.moduleSizes === 'object' && !Array.isArray(extra.moduleSizes)) {
      slot.moduleSizes = Object.assign({}, extra.moduleSizes);
    } else if (extra.moduleSizes === null) {
      slot.moduleSizes = null;
    }
  }
  return _writeSaveSlotsState(st);
}

function importDecodedToSlot(slotId, decoded, opts) {
  opts = opts || {};
  const id = _normalizeSaveSlotId(slotId);
  if (!decoded || typeof decoded !== 'object' || typeof _encodeData !== 'function') return null;
  const encoded = _encodeData(decoded);
  if (!encoded) return null;
  const st = getSaveSlotsState();
  const prev = st.slots[String(id)] || null;
  const isSigned = (typeof isGoogleSignedIn === 'function') ? isGoogleSignedIn() : false;
  const slot = {
    id,
    label: typeof opts.label === 'string' && opts.label.trim()
      ? opts.label.trim()
      : (prev && prev.label ? prev.label : _defaultSaveSlotLabel(id)),
    isGuest: opts.isGuest !== undefined ? !!opts.isGuest : !isSigned,
    updatedAt: Number(opts.updatedAt) || Date.now(),
    syncedAt: Number(opts.syncedAt) || 0,
    driveFileId: typeof opts.driveFileId === 'string' ? opts.driveFileId : (prev ? (prev.driveFileId || '') : ''),
    driveSlotFolderId: typeof opts.driveSlotFolderId === 'string' ? opts.driveSlotFolderId : (prev ? (prev.driveSlotFolderId || '') : ''),
    moduleHashes: (opts.moduleHashes && typeof opts.moduleHashes === 'object' && !Array.isArray(opts.moduleHashes))
      ? Object.assign({}, opts.moduleHashes)
      : (prev && prev.moduleHashes ? prev.moduleHashes : null),
    moduleSizes: (opts.moduleSizes && typeof opts.moduleSizes === 'object' && !Array.isArray(opts.moduleSizes))
      ? Object.assign({}, opts.moduleSizes)
      : (prev && prev.moduleSizes ? prev.moduleSizes : null),
    meta: _extractSaveSlotMeta(decoded, encoded),
    encoded
  };
  st.slots[String(id)] = slot;
  if (opts.setActive) st.activeSlot = id;
  if (!_writeSaveSlotsState(st)) return null;
  if (opts.loadNow) {
    if (!loadFromSlot(id)) return null;
  }
  return slot;
}

function importEncodedToSlot(slotId, encodedStr, opts) {
  opts = opts || {};
  if (!encodedStr || typeof encodedStr !== 'string' || typeof _decodeData !== 'function') return null;
  const decoded = _decodeData(encodedStr.trim());
  if (!decoded || typeof decoded !== 'object') return null;
  return importDecodedToSlot(slotId, decoded, opts);
}

async function exportSlotToKtb(slotId, isJP) {
  const id = _normalizeSaveSlotId(slotId);
  let slot = getSaveSlot(id);
  if (!slot || !slot.encoded) return { method: 'empty' };
  // Ensure exporting the active slot always includes latest live progress
  if (id === getActiveSaveSlotId() && _saveSlotDirty) {
    const refreshed = saveCurrentToSlot(id, { setActive: true });
    if (refreshed) slot = refreshed;
  }
  const filename = `ANKI_ATTACK_Slot${id}_${new Date().toISOString().slice(0, 10)}.ktb`;
  if (typeof exportBackupFile !== 'function') return { method: 'error' };
  let outStr = slot.encoded;
  if (typeof _decodeData === 'function' && typeof _encodeDataCompressed === 'function') {
    const dec = _decodeData(slot.encoded.trim());
    if (dec && typeof dec === 'object') {
      if (dec.globalProfile && typeof dec.globalProfile === 'object') {
        dec.globalProfile = { name: dec.globalProfile.name || 'Player' };
      }
      const gzStr = await _encodeDataCompressed(dec);
      if (gzStr) outStr = gzStr;
    }
  }
  return await exportBackupFile(filename, outStr, 'application/octet-stream', isJP);
}

function markSaveSlotDirty() {
  if (_saveSlotInitializing) return;
  _saveSlotDirty = true;
}

function isSaveSlotDirty() {
  return !!_saveSlotDirty;
}

function getAutoSaveStatus() {
  return {
    intervalMin: typeof autoSaveIntervalMin === 'number' ? autoSaveIntervalMin : 5,
    activeSlot: getActiveSaveSlotId(),
    dirty: !!_saveSlotDirty,
    lastAutoSaveAt: _lastAutoSaveAt,
    status: _lastAutoSaveStatus
  };
}

function _runAutoSaveTick() {
  const min = (typeof autoSaveIntervalMin === 'number') ? autoSaveIntervalMin : 5;
  if (min <= 0) return;
  if (!_saveSlotDirty) {
    _lastAutoSaveStatus = 'skipped';
    return;
  }
  if (window._gameActive) {
    // Defer auto-save until the active quiz session finishes to avoid stutter
    return;
  }
  const activeId = getActiveSaveSlotId();
  const saved = saveCurrentToSlot(activeId, { setActive: true, isAuto: true });
  if (saved && typeof isGoogleSignedIn === 'function' && isGoogleSignedIn() && navigator.onLine !== false) {
    if (typeof driveSyncActiveSlot === 'function' && typeof hasValidDriveToken === 'function' && hasValidDriveToken()) {
      driveSyncActiveSlot({ silent: true }).then(ok => {
        if (ok) _lastAutoSaveStatus = 'synced';
      }).catch(() => {});
    }
  }
}

function restartAutoSaveTimer() {
  if (_autoSaveTimer) {
    clearInterval(_autoSaveTimer);
    _autoSaveTimer = null;
  }
  const min = (typeof autoSaveIntervalMin === 'number') ? autoSaveIntervalMin : 5;
  if (min <= 0) return;
  _autoSaveTimer = setInterval(_runAutoSaveTick, min * 60 * 1000);
}

function setAutoSaveInterval(minutes) {
  const n = Math.max(0, Math.min(60, Number(minutes) || 0));
  if (typeof autoSaveIntervalMin !== 'undefined') autoSaveIntervalMin = n;
  if (typeof saveAllNow === 'function') saveAllNow();
  restartAutoSaveTimer();
  return n;
}

// Keep dirty active slot persisted when tab/app goes to background
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden' && _saveSlotDirty && !_saveSlotInitializing) {
    try { saveCurrentToSlot(getActiveSaveSlotId(), { setActive: true, isAuto: true }); } catch (e) {}
  }
});
window.addEventListener('pagehide', function () {
  if (_saveSlotDirty && !_saveSlotInitializing) {
    try { saveCurrentToSlot(getActiveSaveSlotId(), { setActive: true, isAuto: true }); } catch (e) {}
  }
});
