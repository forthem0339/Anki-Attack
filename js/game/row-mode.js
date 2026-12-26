/* ══════════════════════════════════════════════════════════════
   ROW MODE ("BARIS KOTOBA")
   ─ Shows every word in the session as a row of tiles up front.
   ─ Tiles are colored by status: neutral (untouched), active
     (currently being answered), correct, wrong.
   ─ Answered one at a time via typing, same scoring/XP pipeline
     as normal typing mode (reuses checkTyping → processAnswer).
   ══════════════════════════════════════════════════════════════ */
function _rowPromptFor(w,type){
  if(type==="kanji-hira") return w.kanji;
  if(type==="kanji-arti") return w.kanji;
  if(type==="hira-kanji") return w.hira;
  if(type==="arti-kanji") return w.arti;
  return w.kanji;
}
function _rowAnswerFor(w,type){
  if(type==="kanji-hira") return w.hira;
  if(type==="kanji-arti") return w.arti;
  if(type==="hira-kanji") return w.kanji;
  if(type==="arti-kanji") return w.kanji;
  return w.hira;
}
function renderRowGame(){
  isLocked=false;_delayTimer=null;_skipCooldown=false;_wordShownAt=Date.now();
  let isJP=appLang==='jp';
  let q=_rowPromptFor(currentWord,gameType), c=_rowAnswerFor(currentWord,gameType);

  let tilesHtml=rowOriginalWords.map((w,i)=>{
    let statKey=rowStatuses[i]||'neutral';
    if(isSecretActive()&&(statKey==='correct'||statKey==='wrong')) statKey='done'; // Secret Answer: don't reveal per-tile outcome
    return `<div class="gm-rt ${statKey==='neutral'?'':statKey}">${ipEsc(_rowPromptFor(w,gameType))}</div>`;
  }).join('');

  let doneCount=rowStatuses.filter(s=>s==='correct'||s==='wrong').length;

  // ── Multiple-choice options (same pool/logic as normal Choice mode) ──
  let _rowChoiceOptions=shuffle([c,...getOptions(c)]);
  let two=(typeof _gmTwoCols==='function')?_gmTwoCols(_rowChoiceOptions.length):(_rowChoiceOptions.length>=2&&_rowChoiceOptions.length%2===0);
  let _dnElim=(typeof rollDeathNoteEliminations==='function')?rollDeathNoteEliminations(_rowChoiceOptions,c):new Set();
  let choiceBtnsHtml=_rowChoiceOptions.map((opt,i)=>{
    let out=_dnElim.has(i);
    return `<div class="mm-cell" style="--i:${i}"><button class="choiceBtn gm-opt${out?' dn-out':''}" data-idx="${i}" data-k="${String.fromCharCode(65+i)}" style="font-size:${choiceFontSize(opt.length, two)};"${out?' disabled aria-disabled="true"':''}>${ipEsc(opt)}</button></div>`;
  }).join('');

  app.innerHTML=_gmWrap(`
    ${_gmHead({crumb:isJP?'単語列':'BARIS KOTOBA',cur:doneCount+1,total:rowOriginalWords.length,segs:rowOriginalWords.map((w,i)=>{let k=rowStatuses[i]||'neutral';if(isSecretActive()&&(k==='correct'||k==='wrong'))k='done';return k==='neutral'?'':(k==='active'?'cur':k);})})}
    ${_gmLives()}
    <div class="gm-row">${tilesHtml}</div>
    ${_gmCard(q,{wm:'grid',tools:_wordInfoBarHtml(currentWord),extras:false})}
    <div class="gm-opts${two?' two':''}">${choiceBtnsHtml}</div>
    <button id="btn-dont-know" class="gm-skip gm-dk">${isJP?'わからない（推測しない）':"DON'T KNOW — DON'T GUESS"}</button>
    <div id="info"></div>
    ${ipFooter(isJP?'単語列 // 進行中':'ROW // IN PROGRESS')}`);
  _gmEnter();

  _gmHardcoreStart();
  if(typeof startYamatoQuestionTimer==='function') startYamatoQuestionTimer();
  if(typeof startCapriQuestionTimers==='function') startCapriQuestionTimers(c);
  _wireWordInfoBar(currentWord);
  document.querySelectorAll(".choiceBtn").forEach(btn=>{
    btn.addEventListener("click",()=>{
      if(btn.disabled)return;
      let idx=parseInt(btn.getAttribute("data-idx"));
      let sel=_rowChoiceOptions[idx];
      checkChoice(sel,c,_rowChoiceOptions);
    });
  });
  let dkRowBtn=document.getElementById("btn-dont-know");
  if(dkRowBtn) dkRowBtn.addEventListener("click",()=>checkChoice(null,c,_rowChoiceOptions));
}
