/* ── ACCOUNT MANAGEMENT & SAVE DATA (formerly Share / Backup) ── */
function _buildFullBackupPayload(){
  // Snapshot every piece of persistent state into one object.
  // Data kata (termasuk penjelasan/grub/jenis/kode mirip) ada di profiles → words dan ikut otomatis.
  let _bs=collectBuiltinState();
  return {
    _version: 12,
    _exportedAt: new Date().toISOString(),
    _appLang: appLang,
    // ── Core data ──
    profiles: customProfilesOnly(),            // profil bawaan tidak disimpan utuh…
    wordProgress: _bs.wordProgress,            // …hanya progres per kata
    builtinMeta: _bs.builtinMeta,              // dan data tingkat-profil (xp, dst)
    globalStats,
    globalProfile: { name: (globalProfile && globalProfile.name) || 'Player' },
    playedGroups,
    achievements,
    dailyMissions,
    dailyReviewMission,
    sessionHistory,
    resetCount,
    // ── Shop / cosmetics ──
    shopData,
    // ── Settings / modifiers ──
    settings: {
      hardcoreMode,
      hardcoreTimer,
      answerDelay,
      stepSize,
      choiceCount,
      sessionWordLimit,
      randomOptions,
      bamboozleMode,
      secondChance,
      srsEnabled,
      hardFocusMode,
      revealChoicesMode,
      autoShowMeaningMode,
      secretAnswerMode,
      customKotobaMode,
      freeRoamMode,
      lastCombatTab,
      lastMissionSize,
      widgetDailyCount,
      extVocabEnabled,
      extVocabPercent,
      extVocabLevels,
      extVocabStatus,
      uiMode,
      sortTileMode,
      glitchBaseChance,
      missionView,
      dailyGoal,
      autoSaveIntervalMin,
      vocabLang,
    },
  };
}

function _applyFullBackupPayload(decoded, isJP){
  try{
    if(decoded.profiles && typeof decoded.profiles==='object'){ profiles=decoded.profiles; migrateWordModel(); }
    wordProgress=(decoded.wordProgress&&typeof decoded.wordProgress==='object')?decoded.wordProgress:{};
    builtinMeta=(decoded.builtinMeta&&typeof decoded.builtinMeta==='object')?decoded.builtinMeta:{};
    if(decoded.globalStats) globalStats=Object.assign({xp:0,level:0,totalCorrect:0,totalSessions:0,grindDays:0,lastDay:''},decoded.globalStats);
    if(decoded.globalProfile) globalProfile=Object.assign({name:'Player',masteredKotoba:{},seenKotoba:{}},decoded.globalProfile);
    if(decoded.playedGroups) playedGroups=decoded.playedGroups;
    if(decoded.achievements) achievements=decoded.achievements;
    if(decoded.dailyMissions) dailyMissions=decoded.dailyMissions;
    if(decoded.dailyReviewMission) dailyReviewMission=Object.assign({date:'',done:false},decoded.dailyReviewMission);
    if(Array.isArray(decoded.sessionHistory)) sessionHistory=decoded.sessionHistory;
    if(typeof decoded.resetCount==='number') resetCount=decoded.resetCount;
    if(decoded.shopData){ shopData=Object.assign({coins:0},decoded.shopData); delete shopData.ownedUIs; delete shopData.activeUI; if(!Array.isArray(shopData.ownedSfx)) shopData.ownedSfx=["sfx_default"]; else if(!shopData.ownedSfx.includes("sfx_default")) shopData.ownedSfx.unshift("sfx_default"); if(!shopData.activeSfx) shopData.activeSfx="sfx_default"; }
    if(decoded.settings){
      let s=decoded.settings;
      if(typeof s.hardcoreMode==='boolean') hardcoreMode=s.hardcoreMode;
      if(typeof s.hardcoreTimer==='number') hardcoreTimer=Math.min(10000,Math.max(2000,s.hardcoreTimer));
      if(typeof s.answerDelay==='number') answerDelay=Math.max(0,s.answerDelay);
      if(typeof s.stepSize==='number') stepSize=Math.max(1,s.stepSize);
      if(typeof s.choiceCount==='number') choiceCount=Math.max(4,Math.min(8,s.choiceCount));
      if(typeof s.sessionWordLimit==='number') sessionWordLimit=Math.max(0,s.sessionWordLimit);
      if(typeof s.randomOptions==='boolean'||typeof s.intenseBenkyouMode==='boolean') randomOptions=!!s.randomOptions||!!s.intenseBenkyouMode;
      if(typeof s.bamboozleMode==='boolean') bamboozleMode=s.bamboozleMode;
      if(typeof s.secondChance==='number') secondChance=Math.max(0,Math.min(100,s.secondChance));
      if(typeof s.srsEnabled==='boolean') srsEnabled=s.srsEnabled;
      if(s.dailyGoal&&typeof s.dailyGoal==='object'){ dailyGoal=Object.assign({target:20,remind:false,lastRemind:''},s.dailyGoal); spSaveGoal(); }
      if(typeof s.hardFocusMode==='boolean') hardFocusMode=s.hardFocusMode;
      if(typeof s.revealChoicesMode==='boolean') revealChoicesMode=s.revealChoicesMode;
      if(typeof s.autoShowMeaningMode==='boolean') autoShowMeaningMode=s.autoShowMeaningMode;
      if(typeof s.secretAnswerMode==='boolean') secretAnswerMode=s.secretAnswerMode;
      if(typeof s.customKotobaMode==='boolean') customKotobaMode=s.customKotobaMode;
      if(typeof s.freeRoamMode==='boolean') freeRoamMode=s.freeRoamMode;
      if(typeof s.lastCombatTab==='string') lastCombatTab=s.lastCombatTab;
      if(typeof s.lastMissionSize==='number') lastMissionSize=s.lastMissionSize;
      if(typeof s.widgetDailyCount==='number') widgetDailyCount=Math.max(5,Math.min(50,s.widgetDailyCount));
      if(typeof s.extVocabEnabled==='boolean') extVocabEnabled=s.extVocabEnabled;
      if(typeof s.extVocabPercent==='number') extVocabPercent=Math.max(5,Math.min(70,s.extVocabPercent));
      if(Array.isArray(s.extVocabLevels)&&s.extVocabLevels.length) extVocabLevels=s.extVocabLevels;
      if(typeof s.extVocabStatus==='string') extVocabStatus=s.extVocabStatus;
      if(typeof s.uiMode==='string') uiMode=s.uiMode;
      if(typeof s.sortTileMode==='string') sortTileMode=s.sortTileMode;
      if(typeof s.glitchBaseChance==='number') glitchBaseChance=s.glitchBaseChance;
      if(s.missionView==='tiles'||s.missionView==='simple'||s.missionView==='list') missionView=s.missionView;
      if(typeof s.autoSaveIntervalMin==='number'){
        autoSaveIntervalMin=Math.max(0,Math.min(60,s.autoSaveIntervalMin));
        if(typeof restartAutoSaveTimer==='function') restartAutoSaveTimer();
      }
      if(s.vocabLang==='en'||s.vocabLang==='id'){
        vocabLang=s.vocabLang;
        if(typeof applyVocabLangToBuiltins==='function') applyVocabLangToBuiltins();
      }
      if(typeof s._appLang==='string') appLang=s._appLang;
    }
    if(typeof decoded._appLang==='string') appLang=decoded._appLang;
    Object.keys(profiles).forEach(pn=>{
      if(!profiles[pn] || typeof profiles[pn]!=='object') delete profiles[pn];
    });
    buildBuiltinProfiles();
    if(decoded.wordProgress||(decoded._version||0)>=12) localStorage.setItem('vocabV3','1'); else localStorage.removeItem('vocabV3');
    if(typeof rebuildGlobalKotobaMaps==='function'){
      rebuildGlobalKotobaMaps();
    } else {
      globalProfile.seenKotoba={}; globalProfile.masteredKotoba={};
    }
    globalStats.level=calcLevel(globalStats.xp);
    saveAllNow();
    if(needsVocabMigration()) setTimeout(()=>showVocabMigrationPrompt(()=>{ if(typeof renderMenu==='function') renderMenu(); }),400);
    return true;
  }catch(e){
    console.error("[Kotoba] restore failed:",e);
    _bkNotify(isJP
      ? '⚠ 復元中にエラーが発生しました：'+(e&&e.message?e.message:e)+' — バックアップファイルが破損しているか、対応していない形式の可能性があります。'
      : '⚠ An error occurred while restoring: '+(e&&e.message?e.message:e)+' — the backup file may be corrupted or in an unsupported format.');
    return false;
  }
}

/* ══════════════════════════════════════════════════════════
   ACCOUNT MANAGEMENT — halaman manajemen akun, 3 save slot,
   Google Drive sync, statistik saat ini & offline .ktb per slot.
   Tetap memakai entry point renderShare() & kelas .bk-root agar
   navigation.js, transisi morph, dan tutorial tetap kompatibel.
   ══════════════════════════════════════════════════════════ */

