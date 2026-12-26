/* ══════════════════════════════════════════════════════════════════════
   PILIH MODE / GAME SETTINGS  (.md-)  — "Industrial Instrument Panel"
   ──────────────────────────────────────────────────────────────────────
   renderMode()  = titik masuk (menyegarkan antrean kata + reset tab) → _mdRender()
   _mdRender()   = render ulang internal (ganti bahasa) — TIDAK menambah back-stack, tanpa animasi masuk (ip-done)
   Ganti tab mode (CHOICE/WRITE/SORT/ROW) hanya merender ulang area .md-body (menyapu .4s).
   Semua id lama dipertahankan (inp-*, lbl-*, choice-*, limit-*, hct-*, sc-slider, inp-delay, data-modtab).
   Gaya: css/theme-mode.css — lihat KOTOBA-UI-GUIDE.md §16.
   Bagian bawah = 4 BLOK TETAP (grid 2×2, mengisi sisa tinggi layar HP):
     [ SESSION SETUP ] [ MODIFIERS ]   ← ketuk = popup (cara kerja sama seperti popup pencarian: ipSearchModal / _ktModalAttach)
     [ FREE ROAM     ] [ CUSTOM KOTOBA ]   ← toggle
   ══════════════════════════════════════════════════════════════════════ */

/* tab mode → prefix data-action startGame:<prefix><tipe> */
const MD_TABS=[
  {id:'choice',pre:'choice-',icon:'check',en:'CHOICE',jp:'四択'},
  {id:'write', pre:'type-',  icon:'edit', en:'WRITE', jp:'入力'},
  {id:'sort',  pre:'sort-',  icon:'grid', en:'SORT',  jp:'並替'},
  {id:'row',   pre:'row-',   icon:'list', en:'ROW',   jp:'単語列'}
];
const MD_TYPES=[
  ['kanji-hira','漢 → ひ','KANJI → HIRA','漢字→ひらがな'],
  ['kanji-arti','漢 → 意','KANJI → MEANING','漢字→意味'],
  ['hira-kanji','ひ → 漢','HIRA → KANJI','ひらがな→漢字'],
  ['arti-kanji','意 → 漢','MEANING → KANJI','意味→漢字']
];
/* modifier: id = akhiran id lama (lbl-<id>, inp-<id>); col = token warna; wide = satu baris penuh */
const MD_MODS=[
  {id:'random',     col:'var(--purple)',  get:()=>randomOptions,
    en:'RANDOM DISTRACTORS', jp:'ランダム選択肢',
    se:'Hardest distractors from ALL profiles, by kanji+reading similarity · +30% XP', sj:'全プロフィールから漢字・読みが酷似した選択肢を生成 · +30% XP'},
  {id:'bamboozle',  col:'var(--mm-amber)',get:()=>bamboozleMode,
    en:'BAMBOOZLE', jp:'バンブーズル',
    se:'All choices mutated fakes · +20% XP', sj:'全選択肢を酷似した偽物に · +20% XP'},
  {id:'secondchance',col:'var(--green)',  get:()=>secondChance>0, wide:true,
    en:'SECOND CHANCE', jp:'セカンドチャンス',
    se:'Wrong answers re-queued at a chance you set', sj:'不正解を設定した確率で再出題'},
  {id:'srs',        col:'var(--mm-cyan)', get:()=>srsEnabled, st:'SM-2',
    en:'SPACED REPETITION (SRS)', jp:'間隔反復 (SRS)',
    se:'SM-2 algorithm — optimizes review intervals', sj:'SM-2アルゴリズムで復習タイミングを最適化'},
  {id:'hardfocus',  col:'var(--mm-amber)',get:()=>hardFocusMode,
    en:'HARD FOCUS', jp:'ハード集中',
    se:'Prioritize low-score kotoba (4× weight)', sj:'苦手な単語を優先出題 (低スコア4×)'},
  {id:'revealchoices',col:'var(--blue)',  get:()=>revealChoicesMode,
    en:'SHOW QUESTION FIRST', jp:'先に問題だけ表示',
    se:'Multi-choice only · answer options stay hidden until tapped', sj:'選択肢モードのみ · タップするまで選択肢を隠す'},
  {id:'automeaning',  col:'var(--mm-cyan)', get:()=>autoShowMeaningMode,
    en:'AUTO SHOW MEANING', jp:'回答後に非表示項目を自動表示',
    se:'Auto-reveals hidden Meaning or Hiragana right after answering', sj:'回答後に非表示の意味／ひらがなを自動表示'},
  {id:'secretanswer',col:'var(--mm-ink)', get:()=>secretAnswerMode, wide:true,
    en:'SECRET ANSWER', jp:'シークレット回答',
    se:'Hides combo/CRIT/laser/ascend-bar & all live feedback (Ascend still triggers manually, no bar) · results revealed in Session Result',
    sj:'コンボ・CRIT・レーザー・アセンドバー等の即時表示を全て非表示 (アセンドは無表示のまま手動発動可) · 結果はセッション結果で判明'}
];

