/* ══════════════════════════════════════════════════════════
   MIGRASI SAVE LAMA → KOSAKATA BAWAAN  (sekali jalan)
   ──────────────────────────────────────────────────────────
   Data lama = profil-profil yang dibuat dari impor CSV/teks. Sekarang kosakata
   N5–N1 sudah ada di app, jadi:
   • Dibawa  : level/xp/uang/item/achievement/pengaturan (tidak disentuh) +
               PROGRES per kata yang cocok dengan kosakata bawaan (kunci kanji+furigana;
               cadangan: kanji saja bila di bundel hanya ada satu).
   • Dibuang : struktur grub lama (potongan 25, judul grup, custom group lama,
               playedGroups).
   • Profil yang ≥50% katanya cocok dengan bawaan → dilebur (kata yang tidak cocok
     masuk "Custom Grub"). Profil yang sebagian besar isinya kata sendiri →
     dipertahankan apa adanya sebagai profil custom.
   • Mode "bersih": semua profil lama dihapus; hanya level/xp/uang dst. yang tinggal.
   • Salinan data lama disimpan di localStorage["savedata_pre_v3"] + bisa diunduh.
   Flag selesai: localStorage["vocabV3"].
   ══════════════════════════════════════════════════════════ */

function _vmOldProfileNames(){
  return Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'&&!profiles[n].builtin);
}
function _vmBuiltinIndex(){
  let byId=new Map(),byKanji=new Map();
  Object.keys(profiles).forEach(n=>{
    let p=profiles[n]; if(!p||!p.builtin) return;
    (p.words||[]).forEach(w=>{
      byId.set(builtinWordId(w),w);
      let a=byKanji.get(w.kanji); if(!a){ a=[]; byKanji.set(w.kanji,a); } a.push(w);
    });
  });
  return {byId,byKanji};
}
function _vmMatch(ow,idx){
  if(!ow||!ow.kanji) return null;
  let bw=idx.byId.get(builtinWordId(ow)); if(bw) return bw;
  let c=idx.byKanji.get(ow.kanji);
  return (c&&c.length===1)?c[0]:null;
}
function _vmScore(w){
  return (w.correct||0)+(w.wrong||0)+(w.mark?1:0)+(Array.isArray(w.studyDates)?w.studyDates.length:0)+(w.mastered?1:0);
}

/* Rencana (tanpa mengubah apa pun) — dipakai untuk tampilan pilihan */
function planVocabMigration(){
  let idx=_vmBuiltinIndex(),items=[],totalWords=0,totalMatched=0;
  _vmOldProfileNames().forEach(n=>{
    let ws=_allWordObjects(profiles[n]),m=0;
    ws.forEach(w=>{ if(_vmMatch(w,idx)) m++; });
    items.push({name:n,total:ws.length,matched:m,dissolve:ws.length>0&&m/ws.length>=0.5});
    totalWords+=ws.length; totalMatched+=m;
  });
  return {items,totalWords,totalMatched};
}

function needsVocabMigration(){
  if(localStorage.getItem('vocabV3')) return false;
  if(!builtinLevelsAvailable().length) return false;     // tanpa bundel tidak ada yang bisa dicocokkan
  return _vmOldProfileNames().length>0;
}

