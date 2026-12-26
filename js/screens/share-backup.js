/* ── SHARE / BACKUP ── */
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
    globalProfile,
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
    },
  };
}

function _applyFullBackupPayload(decoded, isJP){
  // ── Guarded restore ──
  // A malformed/older backup (e.g. a stray null profile entry, or a shape
  // that predates a later field) used to throw partway through this
  // function. Because nothing here was wrapped in try/catch, that exception
  // propagated straight up out of the file-input "change" handler and died
  // silently in the console — the person just saw the confirm dialog close
  // with no toast, no menu change, "nothing happens". Every step below is
  // now defensive so a partially-odd backup still restores what it can
  // instead of aborting invisibly.
  try{
    if(decoded.profiles && typeof decoded.profiles==='object'){ profiles=decoded.profiles; migrateWordModel(); } // backup lama: note → penjelasan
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
      // MERGED: randomOptions absorbed the old intenseBenkyouMode toggle — an older
      // cloud save may only have one of the two set, so OR them together on import.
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
      if(typeof s._appLang==='string') appLang=s._appLang;
    }
    if(typeof decoded._appLang==='string') appLang=decoded._appLang;
    // Drop any profile entry that isn't a real object (null/undefined/string —
    // seen in a few hand-edited or partially-corrupted backups) instead of
    // letting it throw and abort the whole restore.
    Object.keys(profiles).forEach(pn=>{
      if(!profiles[pn] || typeof profiles[pn]!=='object') delete profiles[pn];
    });
    // Kosakata bawaan: bangun ulang dari bundel + progres di backup. Backup lama (< v12) berisi profil hasil
    // impor → tawarkan migrasi; backup baru sudah dalam format bawaan → tidak perlu.
    buildBuiltinProfiles();
    if(decoded.wordProgress||(decoded._version||0)>=12) localStorage.setItem('vocabV3','1'); else localStorage.removeItem('vocabV3');
    // Rebuild global kotoba cross-reference
    Object.values(profiles).forEach(p=>{
      if(!p || typeof p!=='object') return;
      if(!Array.isArray(p.words)) p.words=[];
      p.words.forEach(w=>{
        if(w&&w.kanji){ globalProfile.seenKotoba[w.kanji]=true; if(isMasteredKotoba(w)) globalProfile.masteredKotoba[w.kanji]=true; }
      });
    });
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
   BACKUP & RESTORE — halaman Share/Backup
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-backup.css, lihat KOTOBA-UI-GUIDE.md §14).
   renderShare() = titik masuk (nav / morph dari tool menu / tombol kembali): selalu mulai bersih.
   Render ulang internal (ganti bahasa, lokasi ekspor) memakai _bkRender() supaya back-stack tidak bertambah.
     window._bkEnc / window._bkDiag   akordeon pratinjau terenkripsi / diagnostik terbuka (bertahan antar render ulang)
   Semua id lama dipertahankan (btn-export-ktb, btn-import-json, importFileKtb, btn-reset-all, dst.).
   ══════════════════════════════════════════════════════════ */

/* toast gelap bergaya panel (di body, di luar .mm-root); tone 'err' = tepi merah, long = pesan panjang */
function _bkToast(msg,tone,long){
  let t=document.createElement('div'); t.className='kl-toast'+(long?' bk-long':''); t.textContent=msg;
  if(tone) t.setAttribute('data-tone',tone);
  document.body.appendChild(t); setTimeout(()=>t.remove(),long?4250:2050);
}
/* pengganti alert(): galat tampil sebagai toast merah (juga dipanggil boot.js lewat _applyFullBackupPayload) */
function _bkNotify(msg){ _bkToast(msg,'err',true); try{ if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong(); }catch(e){} }
/* kompatibilitas pemanggil lama: argumen ke-2 berupa warna ('var(--red)') → nada galat */
function _showShareToast(msg,color){ _bkToast(msg,/red/.test(String(color||''))?'err':''); }
/* sapuan cyan di atas tombol/tile setelah aksi berhasil */
function _bkPulse(el){
  if(!el||!el.isConnected) return;
  let p=document.createElement('i'); p.className='kl-pulse'; el.appendChild(p); setTimeout(()=>p.remove(),750);
}

