/* ── SAVE ── */
/* ── PERFORMANCE: debounced save — batches rapid calls into one write per 200ms ── */
let _saveTimer=null, _saveIdle=null;
/* Simpan dijadwalkan 1,5 dtk setelah panggilan pertama dan dijalankan saat browser idle (bukan tepat saat soal berganti / animasi jalan)
   → tidak ada jeda stutter tiap jawaban. Data tetap aman: flush paksa saat app disembunyikan / ditutup / sesi selesai (saveAllNow). */
function saveAll(){
  if(_saveTimer||_saveIdle)return; // already queued
  _saveTimer=setTimeout(function(){
    _saveTimer=null;
    if(window.requestIdleCallback) _saveIdle=requestIdleCallback(function(){ _saveIdle=null; _flushSave(); },{timeout:3000});
    else _flushSave();
  },1500);
}
function saveAllNow(){ // immediate flush (use at session end, navigation)
  if(_saveTimer){clearTimeout(_saveTimer);_saveTimer=null;}
  if(_saveIdle&&window.cancelIdleCallback){cancelIdleCallback(_saveIdle);} _saveIdle=null;
  _flushSave(true);
}
/* Tulis ke localStorage hanya bila isinya berubah dibanding tulisan terakhir (mengurangi I/O sinkron yang berat) */
const _lsLast={};
function _lsSet(k,v){
  let str=JSON.stringify(v);
  if(_lsLast[k]===str) return;
  localStorage.setItem(k,str); _lsLast[k]=str;
}
function _flushSave(now){
  _saveTimer=null;
  try{
    // Profil bawaan (N5–N1) TIDAK disimpan utuh: hanya progresnya (wordProgress) + data tingkat-profil (builtinMeta).
    let _bs=collectBuiltinState(); wordProgress=_bs.wordProgress; builtinMeta=_bs.builtinMeta;
    _lsSet("profiles",customProfilesOnly());
    _lsSet("wordProgress",wordProgress);
    _lsSet("missionView",missionView);
    _lsSet("builtinMeta",builtinMeta);
    _lsSet("globalStats",globalStats);
    _lsSet("globalProfile",globalProfile);
    _lsSet("playedGroups",playedGroups);
    _lsSet("achievements",achievements);
    _lsSet("dailyMissions",dailyMissions);
    _lsSet("dailyReviewMission",dailyReviewMission);
    _lsSet("dailyReviewSelectedSize",dailyReviewSelectedSize);
    _lsSet("sessionHistory",sessionHistory);
    _lsSet("appLang",appLang);
    _lsSet("exportSaveLocation",exportSaveLocation);
    _lsSet("sfxVolume",sfxVolume);
    _lsSet("uiScale",uiScale);
    _lsSet("fontScale",fontScale);
    _lsSet("resetCount",resetCount);
    _lsSet("choiceCount",choiceCount);
    _lsSet("sessionWordLimit",sessionWordLimit);
    _lsSet("randomOptions",randomOptions);
    _lsSet("bamboozleMode",bamboozleMode);
    _lsSet("secondChance",secondChance);
    _lsSet("srsEnabled",srsEnabled);
    _lsSet("hardFocusMode",hardFocusMode);
    _lsSet("revealChoicesMode",revealChoicesMode);
    _lsSet("autoShowMeaningMode",autoShowMeaningMode);
    _lsSet("secretAnswerMode",secretAnswerMode);
    _lsSet("customKotobaMode",customKotobaMode);
    _lsSet("freeRoamMode",freeRoamMode);
    _lsSet("lastCombatTab",lastCombatTab);
    _lsSet("lastMissionSize",lastMissionSize);
    _lsSet("widgetDailyCount",widgetDailyCount);
    _lsSet("uiMode",uiMode);
    _lsSet("sortTileMode",sortTileMode);
    _lsSet("shopData",shopData);
    _lsSet("hardcoreMode",hardcoreMode);
    _lsSet("answerDelay",answerDelay);
    _lsSet("hardcoreTimer",hardcoreTimer);
    _lsSet("glitchBaseChance",glitchBaseChance);
    _lsSet("stepSize",stepSize);
    _lsSet("extVocabEnabled",extVocabEnabled);
    _lsSet("extVocabPercent",extVocabPercent);
    _lsSet("extVocabLevels",extVocabLevels);
    _lsSet("extVocabStatus",extVocabStatus);
    if(typeof _learnedLvlFilter!=='undefined') _lsSet("learnedLvlFilter",_learnedLvlFilter);
  }catch(e){console.warn("saveAll failed:",e);}
  queueNativeSaveSync(!!now); // mirror full save to a real file on device when running as an Android app (no-op in plain browser)
}
/* Flush before page unload so data is never lost */
window.addEventListener("pagehide",saveAllNow);
window.addEventListener("beforeunload",saveAllNow);
document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden") saveAllNow(); });