/* Jalankan migrasi. mode: 'carry' (bawa progres) | 'clean' (mulai bersih). Mengembalikan ringkasan. */
function runVocabMigration(mode){
  let summary={mode,matched:0,custom:0,dissolved:[],kept:[],removed:[],snapshotOk:true};
  try{
    localStorage.setItem('savedata_pre_v3',JSON.stringify({savedAt:Date.now(),profiles:customProfilesOnly(),playedGroups:playedGroups,dailyReviewMission:dailyReviewMission}));
  }catch(e){ summary.snapshotOk=false; }
  let old=_vmOldProfileNames();
  if(mode==='clean'){
    old.forEach(n=>{ summary.removed.push(n); delete profiles[n]; });
  } else {
    let idx=_vmBuiltinIndex(),best=new Map(),customPool=new Map(),extraXp=0;
    old.forEach(n=>{
      let p=profiles[n],ws=_allWordObjects(p),m=0,unmatched=[];
      ws.forEach(ow=>{
        let bw=_vmMatch(ow,idx);
        if(bw){ m++; let cur=best.get(bw); if(!cur||_vmScore(ow)>_vmScore(cur)) best.set(bw,ow); }
        else unmatched.push(ow);
      });
      if(ws.length&&m/ws.length>=0.5){
        unmatched.forEach(ow=>{
          let id=builtinWordId(ow),ex=customPool.get(id);
          if(!ex||_vmScore(ow)>_vmScore(ex)) customPool.set(id,ow);
        });
        let lvKey=BUILTIN_LEVELS.find(l=>l===String(p._renamedFrom||n).trim().toLowerCase());
        let xp=(typeof p.xp==='number')?p.xp:0;
        if(lvKey&&profiles[builtinProfileName(lvKey)]) profiles[builtinProfileName(lvKey)].xp=(profiles[builtinProfileName(lvKey)].xp||0)+xp;
        else extraXp+=xp;
        summary.dissolved.push(n);
      } else summary.kept.push(n);
    });
    best.forEach((ow,bw)=>{
      Object.keys(ow).forEach(k=>{ if(BUILTIN_STATIC_KEYS.includes(k)||REMOVED_WORD_KEYS.includes(k)) return; bw[k]=ow[k]; });
      summary.matched++;
    });
    summary.dissolved.forEach(n=>{ delete profiles[n]; });
    if(customPool.size){
      let name='Custom Grub',i=2; while(profiles[name]) name='Custom Grub '+(i++);
      profiles[name]={words:[...customPool.values()],xp:extraXp};
      summary.custom=customPool.size; summary.customName=name;
    }
  }
  playedGroups={};
  dailyReviewMission={date:'',done:false,size:0,words:[]};
  if(currentProfile&&!profiles[currentProfile]){ currentProfile=null; words=[]; }
  localStorage.setItem('vocabV3','1');
  saveAllNow();
  return summary;
}

async function vmDownloadBackup(){
  let isJP=appLang==='jp';
  try{
    let payload=_buildFullBackupPayload();
    await exportBackupFile('kotoba_backup_sebelum_kosakata_bawaan_'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(payload),'application/json',isJP);
  }catch(e){ _bkNotify(L3('Failed to create backup: ','バックアップに失敗しました: ','Gagal membuat backup: ')+(e&&e.message?e.message:e)); }
}

/* ══ Dialog pilihan (muncul sekali setelah update, tidak bisa ditutup tanpa memilih) ══
   Bertema terang: overlay membawa .mm-root sendiri (css/theme-backup.css, bagian .vm-). Sengaja TIDAK memakai _ktModalAttach
   (ketuk luar / back HP tidak boleh menutupnya). */