function _bkToast(msg,tone,long){
  let t=document.createElement('div'); t.className='kl-toast'+(long?' bk-long':''); t.textContent=msg;
  if(tone) t.setAttribute('data-tone',tone);
  document.body.appendChild(t); setTimeout(()=>t.remove(),long?4250:2050);
}
function _bkNotify(msg){ _bkToast(msg,'err',true); try{ if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong(); }catch(e){} }
function _showShareToast(msg,color){ _bkToast(msg,/red/.test(String(color||''))?'err':''); }
function _bkPulse(el){
  if(!el||!el.isConnected) return;
  let p=document.createElement('i'); p.className='kl-pulse'; el.appendChild(p); setTimeout(()=>p.remove(),750);
}

function _amFmtTime(ts){
  if(!ts) return '—';
  let d=new Date(ts);
  if(isNaN(d.getTime())) return '—';
  let pad=n=>String(n).padStart(2,'0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function _amInitials(name){
  let s=String(name||'P').trim();
  if(!s) return 'P';
  let parts=s.split(/\s+/);
  return parts.length>1?(parts[0][0]+parts[1][0]).toUpperCase():s.slice(0,2).toUpperCase();
}

function renderShare(){
  if(typeof window._amIoSlot!=='number'||![1,2,3].includes(window._amIoSlot)){
    window._amIoSlot=(typeof getActiveSaveSlotId==='function')?getActiveSaveSlotId():1;
  }
  _bkRender();
}
window.renderAccountManagement=renderShare;

function _amCollectStatsSnapshot(){
  let unlocked=getAchievements().filter(a=>achievements[a.id]).length;
  let achTotal=getAchievements().length;
  let gRank=getRankTitle(globalStats.level||0);
  let curXp=xpInCurrentLevel(globalStats.xp||0), needXp=xpForLevel((globalStats.level||0)+1);
  let xpPct=Math.min(100,Math.floor((curXp/Math.max(1,needXp))*100));

  let ownedWpns=(shopData.ownedWeapons||[]).filter(id=>typeof WEAPON_ITEMS!=='undefined'&&WEAPON_ITEMS.some(w=>w.id===id));
  let totalWpns=(typeof WEAPON_ITEMS!=='undefined')?WEAPON_ITEMS.length:0;
  let eqId=typeof getEquippedWeaponId==='function'?getEquippedWeaponId():shopData.equippedWeapon;
  let eqObj=(typeof WEAPON_ITEMS!=='undefined'&&eqId)?WEAPON_ITEMS.find(w=>w.id===eqId):null;

  let normFxList=(typeof EFFECT_ITEMS!=='undefined')?EFFECT_ITEMS.filter(i=>!i.special):[];
  let specFxList=(typeof EFFECT_ITEMS!=='undefined')?EFFECT_ITEMS.filter(i=>i.special):[];
  let ownedNormFx=(shopData.ownedEffects||[]).filter(id=>normFxList.some(i=>i.id===id)).length;
  let ownedSpecFx=(shopData.ownedSpecialEffects||[]).filter(id=>specFxList.some(i=>i.id===id)).length;

  let embList=(typeof EMBLEM_ITEMS!=='undefined')?EMBLEM_ITEMS:[];
  let ownedEmb=(shopData.ownedEmblems||[]).filter(id=>embList.some(i=>i.id===id)).length;

  let sfxList=(typeof SFX_ITEMS!=='undefined')?SFX_ITEMS:[];
  let ownedSfx=(shopData.ownedSfx||[]).filter(id=>sfxList.some(i=>i.id===id)).length;

  let badgeList=(typeof GACHA_BADGES!=='undefined')?GACHA_BADGES:[];
  let ownedBadges=(typeof shopData.gachaOwned==='object'&&shopData.gachaOwned)
    ?badgeList.filter(b=>(shopData.gachaOwned[b.id]||0)>0).length:0;

  // Progress per built-in level (N5–N1) & custom profiles
  let builtinRows=[], customRows=[], totalMastered=0, totalWords=0;
  let builtinNames=(typeof BUILTIN_LEVELS!=='undefined')?BUILTIN_LEVELS.map(builtinProfileName):[];
  builtinNames.forEach(n=>{
    let pr=profiles[n]; if(!pr||!pr.builtin) return;
    let ws=pr.words||[], m=ws.filter(w=>isMasteredKotoba(w)).length;
    let lv=calcLevel(pr.xp||0), pct=ws.length?Math.round((m/ws.length)*100):0;
    totalMastered+=m; totalWords+=ws.length;
    builtinRows.push({name:n,lv,m,total:ws.length,pct,color:getRankTitle(lv).color});
  });
  Object.keys(profiles).forEach(n=>{
    let pr=profiles[n]; if(!pr||typeof pr!=='object'||pr.builtin) return;
    let ws=pr.words||[], m=ws.filter(w=>isMasteredKotoba(w)).length;
    let lv=calcLevel(pr.xp||0), pct=ws.length?Math.round((m/ws.length)*100):0;
    totalMastered+=m; totalWords+=ws.length;
    customRows.push({name:n,lv,m,total:ws.length,pct,color:getRankTitle(lv).color,free:!!pr.freeMode});
  });

  return {
    unlocked,achTotal,gRank,curXp,needXp,xpPct,
    ownedWpns:ownedWpns.length,totalWpns,eqName:eqObj?eqObj.name:'',
    ownedNormFx,totalNormFx:normFxList.length,
    ownedSpecFx,totalSpecFx:specFxList.length,
    ownedEmb,totalEmb:embList.length,
    ownedSfx,totalSfx:sfxList.length,
    ownedBadges,totalBadges:badgeList.length,
    crownLv:shopData.crownLevel||0,
    builtinRows,customRows,totalMastered,totalWords,
    sessions:(sessionHistory||[]).length,
    streak:globalStats.grindDays||0
  };
}

function _amIsOnScreen(rootEl){
  return !!(rootEl && rootEl.isConnected && document.querySelector('.bk-root')===rootEl);
}
function _amFmtDelta(res, L){
  let upM=Number(res&&res.uploadedModules)||0, dlM=Number(res&&res.downloadedModules)||0;
  let upB=Number(res&&res.uploadedBytes)||0, dlB=Number(res&&res.downloadedBytes)||0;
  let mergedCount=(res&&Array.isArray(res.merged))?res.merged.length:0;
  if(upM===0 && dlM===0) return L('0 KB · in sync','0 KB · 同期済','0 KB · sudah sinkron');
  let parts=[];
  if(mergedCount>0) parts.push(L('AUTO-MERGED','自動統合','AUTO-MERGE'));
  if(upM>0) parts.push(`↑${upM} mod (${Math.max(1,Math.round(upB/1024))} KB)`);
  if(dlM>0) parts.push(`↓${dlM} mod (${Math.max(1,Math.round(dlB/1024))} KB)`);
  return parts.join(' ');
}

function _bkRender(){
  const isJP=appLang==='jp', L=L3;
  let hadRoot=!!document.querySelector('.bk-root');
  let slotsState=(typeof getSaveSlotsState==='function')?getSaveSlotsState():{activeSlot:1,slots:{'1':null,'2':null,'3':null}};
  let activeSlotId=slotsState.activeSlot||1;
  let ioSlot=(typeof window._amIoSlot==='number'&&[1,2,3].includes(window._amIoSlot))?window._amIoSlot:activeSlotId;
  window._amIoSlot=ioSlot;

  let acct=(typeof getGoogleAccount==='function')?getGoogleAccount():null;
  let signedIn=!!(acct&&acct.signedIn);
  let hasClientId=(typeof getGoogleClientId==='function')&&!!getGoogleClientId();
  let autoStatus=(typeof getAutoSaveStatus==='function')?getAutoSaveStatus():{intervalMin:5,lastAutoSaveAt:0,dirty:false,status:'idle'};
  let st=_amCollectStatsSnapshot();
  let playerName=(globalProfile&&globalProfile.name)?globalProfile.name:'Player';

  let head=ipHeader({
    crumbL:'ANKI ATTACK / '+L('ACCOUNT','アカウント','AKUN'),
    crumbR:'ACCOUNT',
    title:ipEsc(mmT('backup')),
    glyph:isJP?'帳':'A',
    backId:'btn-back-share',
    right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
  });

  /* ── 01 / ACCOUNT & SAVE SLOTS ── */
  let avatarHtml=(signedIn&&acct.picture)
    ? `<img src="${ipEsc(acct.picture)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`
    : `<span>${ipEsc(_amInitials(signedIn?(acct.name||playerName):playerName))}</span>`;

  let acctActions=signedIn
    ? `<div class="am-acct-acts">
        <button id="btn-drive-sync" class="mm-btn dark">${ipIcon('spark')}<span>${L('SYNC TO ACCOUNT','アカウントに同期','SINKRON KE AKUN')}</span></button>
        <button id="btn-drive-check" class="mm-btn ghost">${ipIcon('rollback')}<span>${L('CHECK DRIVE','ドライブ確認','CEK DRIVE')}</span></button>
        <button id="btn-google-switch" class="mm-btn ghost">${ipIcon('user')}<span>${L('SWITCH ACCOUNT','アカウント切替','GANTI AKUN')}</span></button>
        <button id="btn-google-signout" class="mm-btn ghost">${L('SIGN OUT','ログアウト','KELUAR')}</button>
      </div>`
    : `<div class="am-acct-acts">
        <button id="btn-google-signin" class="mm-btn dark">${ipIcon('user')}<span>${L('SIGN IN WITH GOOGLE','Googleでログイン','LOGIN DENGAN GOOGLE')}</span></button>
        ${!hasClientId?`<button id="btn-drive-setup" class="mm-btn ghost">${L('SETUP GUIDE','設定ガイド','PANDUAN SETUP')}</button>`:''}
      </div>`;

  let acctMeta=signedIn
    ? `<div class="am-drive-bar"><span class="mm-chip cyan">GOOGLE DRIVE</span><span>${ipEsc(GOOGLE_DRIVE_CONFIG.folderName)}</span><b>${L('LAST SYNC','最終同期','SINKRON')}: ${_amFmtTime(acct.lastSyncAt)}</b></div>`
    : `<div class="am-drive-bar"><span class="mm-chip">${L('LOCAL GUEST','ローカルゲスト','TAMU LOKAL')}</span><span>${L('Sign in with Google to sync 3 save slots to your own Google Drive.','Googleログインで3つのセーブスロットをGoogleドライブへ同期できます。','Login Google untuk menyinkronkan 3 slot save ke Google Drive pribadimu.')}</span></div>`;

  let acctCard=`<div class="mm-cell"><div class="am-acct">
    <div class="am-acct-top">
      <div class="am-avatar${signedIn?' g':''}">${avatarHtml}</div>
      <div class="am-acct-info">
        <div class="am-name-row">
          <b class="am-name">${ipEsc(playerName)}</b>
          <button id="btn-edit-player-name" class="am-edit-btn" aria-label="${L('Edit player name','プレイヤー名を変更','Ubah nama player')}">${ipIcon('edit')}</button>
        </div>
        <div class="am-sub-row">
          <span class="mm-chip ${signedIn?'green':'amber'}">${signedIn?L('GOOGLE ACCOUNT','GOOGLE連携','AKUN GOOGLE'):L('GUEST MODE','ゲスト','MODE TAMU')}</span>
          ${signedIn&&acct.email?`<span class="am-email">${ipEsc(acct.email)}</span>`:`<span class="am-email">${L('Slot 1 active for initial play','初期プレイはスロット1を使用','Slot 1 dipakai untuk awal bermain')}</span>`}
        </div>
      </div>
      <div class="am-lv-badge" style="--rk:${st.gRank.color};"><i>LV</i><b>${globalStats.level||0}</b></div>
    </div>
    <div class="am-xp-row">
      <span class="am-rk" style="color:${st.gRank.color};">${ipEsc(st.gRank.title)}</span>
      <span class="mm-mini"><i style="width:${st.xpPct}%"></i><b></b></span>
      <span class="am-xp-txt">${fmtNum(st.curXp)}/${fmtNum(st.needXp)}</span>
    </div>
    ${acctActions}
    ${acctMeta}
  </div></div>`;

  // 3 Save Slot Cards
  let slotCards=[1,2,3].map(id=>{
    let s=slotsState.slots[String(id)]||null;
    let isActive=(id===activeSlotId);
    let m=(s&&s.meta)||{};
    let synced=!!(s&&s.syncedAt);
    let badges='';
    if(isActive) badges+=`<span class="mm-chip cyan">${L('ACTIVE','使用中','AKTIF')}</span>`;
    if(s){
      if(s.isGuest&&!signedIn) badges+=`<span class="mm-chip amber">${L('GUEST','ゲスト','TAMU')}</span>`;
      if(synced) badges+=`<span class="mm-chip green">${L('DRIVE','同期済','DRIVE')}</span>`;
      else badges+=`<span class="mm-chip">${L('LOCAL','ローカル','LOKAL')}</span>`;
    } else {
      badges+=`<span class="mm-chip">${L('EMPTY','空き','KOSONG')}</span>`;
    }
    let body=s
      ? (() => {
          let modSizes = (s.moduleSizes && typeof s.moduleSizes === 'object') ? s.moduleSizes : null;
          let modKeys = modSizes ? Object.keys(modSizes) : [];
          let totalDriveBytes = modKeys.reduce((acc, k) => acc + (Number(modSizes[k]) || 0), 0);
          let dispSizeKB = totalDriveBytes > 0 ? Math.max(1, Math.round(totalDriveBytes / 1024)) : (m.sizeKB || 1);
          let modLine = modKeys.length
            ? `<div class="am-slot-mods">${modKeys.map(k => `<span>${ipEsc(k.replace('progress_','').replace('vocab_custom','vocab'))} <b>${((Number(modSizes[k])||0)/1024).toFixed(1)}K</b></span>`).join('')}</div>`
            : '';
          return `<div class="am-slot-stats">
          <span><b>LV ${fmtNum(m.level||0)}</b>${L('LEVEL','LV','LEVEL')}</span>
          <span><b style="color:var(--mm-amber);">${fmtNum(m.coins||0)}</b>${L('COINS','コイン','KOIN')}</span>
          <span><b>${fmtNum(m.totalMastered||0)}</b>${L('MASTERED','習得','DIKUASAI')}</span>
          <span><b>${fmtNum(dispSizeKB)} KB</b>${L('SIZE','容量','UKURAN')}</span>
        </div>
        <div class="am-slot-time">${L('SAVED','保存','SIMPAN')}: <b>${_amFmtTime(s.updatedAt)}</b>${synced?` · ${L('DRIVE','同期','DRIVE')}: <b>${_amFmtTime(s.syncedAt)}</b>`:''}</div>${modLine}`;
        })()
      : `<div class="am-slot-empty">${L('No save data stored in this slot yet.','このスロットにはまだセーブデータがありません。','Belum ada data tersimpan di slot ini.')}</div>`;

    return `<div class="mm-cell"><div class="am-slot${isActive?' active':''}${!s?' empty':''}" data-slot="${id}">
      <div class="am-slot-h">
        <div class="am-slot-title"><em>0${id}</em><b>${L('SLOT','スロット','SLOT')} ${id}</b><span>${ipEsc(s?s.label:_defaultSaveSlotLabel(id))}</span></div>
        <div class="am-slot-badges">${badges}</div>
      </div>
      ${body}
      <div class="am-slot-acts">
        <button class="mm-btn ${isActive?'dark':''}" data-slot-save="${id}">${ipIcon('check')}<span>${L('SAVE','保存','SIMPAN')}</span></button>
        <button class="mm-btn ghost" data-slot-load="${id}" ${s?'':'disabled'}>${ipIcon('play')}<span>${L('LOAD','読込','MUAT')}</span></button>
        <button class="mm-btn ghost dng-text" data-slot-del="${id}" ${s?'':'disabled'}>${ipIcon('trash')}<span>${L('DELETE','削除','HAPUS')}</span></button>
      </div>
    </div></div>`;
  }).join('');

  // Auto-save interval selector
  let autoIntervals=(typeof AUTO_SAVE_OPTIONS!=='undefined')?AUTO_SAVE_OPTIONS:[0,3,5,10,15,30];
  let curAuto=autoStatus.intervalMin||0;
  let autoPills=autoIntervals.map(min=>{
    let lbl=min===0?L('OFF','OFF','MATI'):(min+'M');
    return `<button type="button" class="mm-pill${curAuto===min?' on':''}" data-autosave-min="${min}">${lbl}</button>`;
  }).join('');
  let autoCard=`<div class="mm-cell"><div class="am-autosave">
    <div class="am-as-h">
      <span>${L('AUTO-SAVE INTERVAL','自動保存間隔','INTERVAL AUTO-SAVE')}</span>
      <span class="mm-chip ${curAuto>0?'green':''}">${curAuto>0?L('EVERY '+curAuto+'M',curAuto+'分ごと','TIAP '+curAuto+'M'):L('OFF','OFF','MATI')}</span>
    </div>
    <div class="am-as-pills">${autoPills}</div>
    <div class="am-as-note">${L('Saves to ACTIVE Slot','使用中スロットへ自動保存','Menyimpan otomatis ke Slot AKTIF')} <b>0${activeSlotId}</b>${signedIn?` + ${L('auto-syncs to Google Drive','Googleドライブにも自動同期','sinkron otomatis ke Google Drive')}`:''}. ${L('Last auto-save','最終自動保存','Auto-save terakhir')}: <b>${_amFmtTime(autoStatus.lastAutoSaveAt)}</b>${autoStatus.dirty?` · <em class="am-dirty">${L('UNSAVED CHANGES','未保存あり','ADA PERUBAHAN')}</em>`:''}</div>
  </div></div>`;

  let sec01=ipSec('01',L('ACCOUNT & SAVE SLOTS','アカウント＆セーブ','AKUN & SAVE SLOT'),`${L('ACTIVE','使用中','AKTIF')} 0${activeSlotId}`)
    +acctCard
    +`<div class="am-slots">${slotCards}</div>`
    +autoCard;

  /* ── 02 / CURRENT STATISTICS, COLLECTIONS & SIMPLE PROGRESS ── */
  let coreStats=`<div class="mm-cell"><div class="bk-card">
    <div class="kl-sl am-core-sl">
      <span><b style="color:${st.gRank.color};">${fmtNum(globalStats.level||0)}</b>${L('LEVEL','LV','LEVEL')}</span>
      <span><b style="color:var(--mm-amber);">${fmtNum(shopData.coins||0)}</b>${L('COINS','コイン','KOIN')}</span>
      <span><b>${fmtNum(st.totalMastered)}</b>${L('MASTERED','習得','DIKUASAI')}</span>
      <span><b>${fmtNum(st.unlocked)}/${fmtNum(st.achTotal)}</b>${L('ACHIEVE','実績','PENCAPAIAN')}</span>
      <span><b>${fmtNum(st.sessions)}</b>${L('SESSIONS','セッション','SESI')}</span>
      <span><b>${fmtNum(st.streak)}</b>${L('STREAK','連続日','STREAK')}</span>
    </div>
  </div></div>`;

  let colItems=[
    {l:L('WEAPONS','武器','SENJATA'),v:`${st.ownedWpns}/${st.totalWpns}`,sub:st.eqName||L('None equipped','未装備','Tidak ada')},
    {l:L('EFFECTS','エフェクト','EFEK'),v:`${st.ownedNormFx}/${st.totalNormFx}`,sub:shopData.activeEffect||'highlight'},
    {l:L('SPECIAL FX','特殊効果','EFEK SPESIAL'),v:`${st.ownedSpecFx}/${st.totalSpecFx}`,sub:L('Gameplay FX','ゲーム効果','Efek aktif')},
    {l:L('EMBLEMS','エンブレム','EMBLEM'),v:`${st.ownedEmb}/${st.totalEmb}`,sub:L('Diamond shop','ダイヤ','Diamond')},
    {l:L('CLICK SFX','効果音','SFX KLIK'),v:`${st.ownedSfx}/${st.totalSfx}`,sub:shopData.activeSfx||'sfx_default'},
    {l:L('GACHA','ガチャ','GACHA'),v:`${st.ownedBadges}/${st.totalBadges}`,sub:`CROWN LV.${st.crownLv}`}
  ];
  let colGrid=`<div class="am-col-grid">${colItems.map(c=>`<div class="mm-cell"><div class="am-col-card"><span>${c.l}</span><b>${c.v}</b><i>${ipEsc(c.sub)}</i></div></div>`).join('')}</div>`;

  let builtinHtml=st.builtinRows.length
    ? `<div class="mm-cell"><div class="bk-pl am-prog-list">
        <div class="am-prog-head"><span>${L('JLPT LEVELS','レベル進捗','PROGRES LEVEL')}</span><span>${L('MASTERED / TOTAL','習得 / 合計','DIKUASAI / TOTAL')}</span></div>
        ${st.builtinRows.map(r=>`<div class="bk-pr am-pr" style="--rk:${r.color};">
          <span class="bk-pn">${ipEsc(r.name)}</span>
          <span class="bk-pv"><i>LV</i>${r.lv}</span>
          <span class="bk-pm">${fmtNum(r.m)} / ${fmtNum(r.total)} (${r.pct}%)</span>
          <span class="mm-mini"><i style="width:${r.pct}%"></i><b></b></span>
        </div>`).join('')}
      </div></div>`
    : '';

  let customHtml=st.customRows.length
    ? `<div class="mm-cell"><div class="bk-pl am-prog-list">
        <div class="am-prog-head"><span>${L('CUSTOM GRUB','カスタムグループ','GRUB KUSTOM')}</span><span>${fmtNum(st.customRows.length)} ${L('PROFILES','件','PROFIL')}</span></div>
        ${st.customRows.map(r=>`<div class="bk-pr am-pr" style="--rk:${r.color};">
          <span class="bk-pn">${ipEsc(r.name)}${r.free?' ⬡':''}</span>
          <span class="bk-pv"><i>LV</i>${r.lv}</span>
          <span class="bk-pm">${fmtNum(r.m)} / ${fmtNum(r.total)} (${r.pct}%)</span>
          <span class="mm-mini"><i style="width:${r.pct}%"></i><b></b></span>
        </div>`).join('')}
      </div></div>`
    : `<div class="mm-cell"><div class="bk-card am-empty-custom">${L('No custom profiles yet.','カスタムプロフィールはまだありません。','Belum ada profil kustom.')}</div></div>`;

  let sec02=ipSec('02',L('CURRENT STATISTICS','現在の統計','STATISTIK SAAT INI'),`${fmtNum(st.totalMastered)}/${fmtNum(st.totalWords)}`)
    +coreStats+colGrid+builtinHtml+customHtml;

  /* ── 03 / OFFLINE IMPORT & EXPORT (.ktb ONLY, WITH SLOT PICKER) ── */
  let ioSlotObj=slotsState.slots[String(ioSlot)]||null;
  let ioSlotBtns=[1,2,3].map(id=>{
    let s=slotsState.slots[String(id)];
    let sub=s?('LV '+fmtNum((s.meta&&s.meta.level)||0)):L('EMPTY','空き','KOSONG');
    return `<button type="button" class="am-sp-btn${ioSlot===id?' on':''}" data-io-slot="${id}"><b>SLOT 0${id}</b><i>${sub}</i></button>`;
  }).join('');

  let exportLocHtml=HAS_CAPACITOR
    ? `<div class="mm-seg bk-seg" role="group" style="margin-top:8px;">
        <button id="btn-exportloc-ask" class="${exportSaveLocation==='ask'?'on':''}">${L('ASK EACH TIME','毎回選択','TANYA TIAP KALI')}</button>
        <button id="btn-exportloc-documents" class="${exportSaveLocation==='documents'?'on':''}">${L('DOCUMENTS FOLDER','Documentsフォルダ','FOLDER DOCUMENTS')}</button>
      </div>`
    : '';

  let sec03=ipSec('03',L('OFFLINE IMPORT & EXPORT','オフライン入出力','IMPOR & EKSPOR OFFLINE'),'.ktb ONLY')
    +`<div class="mm-cell"><div class="bk-card">
        <div class="bk-h"><span>${L('TARGET SAVE SLOT','対象のセーブスロット','PILIH SLOT SAVEDATA')}</span><span class="mm-chip cyan">SLOT 0${ioSlot}</span></div>
        <div class="am-slot-pick">${ioSlotBtns}</div>
        <div class="mm-note2" style="margin:6px 0 0;">${L('Format: encrypted .ktb only. Choose which slot to export from or import into.','形式は暗号化 .ktb のみです。対象スロットを選択してください。','Format hanya .ktb terenkripsi. Pilih slot tujuan untuk ekspor atau impor.')}</div>
      </div></div>
      <div class="mm-list two">
        ${ipTile({id:'btn-export-ktb',idx:'A',label:L('EXPORT .ktb','.ktb エクスポート','EKSPOR .ktb'),sub:`SLOT 0${ioSlot} · ${ioSlotObj?('LV '+fmtNum((ioSlotObj.meta&&ioSlotObj.meta.level)||0)):L('EMPTY','空き','KOSONG')}`,dark:true,wide:true,wm:'backup',locked:!ioSlotObj})}
        ${ipTile({id:'btn-import-ktb',idx:'B',label:L('IMPORT .ktb','.ktb インポート','IMPOR .ktb'),sub:`${L('TO','保存先','KE')} SLOT 0${ioSlot}`,wide:true,wm:'file'})}
      </div>
      <input type="file" id="importFileKtb" accept=".ktb,application/octet-stream" style="display:none;">
      ${exportLocHtml}`;

  /* ── 04 / DANGER ZONE ── */
  let sec04=`<div class="bk-danger">${ipSec('04',L('DANGER ZONE','危険ゾーン','ZONA BAHAYA'))}
    <div class="mm-exitrow"><button id="btn-reset-all" class="mm-exit" aria-label="${L('Reset all progress data','全進捗データを削除','Reset semua data progres')}"><span>${L('RESET ALL PROGRESS DATA','全進捗データを削除','RESET SEMUA DATA PROGRES')}</span>${ipIcon('trash')}</button></div></div>`;

  app.innerHTML=`<div class="mm-root st-root bk-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head}${sec01}${sec02}${sec03}${sec04}
    ${ipFooter('ACCOUNT // SLOT 0'+activeSlotId+(signedIn?' // DRIVE':' // LOCAL'))}
  </div></div>`;
  const rootEl=app.querySelector('.bk-root');
  ipEnter();
  _stCountUp();

  /* ── Navigation & Language ── */
  document.getElementById('btn-back-share').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _bkRender(); });

  /* ── Edit Player Name ── */
  document.getElementById('btn-edit-player-name').addEventListener('click',()=>{
    ipPrompt({
      title:L('PLAYER NAME','プレイヤー名','NAMA PLAYER'),
      sub:L('DISPLAY NAME','表示名','NAMA TAMPILAN'),
      value:playerName,
      placeholder:'Player',
      ok:L('SAVE','保存','SIMPAN'),
      onOk:val=>{
        if(!globalProfile) globalProfile={name:'Player',masteredKotoba:{},seenKotoba:{}};
        globalProfile.name=val.slice(0,32);
        saveAllNow();
        _bkToast('✓ '+L('NAME UPDATED','名前を更新しました','NAMA DIPERBARUI'));
        _bkRender();
      }
    });
  });

  /* ── Google Sign-In / Switch / Sign-Out / Sync / Setup ── */
  const handleGoogleSignIn=async btn=>{
    if(btn) btn.disabled=true;
    let res=await driveSignIn();
    if(btn&&_amIsOnScreen(rootEl)) btn.disabled=false;
    if(!res.ok){
      if(res.code==='GOOGLE_CLIENT_ID_MISSING'){ if(_amIsOnScreen(rootEl)) _amShowSetupModal(); return; }
      if(res.code==='OFFLINE'){ _bkToast('⚠ '+L('No internet connection','オフラインです','Tidak ada koneksi internet'),'err'); return; }
      _bkNotify('⚠ '+L('Google Sign-In failed: ','Googleログイン失敗：','Login Google gagal: ')+(res.error||res.code));
      return;
    }
    if(res.account&&res.account.name&&(!globalProfile.name||globalProfile.name==='Player')){
      globalProfile.name=res.account.name.slice(0,32);
      saveAllNow();
    }
    // Render immediately so account email, avatar & isolated slots are ALWAYS visible right away
    if(_amIsOnScreen(rootEl)) _bkRender();
    const who=(res.account&&(res.account.email||res.account.name))||'Google';
    if(res.autoPulled){
      _bkToast('✓ '+L(`SIGNED IN AS ${who} · DRIVE SAVES LOADED`,`ログイン：${who} · データ読込完了`,`LOGIN SEBAGAI ${who} · SAVE DRIVE DIMUAT`));
      return;
    }
    _bkToast('✓ '+L('SIGNED IN AS ','ログイン：','LOGIN SEBAGAI ')+who);
    if(res.remote&&res.remote.slotsCount>0&&res.remote.newestSlot&&res.switchRes&&!res.switchRes.restoredFromVault){
      const curRoot=document.querySelector('.bk-root');
      if(curRoot) _amShowRemoteFoundModal(res.remote);
    }
  };
  let signInBtn=document.getElementById('btn-google-signin');
  if(signInBtn) signInBtn.addEventListener('click',()=>handleGoogleSignIn(signInBtn));
  let switchBtn=document.getElementById('btn-google-switch');
  if(switchBtn) switchBtn.addEventListener('click',()=>handleGoogleSignIn(switchBtn));

  let setupBtn=document.getElementById('btn-drive-setup');
  if(setupBtn) setupBtn.addEventListener('click',_amShowSetupModal);

  let signOutBtn=document.getElementById('btn-google-signout');
  if(signOutBtn) signOutBtn.addEventListener('click',()=>{
    ipConfirm({
      title:L('SIGN OUT','ログアウト','KELUAR AKUN'),
      sub:ipEsc((acct&&acct.email)||L('GOOGLE ACCOUNT','Googleアカウント','AKUN GOOGLE')),
      warn:L(
        'This account\'s saves stay safe in Google Drive & its local account vault. The device switches back to Guest mode.',
        'このアカウントのセーブはGoogleドライブと端末内アカウント保管庫に残ります。端末はゲストモードに戻ります。',
        'Save akun ini tetap aman di Google Drive & brankas lokal akun. Perangkat akan kembali ke mode Tamu.'
      ),
      ok:L('SIGN OUT','ログアウト','KELUAR'),
      onOk:async ()=>{
        await driveSignOut();
        _bkToast('✓ '+L('SIGNED OUT · GUEST MODE','ログアウト（ゲストモード）','BERHASIL KELUAR · MODE TAMU'));
        if(_amIsOnScreen(rootEl)) _bkRender();
      }
    });
  });

  const runSyncAction=async ()=>{
    let btnNow=document.getElementById('btn-drive-sync');
    let lblEl=btnNow?btnNow.querySelector('span'):null;
    let origLbl=lblEl?lblEl.textContent:'';
    if(btnNow) btnNow.disabled=true;
    if(lblEl) lblEl.textContent=L('SYNCING...','同期中...','MENYINKRONKAN...');
    let res=await driveSyncAllSlots({ silent:false });
    let curRoot=document.querySelector('.bk-root');
    if(btnNow&&curRoot){
      btnNow.disabled=false;
      if(lblEl) lblEl.textContent=origLbl;
    }
    if(!res.ok){
      if(res.code==='GOOGLE_CLIENT_ID_MISSING'){ if(curRoot) _amShowSetupModal(); return; }
      if(res.code==='ACCOUNT_MISMATCH'){ if(curRoot) _amShowAccountMismatchModal(res, curRoot, runSyncAction); return; }
      if(res.code==='OFFLINE'){ _bkToast('⚠ '+L('Offline — cannot sync right now','オフラインのため同期できません','Offline — tidak bisa sinkron saat ini'),'err'); return; }
      _bkNotify('⚠ '+L('Sync failed: ','同期失敗：','Sinkron gagal: ')+(res.error||res.code));
      return;
    }
    if(res.conflicts&&res.conflicts.length>0){
      if(curRoot) _amShowConflictModal(res.conflicts, curRoot);
      else _bkToast('⚠ '+L('Drive sync conflict — open Account Management to choose','同期競合があります。アカウント管理で選択してください','Konflik sync Drive — buka Account Management untuk memilih'),'err',true);
      return;
    }
    _bkToast(`✓ ${L('SYNCED WITH DRIVE','ドライブ同期完了','SINKRON DRIVE SELESAI')} (${_amFmtDelta(res,L)})`);
    if(!curRoot) return;
    if(btnNow) _bkPulse(btnNow);
    _bkRender();
  };
  let syncBtn=document.getElementById('btn-drive-sync');
  if(syncBtn) syncBtn.addEventListener('click',runSyncAction);

  const runCheckAction=async ()=>{
    let btnNow=document.getElementById('btn-drive-check');
    if(btnNow) btnNow.disabled=true;
    try{
      let remote=await driveInspectRemoteSlots({ interactive:true });
      let curRoot=document.querySelector('.bk-root');
      if(btnNow&&curRoot) btnNow.disabled=false;
      if(!remote||remote.slotsCount===0){
        _bkToast(L('No cloud saves found in Google Drive yet.','Googleドライブにまだセーブがありません。','Belum ada save di Google Drive.'));
        return;
      }
      if(curRoot) _amShowRemoteFoundModal(remote);
    }catch(e){
      let curRoot=document.querySelector('.bk-root');
      if(btnNow&&curRoot) btnNow.disabled=false;
      if(e&&e.code==='GOOGLE_CLIENT_ID_MISSING'){ if(curRoot) _amShowSetupModal(); return; }
      if(e&&e.code==='ACCOUNT_MISMATCH'){ if(curRoot) _amShowAccountMismatchModal(e, curRoot, runCheckAction); return; }
      _bkNotify('⚠ '+L('Could not check Drive: ','ドライブ確認失敗：','Gagal cek Drive: ')+(e&&e.message?e.message:e));
    }
  };
  let checkBtn=document.getElementById('btn-drive-check');
  if(checkBtn) checkBtn.addEventListener('click',runCheckAction);

  /* ── 3 Save Slots Actions (Save / Load / Delete) ── */
  document.querySelectorAll('[data-slot-save]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      let id=Number(btn.getAttribute('data-slot-save'));
      let existing=getSaveSlot(id);
      const doSave=()=>{
        let saved=saveCurrentToSlot(id,{setActive:true});
        if(saved){
          _bkPulse(btn);
          _bkToast(`✓ ${L('SAVED TO','保存先','DISIMPAN KE')} SLOT 0${id}`);
          _bkRender();
        } else {
          _bkToast('⚠ '+L('SAVE FAILED','保存失敗','GAGAL SIMPAN'),'err');
        }
      };
      if(existing&&id!==activeSlotId){
        ipConfirm({
          title:`${L('OVERWRITE','上書き','TIMPA')} SLOT 0${id}`,
          sub:`LV ${(existing.meta&&existing.meta.level)||0}`,
          body:`<div class="bk-rw"><span>${L('EXISTING SAVE','既存セーブ','SAVE LAMA')}</span><b>${_amFmtTime(existing.updatedAt)}</b></div>`,
          warn:L('This slot already contains data and will be overwritten.','このスロットのデータは上書きされます。','Data lama di slot ini akan ditimpa.'),
          ok:L('OVERWRITE','上書き','TIMPA'),
          onOk:doSave
        });
      } else {
        doSave();
      }
    });
  });

  document.querySelectorAll('[data-slot-load]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      let id=Number(btn.getAttribute('data-slot-load'));
      let s=getSaveSlot(id); if(!s) return;
      let m=s.meta||{};
      ipConfirm({
        title:`${L('LOAD','読込','MUAT')} SLOT 0${id}`,
        sub:ipEsc(s.label),
        body:`<div class="bk-rw"><span>${L('LEVEL','LV','LEVEL')}</span><b>LV ${fmtNum(m.level||0)}</b></div>
              <div class="bk-rw"><span>${L('COINS','コイン','KOIN')}</span><b>${fmtNum(m.coins||0)}</b></div>
              <div class="bk-rw"><span>${L('MASTERED','習得','DIKUASAI')}</span><b>${fmtNum(m.totalMastered||0)}</b></div>
              <div class="bk-rw"><span>${L('SAVED','保存日','DISIMPAN')}</span><b>${_amFmtTime(s.updatedAt)}</b></div>`,
        warn:L('Current unsaved live progress will be replaced by this save slot.','現在の未保存の進行状況はこのスロットのデータに置き換えられます。','Progres aktif yang belum disimpan akan digantikan oleh data dari slot ini.'),
        ok:L('LOAD SLOT','読込','MUAT SLOT'),
        onOk:()=>{
          if(loadFromSlot(id)){
            _bkToast(`✓ SLOT 0${id} ${L('LOADED','を読み込みました','DIMUAT')}`);
            _bkRender();
          } else {
            _bkToast('⚠ '+L('LOAD FAILED','読込失敗','GAGAL MEMUAT'),'err');
          }
        }
      });
    });
  });

  document.querySelectorAll('[data-slot-del]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      let id=Number(btn.getAttribute('data-slot-del'));
      let s=getSaveSlot(id); if(!s) return;
      let m=s.meta||{};
      ipConfirm({
        title:`${L('DELETE','削除','HAPUS')} SLOT 0${id}`,
        sub:ipEsc(s.label),
        body:`<div class="bk-rw"><span>${L('LEVEL','LV','LEVEL')}</span><b>LV ${fmtNum(m.level||0)}</b></div>
              <div class="bk-rw"><span>${L('SAVED','保存日','DISIMPAN')}</span><b>${_amFmtTime(s.updatedAt)}</b></div>`,
        warn:signedIn
          ? L('Deletes this slot locally and from Google Drive.','ローカルとGoogleドライブからこのスロットを削除します。','Menghapus slot ini dari perangkat dan Google Drive.')
          : L('Deletes this save slot from this device.','この端末からこのセーブスロットを削除します。','Menghapus save slot ini dari perangkat.'),
        ok:L('DELETE','削除','HAPUS'),
        danger:true,
        onOk:async ()=>{
          deleteSaveSlot(id);
          if(signedIn&&typeof driveDeleteRemoteSlot==='function'){
            await driveDeleteRemoteSlot(id).catch(()=>{});
          }
          _bkToast(`✓ SLOT 0${id} ${L('DELETED','を削除しました','DIHAPUS')}`);
          if(_amIsOnScreen(rootEl)) _bkRender();
        }
      });
    });
  });

  /* ── Auto-Save Interval Pills ── */
  document.querySelectorAll('[data-autosave-min]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      let min=Number(btn.getAttribute('data-autosave-min'));
      setAutoSaveInterval(min);
      _bkToast(min>0?`✓ ${L('AUTO-SAVE','自動保存','AUTO-SAVE')}: ${min}m`:`✓ ${L('AUTO-SAVE OFF','自動保存 OFF','AUTO-SAVE MATI')}`);
      _bkRender();
    });
  });

  /* ── Offline Export/Import Slot Picker ── */
  document.querySelectorAll('[data-io-slot]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      window._amIoSlot=Number(btn.getAttribute('data-io-slot'));
      _bkRender();
    });
  });

  /* Export .ktb (selected slot) */
  document.getElementById('btn-export-ktb').addEventListener('click',async function(){
    let btn=this;
    if(!getSaveSlot(ioSlot)){
      _bkToast('⚠ '+L(`Slot 0${ioSlot} is empty`,`スロット0${ioSlot}は空です`,`Slot 0${ioSlot} masih kosong`),'err');
      return;
    }
    btn.disabled=true;
    try{
      let res=await exportSlotToKtb(ioSlot, isJP);
      if(res.method==='empty'){
        _bkToast('⚠ '+L('Selected slot is empty','選択スロットは空です','Slot terpilih kosong'),'err');
      } else if(res.method!=='cancelled'&&res.method!=='error'){
        _bkPulse(btn);
        _bkToast(res.path?'✓ '+L('SAVED · ','保存しました: ','DISIMPAN · ')+res.path:`✓ SLOT 0${ioSlot} .ktb ${L('EXPORTED','出力完了','DIEKSPOR')}`,'',!!res.path);
      }
    }catch(e){
      console.warn('[Kotoba] .ktb export failed:',e);
      _bkToast('⚠ '+L('EXPORT FAILED','エクスポート失敗','EKSPOR GAGAL'),'err');
    }
    btn.disabled=false;
  });

  /* Import .ktb (choose target slot in dialog) */
  document.getElementById('btn-import-ktb').addEventListener('click',()=>{
    let f=document.getElementById('importFileKtb'); f.value=''; f.click();
  });
  document.getElementById('importFileKtb').addEventListener('change',function(){
    let file=this.files[0]; if(!file) return;
    let r=new FileReader();
    r.onload=async e=>{
      try{
        let raw=(e.target.result||'').trim();
        let decoded=(typeof _decodeDataCompressed==='function')
          ? await _decodeDataCompressed(raw)
          : _decodeData(raw);
        if(!decoded||typeof decoded!=='object'){
          _bkNotify('⚠ '+L('Invalid .ktb file — not an ANKI ATTACK backup.','無効な .ktb ファイルです。','File .ktb tidak valid — bukan backup ANKI ATTACK.'));
          return;
        }
        _confirmAndApplyImport(decoded, isJP, ioSlot);
      }catch(err){
        console.error('[Kotoba] .ktb import failed:',err);
        _bkNotify('⚠ '+L('Error while reading .ktb file: ','.ktb読込エラー：','Gagal membaca file .ktb: ')+(err&&err.message?err.message:err));
      }
    };
    r.onerror=()=>_bkNotify('⚠ '+L('Could not read that file — please try again.','ファイルを読み込めませんでした。','Tidak dapat membaca file.'));
    r.readAsText(file);
  });

  if(HAS_CAPACITOR){
    let askBtn=document.getElementById('btn-exportloc-ask'), docBtn=document.getElementById('btn-exportloc-documents');
    if(askBtn) askBtn.addEventListener('click',()=>{ exportSaveLocation='ask'; saveAll(); _bkRender(); });
    if(docBtn) docBtn.addEventListener('click',()=>{ exportSaveLocation='documents'; saveAll(); _bkRender(); });
  }

  document.getElementById('btn-reset-all').addEventListener('click',resetAllProgress);
}