/* ══════════════════════════════════════════════════════════════
   NATIVE SAVE FILE (Capacitor / Android)
   Mirrors the full backup payload (same shape as the manual Backup &
   Restore export) to a real file on the device, so save data survives
   even if the app's storage/cache gets cleared, and can be found with
   a file manager. Completely inert in a plain browser — HAS_CAPACITOR
   is false there and every function below just returns immediately,
   so localStorage keeps working exactly as it always has.
   ══════════════════════════════════════════════════════════════ */
const HAS_CAPACITOR=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const NATIVE_SAVE_SUBDIR="KotobaTrainer";
const NATIVE_SAVE_FILE="kotoba_savedata.json";
let _nativeSaveDir=null;   // resolved once: "DOCUMENTS" (visible, survives app-data clear) or "DATA" (private fallback)
let _nativeSaveBusy=false;
let _nativeSaveQueued=false;

function _fsPlugin(){ return (HAS_CAPACITOR&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Filesystem)||null; }

async function initNativeSaveDir(){
  if(!HAS_CAPACITOR) return null;
  if(_nativeSaveDir) return _nativeSaveDir;
  const FS=_fsPlugin();
  if(!FS){ _nativeSaveDir="DATA"; return _nativeSaveDir; }
  try{
    if(FS.requestPermissions){ try{ await FS.requestPermissions(); }catch(e){} }
    await FS.mkdir({ path:NATIVE_SAVE_SUBDIR, directory:"DOCUMENTS", recursive:true }).catch(()=>{});
    // Probe-write to confirm Documents is actually usable on this device/Android version
    await FS.writeFile({ path:NATIVE_SAVE_SUBDIR+"/.probe", directory:"DOCUMENTS", data:"1", encoding:"utf8", recursive:true });
    _nativeSaveDir="DOCUMENTS";
  }catch(e){
    _nativeSaveDir="DATA"; // always writable, no permission needed, but private to the app (still a real file)
  }
  return _nativeSaveDir;
}
function _nativeSavePath(dir){ return dir==="DOCUMENTS" ? (NATIVE_SAVE_SUBDIR+"/"+NATIVE_SAVE_FILE) : NATIVE_SAVE_FILE; }

