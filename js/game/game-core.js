/* ── GAME ── */
function startGame(type){
  // Parse combined mode+type strings from new Game Settings inline buttons
  // e.g. "type-kanji-hira" -> gameMode="typing", gameType="kanji-hira"
  // e.g. "sort-kanji-arti" -> gameMode="sort",   gameType="kanji-arti"
  // e.g. "kanji-hira"      -> gameMode="choice",  gameType="kanji-hira" (legacy multi-choice)
  if(type.startsWith("choice-")){
    gameMode="choice";
    type=type.slice(7);
  } else if(type.startsWith("type-")){
    gameMode="typing";
    type=type.slice(5);
  } else if(type.startsWith("sort-")){
    gameMode="sort";
    type=type.slice(5);
  } else if(type.startsWith("row-")){
    gameMode="row";
    type=type.slice(4);
  } else if(!gameMode||gameMode===""){
    gameMode="choice";
  } else {
    // gameMode already set (e.g. from old selectMode path) — keep it
  }
  gameType=type;sessionCorrect=0;sessionWrong=0;combo=0;sessionComboMax=0;coreStreak=0;sessionWrongStreak=0;sessionOscillationCount=0;
  // ── Remember exact config for "Play Again" (source word pool + mode/type) ──
  _lastStartConfig={rawType:(gameMode==="choice"?"choice-":gameMode==="typing"?"type-":gameMode==="sort"?"sort-":gameMode==="row"?"row-":"")+type, sourceWords:[...sessionWords]};
  ascendBar=0;ascendActive=false;if(ascendTimer)clearTimeout(ascendTimer);ascendTimer=null;removeAscendOverlay();
  critAscendBonus=0;
  glitchModeActive=false;
  luckyWordActive=false;luckyBonusWordActive=false;
  sessionAnswerLog=[];
  _sessionSecretActive=secretAnswerMode;
  // ── FREE ROAM: endless practice — queue refills forever, XP/coins ×FREE_ROAM_MULT (see _frScaleDeltas) ──
  window._freeRoam=!!freeRoamMode; window._frEnded=false; window._frRound=1; window._frXpFrac=0; window._frCoinFrac=0;

  // ── CUSTOM KOTOBA: override the session pool with the union of active custom groups ──
  let _useCustomKotoba = !!customKotobaMode && !window._skipCustomKotobaOnce;
  window._skipCustomKotobaOnce = false;
  if(_useCustomKotoba){
    let cg=(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].customGroups)||[];
    let activeGroups=cg.filter(g=>_ckGroupActiveHere(g));
    if(!activeGroups.length){
      alert(appLang==='jp'?'アクティブなカスタムグループがありません。単語リスト確認 → カスタムタブで作成・マークしてください。':'No active Custom Kotoba groups. Create/mark one via Word List → CUSTOM tab first.');
      window._gameActive=false;renderGroup();return;
    }
    let kanjiSet=new Set();
    activeGroups.forEach(g=>(g.words||[]).forEach(k=>kanjiSet.add(k)));
    let profWords=(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].words)||[];
    let customSel=profWords.filter(w=>kanjiSet.has(w.kanji));
    if(!customSel.length){
      alert(appLang==='jp'?'選択したカスタムグループに一致する単語がありません。':'No matching words found for the active custom group(s).');
      window._gameActive=false;renderGroup();return;
    }
    isCustomMode=true;
    customPool=[...customSel];
    sessionPool=[...customSel];
    sessionWords=shuffle([...customSel]);
    sessionSourceWords=[...sessionWords];
    _lastStartConfig={rawType:(gameMode==="choice"?"choice-":gameMode==="typing"?"type-":gameMode==="sort"?"sort-":gameMode==="row"?"row-":"")+type, sourceWords:[...sessionWords]};
  }

  if(!sessionWords.length){alert(appLang==='jp'?'単語がありません！':'No words available!');renderGroup();return;}
  // Apply word limit if set
  if(!window._freeRoam && sessionWordLimit>0 && sessionWords.length>sessionWordLimit){
    sessionWords=shuffle([...sessionWords]).slice(0,sessionWordLimit);
  }
  // ── EXTERNAL VOCAB INJECTION: mix words from outside currentProfile ──
  window._sessionExtKanjiSet = new Set();
  if(extVocabEnabled && extVocabPercent>0 && sessionWords.length>0){
    let countToReplace = Math.max(1, Math.round(sessionWords.length * (extVocabPercent / 100)));
    countToReplace = Math.min(sessionWords.length, countToReplace);
    let curKanji = new Set(sessionWords.map(w => w.kanji));
    let targetLevels = (Array.isArray(extVocabLevels) && extVocabLevels.length) ? extVocabLevels : ['N5','N4','N3','N2','N1'];
    let candidates = [];

    targetLevels.forEach(lvl => {
      let up = lvl.toUpperCase();
      if(currentProfile && currentProfile.toUpperCase() === up) return;
      let p = profiles[up] || profiles[lvl.toLowerCase()] || profiles[lvl];
      if(!p || !Array.isArray(p.words)) return;

      p.words.forEach(w => {
        if(!w || !w.kanji || curKanji.has(w.kanji)) return;
        let c = w.correct || 0, wr = w.wrong || 0;
        let isSeen = (c + wr > 0) || isCoreDataKotoba(w) || !!(globalProfile && globalProfile.seenKotoba && globalProfile.seenKotoba[w.kanji]);
        let isMast = isMasteredKotoba(w) || !!(globalProfile && globalProfile.masteredKotoba && globalProfile.masteredKotoba[w.kanji]);
        let isLearned = isSeen && !isMast;
        let isUnseen = !isSeen;

        let ok = false;
        if(extVocabStatus === 'all') ok = true;
        else if(extVocabStatus === 'seen') ok = isSeen;
        else if(extVocabStatus === 'learned') ok = isLearned;
        else if(extVocabStatus === 'mastered') ok = isMast;
        else if(extVocabStatus === 'unseen') ok = isUnseen;

        if(ok) candidates.push(w);
      });
    });

    if(candidates.length > 0){
      let pickedExt = shuffle(candidates).slice(0, countToReplace);
      pickedExt.forEach(w => {
        w._isExtVocab = true;
        window._sessionExtKanjiSet.add(w.kanji);
      });
      let keepCount = Math.max(0, sessionWords.length - pickedExt.length);
      sessionWords = shuffle([...sessionWords.slice(0, keepCount), ...pickedExt]);
    }
  }
  // ── HARD FOCUS: bias pool toward low-coreScore words ──
  if(hardFocusMode && currentProfile && profiles[currentProfile]){
    let profileWords=profiles[currentProfile].words;
    function getCs(w){
      let pw=profileWords.find(x=>x.kanji===w.kanji);
      return pw?getCoreScore(pw):20;
    }
    // Build weighted pool: words with lower scores get more copies
    // Weight formula: floor((37 - clamp(cs,0,37)) / 10) + 1  → score 0 = 4 copies, score 37+ = 1 copy
    let weighted=[];
    sessionWords.forEach(w=>{
      let cs=Math.min(37,Math.max(0,getCs(w)));
      let copies=Math.floor((37-cs)/10)+1; // 1–4 copies
      for(let i=0;i<copies;i++) weighted.push(w);
    });
    // Shuffle the weighted pool and take up to sessionTotal unique words (deduplicated but biased)
    let seen=new Set(), biased=[];
    shuffle(weighted).forEach(w=>{
      if(!seen.has(w.kanji)){ seen.add(w.kanji); biased.push(w); }
    });
    // Any words not picked yet get appended so nothing is skipped
    sessionWords.forEach(w=>{ if(!seen.has(w.kanji)){ seen.add(w.kanji); biased.push(w); } });
    sessionWords=biased;
  }
  sessionTotal=sessionWords.length;
  if(hardcoreMode){
    lives=4;
  }
  sessionXpStart=globalStats.xp;sessionLevelStart=globalStats.level;sessionXpGain=0;sessionCoinsStart=shopData.coins||0;sessionStartTs=Date.now();
  // ── WEAPON & GACHA PASSIVE session init ──
  resetWeaponSession();
  if(typeof resetGachaPassiveSession==="function") resetGachaPassiveSession();
  if(uiMode!=="simple"){
    rollWeaponSessionStart();
    if(typeof applyGachaPassiveSessionStart==="function") applyGachaPassiveSessionStart();
  }
  // Knife: +1 extra life in hardcore
  if(hardcoreMode&&uiMode!=="simple"&&hasWeaponOrCapri("knife")) lives+=1;
  // Advance Emblem: +1 extra life in hardcore
  if(hardcoreMode&&uiMode!=="simple"&&hasEmblem("emb_adv")) lives+=1;
  // Heart: +4 extra lives in Hardcore
  if(hardcoreMode&&uiMode!=="simple"&&hasWeaponOrCapri("heart")) lives+=4;

  // ── GLITCH MODE: mark session as glitch-enabled if special is on ──
  let _specialsOn=shopData.specialEffectsOn||{};
  let hasGlitchSpecial=shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("glitchmode")
    &&!!_specialsOn["glitchmode"];
  glitchModeActive=hasGlitchSpecial; // active for whole session, triggers per-answer
  glitchWordActive=false;
  glitchOriginalMode="";glitchOriginalType="";

  // ── ROW MODE ("BARIS KOTOBA"): snapshot presentation order + reset all tile states ──
  if(gameMode==="row"){
    rowOriginalWords=[...sessionWords].reverse(); // sessionWords is consumed via pop() from the end, so reversing gives left-to-right presentation order
    rowStatuses=rowOriginalWords.map(()=>'neutral');
    rowIndex=-1;
  }

  // ── Mark that we've entered an active game session (for back-navigation & hardware-back
  //    handling) — done here, only once every validation guard above has passed, so a
  //    start attempt that bails out early (e.g. "no active Custom Kotoba group") never
  //    leaves a stray game-session marker sitting in the nav stack. ──
  window._gameAbandoned=false;
  window._gameActive=true;
  window._gmTurnSeq=(window._gmTurnSeq||0)+1;
  window._gmLockedAt=0;
  window._gmDelayPaused=false;
  window._gmDelayState=null;
  if(typeof window._kotobaPushGameMarker==="function") window._kotobaPushGameMarker();

  nextWord();
}
/* ── FREE ROAM helpers ── */
/* antrean habis → acak ulang dari kumpulan kata sesi (tanpa kata yang sama dua kali berurutan) */
function _frRefill(){
  let src=(_lastStartConfig&&_lastStartConfig.sourceWords)||[];
  if(!src.length) return false;
  sessionWords=shuffle([...src]);
  if(sessionWords.length>1&&currentWord&&sessionWords[sessionWords.length-1].kanji===currentWord.kanji){
    let t=sessionWords[0]; sessionWords[0]=sessionWords[sessionWords.length-1]; sessionWords[sessionWords.length-1]=t;
  }
  sessionTotal=sessionWords.length;
  window._frRound=(window._frRound||1)+1;
  if(gameMode==="row"){
    rowOriginalWords=[...sessionWords].reverse();
    rowStatuses=rowOriginalWords.map(()=>'neutral');
    rowIndex=-1;
  }
  return true;
}
/* skala selisih XP/koin satu jawaban ke FREE_ROAM_MULT; sisa pecahan dibawa ke jawaban berikutnya agar koin kecil tidak hilang */
function _frScaleDelta(d,fracKey){
  if(!d) return 0;
  let v=d*FREE_ROAM_MULT+(window[fracKey]||0), w=d>0?Math.floor(v):Math.round(v);
  window[fracKey]=d>0?v-w:0;
  return w;
}
function _frScaleDeltas(prof,x0,p0,c0,s0){
  let dx=_frScaleDelta(globalStats.xp-x0,'_frXpFrac');
  globalStats.xp=Math.max(0,x0+dx);
  prof.xp=Math.max(0,p0+dx);
  shopData.coins=Math.max(0,c0+_frScaleDelta((shopData.coins||0)-c0,'_frCoinFrac'));
  sessionXpGain=s0+dx;
}
function nextWord(){
  clearTimeout(timerInterval);
  if(typeof clearYamatoQuestionTimer==="function") clearYamatoQuestionTimer();
  if(typeof clearCapriQuestionTimers==="function") clearCapriQuestionTimers();
  window._gmTurnSeq=(window._gmTurnSeq||0)+1;
  const turnSeq=window._gmTurnSeq;
  window._gmDelayPaused=false;
  window._gmDelayState=null;
  // Always reset lock state when advancing — prevents freeze if anything above went wrong
  isLocked=false;_delayTimer=null;_skipCooldown=false;window._gmLockedAt=0;
  // Abort any in-flight rebellion FX (prevents delayed elements spawning after next word starts)
  if(window._currentRebToken){window._currentRebToken.active=false;window._currentRebToken=null;}
  // Clear any lingering stylish rank / sword decorations
  if(_stylishRankEl){
    clearTimeout(_stylishRankTimeout);_stylishRankTimeout=null;
    try{if(_stylishRankEl.parentNode)_stylishRankEl.parentNode.removeChild(_stylishRankEl);}catch(e){}
    _stylishRankEl=null;
  }
  _stylishSwords.forEach(s=>{try{if(s.parentNode)s.parentNode.removeChild(s);}catch(e){}});_stylishSwords=[];
  // Clean up any stale FX overlays — only pure anonymous FX elements (no dataset attrs, no class, no id)
  document.querySelectorAll("div[style*='position:fixed']").forEach(el=>{
    if(el.style.pointerEvents==="none"&&!el.className&&!el.id){
      try{el.remove();}catch(e){}
    }
  });
  if(window._gameAbandoned||!window._gameActive) return;   // sesi sudah di-abandon — timer/watchdog tertunda tidak boleh lanjut
  if(window._freeRoam&&window._frEnded) return;   // sesi Free Roam sudah diakhiri — timer tertunda tidak boleh memulai kata baru
  if(!sessionWords||!sessionWords.length){
    if(!(window._freeRoam&&_frRefill())){renderSummary();return;}
  }
  currentWord=sessionWords.pop();
  // ── ROW MODE: mark this word's tile as the active one ──
  if(gameMode==="row"){
    rowIndex=rowOriginalWords.length-sessionWords.length-1;
    if(rowIndex>=0&&rowIndex<rowStatuses.length) rowStatuses[rowIndex]='active';
  }
  // If a glitch/lucky flash is queued, keep locked during flash and verify turnSeq before rendering
  if(glitchWordActive){
    isLocked=true;window._gmLockedAt=Date.now();
    _fx_glitchFlash(()=>{ if(turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return; isLocked=false; renderGame(); });
  } else if(uiMode!=="simple"&&luckyWordActive){
    isLocked=true;window._gmLockedAt=Date.now();
    _fx_luckyFlash(()=>{ if(turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return; isLocked=false; renderGame(); });
  } else {
    renderGame();
  }
}
function skipDelay(){
  if(!isLocked||_delayTimer===null||_skipCooldown)return;
  if(window._kotobaModalOpen||document.querySelector('.kl-ov, .kt-modal-overlay, #exit-warning-overlay, .levelup-overlay'))return;
  if(Date.now()-(window._gmLockedAt||0)<280)return;
  clearTimeout(_delayTimer);
  _delayTimer=null;
  _skipCooldown=true;
  nextWord();
  // Release cooldown after a brief window so the input that triggered skip
  // doesn't accidentally interact with the next word
  setTimeout(()=>{ _skipCooldown=false; }, 350);
}

const MIN_ANSWER_MS = 300; // minimum ms before an answer registers

function flashTooFast(){
  // Flash a caution message in the info div (or near the card) without locking in a wrong answer
  let info=document.getElementById("info");
  let card=document.querySelector(".gm-q")||document.querySelector(".gm-card");
  if(!info&&!card)return;
  let target=info||card;
  let prev=target.innerHTML;
  let isJP=appLang==='jp';
  target.innerHTML=`<span style="color:var(--mm-amber,#c76a00);font-family:'Share Tech Mono',monospace;font-size:12px;letter-spacing:2px;animation:pulse 0.3s ease infinite alternate;">! ${isJP?'早すぎます — もう一度':'TOO FAST — TRY AGAIN'}</span>`;
  // Shake the card briefly
  if(card){card.style.transition='transform 0.08s';card.style.transform='translateX(-6px)';setTimeout(()=>{card.style.transform='translateX(6px)';setTimeout(()=>{card.style.transform='';},80);},80);}
  setTimeout(()=>{ target.innerHTML=prev; },700);
}

function checkTyping(correct){
  if(isLocked)return;
  if(Date.now()-_wordShownAt < MIN_ANSWER_MS){ flashTooFast(); return; }
  isLocked=true;window._gmLockedAt=Date.now();
  if(hardcoreMode)clearTimeout(timerInterval);
  let input=document.getElementById("ans"),val=input.value.trim(),info=document.getElementById("info");
  let _skipped=!!window._amSkip; window._amSkip=false;
  if(!_skipped) val=_amPrepareInput(val,correct);   // romaji sisa "n" → ん
  // Pencocokan toleran (arti ganda, varian "A / B", kana, typo kecil) — lihat js/game/answer-match.js
  let _match=_skipped?{ok:false,level:"wrong"}:matchTypedAnswer(val,correct);
  let isCorrect=_match.ok;
  let _amNote=_amNoteHtml(_match,correct);
  _logSessionAnswer(isCorrect,val,correct);
  if(isSecretActive()){
    info.innerHTML=`◆ ${appLang==='jp'?'記録済み — 結果はセッション結果で':'LOGGED — result in Session Result'}`;
  } else if(isCorrect){
    if(_answerFxReplacesHighlight()){window._fxAnchorEl=input;info.innerHTML=`<span class="gm-ok">✓ CORRECT${_amNote}</span>`;}
    else{input.style.borderColor="#1f7a45";info.innerHTML=`<span class="gm-ok">✓ CORRECT${_amNote}</span>`;}
  }
  else{input.style.borderColor="#d42b2b";info.innerHTML=`<span class="gm-no">${_skipped?"◆ SKIPPED":"✗ WRONG"} — ANSWER: <b>${ipEsc(correct)}</b></span>`;_amOnWrong();}
  if(typeof kotobaHaptic==='function')kotobaHaptic(isCorrect);
  processAnswer(isCorrect);
}
function _answerFxReplacesHighlight(){
  let eff=shopData.activeEffect||"highlight";
  return uiMode!=="simple"&&!isSecretActive()&&eff!=="none"&&eff!=="highlight";
}
function checkChoice(sel,correct,options){
  if(isLocked)return;
  if(Date.now()-_wordShownAt < MIN_ANSWER_MS){ flashTooFast(); return; }
  isLocked=true;window._gmLockedAt=Date.now();
  _logSessionAnswer(sel===correct,sel,correct);
  document.querySelectorAll(".choiceBtn").forEach(b=>{
    b.disabled=true;
    let idx=parseInt(b.getAttribute("data-idx"));
    let val=options[idx];
    if(isSecretActive())return; // Secret Answer: no green/red reveal on the buttons
    if(val===correct){
      // Jawaban benar yang ditekan: highlight hijau diganti efek (anchor = tombol). Jika efek mati/Simple mode, pakai highlight lama.
      if(sel===correct&&_answerFxReplacesHighlight()){b.classList.add("hit");window._fxAnchorEl=b;}
      else b.classList.add("correct");
    }
    else if(sel===null||val===sel)b.classList.add("wrong"); // "Don't know" (sel=null): semua pilihan salah jadi merah, hanya yang benar hijau
  });
  let dkBtn=document.getElementById("btn-dont-know");
  if(dkBtn){
    dkBtn.disabled=true;
    if(sel===null&&!isSecretActive()){dkBtn.innerHTML=(appLang==='jp'?'◆ スキップ済み':'◆ SKIPPED');}
  }
  if(sel!==correct)_amOnWrong();
  if(typeof kotobaHaptic==='function')kotobaHaptic(sel===correct);
  processAnswer(sel===correct);
}
function handleHardcoreFail(){
  if(isLocked)return;isLocked=true;combo=0;sessionWrong++;lives--;
  if(typeof clearYamatoQuestionTimer==="function") clearYamatoQuestionTimer();
  if(typeof clearCapriQuestionTimers==="function") clearCapriQuestionTimers();
  if(typeof _yamatoStylePts!=="undefined"){ _yamatoStylePts=0; _yamatoRank="D"; }
  if(gameMode==="row"&&rowIndex>=0&&rowIndex<rowStatuses.length) rowStatuses[rowIndex]='wrong';
  // Clear stylish rank on wrong
  if(_stylishRankEl){
    clearTimeout(_stylishRankTimeout);_stylishRankTimeout=null;
    try{if(_stylishRankEl.parentNode)_stylishRankEl.parentNode.removeChild(_stylishRankEl);}catch(e){}
    _stylishRankEl=null;
  }
  _stylishSwords.forEach(s=>{try{if(s.parentNode)s.parentNode.removeChild(s);}catch(e){}});_stylishSwords=[];
  globalStats.xp=Math.max(0,globalStats.xp-15);
  if(lives<=0){showGameOver();return;}
  nextWord();
}
function showGameOver(){
  window._gameActive=false;
  window._gmTurnSeq=(window._gmTurnSeq||0)+1;
  window._gmDelayPaused=false;
  window._gmDelayState=null;
  let canReplay=!!_lastStartConfig;
  let isJP=appLang==='jp';
  app.innerHTML=`<div class="mm-root gm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'ANKI ATTACK / GAME OVER',crumbR:'INDEX',title:'GAME',em:'OVER',glyph:'✗',noBack:true})}
    <div class="mm-cell"><div class="gm-over"><b>${isJP?'ライフ切れ':'OUT OF LIVES'}</b><span>${isJP?'ライフが尽きました':'NO LIVES REMAINING'}</span></div></div>
    ${ipStats([{l:isJP?'正解':'CORRECT',v:sessionCorrect,color:'#1f7a45'},{l:isJP?'最大コンボ':'MAX COMBO',v:sessionComboMax},{l:isJP?'不正解':'WRONG',v:sessionWrong,color:'#d42b2b'}])}
    <div class="sm-acts">
      ${canReplay?`<button id="gameover-play-again-btn" class="mm-btn dark" disabled>${ipIcon('play')}<span>${isJP?'もう一度':'PLAY AGAIN'}</span></button>`:''}
      <button id="gameover-back-btn" class="mm-btn ghost" disabled>${ipIcon('back')}<span>${isJP?'メニューへ戻る':'BACK TO MENU'}</span></button>
    </div>
    ${ipFooter('OUT OF LIVES')}
  </div></div>`;
  // ketukan hantu dari jawaban terakhir jangan langsung memicu tombol
  setTimeout(()=>{["gameover-play-again-btn","gameover-back-btn"].forEach(id=>{let b=document.getElementById(id);if(b)b.disabled=false;});},500);
  if(canReplay) document.getElementById("gameover-play-again-btn").addEventListener("click",playAgain);
  document.getElementById("gameover-back-btn").addEventListener("click",()=>{
    if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderMode();
  });
}
/* ── PLAY AGAIN: restart the exact same session config (mode/type + word pool) ── */
function playAgain(){
  if(!_lastStartConfig){ if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderMode(); return; }
  sessionWords=[...( _lastStartConfig.sourceWords||[])];
  sessionSourceWords=[...sessionWords];
  sessionPool=[...sessionWords];
  startGame(_lastStartConfig.rawType);
}