function showVocabMigrationPrompt(onDone){
  if(document.getElementById('vm-overlay')) return;
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let plan=planVocabMigration();
  let rows=plan.items.map(it=>`<div class="bk-rw"><span>${ipEsc(it.name)}</span><b>${it.matched}/${it.total} <span class="mm-chip ${it.dissolve?'green':'amber'}">${it.dissolve?L3('MERGE','統合','GABUNG'):L3('KEEP','維持','SIMPAN')}</span></b></div>`).join('');
  let overlay=document.createElement('div');
  overlay.id='vm-overlay'; overlay.className='mm-root kl-ov vm-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`<div class="kl-box vm-box" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${L3('BUILT-IN VOCAB','組み込み単語','KOSAKATA BAWAAN')}</span><span class="kl-box-s">N5–N1</span></div>
    <div class="st-ins">${L3(
      `OLD DATA FOUND: <b>${plan.items.length}</b> PROFILES / <b>${plan.totalWords}</b> WORDS (<b>${plan.totalMatched}</b> MATCH BUILT-IN)`,
      `旧データ：<b>${plan.items.length}</b> プロフィール / <b>${plan.totalWords}</b> 語（<b>${plan.totalMatched}</b> 語が一致）`,
      `DATA LAMA DITEMUKAN: <b>${plan.items.length}</b> PROFIL / <b>${plan.totalWords}</b> KATA (<b>${plan.totalMatched}</b> COCOK DENGAN BAWAAN)`
    )}</div>
    <div class="bk-rows vm-list">${rows}</div>
    <button class="mm-btn dark vm-opt" id="vm-carry">${ipIcon('check')} <span><b>${L3('CARRY PROGRESS','進捗を引き継ぐ','LANJUTKAN PROGRES')}</b><i>${L3('RECOMMENDED','推奨','DISARANKAN')}</i><em>${L3(
      'Study progress for matched words is moved to built-in vocab. Your own custom words go to Custom Grub. Old group structure is discarded. Level, XP, coins & items remain.',
      '一致した単語の学習進捗を移行。自作の単語は「Custom Grub」へ。古いグループ構造は破棄。レベル・XP・コイン等はそのまま。',
      'Progres hafalan kata yang cocok dipindah ke kosakata bawaan. Kata buatanmu sendiri masuk Custom Grub. Struktur grub lama dibuang. Level, XP, uang, item tetap.'
    )}</em></span></button>
    <button class="mm-btn vm-opt" id="vm-clean">${ipIcon('x')} <span><b>${L3('START CLEAN','クリーンスタート','MULAI BERSIH')}</b><em>${L3(
      'Only level, XP, coins, items, achievements & settings are kept. All old profiles and word progress are deleted.',
      'レベル・XP・コイン・アイテム・実績・設定のみ残し、プロフィールと単語の進捗は全削除。',
      'Hanya level, XP, uang, item, achievement & pengaturan yang dipertahankan. Semua profil dan progres kata lama dihapus.'
    )}</em></span></button>
    <button class="mm-btn ghost vm-opt" id="vm-backup">${ipIcon('file')} <span><b>${L3('DOWNLOAD BACKUP FIRST','先にバックアップをダウンロード','UNDUH BACKUP DULU')}</b></span></button>
    <div class="mm-note2">${L3('A copy of the old data is also saved automatically on this device.','※ 旧データのコピーはこの端末にも自動保存されます。','Salinan data lama juga tersimpan otomatis di perangkat ini.')}</div>
  </div>`;
  document.body.appendChild(overlay);
  window._kotobaModalOpen=true;
  let finish=(sum)=>{
    let box=overlay.querySelector('.vm-box');
    let lines=[];
    if(sum.mode==='clean') lines.push(isJP?`${sum.removed.length}プロフィールを削除しました。`:`<b>${sum.removed.length}</b> old profiles removed.`);
    else {
      lines.push(isJP?`${sum.matched}語の進捗を組み込み単語へ移行しました。`:`Progress of <b>${sum.matched}</b> words moved to built-in vocab.`);
      if(sum.custom) lines.push(isJP?`${sum.custom}語を「${ipEsc(sum.customName)}」へ移しました。`:`<b>${sum.custom}</b> own words moved to "${ipEsc(sum.customName)}".`);
      if(sum.kept.length) lines.push(isJP?`維持したプロフィール：${sum.kept.map(ipEsc).join('、')}`:`Custom profiles kept: ${sum.kept.map(ipEsc).join(', ')}.`);
    }
    lines.push(L('Level, XP, coins & items unchanged.','レベル・XP・コイン・アイテムはそのままです。'));
    box.innerHTML=`<div class="kl-box-h"><span class="kl-box-t">${L('DONE','完了')}</span><span class="kl-box-s">${L('MIGRATION','移行')}</span></div>
      <div class="vm-done">${lines.map(x=>`<div class="st-ins">${x}</div>`).join('')}</div>
      ${!sum.snapshotOk?`<div class="bk-warn"><b>${L('LOCAL COPY NOT SAVED (STORAGE FULL) — DOWNLOAD A BACKUP IF NEEDED','端末内のコピーは容量不足で保存できませんでした')}</b></div>`:''}
      <div class="kl-acts"><button id="vm-ok" class="mm-btn dark">${ipIcon('check')} OK</button></div>`;
    box.querySelector('#vm-ok').addEventListener('click',()=>{ overlay.remove(); window._kotobaModalOpen=false; if(onDone) onDone(); });
  };
  overlay.querySelector('#vm-carry').addEventListener('click',()=>finish(runVocabMigration('carry')));
  overlay.querySelector('#vm-clean').addEventListener('click',()=>{
    /* konfirmasi bertema di atas dialog ini (z-index lebih tinggi) */
    ipConfirm({title:L('START CLEAN?','クリーンスタート'),sub:L('CLEAN START','クリーン'),
      warn:L('A COPY OF OLD DATA STAYS ON THIS DEVICE','旧データのコピーは端末に残ります'),ok:L('START CLEAN','クリーンスタート'),danger:true,
      onOk:()=>finish(runVocabMigration('clean'))});
  });
  overlay.querySelector('#vm-backup').addEventListener('click',vmDownloadBackup);
}