async function writeNativeSave(payloadObj){
  if(!HAS_CAPACITOR) return false;
  const FS=_fsPlugin(); if(!FS) return false;
  try{
    const dir=await initNativeSaveDir();
    await FS.writeFile({ path:_nativeSavePath(dir), directory:dir, data:JSON.stringify(payloadObj), encoding:"utf8", recursive:true });
    return true;
  }catch(e){ console.warn("[Kotoba] native save write failed:",e); return false; }
}
async function readNativeSave(){
  if(!HAS_CAPACITOR) return null;
  const FS=_fsPlugin(); if(!FS) return null;
  try{
    const dir=await initNativeSaveDir();
    const res=await FS.readFile({ path:_nativeSavePath(dir), directory:dir, encoding:"utf8" });
    return JSON.parse(res.data);
  }catch(e){ return null; } // missing on first run — normal, not an error
}
let _nativeSyncTimer=null;
/* Salinan file di perangkat (Android): ditunda 6 dtk supaya pembuatan backup penuh tidak menumpuk saat bermain; now=true → langsung */
function queueNativeSaveSync(now){
  if(!HAS_CAPACITOR) return;
  if(!now){
    if(_nativeSyncTimer) return;
    _nativeSyncTimer=setTimeout(function(){ _nativeSyncTimer=null; queueNativeSaveSync(true); },6000);
    return;
  }
  if(_nativeSyncTimer){ clearTimeout(_nativeSyncTimer); _nativeSyncTimer=null; }
  if(_nativeSaveBusy){ _nativeSaveQueued=true; return; }
  _nativeSaveBusy=true;
  writeNativeSave(_buildFullBackupPayload()).finally(()=>{
    _nativeSaveBusy=false;
    if(_nativeSaveQueued){ _nativeSaveQueued=false; queueNativeSaveSync(true); }
  });
}

/* ── SHARE BACKUP TO GOOGLE DRIVE (Android via OS Share Sheet) ──
   No Google sign-in / OAuth inside the app: on Android we write the backup to a
   temp file and hand it to the native Share Sheet, where the person picks Google
   Drive (or any other app) as the destination — this is the same mechanism apps
   like WhatsApp use for "share to Drive". Requires @capacitor/share to be
   installed; if it isn't (or we're in a plain browser), falls back to a normal
   file download the person can drag into drive.google.com. */
async function shareBackupToDrive(payload, isJP){
  let jsonStr=JSON.stringify(payload, null, 2);
  let filename=`kotoba_backup_${new Date().toISOString().slice(0,10)}.json`;
  if(HAS_CAPACITOR && window.Capacitor.Plugins.Share && window.Capacitor.Plugins.Filesystem){
    const { Filesystem, Share } = window.Capacitor.Plugins;
    await Filesystem.writeFile({ path:filename, directory:"CACHE", data:jsonStr, encoding:"utf8" });
    let uriRes=await Filesystem.getUri({ path:filename, directory:"CACHE" });
    await Share.share({
      title: isJP?'Kotoba バックアップ':'Kotoba Backup',
      text: isJP?'このバックアップファイルを保存してください':'Save this backup file',
      url: uriRes.uri,
      dialogTitle: isJP?'保存先を選択':'Choose where to save'
    });
    return;
  }
  // Fallback: plain browser download (or Share plugin not installed)
  let blob=new Blob([jsonStr],{type:"application/json"});
  let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();
}

/* ══════════════════════════════════════════════════════════════
   EXPORT SAVE LOCATION (Android + browser)
   Lets the person choose WHERE an exported backup file goes, instead of
   it always landing wherever the platform defaults to:
     - HAS_CAPACITOR + exportSaveLocation==='documents' → written straight
       to Documents/KotobaTrainer on the device (same visible folder the
       auto native-save file uses).
     - HAS_CAPACITOR + exportSaveLocation==='ask' (default) → written to a
       temp cache file and handed to the native OS Share Sheet, where the
       person picks the exact app/folder (Files, Drive, Telegram, etc.).
     - Plain browser with File System Access API support → the native
       "Save As" dialog (window.showSaveFilePicker), so the person picks
       the folder and filename directly.
     - Plain browser fallback → normal <a download> click.
   ══════════════════════════════════════════════════════════════ */