function renderShare(){
  window._bkEnc=false; window._bkDiag=false;
  _bkRender();
}

function _bkRender(){
  const isJP=appLang==='jp', L=L3;
  let profileNames=Object.keys(profiles);
  if(!currentProfile && profileNames.length>0){ currentProfile=profileNames[0]; words=[...(profiles[currentProfile].words||[])]; }
  let hadRoot=!!document.querySelector('.bk-root');

  let unlocked=getAchievements().filter(a=>achievements[a.id]).length;
  let gRank=getRankTitle(globalStats.level);

  // Payload backup penuh + versi terenkripsi
  let payload=_buildFullBackupPayload();
  let encodedReport=_encodeData(payload)||"// ENCODE ERROR //";
  if(typeof encodedReport!=='string') encodedReport="// ENCODE ERROR //";
  let payloadKB=Math.round(JSON.stringify(payload).length/1024);
  let totalWords=Object.values(profiles).reduce((s,pr)=>s+((pr&&pr.words)||[]).length,0);
  let totalSessions=(sessionHistory||[]).length;
  let cn=(v,suf)=>`<span data-n="${v}"${suf?` data-suf="${suf}"`:''}>${fmtNum(v)}${suf||''}</span>`;

  /* ── header + ringkasan ── */
  let summary=([{v:cn(profileNames.length),l:L('PROFILES','プロフィール','PROFIL')},{v:cn(totalWords),l:L('WORDS','単語','KATA')},{v:cn(totalSessions),l:L('SESSIONS','セッション','SESI')}]);
  let head=ipHeader({sum:summary,crumbL:'ANKI ATTACK / '+ipEsc(mmT('backup')),crumbR:'DATA',title:ipEsc(mmT('backup')),glyph:isJP?'保':'B',backId:'btn-back-share',
    right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`});
  let ins=`<div class="st-ins">${L(`SNAPSHOT READY · <b>${payloadKB} KB</b> · ENCRYPTED .ktb RECOMMENDED`,`スナップショット準備完了 · <b>${payloadKB} KB</b> · 暗号化 .ktb 推奨`,`SNAPSHOT SIAP · <b>${payloadKB} KB</b> · DISARANKAN .ktb TERENKRIPSI`)}</div>`;

  /* ── 01 / EXPORT ── */
  let exportSec=ipSec('01',L('EXPORT','エクスポート','EKSPOR'),'.ktb · .json')
    +`<div class="mm-list two">
      ${ipTile({id:'btn-export-ktb',idx:'A',label:'.ktb',sub:L('ENCRYPTED · RECOMMENDED','暗号化 · 推奨','TERENKRIPSI · DISARANKAN'),dark:true,wide:true,wm:'backup'})}
      ${ipTile({id:'btn-export-json',idx:'B',label:'.json',sub:L('PLAIN TEXT · READABLE','平文 · 閲覧可','TEKS BIASA · DAPAT DIBACA'),wide:true,wm:'file'})}
    </div>
    <button id="btn-share-drive" class="mm-btn ghost">${ipIcon('backup')}<span>${L('BACKUP TO GOOGLE DRIVE','Googleドライブにバックアップ','BACKUP KE GOOGLE DRIVE')}</span></button>
    <div class="mm-note2">${HAS_CAPACITOR
        ? L('Opens the share sheet → pick Google Drive (or the Drive app) to save it there.','共有シートが開きます → Google ドライブ（またはドライブアプリ）を選んで保存してください。','Membuka menu berbagi → pilih Google Drive untuk menyimpannya.')
        : L('Downloads the file — then drag it into drive.google.com to upload.','ファイルがダウンロードされます。drive.google.com を開いてアップロードしてください。','Mengunduh file — lalu unggah ke drive.google.com.')}
      ${L('To restore later, tap IMPORT .json below and pick the file straight from Drive.','復元したいときは、下の「.json」を押してドライブ内のファイルを選べます。','Untuk memulihkan nanti, ketuk IMPOR .json di bawah dan pilih file dari Drive.')}</div>`;

  /* ── 02 / RESTORE ── */
  let restoreSec=ipSec('02',L('RESTORE','復元','PULIHKAN'),'.ktb · .json')
    +`<div class="bk-warn"><b>${L('IMPORT OVERWRITES ALL CURRENT DATA','インポートすると現在のデータが上書きされます','IMPOR AKAN MENIMPA SEMUA DATA SAAT INI')}</b></div>
    <div class="mm-list two">
      ${ipTile({id:'btn-import-ktb',idx:'A',label:'.ktb',sub:L('IMPORT ENCRYPTED','暗号化をインポート','IMPOR TERENKRIPSI'),wide:true,wm:'file'})}
      ${ipTile({id:'btn-import-json',idx:'B',label:'.json',sub:L('IMPORT PLAIN TEXT','平文をインポート','IMPOR TEKS BIASA'),wide:true,wm:'text'})}
    </div>
    <input type="file" id="importFileKtb" accept=".ktb,application/octet-stream" style="display:none;">
    <input type="file" id="importFileJson" accept=".json,application/json,.txt" style="display:none;">`;

  /* ── 03 / SNAPSHOT: isi backup ── */
  let included=[['PROFILES','プロフィール'],['ALL WORDS','全単語'],['WORD STATS','単語統計'],['ACHIEVEMENTS','実績'],['SHOP & COSMETICS','ショップ'],['SESSION HISTORY','セッション履歴'],
    ['ALL SETTINGS','全設定'],['GLOBAL PROGRESS','グローバル進捗'],['DAILY MISSIONS','デイリーミッション'],['SRS DATA','SRSデータ'],['STUDY LOG','学習ログ']];
  let setChips=[
    hardcoreMode?`<span class="mm-chip red">HARDCORE</span>`:'',
    randomOptions?`<span class="mm-chip purple">RANDOM</span>`:'',
    bamboozleMode?`<span class="mm-chip amber">BAMBOOZLE</span>`:'',
    srsEnabled?`<span class="mm-chip cyan">SRS</span>`:'',
    hardFocusMode?`<span class="mm-chip red">HARD FOCUS</span>`:'',
    secondChance>0?`<span class="mm-chip green">2ND ${secondChance}%</span>`:''
  ].filter(Boolean).join('');
  let snapSec=ipSec('03',L('SNAPSHOT','スナップショット'),payloadKB+' KB')
    +`<div class="mm-cell"><div class="bk-card">
        <div class="kl-sl">
          <span><b style="color:${gRank.color};">${fmtNum(globalStats.level)}</b>${L('GLOBAL LV','グローバルLV')}</span>
          <span><b>${fmtNum(unlocked)}</b>${L('ACHIEVE','実績')}</span>
          <span><b style="color:var(--mm-amber);">${fmtNum(shopData.coins||0)}</b>${L('COINS','コイン')}</span>
        </div>
        <div class="bk-h"><span>${L('DATA INCLUDED','バックアップ対象')}</span></div>
        <div class="bk-chips">${included.map(x=>`<span class="mm-chip on">✓ ${isJP?x[1]:x[0]}</span>`).join('')}</div>
        ${setChips?`<div class="bk-h"><span>${L('SETTINGS SNAPSHOT','設定スナップショット')}</span></div><div class="bk-chips">${setChips}</div>`:''}
      </div></div>`;

  /* ── 04 / PROFILES ── */
  let profSec='';
  if(profileNames.length>0){
    let rows=profileNames.map(n=>{
      let pr=profiles[n]; if(!pr) return '';
      let pw=pr.words||[], pm=pw.filter(w=>isMasteredKotoba(w)).length;
      let plv=calcLevel(pr.xp||0), prank=getRankTitle(plv), pPct=pw.length>0?Math.floor((pm/pw.length)*100):0;
      return `<div class="bk-pr" style="--rk:${prank.color};">
        <span class="bk-pn">${ipEsc(n)}</span><span class="bk-pv"><i>LV</i>${plv}</span>
        <span class="bk-pm">${prank.title} · ${fmtNum(pw.length)} ${L('WORDS','語')} · ${L('MASTERED','習得')} ${fmtNum(pm)} (${pPct}%)</span>
        <span class="mm-mini"><i style="width:${pPct}%"></i><b></b></span>
      </div>`;
    }).join('');
    profSec=ipSec('04',L('PROFILES','プロフィール'),fmtNum(profileNames.length))+`<div class="mm-cell"><div class="bk-pl">${rows}</div></div>`;
  }

  /* ── 05 / STORAGE: file native (Android) + lokasi ekspor + diagnostik ── */
  let storageCard=HAS_CAPACITOR
    ? `<div class="mm-cell"><div class="bk-card">
          <div class="bk-h"><span>${L('NATIVE SAVE FILE','ネイティブ保存ファイル')}</span><span class="mm-chip green">${L('ACTIVE','有効')}</span></div>
          <div class="bk-kv"><span>${L('PATH','保存先')}</span><b id="native-save-path">${L('checking…','確認中…')}</b></div>
          <div class="mm-note2" style="margin:6px 0 0;">${L('Stored as a real file on this device — survives an app data clear as long as the file itself isn\'t deleted.','この端末にファイルとして保存されるため、アプリのデータを消してもファイルが残っていれば復元できます。')}</div>
        </div></div>
        <button id="btn-native-sync-now" class="mm-btn ghost">${ipIcon('spark')}<span>${L('SYNC NOW','今すぐ同期')}</span></button>
        <div class="mm-sec" style="margin-top:6px;"><span>${L('EXPORT LOCATION','エクスポート先')}</span></div>
        <div class="mm-seg bk-seg" role="group">
          <button id="btn-exportloc-ask" class="${exportSaveLocation==='ask'?'on':''}">${L('ASK EACH TIME','毎回選択')}</button>
          <button id="btn-exportloc-documents" class="${exportSaveLocation==='documents'?'on':''}">${L('DOCUMENTS FOLDER','Documentsフォルダ')}</button>
        </div>
        <div class="mm-note2">${exportSaveLocation==='ask'
          ?L('Opens the native share sheet so you pick the exact app or folder.','共有シートが開き、保存先アプリ・フォルダを選べます。')
          :L('Saves straight to the device\'s Documents folder, no prompt.','確認なしで端末のDocumentsフォルダに保存されます。')}</div>`
    : `<div class="mm-cell"><div class="bk-card">
          <div class="bk-h"><span>${L('NATIVE SAVE FILE','ネイティブ保存ファイル')}</span><span class="mm-chip">${L('APP ONLY','アプリ版のみ')}</span></div>
          <div class="mm-note2" style="margin:0;">${L('Only active in the Android app build — running in a plain browser just uses localStorage as before.','この機能はAndroidアプリ版でのみ有効です（ブラウザでは通常のlocalStorageのみ使用）。')}
            ${L('Exports use your browser\'s save dialog to pick a location, when supported.','エクスポートはブラウザの保存ダイアログで保存先を選べます（対応ブラウザのみ）。')}</div>
        </div></div>`;
  let cap=window.Capacitor;
  let diagRows=[
    ['window.Capacitor',typeof cap],
    ['isNativePlatform()',(cap&&typeof cap.isNativePlatform==='function')?String(cap.isNativePlatform()):'n/a (function missing)'],
    ['getPlatform()',(cap&&typeof cap.getPlatform==='function')?cap.getPlatform():'n/a'],
    ['Plugins',(cap&&cap.Plugins)?(Object.keys(cap.Plugins).join(', ')||'(empty)'):'n/a'],
    ['page URL',location.href]
  ];
  const acc=(id,key,openFlag,label,inner)=>`<div class="mm-cell"><div class="bk-acc${openFlag?' open':''}" data-bk="${key}">
      <button class="bk-ah" id="${id}" aria-expanded="${!!openFlag}"><span>${label}</span><span class="bk-arr" ${id==='encoded-preview-toggle'?'id="enc-arr"':''}>${openFlag?'▲':'▼'}</span></button>
      <div class="bk-aw"><div class="bk-ai"><div class="bk-ad">${inner}</div></div></div></div></div>`;
  let storageSec=ipSec('05',L('STORAGE','保存'),HAS_CAPACITOR?'ANDROID':'BROWSER')+storageCard
    +`<div class="mm-list" style="margin-top:8px;">`
    +acc('diag-toggle','_bkDiag',window._bkDiag,L('DIAGNOSTICS','診断'),`<div class="bk-dg">${diagRows.map(r=>`${ipEsc(r[0])}: <b>${ipEsc(r[1])}</b>`).join('<br>')}</div>`)
    +acc('encoded-preview-toggle','_bkEnc',window._bkEnc,L('ENCODED DATA PREVIEW','暗号化データプレビュー'),
        `<div class="bk-code">${ipEsc(encodedReport.substring(0,300))}…</div>
         <button id="btn-copy-encoded" class="mm-btn ghost">${ipIcon('file')}<span>${L('COPY TO CLIPBOARD','クリップボードにコピー')}</span></button>`)
    +`</div>`;

  /* ── danger ── */
  let dangerSec=`<div class="bk-danger">${ipSec('06',L('DANGER ZONE','危険ゾーン'))}
    <div class="mm-exitrow"><button id="btn-reset-all" class="mm-exit" aria-label="${L('Reset all progress data','全進捗データを削除')}"><span>${L('RESET ALL PROGRESS DATA','全進捗データを削除')}</span>${ipIcon('trash')}</button></div></div>`;

  app.innerHTML=`<div class="mm-root st-root bk-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head}${ins}${exportSec}${restoreSec}${snapSec}${profSec}${storageSec}${dangerSec}
    ${ipFooter('BACKUP // '+payloadKB+' KB '+L('READY','準備完了'))}
  </div></div>`;
  ipEnter();
  _stCountUp();

  /* ── event (kembali = _kotobaGoBack agar animasi balik jalan) ── */
  document.getElementById('btn-back-share').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _bkRender(); });

  /* Export .ktb */
  document.getElementById('btn-export-ktb').addEventListener('click',async function(){
    let btn=this; btn.disabled=true;
    try{
      let res=await exportBackupFile(`kotoba_backup_${new Date().toISOString().slice(0,10)}.ktb`, encodedReport, "application/octet-stream", isJP);
      if(res.method!=="cancelled"){
        _bkPulse(btn);
        _bkToast(res.path?'✓ '+L('SAVED · ','保存しました: ')+res.path:'✓ '+L('.ktb BACKUP EXPORTED','.ktb バックアップ完了'),'',!!res.path);
      }
    }catch(e){
      console.warn("[Kotoba] .ktb export failed:",e);
      _bkToast('⚠ '+L('EXPORT FAILED','エクスポートに失敗しました'),'err');
    }
    btn.disabled=false;
  });

  /* Export .json */
  document.getElementById('btn-export-json').addEventListener('click',async function(){
    let btn=this; btn.disabled=true;
    try{
      let res=await exportBackupFile(`kotoba_backup_${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload,null,2), "application/json", isJP);
      if(res.method!=="cancelled"){
        _bkPulse(btn);
        _bkToast(res.path?'✓ '+L('SAVED · ','保存しました: ')+res.path:'✓ '+L('.json BACKUP EXPORTED','.json バックアップ完了'),'',!!res.path);
      }
    }catch(e){
      console.warn("[Kotoba] .json export failed:",e);
      _bkToast('⚠ '+L('EXPORT FAILED','エクスポートに失敗しました'),'err');
    }
    btn.disabled=false;
  });

  /* Backup ke Google Drive: Android → share sheet OS (tanpa OAuth); browser → unduhan biasa */
  document.getElementById('btn-share-drive').addEventListener('click',async function(){
    let btn=this; btn.disabled=true;
    try{
      await shareBackupToDrive(payload, isJP);
      _bkToast('✓ '+L('SHARE DIALOG OPENED','共有ダイアログを開きました'));
    }catch(e){
      console.warn("[Kotoba] Drive share failed:",e);
      _bkToast('⚠ '+L('SHARE FAILED','共有に失敗しました'),'err');
    }
    btn.disabled=false;
  });

  /* Import .ktb */
  document.getElementById('btn-import-ktb').addEventListener('click',()=>{
    let f=document.getElementById('importFileKtb'); f.value=''; f.click();
  });
  document.getElementById('importFileKtb').addEventListener('change',function(){
    let file=this.files[0]; if(!file) return;
    let r=new FileReader();
    r.onload=e=>{
      try{
        let decoded=_decodeData((e.target.result||'').trim());
        if(!decoded||typeof decoded!=='object'){
          _bkNotify('⚠ '+L('Invalid .ktb file — not an ANKI ATTACK backup.','無効な .ktb ファイルです。'));
          return;
        }
        _confirmAndApplyImport(decoded, isJP);
      }catch(err){
        console.error("[Kotoba] .ktb import failed:",err);
        _bkNotify('⚠ '+L('Error while reading the .ktb file: ','.ktbファイルの読込中にエラーが発生しました：')+(err&&err.message?err.message:err));
      }
    };
    r.onerror=()=>_bkNotify('⚠ '+L('Could not read that file — please try again.','ファイルを読み込めませんでした。もう一度お試しください。'));
    r.readAsBinaryString(file);
  });

  /* Import .json */
  document.getElementById('btn-import-json').addEventListener('click',()=>{
    let f=document.getElementById('importFileJson'); f.value=''; f.click();
  });
  document.getElementById('importFileJson').addEventListener('change',function(){
    let file=this.files[0]; if(!file) return;
    let r=new FileReader();
    r.onload=e=>{
      let decoded=null;
      try{
        // Buang BOM UTF-8 (umum bila .json disimpan ulang dari Notepad Windows) sebelum parse.
        decoded=JSON.parse((e.target.result||'').replace(/^\uFEFF/,''));
      }catch(parseErr){
        console.error("[Kotoba] .json parse failed:",parseErr);
        decoded=null;
      }
      if(!decoded||typeof decoded!=='object'){
        _bkNotify('⚠ '+L('Invalid .json — not an ANKI ATTACK backup, or the file is corrupted.','無効な .json ファイルです。ファイルが壊れているか、Kotoba Trainerのバックアップではない可能性があります。'));
        return;
      }
      try{
        _confirmAndApplyImport(decoded, isJP);
      }catch(err){
        console.error("[Kotoba] .json import failed:",err);
        _bkNotify('⚠ '+L('An error occurred while restoring: ','復元中にエラーが発生しました：')+(err&&err.message?err.message:err));
      }
    };
    r.onerror=()=>_bkNotify('⚠ '+L('Could not read that file — please try again.','ファイルを読み込めませんでした。もう一度お試しください。'));
    r.readAsText(file,'utf-8');
  });

  /* akordeon: header menggelap + isi membuka; keadaan disimpan di window._bk* */
  document.querySelectorAll('.bk-ah').forEach(b=>b.addEventListener('click',()=>{
    let box=b.closest('.bk-acc'), open=!box.classList.contains('open');
    box.classList.toggle('open',open); b.setAttribute('aria-expanded',String(open));
    window[box.getAttribute('data-bk')]=open;
    let arr=b.querySelector('.bk-arr'); if(arr) arr.textContent=open?'▲':'▼';
    if(open) setTimeout(()=>{ let r=box.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },320);
  }));

  /* salin teks terenkripsi */
  document.getElementById('btn-copy-encoded').addEventListener('click',()=>{
    const ok=()=>_bkToast('✓ '+L('COPIED TO CLIPBOARD','クリップボードにコピーしました'));
    const legacy=()=>{ let ta=document.createElement('textarea'); ta.value=encodedReport; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); ok(); }catch(e){ _bkToast('⚠ '+L('COPY FAILED','コピーに失敗しました'),'err'); } ta.remove(); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(encodedReport).then(ok,legacy); else legacy();
  });

  document.getElementById('btn-reset-all').addEventListener('click',resetAllProgress);

  /* Android: tampilkan path file native + sinkron manual + pilihan lokasi ekspor */
  if(HAS_CAPACITOR){
    initNativeSaveDir().then(dir=>{
      let pathEl=document.getElementById('native-save-path'); if(!pathEl) return;
      pathEl.textContent=dir==="DOCUMENTS"
        ? "Documents/"+NATIVE_SAVE_SUBDIR+"/"+NATIVE_SAVE_FILE
        : L('App-private folder (not visible to other apps)','アプリ専用フォルダ（他アプリからは非表示）');
    });
    let syncBtn=document.getElementById('btn-native-sync-now');
    if(syncBtn) syncBtn.addEventListener('click',async ()=>{
      syncBtn.disabled=true;
      let ok=await writeNativeSave(_buildFullBackupPayload());
      syncBtn.disabled=false;
      if(ok) _bkPulse(syncBtn);
      _bkToast(ok?'✓ '+L('SYNCED','同期しました'):'⚠ '+L('SYNC FAILED','同期に失敗しました'),ok?'':'err');
    });
    let askBtn=document.getElementById('btn-exportloc-ask'), docBtn=document.getElementById('btn-exportloc-documents');
    if(askBtn) askBtn.addEventListener('click',()=>{ exportSaveLocation="ask"; saveAll(); _bkRender(); });
    if(docBtn) docBtn.addEventListener('click',()=>{ exportSaveLocation="documents"; saveAll(); _bkRender(); });
  }
}

