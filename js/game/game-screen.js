/* ══════════════════════════════════════════════════════════════
   LAYAR GAME (gaya "industrial instrument panel", css/theme-game.css, panduan UI §20)
   Bagian bersama (_gm*) dipakai juga oleh row-mode.js, sort-mode.js dan layar Game Over (game-core.js).
   Layar ini dirender ulang TIAP KATA → tanpa animasi masuk saat render ulang (_gmWrap menambah .ip-done).
   ══════════════════════════════════════════════════════════════ */

/* Pembungkus root. Render pertama sesi → sapuan masuk (ipEnter) sekali; render ulang (kata berikutnya) → .ip-done (tanpa animasi). */
function _gmWrap(inner,cls){
  let again=!!(typeof app!=='undefined'&&app&&app.querySelector&&app.querySelector('.gm-root'));
  window._gmFirst=!again;
  let d=_gmDur();
  return `<div class="mm-root gm-root${appLang==='jp'?' mm-jp':''}${again?' ip-done gm-swap':''}${cls?' '+cls:''}" style="--gm-d:${Math.round(d*.8)}ms;--gm-s:${Math.round(d*.12)}ms"><div class="mm-wrap">${inner}</div></div>`;
}
/* Lama animasi ganti soal mengikuti pengaturan Answer Delay (±1,2×, 450–1500 ms) */
function _gmDur(){ return Math.round(Math.min(1500,Math.max(450,(typeof answerDelay==='number'?answerDelay:500)*1.2))); }
/* Panggil tepat setelah app.innerHTML=_gmWrap(...): sapuan masuk (hanya soal pertama) + teks soal/jawaban "diproses" (scramble) */
function _gmEnter(){
  document.querySelectorAll('.gm-root .mm-crumb,.gm-root .gm-hud,.gm-root .gm-segs,.gm-root .gm-lives,.gm-root .mm-foot,.gm-root .mm-ticker,.gm-root .gm-k,.gm-root .gm-st-chips,.gm-root .mm-sec,.gm-root .gm-go,.gm-root .gm-ghost,.gm-root .gm-skip,.gm-root .gm-tl,.gm-root .gm-split,.gm-root .gm-asc,.gm-root .gm-meta-panel,.gm-root .gm-note-box,.gm-root .gm-tbar,.gm-root .wi-bar').forEach(e=>e.setAttribute('data-noscr',''));
  _gmFitAll();
  if(window._gmFirst){ window._ipEnterNext=true; ipEnter(); }
  if(typeof ipScramble==='function') ipScramble({dur:_gmDur()});
}

/* HUD satu strip: EXIT · nomor soal besar · LV/koin · ★  + deretan segmen progres (satu segmen = satu kata)
   o: {crumb, cur, total, markId, markOn, segs?:[class,...]} */
function _gmHead(o){
  let isJP=appLang==='jp';
  let lvl=(globalStats&&globalStats.level)||0;
  let coins=(shopData&&shopData.coins)||0;
  let coinTxt=coins.toLocaleString?coins.toLocaleString():coins;
  let tot=Math.max(1,o.total), cur=Math.min(tot,Math.max(1,o.cur));
  let segHtml;
  if(tot<=40){
    let arr=o.segs||[];
    segHtml='<span class="gm-segs">'+Array.from({length:tot},(_,i)=>`<i class="${arr[i]||(i<cur-1?'on':(i===cur-1?'cur':''))}"></i>`).join('')+'</span>';
  } else {
    segHtml=`<span class="mm-mini gm-prog"><i style="width:${Math.round((cur-1)/tot*100)}%"></i><b></b></span>`;
  }
  return `<div class="mm-crumb"><span>ANKI ATTACK / ${o.crumb}</span><span>AA–${String(lvl).padStart(2,'0')}</span></div>
    <div class="gm-hud mm-toolbar">
      <div class="mm-seg"><button class="back" data-action="exitGame">◄ ${L3('EXIT','退出','KELUAR')}</button></div>
      <div class="gm-cnt"><b>${String(cur).padStart(2,'0')}</b><span>/ ${window._freeRoam?'∞':tot}</span></div>
      <div class="gm-lvl"><b>LV ${lvl}</b><span>${coinTxt} ${L3('COIN','コイン','KOIN')}</span></div>
    </div>
    ${segHtml}`;
}