/* ── Dialog: Import .ktb with target Slot picker + optional instant load ── */
function _confirmAndApplyImport(decoded, isJP, defaultSlot){
  const L=L3;
  let targetSlot=(typeof defaultSlot==='number'&&[1,2,3].includes(defaultSlot))?defaultSlot:(window._amIoSlot||1);
  let bkProfiles=decoded.profiles&&typeof decoded.profiles==='object'?Object.keys(decoded.profiles).length:0;
  let bkWords=decoded.profiles&&typeof decoded.profiles==='object'?Object.values(decoded.profiles).reduce((s,p)=>s+((p&&p.words)||[]).length,0):0;
  let bkProg=decoded.wordProgress&&typeof decoded.wordProgress==='object'?Object.keys(decoded.wordProgress).length:0;
  let bkLevel=(decoded.globalStats&&decoded.globalStats.level)||0;
  let bkSessions=Array.isArray(decoded.sessionHistory)?decoded.sessionHistory.length:0;
  let bkDate='—'; if(decoded._exportedAt){ let d=new Date(decoded._exportedAt); if(!isNaN(d.getTime())) bkDate=d.toLocaleDateString(); }
  let bkVer=decoded._version?'v'+decoded._version:'legacy';
  let legacy=!decoded.wordProgress&&(decoded._version||0)<12;

  let rows=[
    [L('DATE','バックアップ日','TANGGAL'),bkDate],
    [L('VERSION','バージョン','VERSI'),bkVer],
    [L('GLOBAL LV','グローバルLV','LEVEL GLOBAL'),fmtNum(bkLevel)],
    [L('PROFILES','プロフィール','PROFIL'),fmtNum(bkProfiles)],
    [L('WORDS','総単語数','JUMLAH KATA'),fmtNum(bkWords)]
  ];
  if(!legacy) rows.push([L('WORD PROGRESS','単語進捗','PROGRES KATA'),fmtNum(bkProg)]);
  rows.push([L('SESSIONS','セッション履歴','RIWAYAT SESI'),fmtNum(bkSessions)]);

  let st=getSaveSlotsState();
  let slotBtns=[1,2,3].map(id=>{
    let s=st.slots[String(id)];
    return `<button type="button" class="am-sp-btn${targetSlot===id?' on':''}" data-imp-slot="${id}"><b>SLOT 0${id}</b><i>${s?('LV '+fmtNum((s.meta&&s.meta.level)||0)):L('EMPTY','空き','KOSONG')}</i></button>`;
  }).join('');

  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${L('Import .ktb','.ktb をインポート','Impor .ktb')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('IMPORT .ktb','.ktb インポート','IMPOR .ktb')}</span><span class="kl-box-s">${L('CHOOSE SLOT','スロット選択','PILIH SLOT')}</span></div>
    <div class="bk-rows">${rows.map(r=>`<div class="bk-rw"><span>${r[0]}</span><b>${ipEsc(r[1])}</b></div>`).join('')}</div>
    <div class="am-imp-pick-lbl">${L('SAVE TO SLOT','保存先スロット','SIMPAN KE SLOT')}</div>
    <div class="am-slot-pick">${slotBtns}</div>
    <label class="am-imp-chk"><input type="checkbox" id="bk-load-now" checked><span>${L('Load this slot immediately after import','インポート後にすぐ読み込む','Langsung muat slot ini setelah impor')}</span></label>
    ${legacy?`<div class="st-ins">${L('LEGACY BACKUP · <b>MIGRATION DIALOG</b> FOLLOWS','旧形式バックアップ · 続けて<b>移行ダイアログ</b>が表示されます','BACKUP LAMA · <b>DIALOG MIGRASI</b> AKAN MUNCUL')}</div>`:''}
    <div class="bk-warn"><b>${L('THE SELECTED SLOT WILL BE OVERWRITTEN','選択したスロットのデータが上書きされます','DATA PADA SLOT TERPILIH AKAN DITIMPA')}</b></div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="bk-do">${ipIcon('check')} ${L('IMPORT','インポート','IMPOR')}</button>
      <button class="mm-btn ghost" id="bk-no">${L('CANCEL','キャンセル','BATAL')}</button>
    </div>
  </div>`;

  let close=_ktModalAttach(ov,'bkimport');
  ov.querySelectorAll('[data-imp-slot]').forEach(b=>{
    b.addEventListener('click',()=>{
      targetSlot=Number(b.getAttribute('data-imp-slot'));
      ov.querySelectorAll('[data-imp-slot]').forEach(x=>x.classList.toggle('on',Number(x.getAttribute('data-imp-slot'))===targetSlot));
    });
  });
  let no=ov.querySelector('#bk-no');
  setTimeout(()=>{ if(no) no.focus(); },60);
  no.addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  ov.querySelector('#bk-do').addEventListener('click',()=>{
    let loadNow=!!(ov.querySelector('#bk-load-now')&&ov.querySelector('#bk-load-now').checked);
    close();
    let slot=importDecodedToSlot(targetSlot, decoded, { loadNow });
    if(!slot){ _bkToast('⚠ '+L('IMPORT FAILED','インポート失敗','IMPOR GAGAL'),'err'); return; }
    window._amIoSlot=targetSlot;
    _bkToast(`✓ ${L('IMPORTED TO','インポート完了 →','DIIMPOR KE')} SLOT 0${targetSlot}`);
    _bkRender();
  });
}

/* ── Dialog: Remote Google Drive saves detected ── */
function _amShowRemoteFoundModal(remote){
  const L=L3, isJP=appLang==='jp';
  let idx=remote&&remote.index;
  let rSlots=(idx&&idx.slots)||{};
  let rows=[1,2,3].map(id=>{
    let r=rSlots[String(id)];
    if(!r) return `<div class="bk-rw"><span>SLOT 0${id}</span><b>${L('EMPTY','空き','KOSONG')}</b></div>`;
    let m=r.meta||{};
    return `<div class="bk-rw am-rem-row"><span><b>SLOT 0${id}</b> · LV ${fmtNum(m.level||0)} · ${_amFmtTime(r.updatedAt)}</span><button class="mm-btn dark am-mini-btn" data-pull-slot="${id}">${L('LOAD','読込','MUAT')}</button></div>`;
  }).join('');

  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${L('Google Drive Saves','Googleドライブのセーブ','Save Google Drive')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('DRIVE SAVES FOUND','ドライブデータ発見','SAVE DITEMUKAN')}</span><span class="kl-box-s">GOOGLE DRIVE</span></div>
    <div class="mm-note2" style="margin:0 0 8px;">${L('Folder:','フォルダ:','Folder:')} <b>${ipEsc(GOOGLE_DRIVE_CONFIG.folderName)}</b></div>
    <div class="bk-rows">${rows}</div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="am-rem-sync">${ipIcon('spark')} ${L('SYNC ALL','すべて同期','SINKRON SEMUA')}</button>
      <button class="mm-btn ghost" id="am-rem-close">${L('LATER','あとで','NANTI')}</button>
    </div>
  </div>`;

  let modalRoot=document.querySelector('.bk-root');
  let close=_ktModalAttach(ov,'amremote');
  ov.querySelector('#am-rem-close').addEventListener('click',()=>{ close(); if(_amIsOnScreen(modalRoot)) _bkRender(); });
  ov.querySelector('#am-rem-sync').addEventListener('click',async ()=>{
    close();
    let res=await driveSyncAllSlots({ silent:false });
    if(!res.ok){ _bkNotify('⚠ '+(res.error||res.code)); return; }
    if(res.conflicts&&res.conflicts.length>0){
      if(_amIsOnScreen(modalRoot)) _amShowConflictModal(res.conflicts, modalRoot);
      else _bkToast('⚠ '+L('Drive sync conflict — open Account Management to choose','同期競合があります。アカウント管理で選択してください','Konflik sync Drive — buka Account Management untuk memilih'),'err',true);
      return;
    }
    _bkToast(`✓ ${L('SYNCED','同期完了','SINKRON')} (${_amFmtDelta(res,L)})`);
    if(_amIsOnScreen(modalRoot)) _bkRender();
  });
  ov.querySelectorAll('[data-pull-slot]').forEach(btn=>{
    btn.addEventListener('click',async ()=>{
      let id=Number(btn.getAttribute('data-pull-slot'));
      btn.disabled=true;
      let res=await drivePullSlot(id, { loadNow:true });
      close();
      if(res.ok) _bkToast(`✓ SLOT 0${id} ${L('LOADED FROM DRIVE','ドライブから読込完了','DIMUAT DARI DRIVE')} (${_amFmtDelta(res,L)})`);
      else _bkNotify('⚠ '+(res.error||res.code));
      if(_amIsOnScreen(modalRoot)) _bkRender();
    });
  });
}