/* ── potongan HTML ─────────────────────────────────────────────────── */
function _mdBodyHtml(){
  const isJP=appLang==='jp', L=L3;
  let tab=MD_TABS.find(x=>x.id===window._combatTab)||MD_TABS[0];
  let note='';
  if(tab.id==='sort') note=L('ARRANGE SHUFFLED CHARACTERS IN THE CORRECT ORDER','文字を並び替えて正解を作る','SUSUN HURUF ACAK MENJADI JAWABAN YANG BENAR');
  if(tab.id==='row')  note=L('ALL WORDS SHOW AS A ROW UP FRONT — ANSWER ONE AT A TIME · GREEN = CORRECT · RED = WRONG · GRAY = NOT YET ANSWERED','全ての単語が列で表示され、一つずつ回答する。緑=正解 赤=不正解 グレー=未回答','SEMUA KATA TAMPIL BERJAJAR — JAWAB SATU PER SATU · HIJAU = BENAR · MERAH = SALAH · ABU = BELUM');
  let tiles=MD_TYPES.map((ty,i)=>ipTile({id:'md-go-'+tab.id+'-'+ty[0],idx:'ABCD'[i],label:ty[1],sub:isJP?ty[3]:ty[2],wm:tab.icon,wide:true,extra:`<span class="md-play" aria-hidden="true">${L('PLAY','開始','MAIN')} ▸</span>`,
    attr:`data-action="startGame:${tab.pre}${ty[0]}"`})).join('');
  return `${note?`<div class="st-ins">${note}</div>`:''}<div class="mm-list two">${tiles}</div>`;
}

/* satu baris modifier (label membungkus checkbox → id lama tetap berfungsi) */
function _mdToggleHtml(o){
  const isJP=appLang==='jp';
  let on=!!o.get();
  return `<div class="mm-cell${o.wide?' md-wide':''}"><label class="md-tg${on?' on':''}${o.cls?' '+o.cls:''}" id="lbl-${o.id}" style="--tg:${o.col};"${o.tip?` title="${ipEsc(o.tip)}"`:''}>
      <input type="checkbox" id="inp-${o.id}"${on?' checked':''}>
      <span class="md-tt"><b id="tt-${o.id}">${ipEsc(isJP?o.jp:o.en)}</b><i>${ipEsc(isJP?o.sj:o.se)}</i></span>
      <span class="md-st" id="st-${o.id}">${on?(o.st||'ON'):'OFF'}</span><span class="md-sw" aria-hidden="true"><u></u></span>
    </label></div>`;
}

function _mdActiveMods(){
  return [randomOptions,bamboozleMode,secondChance>0,srsEnabled,hardFocusMode,revealChoicesMode,autoShowMeaningMode,secretAnswerMode,hardcoreMode].filter(Boolean).length;
}
function _mdSliderBg(el){
  if(!el) return;
  let mn=parseFloat(el.min)||0, mx=parseFloat(el.max)||100, v=parseFloat(el.value)||0, pc=mx>mn?Math.round((v-mn)/(mx-mn)*100):0;
  let col=el.closest('.hc')?'#d42b2b':'#14a8d8';
  el.style.background=`linear-gradient(90deg,${col} ${pc}%,#c1c4c1 ${pc}%)`;
}

/* ── ringkasan di blok (2 baris mono) — diperbarui langsung saat popup berubah ── */
const MD_ABBR={random:'RND',bamboozle:'BMZ',secondchance:'2ND',srs:'SRS',hardfocus:'HARD',revealchoices:'Q1ST',automeaning:'MEAN',secretanswer:'SECRET',hardcore:'HC'};
function _mdSetupSub(){
  const isJP=appLang==='jp';
  let words=freeRoamMode?'∞':(sessionWordLimit>0?sessionWordLimit:(isJP?'全':'ALL'));
  let ext=extVocabEnabled?` · +${extVocabPercent}% Ext`:'';
  return `${choiceCount} ${isJP?'選択':'CH'} · ${words} ${isJP?'語':'WORDS'}${ext}<br>${isJP?'遅延':'DELAY'} ${+(answerDelay/1000).toFixed(2)}s`;
}
function _mdModsSub(){
  const isJP=appLang==='jp';
  let on=[['random',randomOptions],['bamboozle',bamboozleMode],['secondchance',secondChance>0],['srs',srsEnabled],['hardfocus',hardFocusMode],
    ['revealchoices',revealChoicesMode],['automeaning',autoShowMeaningMode],['secretanswer',secretAnswerMode],['hardcore',hardcoreMode]].filter(x=>x[1]).map(x=>MD_ABBR[x[0]]);
  return `${on.length} ${isJP?'有効':'ACTIVE'}<br>${on.length?on.join(' · '):(isJP?'なし':'NONE')}`;
}
function _mdRefreshBlocks(){
  let a=document.getElementById('md-sub-setup'); if(a) a.innerHTML=_mdSetupSub();
  let b=document.getElementById('md-sub-mods');  if(b) b.innerHTML=_mdModsSub();
}