function _gmProgress(){
  return sessionTotal>0?Math.floor(((sessionTotal-sessionWords.length)/sessionTotal)*100):0;
}

/* chip status */
function _gmChip(cls,html,extra){
  return `<span class="mm-chip ${cls||''} ${extra||''}">${html}</span>`;
}

/* Chip status (combo, streak inti, glitch, lucky, ascend, leech, hard) — semua disembunyikan saat Secret Answer; penanda mode tetap tampil */
function _gmStatusRow(withExtras){
  let chips=[];
  if(!isSecretActive()){
    if(combo>=3){
      let mult=comboMultiplier(combo);
      chips.push(_gmChip(combo>=10?'red':'cy',`×${combo}<i>${mult}×XP</i>`,'big'));
    }
    if(withExtras){
      let cLabel=getCoreStreakLabel();
      if(cLabel) chips.push(_gmChip('amber',ipEsc(cLabel)));
    }
    if(glitchWordActive) chips.push(_gmChip('red','GLITCH','blink'));
    else if(withExtras&&glitchModeActive) chips.push(_gmChip('',`GLITCH ${Math.round(glitchBaseChance*100)}%`));
    if(luckyWordActive) chips.push(_gmChip('green',luckyBonusWordActive?'BONUS':'LUCKY','blink'));
    if(withExtras&&ascendActive) chips.push(_gmChip('purple','ASCEND +30%'));
    if(withExtras&&uiMode!=='simple'&&currentProfile&&profiles[currentProfile]){
      let pw2=profiles[currentProfile].words&&profiles[currentProfile].words.find(w=>w.kanji===currentWord.kanji);
      if(pw2&&pw2.isLeech) chips.push(_gmChip('amber','LEECH'));
      if(pw2){
        let diff=computeAdaptiveDifficulty(pw2);
        if(diff>=75) chips.push(_gmChip('red','HARD '+diff));
      }
    }
  }
  if(getHardnessMult()>1) chips.push(_gmChip('purple','×'+getHardnessMult()));
  if(!isSecretActive()&&gameMode==='choice'&&typeof _wpnLaserSuperActive!=='undefined'&&_wpnLaserSuperActive) chips.push(_gmChip('purple','LASER SUPER +100','blink'));
  if(withExtras&&randomOptions&&!bamboozleMode) chips.push(_gmChip('purple','RND'));
  if(withExtras&&bamboozleMode) chips.push(_gmChip('amber','BMZ'));
  if(window._freeRoam) chips.push(_gmChip('purple','FREE ×'+FREE_ROAM_MULT));
  return chips.join('');
}

function _gmLives(){
  return hardcoreMode?`<div class="gm-lives">${appLang==='jp'?'ライフ':'LIVES'} ${'■'.repeat(Math.max(0,lives))} <b>${lives}</b></div>`:'';
}
function _gmTimerHtml(){
  let effMs=(typeof getEffectiveHardcoreTimerMs==='function')?getEffectiveHardcoreTimerMs():hardcoreTimer;
  return hardcoreMode?`<div class="gm-timer"><div id="timerFill" style="width:100%;transition:width linear ${effMs}ms;"></div></div>`:'';
}
function _gmHardcoreStart(){
  if(hardcoreMode){
    let effMs=(typeof getEffectiveHardcoreTimerMs==='function')?getEffectiveHardcoreTimerMs():hardcoreTimer;
    setTimeout(()=>{let f=document.getElementById("timerFill");if(f)f.style.width="0%";},50);
    timerInterval=setTimeout(handleHardcoreFail,effMs);
  }
}
/* PANGGUNG soal: tile gelap besar — label + chip status (atas), kata raksasa (tengah), info kata & alat bantu (bawah), timer (tepi bawah).
   o: {wm, tools, extra} */