async function exportBackupFile(filename, dataStr, mimeType, isJP){
  if(HAS_CAPACITOR && window.Capacitor.Plugins.Filesystem){
    const { Filesystem } = window.Capacitor.Plugins;
    if(exportSaveLocation==="documents"){
      const dir=await initNativeSaveDir();
      const path=dir==="DOCUMENTS" ? (NATIVE_SAVE_SUBDIR+"/"+filename) : filename;
      await Filesystem.writeFile({ path, directory:dir, data:dataStr, encoding:"utf8", recursive:true });
      let human=dir==="DOCUMENTS" ? ("Documents/"+NATIVE_SAVE_SUBDIR+"/"+filename) : filename;
      return { method:"documents", path:human };
    }
    if(window.Capacitor.Plugins.Share){
      const { Share } = window.Capacitor.Plugins;
      await Filesystem.writeFile({ path:filename, directory:"CACHE", data:dataStr, encoding:"utf8" });
      let uriRes=await Filesystem.getUri({ path:filename, directory:"CACHE" });
      await Share.share({
        title: isJP?'Kotoba バックアップ':'Kotoba Backup',
        text: isJP?'このバックアップファイルを保存してください':'Save this backup file',
        url: uriRes.uri,
        dialogTitle: isJP?'保存先を選択':'Choose where to save'
      });
      return { method:"share" };
    }
  }
  if(typeof window.showSaveFilePicker==="function"){
    try{
      let handle=await window.showSaveFilePicker({ suggestedName:filename });
      let writable=await handle.createWritable();
      await writable.write(dataStr);
      await writable.close();
      return { method:"picker" };
    }catch(e){
      if(e && e.name==="AbortError") return { method:"cancelled" };
      // fall through to plain download on any other picker failure
    }
  }
  let blob=new Blob([dataStr],{type:mimeType});
  let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();
  return { method:"download" };
}

/* ── APPLY APP SETTINGS (ui scale + font scale) ── */
function applyAppSettings(){
  document.documentElement.style.setProperty('--app-ui-scale', uiScale);
  document.documentElement.style.setProperty('--app-font-scale', fontScale);
  let app2=document.getElementById("app");
  if(app2){
    app2.style.fontSize=(fontScale*100)+'%';
    app2.style.transform=uiScale===1.0?'':`scale(${uiScale})`;
    app2.style.transformOrigin='top center';
  }
}

/* ── ENCODE / DECODE (Kotoba-specific, not human-readable) ── */
// XOR cipher with a rotating key seeded to this app's identity
const _ENC_KEY="KotobaRhodesIslandProtocol_v3";
function _encodeData(obj){
  try{
    // Use encodeURIComponent to safely convert Unicode/Japanese to Latin-1 safe bytes
    let raw=encodeURIComponent(JSON.stringify(obj));
    let bytes=[];
    for(let i=0;i<raw.length;i++){bytes.push(raw.charCodeAt(i));}
    let k=[..._ENC_KEY].map(c=>c.charCodeAt(0));
    let out=[];
    for(let i=0;i<bytes.length;i++){out.push((bytes[i]^k[i%k.length]^((i*7+13)&0xFF))&0xFF);}
    // Build base64 in chunks to avoid call stack overflow on large arrays
    let str='';
    const CHUNK=8192;
    for(let i=0;i<out.length;i+=CHUNK){str+=String.fromCharCode(...out.slice(i,i+CHUNK));}
    return btoa(str);
  }catch(e){return null;}
}
function _decodeData(encoded){
  try{
    let raw=atob(encoded);
    let bytes=[];
    for(let i=0;i<raw.length;i++){bytes.push(raw.charCodeAt(i));}
    let k=[..._ENC_KEY].map(c=>c.charCodeAt(0));
    let out=[];
    for(let i=0;i<bytes.length;i++){out.push((bytes[i]^k[i%k.length]^((i*7+13)&0xFF))&0xFF);}
    // Try old format FIRST: treat XOR output bytes as raw UTF-8 via TextDecoder
    // (old saves stored raw UTF-8 bytes; decodeURIComponent silently passes them through garbled)
    try{
      let utf8=new TextDecoder('utf-8').decode(new Uint8Array(out));
      let parsed=JSON.parse(utf8);
      if(parsed&&typeof parsed==='object') return parsed;
    }catch(_){}
    // Fall back to new format (encodeURIComponent-wrapped ASCII)
    try{
      let str='';
      const CHUNK=8192;
      for(let i=0;i<out.length;i+=CHUNK){str+=String.fromCharCode(...out.slice(i,i+CHUNK));}
      return JSON.parse(decodeURIComponent(str));
    }catch(_){}
    return null;
  }catch(e){return null;}
}