/* ── Dialog: 3-Way Sync Conflict Resolution ── */
function _amShowConflictModal(conflicts, rootEl){
  if(!Array.isArray(conflicts)||!conflicts.length) return;
  const L=L3, isJP=appLang==='jp';
  const c=conflicts[0], rest=conflicts.slice(1);
  const lm=c.localMeta||{}, rm=c.remoteMeta||{};
  const modChips=(c.conflictKeys||[]).map(k=>`<span class="mm-chip amber">${ipEsc(k)}</span>`).join('');
  const keepBothBtn=c.backupSlotId
    ? `<button class="mm-btn ghost" id="am-cf-both">${ipIcon('backup')} <span>${L(`KEEP BOTH (BACKUP → SLOT 0${c.backupSlotId})`,`両方保持（ローカル→スロット0${c.backupSlotId}）`,`SIMPAN KEDUANYA (BACKUP → SLOT 0${c.backupSlotId})`)}</span></button>`
    : '';

  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${L('Sync Conflict','同期競合','Konflik Sync')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('SYNC CONFLICT','同期の競合','KONFLIK SYNC')}</span><span class="kl-box-s">SLOT 0${c.slotId}</span></div>
    <div class="mm-note2" style="margin:0 0 8px;">${L(
      'Both this device and Google Drive changed the same data since the last sync. Choose which copy to keep:',
      '前回同期後に端末とGoogleドライブの両方で同じデータが更新されました。どちらを残しますか？',
      'Perangkat ini dan Google Drive sama-sama mengubah data yang sama sejak sinkron terakhir. Pilih data yang akan dipakai:'
    )}</div>
    ${modChips?`<div class="am-conf-mods">${modChips}</div>`:''}
    <div class="am-conf-grid">
      <div class="am-conf-col">
        <em>${L('THIS DEVICE','この端末','PERANGKAT INI')}</em>
        <b>LV ${fmtNum(lm.level||0)}</b>
        <span>${fmtNum(lm.coins||0)} ${L('COINS','コイン','KOIN')}</span>
        <span>${fmtNum(lm.totalMastered||0)} ${L('MASTERED','習得','DIKUASAI')}</span>
        <i>${_amFmtTime(c.localUpdatedAt)}</i>
      </div>
      <div class="am-conf-col drv">
        <em>GOOGLE DRIVE</em>
        <b>LV ${fmtNum(rm.level||0)}</b>
        <span>${fmtNum(rm.coins||0)} ${L('COINS','コイン','KOIN')}</span>
        <span>${fmtNum(rm.totalMastered||0)} ${L('MASTERED','習得','DIKUASAI')}</span>
        <i>${_amFmtTime(c.remoteUpdatedAt)}</i>
      </div>
    </div>
    <div class="am-conf-acts">
      <button class="mm-btn dark" id="am-cf-remote">${ipIcon('spark')} <span>${L('USE GOOGLE DRIVE (IMPORT)','Googleドライブを使う（読込）','PAKAI GOOGLE DRIVE (IMPOR)')}</span></button>
      <button class="mm-btn ghost" id="am-cf-local">${ipIcon('check')} <span>${L('USE THIS DEVICE (EXPORT)','この端末を使う（上書き）','PAKAI PERANGKAT INI (EKSPOR)')}</span></button>
      ${keepBothBtn}
      <button class="mm-btn ghost" id="am-cf-close">${L('LATER','あとで','NANTI')}</button>
    </div>
  </div>`;

  let close=_ktModalAttach(ov,'amconflict');
  const resolveWith=async choice=>{
    close();
    let res=await driveSyncAllSlots({ silent:false, skipLocalSave:true, resolutions:{ [c.slotId]: choice } });
    if(!res.ok){ _bkNotify('⚠ '+(res.error||res.code)); return; }
    _bkToast(`✓ ${L('CONFLICT RESOLVED','競合を解決しました','KONFLIK SELESAI')} (${_amFmtDelta(res,L)})`);
    if(!_amIsOnScreen(rootEl)) return;
    if(rest.length>0) _amShowConflictModal(rest, rootEl);
    else _bkRender();
  };
  ov.querySelector('#am-cf-remote').addEventListener('click',()=>resolveWith('remote'));
  ov.querySelector('#am-cf-local').addEventListener('click',()=>resolveWith('local'));
  let bothBtn=ov.querySelector('#am-cf-both');
  if(bothBtn) bothBtn.addEventListener('click',()=>resolveWith('keep_both'));
  ov.querySelector('#am-cf-close').addEventListener('click',close);
}

/* ── Dialog: Wrong Google Account Selected (prevents cross-account collisions) ── */
function _amShowAccountMismatchModal(errInfo, rootEl, retryFn){
  const L=L3, isJP=appLang==='jp';
  const expectedEmail=(errInfo&&errInfo.expectedEmail)||L('Current account','現在のアカウント','Akun aktif');
  const actualEmail=(errInfo&&errInfo.actualEmail)||L('Another account','別のアカウント','Akun lain');
  const canInstantSwitch=!!(errInfo&&errInfo.actualAccount&&errInfo.actualToken);

  let ov=document.createElement('div'); ov.id='am-mismatch-ov'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${L('Account Mismatch','アカウント不一致','Akun Tidak Cocok')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('WRONG ACCOUNT','アカウント不一致','AKUN BERBEDA')}</span><span class="kl-box-s">DRIVE GUARD</span></div>
    <div class="mm-note2" style="margin:0 0 8px;">${L(
      'You are signed in as one account, but Google returned a different account. Sync was blocked so the two accounts never overwrite each other.',
      'ログイン中のアカウントと異なるGoogleアカウントが返されたため、データ混在を防ぐために同期を中止しました。',
      'Akun yang dipilih di Google berbeda dengan akun yang sedang login. Sinkronisasi dihentikan agar save kedua akun tidak saling bentrok.'
    )}</div>
    <div class="bk-rows">
      <div class="bk-rw"><span>${L('LOGGED IN AS','ログイン中','AKUN LOGIN')}</span><b>${ipEsc(expectedEmail)}</b></div>
      <div class="bk-rw"><span>${L('RETURNED BY GOOGLE','選択されたアカウント','AKUN DIPILIH')}</span><b style="color:var(--mm-amber);">${ipEsc(actualEmail)}</b></div>
    </div>
    <div class="am-conf-acts">
      <button class="mm-btn dark" id="am-mm-retry">${ipIcon('rollback')} <span>${ipEsc(L(`RETRY WITH ${expectedEmail}`,`${expectedEmail} で再試行`,`COBA LAGI (${expectedEmail})`))}</span></button>
      <button class="mm-btn ghost" id="am-mm-switch">${ipIcon('user')} <span>${ipEsc(L(`SWITCH TO ${actualEmail}`,`${actualEmail} に切替`,`GANTI KE ${actualEmail}`))}</span></button>
      <button class="mm-btn ghost" id="am-mm-close">${L('CANCEL','キャンセル','BATAL')}</button>
    </div>
  </div>`;

  let close=_ktModalAttach(ov,'ammismatch');
  ov.querySelector('#am-mm-close').addEventListener('click',close);
  ov.querySelector('#am-mm-retry').addEventListener('click',()=>{
    close();
    if(typeof retryFn==='function') retryFn();
  });
  ov.querySelector('#am-mm-switch').addEventListener('click',async ()=>{
    close();
    let res=canInstantSwitch
      ? await driveSignIn({ preAuth: { account: errInfo.actualAccount, token: errInfo.actualToken, expiresAt: errInfo.actualExpiresAt } })
      : await driveSignIn();
    if(!res.ok){
      _bkNotify('⚠ '+L('Switch failed: ','切替失敗：','Gagal ganti akun: ')+(res.error||res.code));
      return;
    }
    const who=(res.account&&(res.account.email||res.account.name))||actualEmail;
    _bkToast(res.autoPulled
      ? `✓ ${L(`SWITCHED TO ${who} · DRIVE SAVES LOADED`,`${who} に切替・読込完了`,`PINDAH KE ${who} · SAVE DRIVE DIMUAT`)}`
      : `✓ ${L(`SWITCHED TO ${who}`,`${who} に切替完了`,`PINDAH KE ${who}`)}`);
    if(document.querySelector('.bk-root')) _bkRender();
  });
}