function _gmCard(q,o){ return _gmToolsBar(o)+_gmCardOnly(q,o); }
/* Tombol mark 4-model (dipakai di _gmToolsBar & .gm-meta-panel) */
function _gmMarkHtml(markId,markOn){
  if(!markId) return '';
  let isJP=appLang==='jp';
  let curMk=(typeof currentWord!=='undefined'&&currentWord&&typeof getWordMark==='function')?getWordMark(currentWord.kanji):(markOn?'mark':false);
  let mkInfo=typeof getMarkInfo==='function'?getMarkInfo(curMk):null;
  return `<div class="gm-mk-wrap" id="${markId}-wrap">`
    +`<button type="button" id="${markId}" class="gm-mark ${mkInfo?'is-marked '+mkInfo.cls:'not-marked'}" aria-label="${isJP?'単語をマーク':'Mark word'}">`
    +`<b>${mkInfo?mkInfo.icon:'☆'}</b><span>${mkInfo?(isJP?mkInfo.jp:mkInfo.short):''}</span></button>`
    +`<div class="gm-mk-pop" id="${markId}-pop" hidden>`
    +MARK_ORDER.map(k=>{
      let m=MARK_TYPES[k], on=curMk===k;
      return `<button type="button" class="gm-mk-opt ${m.cls}${on?' on':''}" data-mk="${k}"><b>${m.icon}</b><span>${isJP?m.jp:m.en}</span></button>`;
    }).join('')
    +`</div></div>`;
}
/* HEADER alat (satu baris): chip level · EXPLANATION · EDIT · MEANING · ★ (4 model mark) — dipakai row & sort mode. */
function _gmToolsBar(o){
  o=o||{};
  if(!(o.tools||o.markId)) return '';
  return `<div class="gm-tbar">${o.tools||''}${_gmMarkHtml(o.markId,o.markOn)}</div>`;
}
function _gmCardOnly(q,o){
  o=o||{};
  let k=appLang==='jp'?'問題':'QUESTION';
  let cls=glitchWordActive&&!isSecretActive()?' glitch':(luckyWordActive&&!isSecretActive()?' lucky':'');
  let chips=_gmStatusRow(o.extras!==false);
  return `<div class="mm-cell gm-cellq"><div class="gm-card${cls}">
    <div class="gm-st-top"><span class="gm-k">01 / ${k}</span><span class="gm-st-chips">${chips}<button type="button" class="gm-copy" data-copy-q aria-label="${appLang==='jp'?'問題文をコピー':'Copy question text'}">${appLang==='jp'?'コピー':'COPY'}</button></span></div>
    <div class="gm-q"${o.isJpQ?' lang="ja"':''}>${ipEsc(q)}</div>
    ${o.extra||''}
    <div id="gm-auto-meaning" class="gm-fg gm-auto-meaning" hidden></div>
    ${_gmTimerHtml()}
    <span class="mm-wm">${ipIcon(o.wm||'spark')}</span></div></div>`;
}
/* Jumlah kolom jawaban: genap (4, 6, 8, dst) → selalu 2 kolom kanan-kiri; ganjil (5, 7, dst) → list 1 kolom ke bawah */
function _gmTwoCols(n){ return n>=2&&n%2===0; }
/* ── FIT TEKS: satu kata tidak boleh turun baris → ukuran huruf mengecil sampai muat; kalimat berspasi turun baris di spasi dan mengecil sesuai tinggi ── */
/* ukur teks sebenarnya (Range) terhadap area isi elemen (tanpa padding) → teks tidak pernah menempel/menembus tepi; pseudo-elemen (huruf A/B/C) tidak ikut dihitung */
function _gmOver(el){
  let cs=getComputedStyle(el);
  let aw=el.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);
  let ah=el.clientHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0);
  let r=document.createRange(); r.selectNodeContents(el); let b=r.getBoundingClientRect();
  return b.width>aw+0.5||b.height>ah+0.5;
}
/* cari ukuran terbesar (≤ size, ≥ min) yang tidak meluap — pencarian biner: ~4 pengukuran, bukan puluhan (tiap pengukuran memaksa layout) */
function _gmShrink(el,size,min){
  el.style.fontSize=size+'px';
  if(size<=min||!_gmOver(el)) return size;
  let lo=min,hi=size-1;
  while(lo<hi){
    let mid=Math.ceil((lo+hi)/2);
    el.style.fontSize=mid+'px';
    if(_gmOver(el)) hi=mid-1; else lo=mid;
  }
  el.style.fontSize=lo+'px';
  return lo;
}
function _gmFitEl(el,minNoWrap,minWrap){
  if(!el||!el.isConnected||!el.offsetParent) return;
  if(el.dataset.fs0==null) el.dataset.fs0=String(parseFloat(getComputedStyle(el).fontSize)||24);
  let max=parseFloat(el.dataset.fs0), size=max;
  el.style.fontSize=size+'px';
  let txt=(el.textContent||'').trim();
  const over=()=>_gmOver(el);
  if(!/\s/.test(txt)){
    el.style.whiteSpace='nowrap'; el.style.overflowWrap='normal';
    size=_gmShrink(el,size,minNoWrap);
    if(!over()) return;
    // sudah sekecil batas tapi tetap tak muat sebaris → baru boleh turun baris (huruf dikembalikan agar terbaca)
    el.style.whiteSpace='normal'; el.style.overflowWrap='anywhere';
    size=Math.min(max,Math.max(minNoWrap+2,minWrap+4)); el.style.fontSize=size+'px';
  } else {
    el.style.whiteSpace='normal'; el.style.overflowWrap='break-word';
  }
  size=_gmShrink(el,size,minWrap);
}
function _gmFitAll(){
  document.querySelectorAll('.gm-root .gm-q').forEach(e=>_gmFitEl(e,14,12));
  // opsi jawaban: tiap opsi dimuatkan dulu, lalu SEMUA opsi memakai ukuran terkecil yang terpakai → ukuran huruf seragam (tidak ada satu opsi kecil sendirian)
  let opts=Array.from(document.querySelectorAll('.gm-root .gm-opts:not(.hidden) .gm-opt'));
  opts.forEach(e=>_gmFitEl(e,14,11));
  if(opts.length>1){
    // ukuran seragam = ukuran terkecil yang masih satu baris, tapi tidak di bawah 20px (17px di layar <400px); opsi yang lebih panjang turun baris (huruf tetap sama)
    let szs=opts.map(e=>parseFloat(e.style.fontSize)||99);
    let cap=Math.max.apply(null,opts.map(e=>parseFloat(e.dataset.fs0)||22));
    let floor=window.innerWidth<400?17:20;   // layar sempit: kolom 2 jawaban hanya ±76px
    let common=Math.min(cap,Math.max(floor,Math.min.apply(null,szs)));
    opts.forEach((e,i)=>{
      if(szs[i]>common) e.style.fontSize=common+'px';
      else if(szs[i]<common){ e.style.fontSize=common+'px'; e.style.whiteSpace='normal'; e.style.overflowWrap='anywhere'; }
      let sz=parseFloat(e.style.fontSize);
      sz=_gmShrink(e,sz,11);
    });
  }
}
let _gmFitTimer=null;
window.addEventListener('resize',function(){ clearTimeout(_gmFitTimer); _gmFitTimer=setTimeout(_gmFitAll,80); });
window.addEventListener('orientationchange',function(){ clearTimeout(_gmFitTimer); _gmFitTimer=setTimeout(_gmFitAll,140); });
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(function(){ _gmFitAll(); });