/* ══════════════════════════════════════════════════════════════
   SAVE ROLLBACK ENGINE (PRE-ADMIN + MANUAL + AUTO CHECKPOINTS)
   Menyimpan hingga 8 snapshot terenkripsi di localStorage (plus mirror Android),
   sehingga pemain bisa kembali ke save sebelum mode Admin / pembelian tidak sengaja.
   ══════════════════════════════════════════════════════════════ */
const ROLLBACK_KEY='kotobaRollbackSlots';
const ROLLBACK_MAX=8;
const NATIVE_ROLLBACK_FILE='kotoba_rollbacks.json';

function getRollbackSlots(){
  try{
    let raw=localStorage.getItem(ROLLBACK_KEY);
    if(!raw) return [];
    let arr=JSON.parse(raw);
    if(!Array.isArray(arr)) return [];
    return arr.filter(s=>s&&typeof s==='object'&&s.id&&s.encoded).sort((a,b)=>(b.ts||0)-(a.ts||0));
  }catch(e){ return []; }
}
function _writeRollbackSlots(slots){
  let list=(Array.isArray(slots)?slots:[]).slice(0,ROLLBACK_MAX);
  for(let attempt=0;attempt<4;attempt++){
    try{
      localStorage.setItem(ROLLBACK_KEY,JSON.stringify(list));
      if(HAS_CAPACITOR){
        let FS=_fsPlugin();
        if(FS) initNativeSaveDir().then(dir=>{
          let p=dir==='DOCUMENTS'?(NATIVE_SAVE_SUBDIR+'/'+NATIVE_ROLLBACK_FILE):NATIVE_ROLLBACK_FILE;
          FS.writeFile({path:p,directory:dir,data:JSON.stringify(list),encoding:'utf8',recursive:true}).catch(()=>{});
        }).catch(()=>{});
      }
      return true;
    }catch(e){
      // QuotaExceeded: buang slot terlama yang tidak di-pin terlebih dahulu
      let idx=-1;
      for(let i=list.length-1;i>=0;i--){ if(!list[i].pinned){ idx=i; break; } }
      if(idx>=0) list.splice(idx,1);
      else if(list.length>1) list.pop();
      else return false;
    }
  }
  return false;
}
async function restoreNativeRollbacksIfMissing(){
  if(!HAS_CAPACITOR) return;
  try{
    if(getRollbackSlots().length>0) return;
    let FS=_fsPlugin(); if(!FS) return;
    let dir=await initNativeSaveDir();
    let p=dir==='DOCUMENTS'?(NATIVE_SAVE_SUBDIR+'/'+NATIVE_ROLLBACK_FILE):NATIVE_ROLLBACK_FILE;
    let res=await FS.readFile({path:p,directory:dir,encoding:'utf8'});
    let arr=JSON.parse(res.data);
    if(Array.isArray(arr)&&arr.length) _writeRollbackSlots(arr);
  }catch(e){}
}
function createRollbackSnapshot(reason, opts){
  opts=opts||{};
  reason=reason||'manual';
  try{
    if(typeof _buildFullBackupPayload!=='function') return null;
    let slots=getRollbackSlots();
    let now=Date.now();
    if(opts.minGapMs>0){
      let prev=slots.find(s=>s.reason===reason);
      if(prev&&(now-(prev.ts||0))<opts.minGapMs) return null;
    }
    let payload=_buildFullBackupPayload();
    let encoded=_encodeData(payload);
    if(!encoded) return null;
    let ownedItems=(shopData.ownedWeapons||[]).length+(shopData.ownedEffects||[]).length+(shopData.ownedEmblems||[]).length+(shopData.ownedSfx||[]).length+(shopData.ownedSpecialEffects||[]).length;
    let slot={
      id:'rb_'+now+'_'+Math.random().toString(36).slice(2,6),
      ts:now,
      reason:reason,
      pinned:!!opts.pinned||(reason==='pre_admin'),
      label:opts.label||'',
      meta:{
        level:globalStats.level||0,
        xp:globalStats.xp||0,
        coins:shopData.coins||0,
        totalCorrect:globalStats.totalCorrect||0,
        ownedItems:ownedItems,
        crownLevel:shopData.crownLevel||0
      },
      encoded:encoded
    };
    slots.unshift(slot);
    // Pastikan maksimal ROLLBACK_MAX slot; pertahankan minimal 1 slot pre_admin terbaru
    while(slots.length>ROLLBACK_MAX){
      let dropIdx=-1;
      for(let i=slots.length-1;i>=0;i--){ if(!slots[i].pinned){ dropIdx=i; break; } }
      if(dropIdx>=0) slots.splice(dropIdx,1);
      else slots.pop();
    }
    if(!_writeRollbackSlots(slots)) return null;
    return slot;
  }catch(e){ console.warn('[Kotoba] createRollbackSnapshot failed:',e); return null; }
}
function restoreRollbackSnapshot(slotId){
  try{
    let slots=getRollbackSlots();
    let target=slots.find(s=>s.id===slotId);
    if(!target) return false;
    let decoded=_decodeData(target.encoded);
    if(!decoded||typeof decoded!=='object') return false;
    // Simpan kondisi saat ini sebagai safety checkpoint sebelum rollback
    createRollbackSnapshot('pre_rollback',{minGapMs:15000});
    let ok=(typeof _applyFullBackupPayload==='function')?_applyFullBackupPayload(decoded, appLang==='jp'):false;
    return !!ok;
  }catch(e){ console.warn('[Kotoba] restoreRollbackSnapshot failed:',e); return false; }
}
function deleteRollbackSnapshot(slotId){
  let slots=getRollbackSlots().filter(s=>s.id!==slotId);
  return _writeRollbackSlots(slots);
}
function getCleanAdminRestoreCoins(){
  return Math.min(50000, Math.round((globalStats.totalCorrect||0)*2.5));
}
function cleanAdminShopReset(){
  try{
    // Backup kondisi sekarang dulu supaya tidak ada data yang hilang permanen
    createRollbackSnapshot('pre_rollback',{});
    let fairCoins=getCleanAdminRestoreCoins();
    shopData={
      coins:fairCoins,
      ownedEffects:["highlight"],
      activeEffect:"highlight",
      ownedSpecialEffects:[],
      specialEffectOn:false,
      activeSpecialEffect:"ascend",
      specialEffectsOn:{},
      ownedSfx:["sfx_default"],
      activeSfx:"sfx_default",
      diamondUnlocked:false,
      ownedEmblems:[],
      activeEmblems:{},
      crownLevel:0,
      crownKotobaBank:0,
      upgrades:{coin:0,xp:0,crit:0,critDmg:0},
      ownedWeapons:[],
      equippedWeapon:null,
      weaponLevels:{},
      weaponEvolved:{},
      crystalSlots:[],
      weaponFxOpacity:1.0,
      weaponFxSize:1.0,
      weaponFxEnabled:{},
      gachaOwned:{},
      gachaHistory:[],
      gachaTotalPulls:0,
      gachaT4Pity:0,
      handgunAmmo:0
    };
    if(typeof saveAllNow==='function') saveAllNow();
    return fairCoins;
  }catch(e){ console.warn('[Kotoba] cleanAdminShopReset failed:',e); return -1; }
}