/* ── Dialog: Google Client ID setup helper ── */
function _amShowSetupModal(){
  const L=L3, isJP=appLang==='jp';
  let cur=getGoogleClientId();
  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="Google Drive Setup">
    <div class="kl-box-h"><span class="kl-box-t">${L('GOOGLE SETUP','Google設定','SETUP GOOGLE')}</span><span class="kl-box-s">OAUTH 2.0</span></div>
    <div class="mm-note2" style="margin:0 0 8px;">${L(
      'Paste your Google Cloud Web OAuth Client ID (ends with .apps.googleusercontent.com). See docs/GOOGLE_DRIVE_SETUP.md for full steps.',
      'Google Cloud の Web OAuth クライアントID（.apps.googleusercontent.com）を入力してください。手順は docs/GOOGLE_DRIVE_SETUP.md を参照。',
      'Tempel Web OAuth Client ID dari Google Cloud (.apps.googleusercontent.com). Panduan lengkap ada di docs/GOOGLE_DRIVE_SETUP.md.'
    )}</div>
    <input id="am-cid-in" type="text" value="${ipEsc(cur)}" placeholder="123456-abc.apps.googleusercontent.com" autocomplete="off">
    <div class="kl-acts">
      <button class="mm-btn dark" id="am-cid-save">${ipIcon('check')} ${L('SAVE','保存','SIMPAN')}</button>
      <button class="mm-btn ghost" id="am-cid-close">${L('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=_ktModalAttach(ov,'amsetup');
  ov.querySelector('#am-cid-close').addEventListener('click',close);
  ov.querySelector('#am-cid-save').addEventListener('click',()=>{
    let val=(ov.querySelector('#am-cid-in').value||'').trim();
    setGoogleClientIdOverride(val);
    close();
    _bkToast(val?'✓ '+L('CLIENT ID SAVED','クライアントID保存完了','CLIENT ID DISIMPAN'):L('CLIENT ID CLEARED','クリアしました','CLIENT ID DIHAPUS'));
    _bkRender();
  });
}