/* Tombol mark 4-model (mark, medium, hard, similar) di dalam game */
function _gmWireMark(id){
  let b=document.getElementById(id), pop=document.getElementById(id+'-pop');
  if(!b) return;
  let syncBtn=()=>{
    let cur=getWordMark(currentWord.kanji), info=getMarkInfo(cur), isJP=appLang==='jp';
    b.className='gm-mark '+(info?'is-marked '+info.cls:'not-marked');
    b.innerHTML=`<b>${info?info.icon:'☆'}</b><span>${info?(isJP?info.jp:info.short):''}</span>`;
    if(pop) pop.querySelectorAll('.gm-mk-opt').forEach(o=>o.classList.toggle('on',o.getAttribute('data-mk')===cur));
  };
  b.addEventListener("click",(e)=>{
    e.stopPropagation();
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    if(pop){ pop.hidden=!pop.hidden; }
    else { toggleWordMark(currentWord.kanji,'mark'); syncBtn(); }
  });
  if(pop){
    pop.addEventListener("click",(e)=>{
      e.stopPropagation();
      let opt=e.target.closest('.gm-mk-opt');
      if(!opt) return;
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      let type=opt.getAttribute('data-mk');
      let next=toggleWordMark(currentWord.kanji,type);
      syncBtn();
      pop.hidden=true;
      let info=getMarkInfo(next);
      if(typeof _showToast==='function'){
        _showToast(info?`${info.icon} ${info.en} MARKED`:'☆ UNMARKED', info?info.color:'#64748b');
      }
    });
  }
}