/* dialog restore bertema terang (di body, membawa .mm-root sendiri; tombol back HP menutup dialog lewat _ktModalAttach) */
function _confirmAndApplyImport(decoded, isJP){
  const L=(en,jp)=>isJP?jp:en;
  let bkProfiles=decoded.profiles&&typeof decoded.profiles==='object'?Object.keys(decoded.profiles).length:0;
  let bkWords=decoded.profiles&&typeof decoded.profiles==='object'?Object.values(decoded.profiles).reduce((s,p)=>s+((p&&p.words)||[]).length,0):0;
  let bkProg=decoded.wordProgress&&typeof decoded.wordProgress==='object'?Object.keys(decoded.wordProgress).length:0;
  let bkLevel=(decoded.globalStats&&decoded.globalStats.level)||0;
  let bkSessions=Array.isArray(decoded.sessionHistory)?decoded.sessionHistory.length:0;
  let bkDate='—'; if(decoded._exportedAt){ let d=new Date(decoded._exportedAt); if(!isNaN(d.getTime())) bkDate=d.toLocaleDateString(); }
  let bkVer=decoded._version?'v'+decoded._version:'legacy';
  let legacy=!decoded.wordProgress&&(decoded._version||0)<12;   // < v12 → dialog migrasi muncul setelah restore
  let rows=[[L('DATE','バックアップ日'),bkDate],[L('VERSION','バージョン'),bkVer],[L('PROFILES','プロフィール'),fmtNum(bkProfiles)],[L('WORDS','総単語数'),fmtNum(bkWords)]];
  if(!legacy) rows.push([L('WORD PROGRESS','単語の進捗'),fmtNum(bkProg)]);
  rows.push([L('GLOBAL LV','グローバルLV'),fmtNum(bkLevel)],[L('SESSIONS','セッション履歴'),fmtNum(bkSessions)]);

  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${L('Restore backup','バックアップを復元')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('RESTORE','復元')}</span><span class="kl-box-s">${L('BACKUP INFO','バックアップ情報')}</span></div>
    <div class="bk-rows">${rows.map(r=>`<div class="bk-rw"><span>${r[0]}</span><b>${ipEsc(r[1])}</b></div>`).join('')}</div>
    ${legacy?`<div class="st-ins">${L('LEGACY BACKUP · <b>MIGRATION DIALOG</b> FOLLOWS','旧形式バックアップ · 続けて<b>移行ダイアログ</b>が表示されます')}</div>`:''}
    <div class="bk-warn"><b>${L('ALL CURRENT DATA WILL BE OVERWRITTEN','現在のデータはすべて上書きされます')}</b></div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="bk-do">${ipIcon('check')} ${L('RESTORE','復元')}</button>
      <button class="mm-btn ghost" id="bk-no">${L('CANCEL','キャンセル')}</button>
    </div>
  </div>`;
  let close=_ktModalAttach(ov,'bkimport');
  let no=document.getElementById('bk-no');
  setTimeout(()=>{ if(no) no.focus(); },60);
  no.addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  document.getElementById('bk-do').addEventListener('click',()=>{
    close();
    // _applyFullBackupPayload mengembalikan false (dan menampilkan toast galat) alih-alih melempar error
    let ok=_applyFullBackupPayload(decoded, isJP);
    if(!ok) return;
    _bkToast('✓ '+L('IMPORT COMPLETE','インポート完了'));
    setTimeout(()=>renderMenu(),800);
  });
}
