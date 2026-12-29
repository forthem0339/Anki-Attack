/* Penjelasan singkat tiap level bawaan (N5–N1), tampil di bawah nama level pada daftar KOSAKATA BAWAAN */
const PF_LEVEL_DESC={
  N5:{e:'Beginner — for people who have never studied Japanese before.', j:'入門 — 日本語を勉強したことがない人向け。', id:'Pemula — bagi yang baru mulai belajar bahasa Jepang.'},
  N4:{e:'Basic — simple daily life, shopping and short conversations.',   j:'初級 — 買い物や短い会話など、簡単な日常。', id:'Dasar — kehidupan sehari-hari, belanja, dan percakapan singkat.'},
  N3:{e:'Intermediate — everyday topics in natural Japanese.',            j:'中級 — 自然な日本語で日常の話題を理解。', id:'Menengah — topik sehari-hari dalam bahasa Jepang alami.'},
  N2:{e:'Upper-intermediate — news, work and study.',                      j:'中上級 — ニュース・仕事・勉強。', id:'Menengah Atas — berita, pekerjaan, dan studi.'},
  N1:{e:'Advanced — near-native, formal and academic words.',              j:'上級 — ほぼネイティブ、硬い・学術的な語。', id:'Mahir — kosakata formal, akademis, dan setara penutur asli.'}
};
function renderProfile(){
  let profileNames=Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'&&!profiles[n].builtin);   // Custom Grub
  let builtinNames=BUILTIN_LEVELS.map(builtinProfileName).filter(n=>profiles[n]&&profiles[n].builtin);                   // N5…N1 bawaan
  let isJP=appLang==='jp';

  // ── GROUPING: filter/sort operators by a free-text tag (profiles[name].group) ──
  if(typeof window._profGroupFilter!=='string') window._profGroupFilter='__all__';
  let allGroups=Array.from(new Set(profileNames.map(n=>((profiles[n]&&profiles[n].group)||'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'id'));
  let filteredNames=profileNames.filter(n=>{
    let g=((profiles[n]&&profiles[n].group)||'').trim();
    if(window._profGroupFilter==='__all__') return true;
    if(window._profGroupFilter==='__none__') return !g;
    return g===window._profGroupFilter;
  });
  let isJPx=isJP;
  let totalOps=profileNames.length+builtinNames.length;
  let totalWords=0,totalMastered=0;
  builtinNames.concat(profileNames).forEach(n=>{ let ws=(profiles[n]&&profiles[n].words)||[]; totalWords+=ws.length; ws.forEach(w=>{ if(isMasteredKotoba(w)) totalMastered++; }); });

  // ── filter grup (pill) ──
  let groupTabsHtml=allGroups.length?`<div class="mm-pills">
    ${[{key:'__all__',label:L3('ALL','すべて','SEMUA')},{key:'__none__',label:L3('UNGROUPED','未分類','TANPA GRUP')}].concat(allGroups.map(g=>({key:g,label:g}))).map(tab=>{
      let active=window._profGroupFilter===tab.key;
      return `<button data-prof-filter="${ipEsc(tab.key)}" class="mm-pill${active?' on':''}">${ipEsc(tab.label)}</button>`;
    }).join('')}
  </div>`:'';

  // ── 01 / KOSAKATA BAWAAN (N5–N1) ──
  let builtinHtml='';
  if(builtinNames.length){
    let builtinTiles=builtinNames.map((name,i)=>{
      let p=profiles[name],ws=p.words||[];
      let mastered=ws.filter(w=>isMasteredKotoba(w)).length,pct=ws.length?Math.round(mastered/ws.length*100):0;
      let lv=calcLevel(typeof p.xp==='number'?p.xp:0);
      let d=PF_LEVEL_DESC[String(name).toUpperCase()];
      return ipTile({cls:'pf-lv-'+String(name).toLowerCase() + ' level-title',id:'bprof-btn-'+i,idx:String(i+1).padStart(2,'0'),label:ipEsc(name),wide:true,dark:(currentProfile===name),
        lv:'LV'+lv,sub:`✓ ${fmtNum(mastered)} / ${fmtNum(ws.length)} · ${pct}%`,track:pct,
        chips:`<span class="mm-chip">${L3('BUILT-IN','組み込み','BAWAAN')}</span>`,
        extra:d?`<span class="pf-desc">${L3(d.e,d.j,d.id)}</span>`:''});
    }).join('');

    // ── LEARNED POOL (All profiles, unlocked at 300+ learned words) ──
    let allLearned = (typeof getGlobalLearnedKotobaList==='function') ? getGlobalLearnedKotobaList() : [];
    let learnedCount = allLearned.length;
    let isUnlocked = learnedCount >= 300;
    let lpTile = '';
    let lpDesc = L3(
      'Collection of learned vocabulary from all profiles. Includes N1–N5 level filter.',
      '全プロフィールから学習済みの単語を抽出して集中特訓。レベル別（N1〜N5）の絞り込みも可能。',
      'Kumpulan kosakata yang sudah dipelajari dari seluruh profil. Dilengkapi filter level N1–N5.'
    );
    if(!isUnlocked){
      lpTile = ipTile({
        cls: 'pf-lp',
        id: 'btn-learned-pool',
        idx: '✦',
        label: isJP ? '習得単語プール' : 'LEARNED POOL',
        locked: true,
        wide: true,
        wm: 'lock',
        sub: isJP ? `ロック中 · 習得進度 ${learnedCount} / 300 語` : `LOCKED · LEARNED ${fmtNum(learnedCount)} / 300 WORDS`,
        track: Math.min(100, Math.round(learnedCount / 300 * 100)),
        chips: `<span class="mm-chip red">NEED 300 LEARNED</span>`,
        extra: `<span class="pf-desc">${L3(
          'Learn at least 300 words across any profile to unlock this mode',
          '解放条件: 全プロフィール合計で300単語を学習すること',
          'Pelajari minimal 300 kosakata di profil mana pun untuk membuka mode ini'
        )}</span>`
      });
    } else {
      let isDark = (currentProfile === 'LEARNED POOL');
      lpTile = ipTile({
        cls: 'pf-lp',
        id: 'btn-learned-pool',
        idx: '✦',
        label: isJP ? '習得単語プール' : 'LEARNED POOL',
        wide: true,
        dark: isDark,
        wm: 'star',
        sub: isJP ? `全プロフィール集約 · 計 ${fmtNum(learnedCount)} 語` : `ALL PROFILES COMBINED · ${fmtNum(learnedCount)} WORDS`,
        chips: `<span class="mm-chip cyan">SMART REVIEW</span>`,
        extra: `<span class="pf-desc">${lpDesc}</span>`
      });
    }

    builtinHtml=ipSec('01',isJP?'組み込み単語 (N5〜N1)':'KOSAKATA BAWAAN')+`<div class="mm-list pf-list">`+builtinTiles+lpTile+`</div>`;
  }

  // ── 02 / CUSTOM GRUB ──
  let listHtml=filteredNames.length
    ? `<div class="mm-list pf-custom">`+filteredNames.map((name,i)=>{
        let p=profiles[name];
        let lv=calcLevel((p&&typeof p.xp==='number'?p.xp:0));
        let totalC=(p&&p.words?(p.words).reduce((s,w)=>s+(w.correct||0),0):0);
        let grp=((p&&p.group)||'').trim();
        let chips=((p&&p.freeMode)?'<span class="mm-chip purple">⬡ FREE</span>':'')+(grp?`<span class="mm-chip amber">${ipEsc(grp)}</span>`:'');
        let nW=(p&&p.words?p.words.length:0);
        return `<div class="mm-row">`
          +ipTile({id:'prof-btn-'+i,idx:String(i+1).padStart(2,'0'),label:ipEsc(name),wide:true,free:!!(p&&p.freeMode),dark:(currentProfile===name),
              lv:'LV'+lv,sub:`${fmtNum(nW)} KOTOBA · ✓ ${fmtNum(totalC)}`,chips:chips,wm:'user'})
          +ipTile({id:'prof-grp-'+i,label:'',aria:isJP?'グループを設定':'Set group',wm:null,extra:`<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;">${ipIcon('tag')}</span>`})
          +`</div>`;
      }).join('')+`</div>`
    : `<div class="mm-list pf-custom">${ipTile({label:window._profGroupFilter==='__all__'?(isJP?'未登録':'EMPTY'):(isJP?'該当なし':'NO MATCH'),locked:true,wide:true,wm:'user',
        sub:window._profGroupFilter==='__all__'?(isJP?'プロフィール未登録':'NO PROFILES YET'):(isJP?'このグループには何もありません':'NO PROFILES IN THIS GROUP')})}</div>`;
  let customHeaderHtml=ipSec('02','CUSTOM GRUB',`${profileNames.length}`)+`<div class="mm-note2">${isJP?'自分の単語を追加・編集できます':'Tambah & edit kosakata buatanmu sendiri di sini'}</div>`;

  // ── 03 / NEW PROFILE — pintu masuk tunggal (CSV / Text / Free Mode) ──
  let regLabel=isJP?'新規プロフィール':'NEW PROFILE';
  let newOperatorHtml='';
  if(_newOperatorStep==='closed'){
    newOperatorHtml=`<div class="mm-list pf-custom">${ipTile({id:'btn-new-operator',idx:'03',label:regLabel,sub:isJP?'登録する':'REGISTER',dark:true,wide:true,wm:'plus'})}</div>`;
  } else if(_newOperatorStep==='choose'){
    newOperatorHtml=ipSec('03',regLabel)+`<div class="mm-list pf-custom pf-choose">
      ${ipTile({id:'opt-choose-csv',idx:'A',label:isJP?'CSVファイルから作成':'CSV FILE',sub:isJP?'ファイルを選択':'Import from file',wide:true,wm:'file'})}
      ${ipTile({id:'opt-choose-text',idx:'B',label:isJP?'テキストから作成':'TEXT',sub:isJP?'貼り付けて作成':'Import from pasted text',wide:true,wm:'text'})}
      ${ipTile({id:'opt-choose-free',idx:'C',label:isJP?'フリーモード':'FREE MODE',sub:isJP?'上限なしグループ':'No grub size limit',wide:true,free:true,wm:'free'})}
    </div><button id="opt-choose-cancel" class="mm-btn ghost">✕ ${isJP?'キャンセル':'CANCEL'}</button>`;
  } else if(_newOperatorStep==='csv'){
    newOperatorHtml=ipSec('03',isJP?'CSVファイルから作成':'CSV FILE')+`<div class="mm-panel">
      <input id="pname" placeholder="${isJP?'プロフィール名':'PROFILE NAME'}" type="text">
      <input type="file" id="csvfile" accept=".csv,.txt" style="display:none;">
      <button id="btn-choose-csv" class="mm-btn">${ipIcon('file')} ${isJP?'CSVファイルを選択':'CHOOSE CSV FILE'}</button>
      <button type="button" class="fg-btn" data-open-format-guide>? ${L3('FORMAT GUIDE (CSV / TEXT)','形式ガイド (CSV / テキスト)','PANDUAN FORMAT (CSV / TEKS)')}</button>
      <div id="csvFilename" class="mm-note2" style="margin:0 0 8px;">${isJP?'// ファイル未選択 //':'// NO FILE SELECTED //'}</div>
      <button id="btn-import-csv" class="mm-btn dark">${ipIcon('plus')} ${isJP?'CSVからインポート':'IMPORT FROM CSV'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  } else if(_newOperatorStep==='text'){
    newOperatorHtml=ipSec('03',isJP?'テキストから作成':'TEXT')+`<div class="mm-panel">
      <input id="pname" placeholder="${isJP?'プロフィール名':'PROFILE NAME'}" type="text">
      <button type="button" class="fg-btn" data-open-format-guide>? ${L3('FORMAT GUIDE (COLUMNS & POS)','形式ガイド（列・品詞）','PANDUAN FORMAT (KOLOM & JENIS)')}</button>
      <textarea id="txtImport" placeholder="Kanji,Furigana,Arti[,Penjelasan,Grub Kanji,Jenis,Kode Mirip] — satu kata per baris" style="height:110px;"></textarea>
      <button id="btn-import-text" class="mm-btn dark">${ipIcon('plus')} ${isJP?'テキストからインポート':'IMPORT FROM TEXT'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  } else if(_newOperatorStep==='free'){
    newOperatorHtml=ipSec('03','⬡ '+(isJP?'フリーモード':'FREE MODE'))+`<div class="mm-panel">
      <div class="mm-callout">${isJP
        ? 'グループごとに単語数を自由に設定できるプロフィールを作成します。上限なし・グループ名も自由に設定可能。作成後、貼り付けテキストでグループを追加します。'
        : 'Create a profile where each grub can hold any number of kotoba — no fixed limit — and every grub gets its own custom title. After creating, add grubs one at a time via paste text.'}</div>
      <input id="pnameFree" placeholder="${isJP?'プロフィール名（フリーモード）':'Profile name (Free Mode)'}" type="text">
      <button id="btn-create-free" class="mm-btn free">⬡ ${isJP?'フリーモード・プロフィールを作成':'CREATE FREE MODE PROFILE'}</button>
      <button id="opt-back" class="mm-btn ghost">◄ ${isJP?'戻る':'BACK'}</button></div>`;
  }

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'ANKI ATTACK / PROFILE SELECT',crumbR:'INDEX',title:mmT('normal'),em:isJP?'プロフィール':'PROFILE',glyph:isJP?'選':'O',backId:'btn-back-profile',
      sum:[{v:fmtNum(totalOps),l:isJP?'プロフィール':'PROFILES'},{v:fmtNum(totalWords),l:isJP?'単語':'KOTOBA'},{v:fmtNum(totalMastered),l:isJP?'習得':'MASTERED'}],
      right:`<div class="mm-rtools"><div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div><button id="btn-pf-search" class="mm-ibtn" aria-label="${isJP?'コトバ検索':'Search kotoba'}">${ipIcon('search')}</button></div>`})}
    ${builtinHtml}
    ${customHeaderHtml}
    ${groupTabsHtml}
    ${listHtml}
    ${newOperatorHtml}
    <div class="mm-exitrow"><button id="btn-delete-profile" class="mm-exit" aria-label="${isJP?'プロフィールを削除':'Remove Profile'}"><span>${isJP?'プロフィールを削除':'REMOVE PROFILE'}</span>${ipIcon('trash')}</button></div>
    ${ipFooter('PROFILE LIST // '+totalOps+' REGISTERED')}
  </div></div>`;

  ipEnter();
  document.getElementById("btn-lang-toggle").addEventListener("click",()=>{ cycleAppLang(); renderProfile(); });

  // Wire up events after render (avoids all quoting issues & PWA restrictions)
  document.getElementById("btn-back-profile").addEventListener("click", function(){ _newOperatorStep='closed'; if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderMenu(); });
  document.getElementById("btn-delete-profile").addEventListener("click", deleteProfileMenu);

  if(_newOperatorStep==='closed'){
    document.getElementById("btn-new-operator").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='choose'){
    document.getElementById("opt-choose-csv").addEventListener("click", function(){ _newOperatorStep='csv'; renderProfile(); });
    document.getElementById("opt-choose-text").addEventListener("click", function(){ _newOperatorStep='text'; renderProfile(); });
    document.getElementById("opt-choose-free").addEventListener("click", function(){ _newOperatorStep='free'; renderProfile(); });
    document.getElementById("opt-choose-cancel").addEventListener("click", function(){ _newOperatorStep='closed'; renderProfile(); });
  } else if(_newOperatorStep==='csv'){
    document.getElementById("btn-import-csv").addEventListener("click", createProfileCSV);
    let csvInput=document.getElementById("csvfile");
    csvInput.addEventListener("change", handleCsvFileSelected);
    document.getElementById("btn-choose-csv").addEventListener("click", function(){
      csvInput.value="";
      csvInput.click();
    });
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='text'){
    document.getElementById("btn-import-text").addEventListener("click", createProfileText);
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  } else if(_newOperatorStep==='free'){
    document.getElementById("btn-create-free").addEventListener("click", createFreeModeProfile);
    document.getElementById("opt-back").addEventListener("click", function(){ _newOperatorStep='choose'; renderProfile(); });
  }

  /* ── ikon cari (samping tombol bahasa): popup cari kosakata di SEMUA profil → ketuk hasil = buka profil itu & lompat ke kata ── */
  document.getElementById('btn-pf-search').addEventListener('click',()=>{
    let allNames=builtinNames.concat(Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'&&!profiles[n].builtin));
    ipSearchModal({
      title:isJP?'コトバ検索':'SEARCH KOTOBA', sub:isJP?'全プロフィール':'ALL PROFILES',
      search:q=>{ let hits=[]; allNames.forEach(n=>{ ((profiles[n]&&profiles[n].words)||[]).forEach((w,i)=>{ if(ipWordMatch(w,q)) hits.push({w,i,name:n,tag:n}); }); }); return hits; },
      onPick:h=>{ selectProfile(h.name); jumpToKotobaBriefing(h.w.kanji,h.i); }
    });
  });

  // Kartu kosakata bawaan
  builtinNames.forEach((name,i)=>{ let b=document.getElementById("bprof-btn-"+i); if(b) b.addEventListener("click",function(e){ e.stopPropagation(); ipMorphNavigate(b,()=>selectProfile(name)); },true); });
  // Kartu Learned Pool (bawah N1)
  let lpBtn=document.getElementById("btn-learned-pool");
  if(lpBtn){
    lpBtn.addEventListener("click",function(e){
      e.stopPropagation();
      let allLearned=(typeof getGlobalLearnedKotobaList==='function')?getGlobalLearnedKotobaList():[];
      if(allLearned.length<300){
        if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong();
        let msg=isJP?`⚠ 解放には300単語以上の学習が必要です (現在: ${allLearned.length}/300)`:`⚠ Membutuhkan minimal 300 kosakata yang sudah dipelajari (Saat ini: ${allLearned.length}/300)`;
        if(typeof _bkToast==='function') _bkToast(msg,'',true);
        else alert(msg);
        return;
      }
      ipMorphNavigate(lpBtn,()=>selectLearnedProfile());
    },true);
  }
  // Group filter tabs
  document.querySelectorAll('[data-prof-filter]').forEach(btn=>{
    btn.addEventListener('click', function(){
      window._profGroupFilter=btn.getAttribute('data-prof-filter');
      renderProfile();
    });
  });
  // Profile select buttons + per-operator group tag
  filteredNames.forEach((name,i)=>{
    let btn=document.getElementById("prof-btn-"+i);
    if(btn) btn.addEventListener("click", function(e){ e.stopPropagation(); ipMorphNavigate(btn,()=>selectProfile(name)); },true);   // label = nama operator → judul Group Select (morph)
    let gbtn=document.getElementById("prof-grp-"+i);
    if(gbtn) gbtn.addEventListener("click", function(e){
      e.stopPropagation();
      let current=(profiles[name]&&profiles[name].group)||'';
      let val=prompt(isJP?'グループ名を入力（空にすると解除）:':'Enter a group name (leave empty to remove):', current);
      if(val===null) return;
      if(!profiles[name]) return;
      profiles[name].group=val.trim();
      saveAll();
      renderProfile();
    });
  });
}