function renderGame(){
  if(gameMode==="sort"){renderSortGame();return;}
  if(gameMode==="row"){renderRowGame();return;}
  isLocked=false;_delayTimer=null;_skipCooldown=false;_wordShownAt=Date.now();
  let isJP=appLang==='jp';
  let q="",c="";
  if(gameType==="kanji-hira"){q=currentWord.kanji;c=currentWord.hira;}
  if(gameType==="kanji-arti"){q=currentWord.kanji;c=currentWord.arti;}
  if(gameType==="hira-kanji"){q=currentWord.hira; c=currentWord.kanji;}
  if(gameType==="arti-kanji"){q=currentWord.arti; c=currentWord.kanji;}
  if(!q||!String(q).trim()) q=currentWord.kanji||currentWord.hira||currentWord.arti||'—';

  // Reveal hint button (kanji-hira / hira-kanji → arti; lainnya → hiragana)
  let revealHtml="",furiganaDisplay="";
  if(gameType==="kanji-hira"||gameType==="hira-kanji"){
    let lbl=isJP?'意味':(appLang==='id'?'ARTI':'MEANING');
    revealHtml=`<button type="button" id="btn-reveal-hira" class="gm-sm">${isJP?'意味':'MEANING'}</button>`;
    furiganaDisplay=`<div id="furigana" class="gm-fg"><span class="gm-fg-k">${lbl}</span>${ipEsc(typeof getArti==='function'?getArti(currentWord):currentWord.arti)}</div>`;
  } else {
    revealHtml=`<button type="button" id="btn-reveal-hira" class="gm-sm">${isJP?'ひらがな':'HIRAGANA'}</button>`;
    furiganaDisplay=`<div id="furigana" class="gm-fg"><span class="gm-fg-k">${isJP?'ひらがな':'HIRAGANA'}</span>${ipEsc(currentWord.hira)}</div>`;
  }


  let inputHtml="";
  if(gameMode==="typing"){
    const TYPE_LABELS={
      "kanji-hira":  isJP?'ひらがなを入力（ローマ字可）':'Type HIRAGANA (romaji OK)',
      "kanji-arti":  isJP?'意味を入力':'Type MEANING',
      "hira-kanji":  isJP?'漢字を入力':'Type KANJI',
      "arti-kanji":  isJP?'漢字を入力':'Type KANJI',
    };
    let typeHint=TYPE_LABELS[gameType]||'Type the answer';
    inputHtml=`
      <div class="gm-type"><div class="gm-tl">02 / ${typeHint}</div>
      <input id="ans" class="gm-in" type="text" autocomplete="off" placeholder="${isJP?'// 回答を入力 //':'// INPUT ANSWER //'}">
      ${hasWeaponOrCapri("bookmagic")?`<div class="gm-hint">BOOK HINT: <b>${ipEsc(c)}</b></div>`:''}</div>
      <button id="btnTyping" class="gm-go"><span>${isJP?'確認':'CONFIRM'}</span><em>ENTER ↵</em></button>
      <button id="btn-dont-know-typ" class="gm-skip gm-dk">${isJP?'わからない（推測しない）':"DON'T KNOW — DON'T GUESS"}</button>
      <div id="info"></div>`;
  }
  let choiceButtons="";
  let _choiceOptions=[];
  if(gameMode==="choice"){
    rollLaserSuperQ(); // Laser weapon: 15% super question roll
    _choiceOptions=shuffle([c,...getOptions(c)]);
    let two=_gmTwoCols(_choiceOptions.length);
    let sup=_wpnLaserSuperActive&&!isSecretActive();
    let _dnElim=(typeof rollDeathNoteEliminations==='function')?rollDeathNoteEliminations(_choiceOptions,c):new Set();
    if(typeof rollAkashicOmniCuts==='function'){
      let _akCuts=rollAkashicOmniCuts(_choiceOptions,c,_dnElim);
      _akCuts.forEach(idx=>_dnElim.add(idx));
    }
    if(typeof rollGachaPassiveDecoyCuts==='function'){
      let _gpCuts=rollGachaPassiveDecoyCuts(_choiceOptions,c,_dnElim);
      _gpCuts.forEach(idx=>_dnElim.add(idx));
    }
    let btns=_choiceOptions.map((opt,i)=>{
      let out=_dnElim.has(i);
      let jpAttr=gameType!=='kanji-arti'?' lang="ja"':'';
      return `<div class="mm-cell" style="--i:${i}"><button class="choiceBtn gm-opt${sup?' sup':''}${out?' dn-out':''}"${jpAttr} data-idx="${i}" data-k="${String.fromCharCode(65+i)}" style="font-size:${choiceFontSize(opt.length, two)};"${out?' disabled aria-disabled="true"':''}>${ipEsc(opt)}</button></div>`;
    }).join('');
    let hideChoices=revealChoicesMode;
    choiceButtons=`${hideChoices?`<button id="btn-reveal-choices" class="gm-sm blue">${isJP?'選択肢を表示':'SHOW ANSWERS'}</button>`:''}<div id="choice-options-wrap" class="gm-opts${two?' two':''}${hideChoices?' hidden':''}">${btns}</div><button id="btn-dont-know" class="gm-skip gm-dk">${isJP?'わからない（推測しない）':"DON'T KNOW — DON'T GUESS"}</button>`;
  }

  // Ascend bar (tipis). Secret Answer: tombol tetap ada, tetapi persen/kesiapan tidak ditampilkan.
  let ascendBarHtml="";
  if(isAscendMode()){
    if(isSecretActive()){
      ascendBarHtml=`<div class="gm-asc sec"><span>${isJP?'アセンド (手動)':'ASCEND (MANUAL)'}</span><button id="ascend-activate-btn">◈</button></div>`;
    } else {
      ascendBarHtml=`<div class="gm-asc"><span>${ascendActive?'ASCEND':ascendBar+'%'}</span><span class="mm-mini"><i id="ascend-bar-fill" style="width:${ascendBar}%"></i><b></b></span><button id="ascend-activate-btn" ${ascendBar<100||ascendActive?'disabled':''}>◈</button></div>`;
    }
  }

  let _markExists=!!currentWord.mark;
  let fullWord=(typeof getWordFull==='function')?getWordFull(currentWord):currentWord;
  let explText=(fullWord&&fullWord.expl)?String(fullWord.expl).trim():'';
  let hasExpl=!!explText;
  let notePh=hasExpl
    ?L3('NOTE · TAP TO REVEAL','解説 · タップして表示','CATATAN · KETUK UNTUK BUKA')
    :L3('NO NOTE','解説なし','BELUM ADA CATATAN');
  let attrParts=(typeof _wordAttrParts==='function')?_wordAttrParts(currentWord):{chipsHtml:'',simBtnHtml:'',editBtnHtml:''};
  let metaPanelHtml=`<div class="gm-meta-panel" id="wi-bar">
    <div class="gm-meta-top">${attrParts.chipsHtml||'<div class="wi-chips"></div>'}${_gmMarkHtml('in-game-mark-btn',_markExists)}</div>
    <div class="gm-meta-acts">${attrParts.simBtnHtml}${attrParts.editBtnHtml}${revealHtml}</div>
    <div id="gm-note-box" class="gm-note-box${hasExpl?' has-note':' no-note'}" data-has-note="${hasExpl?'1':'0'}" role="button" tabindex="0" aria-expanded="false">
      <div class="gm-note-ph">${notePh}</div>
      <div class="gm-note-body"><div id="gm-note-text" class="gm-note-text">${ipEsc(explText)}</div></div>
    </div>
  </div>`;

  app.innerHTML=_gmWrap(`
    ${_gmHead({crumb:'QUIZ',cur:sessionTotal-sessionWords.length,total:sessionTotal})}
    ${_gmLives()}
    ${ascendBarHtml}
    <div class="gm-board gm-v3${gameMode==='typing'?' typing':''}">
      <div class="gm-stage">
        ${_gmCardOnly(q,{wm:'spark',extra:(typeof getAkashicHudHtml==='function'?getAkashicHudHtml():'')+furiganaDisplay,isJpQ:gameType!=='arti-kanji'})}
        ${metaPanelHtml}
      </div>
      <div class="gm-ans">${inputHtml}${choiceButtons}</div>
    </div>
    ${ipFooter(isJP?'クイズ進行中':'QUIZ // IN PROGRESS')}`,'gm-live');
  _gmEnter();

  _gmHardcoreStart();
  if(typeof startYamatoQuestionTimer==='function') startYamatoQuestionTimer();
  if(typeof startCapriQuestionTimers==='function') startCapriQuestionTimers(c);
  let revealBtn=document.getElementById("btn-reveal-hira");
  if(revealBtn) revealBtn.addEventListener("click",(e)=>{
    e.stopPropagation();
    let fg=document.getElementById("furigana");
    if(!fg) return;
    let open=fg.style.display==="block";
    fg.style.display=open?"none":"block";
    revealBtn.classList.toggle("on",!open);
  });
  window._gmSetNoteOpen=function(open){
    let box=document.getElementById("gm-note-box");
    if(!box) return;
    let canOpen=!!open && box.dataset.hasNote==="1";
    box.classList.toggle("is-open",canOpen);
    box.setAttribute("aria-expanded",canOpen?"true":"false");
    if(canOpen) box.scrollTop=0;
  };
  let noteBox=document.getElementById("gm-note-box");
  if(noteBox){
    let npx=0, npy=0, moved=false;
    noteBox.addEventListener("pointerdown",e=>{ npx=e.clientX; npy=e.clientY; moved=false; },{passive:true});
    noteBox.addEventListener("pointermove",e=>{ if(Math.hypot(e.clientX-npx,e.clientY-npy)>8) moved=true; },{passive:true});
    noteBox.addEventListener("touchstart",e=>{ e.stopPropagation(); },{passive:true});
    noteBox.addEventListener("click",e=>{
      e.stopPropagation();
      if(moved||noteBox.dataset.hasNote!=="1") return;
      window._gmSetNoteOpen(!noteBox.classList.contains("is-open"));
    });
    noteBox.addEventListener("keydown",e=>{
      if((e.key==="Enter"||e.key===" ")&&noteBox.dataset.hasNote==="1"){
        e.preventDefault(); e.stopPropagation();
        window._gmSetNoteOpen(!noteBox.classList.contains("is-open"));
      }
    });
  }
  _wireWordInfoBar(currentWord);
  _gmWireMark("in-game-mark-btn");
  let ascendActivateBtn=document.getElementById("ascend-activate-btn");
  if(ascendActivateBtn) ascendActivateBtn.addEventListener("click",()=>activateAscend());
  if(gameMode==="choice"){
    let revealChoicesBtn=document.getElementById("btn-reveal-choices");
    if(revealChoicesBtn){
      revealChoicesBtn.addEventListener("click",()=>{
        let wrap=document.getElementById("choice-options-wrap");
        if(wrap) wrap.classList.remove("hidden");
        revealChoicesBtn.style.display="none";
        _gmFitAll();
      });
    }
    /* Jawaban dipicu saat jari MENYENTUH (pointerdown), bukan saat dilepas (click) → respons & animasi langsung, tanpa menunggu jari diangkat.
       click tetap dipakai untuk keyboard (Enter/Spasi/shortcut 1–9) dan ditahan bila pointerdown sudah memprosesnya. */
    document.querySelectorAll(".choiceBtn").forEach(btn=>{
      const pick=()=>{ if(btn.disabled) return; let idx=parseInt(btn.getAttribute("data-idx")); checkChoice(_choiceOptions[idx],c,_choiceOptions); };
      let _pd=false;
      btn.addEventListener("pointerdown",e=>{
        if(e.button>0||btn.disabled) return;
        _pd=true; pick();
      },{passive:true});
      btn.addEventListener("click",e=>{ if(_pd){ _pd=false; e.stopPropagation(); return; } pick(); });
    });
    let dontKnowBtnEl=document.getElementById("btn-dont-know");
    if(dontKnowBtnEl) dontKnowBtnEl.addEventListener("click",()=>{
      // sel=null never equals the correct answer, so this always scores as wrong —
      // same as guessing wrong, but without a random chance of landing on "correct"
      // and reinforcing a word the player doesn't actually know.
      checkChoice(null,c,_choiceOptions);
    });
  }
  if(gameMode==="typing"){
    document.getElementById("btnTyping").addEventListener("click",()=>checkTyping(c));
    document.getElementById("ans").addEventListener("keydown",e=>{if(e.key==="Enter")checkTyping(c);});
    amAttachRomaji(document.getElementById("ans"),c);
    let _dkT=document.getElementById("btn-dont-know-typ");
    if(_dkT)_dkT.addEventListener("click",()=>{window._amSkip=true;checkTyping(c);});
  }
}