/* ── POPUP (cara kerja sama dengan ipSearchModal: overlay .kl-ov di body, tombol back HP / ketuk luar / CLOSE menutup) ──
   o: {id, title, sub, html, wire:(ov)=>void} */
function _mdOpenPop(o){
  if(document.getElementById('md-pop-overlay')) return;
  const isJP=appLang==='jp';
  let ov=document.createElement('div'); ov.id='md-pop-overlay'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box md-pop" id="${o.id}" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${ipEsc(o.title)}</span><span class="kl-box-s">${ipEsc(o.sub||'')}</span></div>
    <div class="md-pop-body">${o.html}</div>
    <div class="kl-acts"><button class="mm-btn ghost" id="md-pop-close">${isJP?'閉じる':'CLOSE'}</button></div>
  </div>`;
  let close=_ktModalAttach(ov,'mdpop');
  ov.querySelector('#md-pop-close').addEventListener('click',()=>{ close(); _mdRefreshBlocks(); });
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  o.wire(ov);
}

/* isi popup SESSION SETUP: choices · words/session · response delay · external vocab */
function _mdSetupPopHtml(maxWords){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let limitDisplay=sessionWordLimit>0?String(sessionWordLimit):L('NO LIMIT','制限なし');
  let extOn=!!extVocabEnabled;
  let lvls=Array.isArray(extVocabLevels)&&extVocabLevels.length?extVocabLevels:['N5','N4','N3','N2','N1'];
  return `${freeRoamMode?`<div class="st-ins">${L('FREE ROAM IS ON — WORDS / SESSION IS IGNORED (ENDLESS)','フリーローミング中 — 出題数は無視されます (エンドレス)')}</div>`:''}
    <div class="mm-panel mm-ctl">
      <div class="mm-ctl-h"><span>${L('CHOICES','選択肢数')}</span><b id="choice-display">${choiceCount}</b></div>
      <div class="md-step"><button id="choice-minus" aria-label="−">−</button><button id="choice-plus" aria-label="+">+</button></div>
      <input id="choice-slider" class="mm-range" type="range" min="4" max="8" value="${choiceCount}" aria-label="${L('Choices','選択肢数')}">
      <div class="mm-ctl-f"><span>4</span><span>8</span></div>
    </div>
    <div class="mm-panel mm-ctl${freeRoamMode?' md-dim':''}">
      <div class="mm-ctl-h"><span>${L('WORDS / SESSION','出題数')} <em class="md-max">≤${maxWords}</em></span><b id="limit-display" class="${sessionWordLimit>0?'':'off'}">${limitDisplay}</b></div>
      <div class="md-step"><button id="limit-minus" aria-label="−">−</button><button id="limit-plus" aria-label="+">+</button></div>
      <input id="limit-slider" class="mm-range" type="range" min="0" max="${Math.min(maxWords,100)}" value="${Math.min(sessionWordLimit,100)}" aria-label="${L('Words per session','出題数')}">
      <div class="mm-ctl-f"><span>${L('NO LIMIT','制限なし')}</span><span>${Math.min(maxWords,100)}</span></div>
    </div>
    <div class="mm-panel mm-ctl md-delay">
      <div class="mm-ctl-h"><span>${L('RESPONSE DELAY','回答遅延')}</span><span>${L('SEC','秒')}</span></div>
      <input type="number" id="inp-delay" min="0.5" step="0.5" value="${answerDelay/1000}" aria-label="${L('Response delay (seconds)','回答遅延 (秒)')}">
    </div>
    <div class="mm-sec" style="margin:14px 0 6px;"><span>${L('EXTERNAL VOCAB INJECTION','プロフィール外の単語 (外部注入)')}</span></div>
    <div class="mm-panel mm-ctl">
      <div class="mm-ctl-h">
        <span>${L('INJECT WORDS OUTSIDE PROFILE','他プロフィールの単語を混ぜる')}</span>
        <button type="button" class="mm-pill${extOn?' on':''}" id="btn-ext-toggle" style="margin:0;min-height:28px;padding:2px 10px;">${extOn?'ON':'OFF'}</button>
      </div>
      <div id="ext-wrap" style="${extOn?'':'display:none;'}margin-top:10px;border-top:1px dashed var(--mm-line);padding-top:10px;">
        <div class="mm-ctl-h"><span>${L('EXTERNAL RATIO','外部単語の割合')}</span><b id="ext-pct-display">${extVocabPercent}%</b></div>
        <div class="md-step"><button id="ext-pct-minus" aria-label="−">−</button><button id="ext-pct-plus" aria-label="+">+</button></div>
        <input id="ext-pct-slider" class="mm-range" type="range" min="5" max="70" step="5" value="${Math.min(70,extVocabPercent)}" aria-label="${L('External ratio','外部単語の割合')}">
        <div class="mm-ctl-f"><span>5%</span><span>70%</span></div>

        <div class="mm-note2" style="margin:10px 0 5px;">${L('JLPT LEVEL FILTER','対象レベル (タップで切替)')}</div>
        <div class="mm-pills" id="ext-levels-row" style="margin:0 0 10px;">
          ${['N5','N4','N3','N2','N1'].map(l=>`<button type="button" class="mm-pill${lvls.includes(l)?' on':''}" data-extlvl="${l}">${l}</button>`).join('')}
        </div>

        <div class="mm-note2" style="margin:10px 0 5px;">${L('WORD PROGRESS STATUS','単語ステータス')}</div>
        <div class="mm-pills" id="ext-status-row" style="margin:0;">
          <button type="button" class="mm-pill${extVocabStatus==='all'?' on':''}" data-extst="all">${L('ALL','全て')}</button>
          <button type="button" class="mm-pill${extVocabStatus==='seen'?' on':''}" data-extst="seen">${L('SEEN','見たことある')}</button>
          <button type="button" class="mm-pill${extVocabStatus==='learned'?' on':''}" data-extst="learned">${L('LEARNED','学習中')}</button>
          <button type="button" class="mm-pill${extVocabStatus==='mastered'?' on':''}" data-extst="mastered">${L('MASTERED','習得')}</button>
          <button type="button" class="mm-pill${extVocabStatus==='unseen'?' on':''}" data-extst="unseen">${L('UNSEEN','未見')}</button>
        </div>
      </div>
    </div>`;
}

/* isi popup MODIFIERS: semua modifier + Hardcore */
function _mdModsPopHtml(){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let scOn=secondChance>0;
  let mods=MD_MODS.map(o=>{
    let h=_mdToggleHtml(o);
    if(o.id==='secondchance') h+=`<div class="mm-cell md-wide md-ext" id="sc-slider-wrap"${scOn?'':' hidden'}><div class="mm-panel mm-ctl">
        <div class="mm-ctl-h"><span>${L('RE-QUEUE CHANCE','再出題確率')}</span><b id="sc-pct-display">${secondChance||50}%</b></div>
        <input id="sc-slider" class="mm-range" type="range" min="0" max="100" step="5" value="${secondChance}" aria-label="${L('Re-queue chance','再出題確率')}">
        <div class="mm-ctl-f"><span>0%</span><span>100%</span></div></div></div>`;
    return h;
  }).join('');
  let hcRow=_mdToggleHtml({id:'hardcore',col:'var(--mm-red)',get:()=>hardcoreMode,wide:true,cls:'hc',en:'HARDCORE MODE',jp:'ハードコアモード',
    se:'Timer · 3 lives · +50% XP clear · −30 XP fail',sj:'タイマー制 · ライフ3 · クリア+50% XP · 失敗-30 XP'});
  let hcTimer=`<div class="mm-cell md-wide md-ext" id="hc-timer-wrap"${hardcoreMode?'':' hidden'}><div class="mm-panel mm-ctl hc">
      <div class="mm-ctl-h"><span>${L('TIMER LIMIT (2–10 SEC)','タイマー (2–10秒)')}</span><b id="hct-display">${hardcoreTimer/1000}</b></div>
      <div class="md-step"><button id="hct-minus" aria-label="−">−</button><button id="hct-plus" aria-label="+">+</button></div>
      <input id="hct-slider" class="mm-range" type="range" min="2" max="10" step="1" value="${hardcoreTimer/1000}" aria-label="${L('Timer limit','タイマー')}">
      <div class="mm-ctl-f"><span>2</span><span>10</span></div></div></div>`;
  return `<div class="mm-list md-mods">${mods}</div>
    <div class="mm-sec md-pop-sec"><span>☠ ${L('HARDCORE MODE','ハードコアモード')}</span></div>
    <div class="mm-list md-mods md-hc">${hcRow}${hcTimer}</div>`;
}

/* ── AUTO-FIT: di HP (<600px) kecilkan bila layar sangat pendek agar pas satu layar tanpa scroll;
   di tablet (>=600px) matikan zoom supaya tata letak CSS grid responsif tampil tajam pada skala 1:1. ── */
function _mdFit(){
  let root=document.querySelector('.md-root'); if(!root) return;
  const iw=window.innerWidth, ih=window.innerHeight;
  if(iw>=600){
    root.style.zoom=''; root.style.width=''; root.style.minHeight=''; root.style.height='';
    root.dataset.fit='1.000';
    return;
  }
  const zMax=1, zMin=0.72;
  const apply=z=>{ root.style.zoom=z; root.style.width=(iw/z)+'px'; root.style.minHeight='0'; root.style.height='auto'; };
  const fits=z=>{ apply(z); return root.getBoundingClientRect().height<=ih+0.5; };
  let lo=zMin, hi=zMax, z;
  if(fits(zMax)) z=zMax;
  else { for(let i=0;i<9;i++){ let m=(lo+hi)/2; if(fits(m)) lo=m; else hi=m; } z=lo; }
  apply(z);
  root.style.height=(ih/z)+'px';       // root = tepat tinggi layar → .md-grid mengisi sisanya
  root.dataset.fit=z.toFixed(3);
}
if(!window._mdFitBound){
  window._mdFitBound=true;
  let _t=null;
  const again=()=>{ cancelAnimationFrame(_t); _t=requestAnimationFrame(_mdFit); };
  window.addEventListener('resize',again);
  window.addEventListener('orientationchange',()=>setTimeout(again,150));
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(again);
}

/* ── titik masuk ── */
function renderMode(){
  /* Segarkan antrean main dari set kata terakhir setiap layar ini dimasuki. Tanpa ini sessionWords masih berisi sisa game
     sebelumnya (dikonsumsi lewat pop()), jadi mulai lagi diam-diam melanjutkan antrean lama yang mengecil.
     sessionSourceWords tidak pernah diubah selama bermain. */
  if(!window._gameActive && sessionSourceWords.length){
    sessionWords=shuffle([...sessionSourceWords]);
    currentStepAmount=sessionWords.length;
  }
  if(!window._combatTab) window._combatTab=(typeof lastCombatTab==='string'&&lastCombatTab)||'choice';
  _mdRender();
}

function _mdRender(){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let maxWords=sessionPool.length||sessionWords.length||100;
  let tab=window._combatTab||'choice';

  /* 01 mode: pills tab + isi (hanya .md-body yang menyapu saat ganti tab) */
  let tabPills=MD_TABS.map(x=>`<button class="mm-pill${tab===x.id?' on':''}" id="pill-md-${x.id}" data-modtab="${x.id}" aria-pressed="${tab===x.id}">${isJP?x.jp:x.en}</button>`).join('');

  /* 02 briefing / final test */
  let canFinal=(!isCustomMode&&(currentBlockEnd-currentBlockStart===25||currentBlockEnd-currentBlockStart===50));
  let toolTiles=ipTile({id:'md-briefing',idx:'01',label:L('WORD LIST','単語リスト'),sub:L('WORD LIST · KOTOBA LIST','単語リスト確認'),wm:'search',wide:true,attr:'data-action="renderCurrentStepKotoba"'})
    +(canFinal?ipTile({id:'md-final',idx:'02',label:L('FINAL TEST','ファイナルテスト'),sub:L('CLEAR THIS BLOCK','このブロックを修了'),dark:true,wide:true,wm:'star',
        attr:`data-action="renderFinalTestHub:${currentBlockStart}:${currentBlockEnd}"`}):'');

  /* 03–06  empat blok tetap: SESSION SETUP · MODIFIERS (popup)  +  FREE ROAM · CUSTOM KOTOBA (toggle) */
  let _ckGrp=(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].customGroups)||[];
  let _ckActiveCnt=_ckGrp.filter(g=>_ckGroupActiveHere(g)).length;
  let ckTip=L('Only play words from your marked Custom Kotoba group(s) — build them in Word List','マークしたカスタムグループの単語だけを出題 (作成/選択は単語リスト確認から)');
  let ckRow=_mdToggleHtml({id:'customkotoba',col:'var(--mm-amber)',get:()=>customKotobaMode,en:'CUSTOM KOTOBA',jp:'カスタム',
    st:_ckActiveCnt?('ON · '+_ckActiveCnt):'ON',
    se:'Only marked Custom groups',sj:'マークしたカスタムのみ',tip:ckTip});
  let frRow=_mdToggleHtml({id:'freeroam',col:'var(--purple)',get:()=>freeRoamMode,en:'FREE ROAM',jp:'フリーローミング',
    se:'Endless practice · XP & coins ×'+FREE_ROAM_MULT,sj:'エンドレス練習 · XP・コイン ×'+FREE_ROAM_MULT,
    tip:L('Never-ending session for pure practice — earns only '+Math.round(FREE_ROAM_MULT*100)+'% XP and coins. End it with EXIT.','終わりのない練習モード — 獲得XP・コインは'+Math.round(FREE_ROAM_MULT*100)+'%のみ。EXITで終了')});
  let blocks=`<div class="md-grid" id="md-grid">
    ${ipTile({id:'md-blk-setup',idx:'03',label:L('SESSION SETUP','セッション設定'),sub:`<span id="md-sub-setup">${_mdSetupSub()}</span>`,wm:'sliders',wide:true,
      extra:`<span class="md-play" aria-hidden="true">${L('SET','設定')} ▸</span>`,aria:L('Session setup','セッション設定')})}
    ${ipTile({id:'md-blk-mods',idx:'04',label:L('MODIFIERS','モディファイア'),sub:`<span id="md-sub-mods">${_mdModsSub()}</span>`,wm:'spark',wide:true,
      extra:`<span class="md-play" aria-hidden="true">${L('SET','設定')} ▸</span>`,aria:L('Modifiers','モディファイア')})}
    ${frRow}
    ${ckRow}
  </div>`;

  let hadRoot=!!document.querySelector('.md-root');
  app.innerHTML=`<div class="mm-root st-root md-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'ANKI ATTACK / GAME SETTINGS',crumbR:'INDEX',title:L('GAME','ゲーム'),em:L('CONFIG','設定'),glyph:isJP?'戦':'C',backId:'btn-back-mode',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${ipSec('01',L('GAME MODE','ゲームモード'),L('SELECT TYPE TO PLAY','タイプを選んで開始'))}
    <div class="mm-pills md-tabs">${tabPills}</div>
    <div class="md-body" id="md-body">${_mdBodyHtml()}</div>
    ${ipSec('02',L('TOOLS','ツール'))}
    <div class="mm-list two">${toolTiles}</div>
    ${blocks}
    ${ipFooter('GAME SETTINGS // '+fmtNum(maxWords)+' KOTOBA')}
  </div></div>`;
  ipEnter();
  _stCountUp();
  _mdWire(maxWords);
  _mdFit();
  setTimeout(_mdFit,350);   // setelah font/animasi masuk selesai
}

/* ganti tab: hanya .md-body yang dirender ulang & menyapu; header, pills, bagian lain diam */
function _mdSwapBody(){
  let body=document.getElementById('md-body'); if(!body) return;
  body.innerHTML=_mdBodyHtml();
  _mdFit();
  if(!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    let root=document.querySelector('.md-root'); if(!root) return;
    root.classList.add('md-swap');
    [...body.children,...body.querySelectorAll('.mm-cell')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,8)*45)+'ms'));
    setTimeout(()=>root.classList.remove('md-swap'),800);
  }
}

/* cat warna/teks satu modifier tanpa render ulang */
function _mdPaint(id,on,stText){
  let l=document.getElementById('lbl-'+id); if(!l) return;
  l.classList.toggle('on',!!on);
  let cb=document.getElementById('inp-'+id); if(cb) cb.checked=!!on;
  let st=document.getElementById('st-'+id); if(st) st.textContent=on?(stText||'ON'):'OFF';
  _mdRefreshBlocks();
}
function _mdRefreshLimit(){
  let isJP=appLang==='jp', d=document.getElementById('limit-display'), s=document.getElementById('limit-slider');
  if(d){ d.textContent=sessionWordLimit===0?(isJP?'制限なし':'NO LIMIT'):sessionWordLimit; d.classList.toggle('off',sessionWordLimit===0); }
  if(s){ s.value=Math.min(sessionWordLimit,100); _mdSliderBg(s); }
  _mdRefreshBlocks();
  saveAll();
}

/* ── pasang event halaman (id lama dipertahankan) ── */
function _mdWire(maxWords){
  const isJP=appLang==='jp';
  const $=id=>document.getElementById(id);

  /* navigasi */
  $('btn-back-mode').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderGroup(); });
  $('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _mdRender(); });

  /* tab mode */
  document.querySelectorAll('[data-modtab]').forEach(b=>b.addEventListener('click',()=>{
    let v=b.dataset.modtab; if(v===window._combatTab) return;
    window._combatTab=v;
    if(typeof lastCombatTab!=='undefined'){ lastCombatTab=v; saveAll(); }
    document.querySelectorAll('[data-modtab]').forEach(x=>{ let on=x.dataset.modtab===v; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on); });
    _mdSwapBody();
  }));

  /* BRIEFING: morph label tile → judul halaman (judul diawali BRIEFING) */
  let brf=$('md-briefing');
  if(brf) brf.addEventListener('click',e=>{ e.stopPropagation(); ipMorphNavigate(brf,renderCurrentStepKotoba); },true);

  /* FINAL TEST: morph label tile → judul hub (judul hub diawali FINAL TEST) */
  let fin=$('md-final');
  if(fin){ let a=fin.getAttribute('data-action').split(':');
    fin.addEventListener('click',e=>{ e.stopPropagation(); ipMorphNavigate(fin,()=>renderFinalTestHub(parseInt(a[1]),parseInt(a[2]))); },true); }

  /* mulai game: pulse singkat, elemen lain meredup, lalu pindah (≤ .46s) — double-tap diabaikan */
  $('md-body').addEventListener('click',e=>{
    let b=e.target.closest('.mm-tile[data-action^="startGame:"]'); if(!b) return;
    e.stopPropagation();
    if(window._mdGo) return;
    let type=b.getAttribute('data-action').split(':').slice(1).join(':');
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    if(typeof _setNavCooldown==='function') _setNavCooldown();
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches){ startGame(type); return; }
    window._mdGo=true;
    let root=document.querySelector('.md-root'); if(root) root.classList.add('md-go');
    let cell=b.closest('.mm-cell'); if(cell) cell.classList.add('md-hit');
    if(typeof _bkPulse==='function') _bkPulse(b);
    setTimeout(()=>{ window._mdGo=false; startGame(type); },260);
  },true);

  /* blok SESSION SETUP & MODIFIERS → popup */
  const sfx=()=>{ if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click(); };
  $('md-blk-setup').addEventListener('click',()=>{ sfx();
    _mdOpenPop({id:'md-pop-setup',title:isJP?'セッション設定':'SESSION SETUP',sub:isJP?'選択肢・出題数・遅延':'CHOICES · WORDS · DELAY',
      html:_mdSetupPopHtml(maxWords),wire:ov=>_mdWireSetup(ov,maxWords)}); });
  $('md-blk-mods').addEventListener('click',()=>{ sfx();
    _mdOpenPop({id:'md-pop-mods',title:isJP?'モディファイア':'MODIFIERS',sub:isJP?'出題ルールの変更':'GAMEPLAY RULES',
      html:_mdModsPopHtml(),wire:ov=>_mdWireMods(ov)}); });

  /* Free Roam (toggle) — endless, XP & koin ×FREE_ROAM_MULT */
  $('inp-freeroam').addEventListener('change',function(){
    freeRoamMode=this.checked; _mdPaint('freeroam',freeRoamMode); saveAll();
    if(freeRoamMode&&typeof _bkToast==='function'){
      _bkToast(isJP?`フリーローミング: エンドレス · XP・コインは${Math.round(FREE_ROAM_MULT*100)}%`:`Free Roam: endless practice · only ${Math.round(FREE_ROAM_MULT*100)}% XP & coins`,'',false);
    }
  });

  /* Custom Kotoba — pengingat bila belum ada grup aktif (toast, bukan alert) */
  $('inp-customkotoba').addEventListener('change',function(){
    let on=this.checked;
    if(on){
      let cg=(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].customGroups)||[];
      if(!cg.some(g=>_ckGroupActiveHere(g))){
        let msg=isJP?'アクティブなカスタムグループがありません。単語リスト確認 → カスタムタブで作成・マークしてください。':'No active Custom Kotoba groups yet. Create/mark one via Word List → CUSTOM tab first.';
        if(typeof _bkToast==='function') _bkToast(msg,'',true);
      }
    }
    let _ckCnt=((currentProfile&&profiles[currentProfile]&&profiles[currentProfile].customGroups)||[]).filter(g=>_ckGroupActiveHere(g)).length;
    customKotobaMode=on; window._skipCustomKotobaOnce=false; _mdPaint('customkotoba',on,_ckCnt?('ON · '+_ckCnt):'ON'); saveAll();
  });
}

/* ── popup SESSION SETUP: jumlah pilihan · kata per sesi · jeda jawaban ── */
function _mdWireSetup(ov,maxWords){
  const $=id=>document.getElementById(id);
  ov.querySelectorAll('input.mm-range').forEach(_mdSliderBg);

  let choiceSlider=$('choice-slider');
  const updChoice=()=>{ $('choice-display').textContent=choiceCount; choiceSlider.value=choiceCount; _mdSliderBg(choiceSlider); _mdRefreshBlocks(); saveAll(); };
  $('choice-minus').addEventListener('click',()=>{ if(choiceCount>4){ choiceCount--; updChoice(); } });
  $('choice-plus').addEventListener('click',()=>{ if(choiceCount<8){ choiceCount++; updChoice(); } });
  choiceSlider.addEventListener('input',function(){ choiceCount=parseInt(this.value); updChoice(); });

  $('limit-minus').addEventListener('click',()=>{
    if(sessionWordLimit===0) return;
    if(sessionWordLimit<=10) sessionWordLimit=0; else sessionWordLimit=Math.max(10,sessionWordLimit-10);
    _mdRefreshLimit();
  });
  $('limit-plus').addEventListener('click',()=>{
    if(sessionWordLimit===0) sessionWordLimit=10; else sessionWordLimit=Math.min(Math.min(maxWords,100),sessionWordLimit+10);
    _mdRefreshLimit();
  });
  $('limit-slider').addEventListener('input',function(){ let v=parseInt(this.value); sessionWordLimit=(v<10)?0:v; _mdRefreshLimit(); });

  $('inp-delay').addEventListener('change',function(){ let v=parseFloat(this.value); if(!(v>=0.5)){ v=0.5; this.value=v; } answerDelay=v*1000; _mdRefreshBlocks(); saveAll(); });

  /* ── External Vocab injection controls ── */
  let extToggle=$('btn-ext-toggle');
  if(extToggle){
    extToggle.addEventListener('click',function(){
      extVocabEnabled=!extVocabEnabled;
      this.classList.toggle('on',extVocabEnabled);
      this.textContent=extVocabEnabled?'ON':'OFF';
      let w=$('ext-wrap'); if(w) w.style.display=extVocabEnabled?'':'none';
      _mdRefreshBlocks();
      saveAll();
    });
  }
  let extSlider=$('ext-pct-slider');
  const updExtPct=()=>{
    let el=$('ext-pct-display'); if(el) el.textContent=extVocabPercent+'%';
    if(extSlider){ extSlider.value=extVocabPercent; _mdSliderBg(extSlider); }
    _mdRefreshBlocks();
    saveAll();
  };
  if(extSlider){
    extSlider.addEventListener('input',function(){ extVocabPercent=Math.min(70,parseInt(this.value)||20); updExtPct(); });
    let btnMinus=$('ext-pct-minus'), btnPlus=$('ext-pct-plus');
    if(btnMinus) btnMinus.addEventListener('click',()=>{ if(extVocabPercent>5){ extVocabPercent=Math.max(5,extVocabPercent-5); updExtPct(); } });
    if(btnPlus) btnPlus.addEventListener('click',()=>{ if(extVocabPercent<70){ extVocabPercent=Math.min(70,extVocabPercent+5); updExtPct(); } });
  }
  ov.querySelectorAll('#ext-levels-row [data-extlvl]').forEach(btn=>{
    btn.addEventListener('click',function(){
      let lvl=this.getAttribute('data-extlvl');
      if(!Array.isArray(extVocabLevels)) extVocabLevels=['N5','N4','N3','N2','N1'];
      if(extVocabLevels.includes(lvl)){
        if(extVocabLevels.length>1) extVocabLevels=extVocabLevels.filter(x=>x!==lvl);
      } else {
        extVocabLevels.push(lvl);
      }
      this.classList.toggle('on',extVocabLevels.includes(lvl));
      saveAll();
    });
  });
  ov.querySelectorAll('#ext-status-row [data-extst]').forEach(btn=>{
    btn.addEventListener('click',function(){
      extVocabStatus=this.getAttribute('data-extst')||'all';
      ov.querySelectorAll('#ext-status-row [data-extst]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-extst')===extVocabStatus));
      saveAll();
    });
  });
}

/* ── popup MODIFIERS: semua toggle + Second Chance + Hardcore ── */
function _mdWireMods(ov){
  const isJP=appLang==='jp';
  const $=id=>document.getElementById(id);
  ov.querySelectorAll('input.mm-range').forEach(_mdSliderBg);

  /* modifier sederhana: [id, setter] */
  const simple=[
    ['hardfocus',v=>{hardFocusMode=v;}],['revealchoices',v=>{revealChoicesMode=v;}],['automeaning',v=>{autoShowMeaningMode=v;}],['secretanswer',v=>{secretAnswerMode=v;}],
    ['srs',v=>{srsEnabled=v;},'SM-2']
  ];
  simple.forEach(([id,set,st])=>$('inp-'+id).addEventListener('change',function(){ set(this.checked); _mdPaint(id,this.checked,st); saveAll(); }));

  /* Random Distractors ⟷ Bamboozle saling meniadakan */
  $('inp-random').addEventListener('change',function(){
    randomOptions=this.checked;
    if(randomOptions&&bamboozleMode){ bamboozleMode=false; _mdPaint('bamboozle',false); }
    _mdPaint('random',randomOptions); saveAll();
  });
  $('inp-bamboozle').addEventListener('change',function(){
    bamboozleMode=this.checked;
    if(bamboozleMode&&randomOptions){ randomOptions=false; _mdPaint('random',false); }
    _mdPaint('bamboozle',bamboozleMode); saveAll();
  });

  /* Second Chance */
  const scWrap=$('sc-slider-wrap'), scSlider=$('sc-slider'), scPct=$('sc-pct-display');
  const scPaint=(on,noSave)=>{
    scWrap.hidden=!on; scPct.textContent=(secondChance||50)+'%'; scSlider.value=secondChance; _mdSliderBg(scSlider);
    $('tt-secondchance').textContent=(isJP?'セカンドチャンス':'SECOND CHANCE')+(on?' · '+secondChance+'%':'');
    _mdPaint('secondchance',on); if(!noSave) saveAll();
  };
  scPaint(secondChance>0,true);
  $('inp-secondchance').addEventListener('change',function(){
    if(this.checked){ if(secondChance===0) secondChance=50; } else secondChance=0;
    scPaint(this.checked);
  });
  scSlider.addEventListener('input',function(){ secondChance=parseInt(this.value); scPaint(secondChance>0); });

  /* Hardcore */
  const hcWrap=$('hc-timer-wrap');
  $('inp-hardcore').addEventListener('change',function(){
    hardcoreMode=this.checked; hcWrap.hidden=!hardcoreMode; _mdPaint('hardcore',hardcoreMode); saveAll();
  });
  const updHct=()=>{ $('hct-display').textContent=hardcoreTimer/1000; $('hct-slider').value=hardcoreTimer/1000; _mdSliderBg($('hct-slider')); saveAll(); };
  $('hct-minus').addEventListener('click',()=>{ if(hardcoreTimer>2000){ hardcoreTimer-=1000; updHct(); } });
  $('hct-plus').addEventListener('click',()=>{ if(hardcoreTimer<10000){ hardcoreTimer+=1000; updHct(); } });
  $('hct-slider').addEventListener('input',function(){ hardcoreTimer=parseInt(this.value)*1000; updHct(); });
}

function selectMode(mode){gameMode=mode;renderMode();} // legacy compat — redirects to renderMode