/* ── COPY TEXT SOAL ──
   Tombol "COPY" di kartu soal menyalin teks soal yang sedang tampil (kanji / hiragana / arti sesuai tipe game).
   Satu listener delegasi untuk semua mode (choice, typing, row, sort) — tidak perlu dipasang ulang tiap render. */
function _gmCopyText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
  return new Promise((res,rej)=>{
    try{
      let ta=document.createElement('textarea'); ta.value=txt; ta.setAttribute('readonly',''); ta.style.cssText='position:fixed;top:-100px;opacity:0;';
      document.body.appendChild(ta); ta.select(); let ok=document.execCommand('copy'); ta.remove(); ok?res():rej();
    }catch(e){ rej(e); }
  });
}
document.addEventListener('click',function(e){
  let b=e.target&&e.target.closest&&e.target.closest('[data-copy-q]');
  if(!b) return;
  e.preventDefault(); e.stopPropagation();
  let card=b.closest('.gm-card'), q=card&&card.querySelector('.gm-q');
  let txt=q?q.textContent.trim():'';
  if(!txt) return;
  let jp=appLang==='jp', old=b.getAttribute('data-lbl')||b.textContent;
  b.setAttribute('data-lbl',old);
  _gmCopyText(txt).then(()=>{ b.textContent=jp?'済 ✓':'COPIED ✓'; }).catch(()=>{ b.textContent=jp?'失敗':'FAILED'; });
  setTimeout(()=>{ b.textContent=old; },1200);
},true);
