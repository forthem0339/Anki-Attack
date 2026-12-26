function splitEnglishSyllables(word){
  // Split a Latin/English word into syllables
  // Simple algorithm: split on vowel-consonant-vowel boundaries
  if(!word||word.length<=2) return [word];
  let w=word.toLowerCase();
  let chars=[...w];
  let len=chars.length;
  function isVowel(c){return /[aeiouyáéíóúàèìòùäëïöüâêîôûãõ]/.test(c);}

  let breaks=[0]; // positions where we start new syllables
  for(let i=1;i<len-1;i++){
    let prev=chars[i-1],cur=chars[i],next=chars[i+1];
    // Split between consonant clusters: V-C-V → V | CV
    if(!isVowel(prev)&&isVowel(cur)&&!isVowel(next)){continue;}
    // Split between two consonants between vowels: VC-CV
    if(isVowel(prev)&&!isVowel(cur)&&!isVowel(next)&&i+2<len&&isVowel(chars[i+1])){
      breaks.push(i);continue;
    }
    // Vowel followed by consonant then vowel: split before consonant
    if(isVowel(prev)&&!isVowel(cur)&&isVowel(next)){
      breaks.push(i);continue;
    }
    // Two vowels together: split between them
    if(isVowel(prev)&&isVowel(cur)&&prev!==cur){
      breaks.push(i);continue;
    }
  }
  breaks.push(len);
  // Build syllable chunks from original casing
  let origChars=[...word];
  let syllables=[];
  for(let b=0;b<breaks.length-1;b++){
    syllables.push(origChars.slice(breaks[b],breaks[b+1]).join(''));
  }
  // Merge single-char leftovers at edges
  if(syllables.length>1&&syllables[0].length===1) syllables=[syllables[0]+syllables[1],...syllables.slice(2)];
  if(syllables.length>1&&syllables[syllables.length-1].length===1){
    let last=syllables.pop();syllables[syllables.length-1]+=last;
  }
  return syllables.filter(s=>s.length>0).length>=2?syllables.filter(s=>s.length>0):[word];
}

/* ── SORT TILE CHUNKING ── */
function isKanaOrCJK(str){
  // Returns true if the string is primarily CJK / kana (should stay as individual chars)
  let cjkCount=0,total=[...str].length;
  for(let ch of str){
    let cp=ch.codePointAt(0);
    // Hiragana, Katakana, CJK Unified, CJK Extension ranges
    if((cp>=0x3040&&cp<=0x30FF)||(cp>=0x4E00&&cp<=0x9FFF)||(cp>=0x3400&&cp<=0x4DBF)||(cp>=0xF900&&cp<=0xFAFF)){cjkCount++;}
  }
  return total>0&&(cjkCount/total)>=0.5;
}

function splitSortTiles(word, mode){
  // mode: "chars" = individual letters, "chunks" = syllable groups (default)
  // For CJK/kana: always individual characters regardless of mode
  if(isKanaOrCJK(word)) return [...word];

  // "chars" mode: every letter is its own tile
  if(mode==="chars") return [...word];

  // "chunks" mode: syllable-like groups
  let chars=[...word];
  let len=chars.length;
  if(len<=3) return [word];
  if(len<=5) return splitEvenly(chars,2);

  function isVowel(c){return /[aeiouáéíóúàèìòùäëïöüâêîôûãõ]/i.test(c);}

  let chunks=[];
  let i=0;
  while(i<len){
    let chunkSize=2;
    if(i+2<len){
      let c2=chars[i+1];
      let c3=i+2<len?chars[i+2]:null;
      if(!isVowel(c2)&&c3&&!isVowel(c3)){chunkSize=3;}
      else{chunkSize=2;}
    }
    let remaining=len-i;
    if(remaining-chunkSize===1) chunkSize++;
    if(chunkSize>remaining) chunkSize=remaining;
    chunks.push(chars.slice(i,i+chunkSize).join(''));
    i+=chunkSize;
  }
  return chunks.length>=2?chunks:[word];
}

function splitEvenly(chars,n){
  let len=chars.length,chunks=[];
  let base=Math.floor(len/n),rem=len%n,i=0;
  for(let j=0;j<n;j++){let sz=base+(j<rem?1:0);chunks.push(chars.slice(i,i+sz).join(''));i+=sz;}
  return chunks;
}

/* ── SORT MODE GAME ── */
let _sortAnswer="";
let _sortTiles=[];
let _sortPlaced=[];
let _sortChunks=[]; // The original ordered chunks (for comparison)
let _sortSplitMode="chunks"; // "letter", "chunks" (syllable-like groups), "syllable" (proper syllables)

function renderSortGame(){
  isLocked=false;_delayTimer=null;_skipCooldown=false;_wordShownAt=Date.now();
  _sortPlaced=[];

  // Determine the word to sort and the hint based on gameType
  let sortWord="", hint="";
  if(gameType==="kanji-hira"){
    sortWord=currentWord.kanji; hint=currentWord.hira;
  } else if(gameType==="kanji-arti"){
    sortWord=currentWord.kanji; hint=currentWord.arti;
  } else if(gameType==="hira-kanji"){
    sortWord=currentWord.hira; hint=currentWord.kanji;
  } else if(gameType==="arti-kanji"){
    sortWord=currentWord.arti; hint=currentWord.kanji;
  } else {
    sortWord=currentWord.kanji; hint=currentWord.hira||currentWord.arti;
  }

  // Fallback if field is empty
  if(!sortWord||sortWord==='-') sortWord=currentWord.kanji||currentWord.hira||currentWord.arti||"?";

  _sortAnswer=sortWord;
  let isCJK=isKanaOrCJK(sortWord);

  // For CJK: always single chars, no split toggle
  if(isCJK) _sortSplitMode="letter";

  function getChunksForMode(mode){
    if(isCJK||mode==="letter") return [...sortWord];
    if(mode==="syllable") return splitEnglishSyllables(sortWord);
    return splitSortTiles(sortWord,"chunks"); // chunks mode
  }

  function buildTiles(mode){
    let chunks=getChunksForMode(mode);
    // Shuffle but don't give away answer
    let shuffled=[...chunks];
    let attempts=0;
    do{shuffled=shuffle([...chunks]);attempts++;}
    while(attempts<20&&shuffled.join('')===_sortAnswer&&chunks.length>1);
    return{chunks,tiles:shuffled};
  }

  let {chunks,tiles}=buildTiles(_sortSplitMode);
  _sortChunks=chunks;
  _sortTiles=tiles;

  let isJP=appLang==='jp';
  function tileFontSize(chunks){return isCJK?'24px':(chunks.some(c=>c.length>2)?'18px':'22px');}
  function tileMinW(chunks){return isCJK?'44px':(chunks.some(c=>c.length>2)?'44px':'40px');}

  // Dagger weapon: 30% chance to reveal extra hint in sort game
  let _daggerHint='';
  if(hasWeaponOrCapri("dagger")&&gameMode==="sort"&&Math.random()<0.30){
    _daggerHint=`<div class="gm-hint">DAGGER HINT: <b>${ipEsc(sortWord)}</b></div>`;
  }
  let qLabel=isJP?'ヒント':'HINT';
  let hintLabel=isJP?'並び替える単語を作る':'Arrange the tiles to form the word';

  // Split toggle — only show for Latin words
  let splitToggleHtml=!isCJK?`
    <div class="gm-split">
      <button id="split-letter-btn" class="${_sortSplitMode==='letter'?'on':''}">A-B-C</button>
      <button id="split-syllable-btn" class="${_sortSplitMode==='chunks'?'on':''}">AB-CD</button>
      <button id="split-eng-syl-btn" class="${_sortSplitMode==='syllable'?'on':''}">SYL</button>
    </div>`:'';

  let _sortMarkExists=!!currentWord.mark;
  app.innerHTML=_gmWrap(`
    ${_gmHead({crumb:'SORT',cur:sessionTotal-sessionWords.length,total:sessionTotal})}
    ${_gmLives()}
    ${_gmCard(hint,{wm:'list',tools:_wordInfoBarHtml(currentWord),extra:_daggerHint,extras:false,markId:'sort-mark-btn',markOn:_sortMarkExists})}
    <div class="mm-sec"><span>02 / ${hintLabel}</span></div>
    ${splitToggleHtml}
    <div id="sort-answer-area" class="gm-drop">
      <div id="sort-placeholder" class="gm-ph">${isJP?'// ここに並べる //':'// ARRANGE HERE //'}</div>
    </div>
    <div id="sort-tile-area" class="gm-pool"></div>
    <button id="sort-submit-btn" class="gm-go" disabled><span>${isJP?'確認':'CONFIRM'}</span><em>${_sortChunks.length} TILES</em></button>
    <button id="sort-clear-btn" class="gm-ghost">${isJP?'クリア':'CLEAR'}</button>
    <button id="sort-dk-btn" class="gm-skip gm-dk">${isJP?'わからない（推測しない）':"DON'T KNOW — DON'T GUESS"}</button>
    <div id="sort-info" class="gm-info"></div>
    ${ipFooter(isJP?'並び替え // 進行中':'SORT // IN PROGRESS')}`);
  _gmEnter();

  _gmHardcoreStart();
  if(typeof startYamatoQuestionTimer==='function') startYamatoQuestionTimer();
  if(typeof startCapriQuestionTimers==='function') startCapriQuestionTimers(sortWord);
  _wireWordInfoBar(currentWord);
  _gmWireMark("sort-mark-btn");

  function renderTileArea(){
    let area=document.getElementById("sort-tile-area");
    if(!area)return;
    let fs=tileFontSize(_sortChunks);
    let mw=tileMinW(_sortChunks);
    area.innerHTML=_sortTiles.map((ch,i)=>`<button class="sort-tile gm-tile" data-tile-idx="${i}" style="min-width:${mw};font-size:${fs};--i:${i};">${ipEsc(ch)}</button>`).join('');
    // Re-wire tile click handlers
    area.querySelectorAll(".sort-tile").forEach(btn=>{
      btn.addEventListener("click",()=>{
        if(isLocked)return;
        let idx=parseInt(btn.getAttribute("data-tile-idx"));
        let ch=_sortTiles[idx];
        _sortPlaced.push({idx,ch});
        btn.style.display="none";
        renderPlaced();
        updateSubmit();
      });
    });
  }

  function renderPlaced(){
    let area=document.getElementById("sort-answer-area");
    let ph=document.getElementById("sort-placeholder");
    if(!area)return;
    let fs=tileFontSize(_sortChunks);
    let mw=tileMinW(_sortChunks);
    area.querySelectorAll(".sort-placed,.gm-slot").forEach(e=>e.remove());
    if(_sortPlaced.length>0){
      if(ph)ph.style.display="none";
      _sortPlaced.forEach((item,p)=>{
        let btn=document.createElement("button");
        btn.className="sort-placed gm-tile placed";
        btn.style.cssText=`min-width:${mw};font-size:${fs};`;
        btn.textContent=item.ch;
        btn.addEventListener("click",()=>{
          _sortPlaced.splice(p,1);
          let srcTile=document.querySelector(`.sort-tile[data-tile-idx="${item.idx}"]`);
          if(srcTile)srcTile.style.display="";
          renderPlaced();
          updateSubmit();
        });
        area.appendChild(btn);
      });
    } else {
      if(ph)ph.style.display="";
    }
    for(let g=_sortPlaced.length;g<_sortChunks.length;g++){
      let slot=document.createElement("i");slot.className="gm-slot";slot.style.minWidth=mw;area.appendChild(slot);
    }
    if(ph)ph.style.display="none";
  }

  function updateSubmit(){
    let btn=document.getElementById("sort-submit-btn");
    if(btn) btn.disabled=_sortPlaced.length<_sortChunks.length;
  }

  function applyMode(mode){
    if(_sortSplitMode===mode)return;
    _sortSplitMode=mode;
    // Reset placement and regenerate tiles with new split
    _sortPlaced=[];
    // Reset answer area
    let area=document.getElementById("sort-answer-area");
    if(area){area.classList.remove("ok","no");area.querySelectorAll(".sort-placed").forEach(e=>e.remove());}
    let ph=document.getElementById("sort-placeholder");
    if(ph)ph.style.display="";
    // Rebuild chunks & tiles
    let built=buildTiles(mode);
    _sortChunks=built.chunks;
    _sortTiles=built.tiles;
    // Update toggle button styles
    [["split-letter-btn","letter"],["split-syllable-btn","chunks"],["split-eng-syl-btn","syllable"]].forEach(([id,m])=>{
      let el=document.getElementById(id); if(el) el.classList.toggle("on",mode===m);
    });
    renderTileArea();
    renderPlaced();
    updateSubmit();
  }

  // Wire split toggle buttons
  let lBtn=document.getElementById("split-letter-btn");
  let sBtn=document.getElementById("split-syllable-btn");
  let eBtn=document.getElementById("split-eng-syl-btn");
  if(lBtn) lBtn.addEventListener("click",()=>applyMode("letter"));
  if(sBtn) sBtn.addEventListener("click",()=>applyMode("chunks"));
  if(eBtn) eBtn.addEventListener("click",()=>applyMode("syllable"));

  // Wire clear & submit
  document.getElementById("sort-clear-btn").addEventListener("click",()=>{
    if(isLocked)return;
    _sortPlaced=[];
    document.querySelectorAll(".sort-tile").forEach(b=>b.style.display="");
    renderPlaced();
    updateSubmit();
  });

  document.getElementById("sort-submit-btn").addEventListener("click",()=>{
    if(isLocked)return;
    let answer=_sortPlaced.map(x=>x.ch).join('');
    checkSortAnswer(answer,_sortAnswer,false);
  });

  let dkSortBtn=document.getElementById("sort-dk-btn");
  if(dkSortBtn) dkSortBtn.addEventListener("click",()=>{
    if(isLocked)return;
    checkSortAnswer('',_sortAnswer,true);
  });

  // Initial render
  renderTileArea();
  renderPlaced();
  updateSubmit();
}

function checkSortAnswer(userAnswer, correct, skipped){
  if(isLocked)return;isLocked=true;window._gmLockedAt=Date.now();
  if(hardcoreMode)clearTimeout(timerInterval);
  let info=document.getElementById("sort-info");
  let answerArea=document.getElementById("sort-answer-area");
  let isJP=appLang==='jp';
  let _skipped=!!skipped;
  // Case-insensitive for Latin text; exact for CJK/kana
  let isCorrect=!_skipped&&(isKanaOrCJK(correct)?(userAnswer===correct):(userAnswer.toLowerCase()===correct.toLowerCase()));
  _logSessionAnswer(isCorrect,userAnswer,correct);
  if(isSecretActive()){
    if(info)info.innerHTML=`◆ ${isJP?'記録済み — 結果はセッション結果で':'LOGGED — result in Session Result'}`;
  } else if(isCorrect){
    if(answerArea)answerArea.classList.add("ok");
    if(info)info.innerHTML=`<span class="gm-ok">✓ ${isJP?'正解！':'CORRECT!'} — ${ipEsc(correct)}</span>`;
  } else {
    if(answerArea)answerArea.classList.add("no");
    let tag=_skipped?`◆ ${isJP?'スキップ':'SKIPPED'}`:`✗ ${isJP?'不正解':'WRONG'}`;
    if(info)info.innerHTML=`<span class="gm-no">${tag} — ${isJP?'正解:':'ANSWER:'} <b>${ipEsc(correct)}</b></span>`;
  }
  document.querySelectorAll(".sort-tile,.sort-placed").forEach(b=>b.disabled=true);
  let submitBtn=document.getElementById("sort-submit-btn");
  if(submitBtn)submitBtn.disabled=true;
  let clearBtn=document.getElementById("sort-clear-btn");
  if(clearBtn)clearBtn.disabled=true;
  let dkBtn=document.getElementById("sort-dk-btn");
  if(dkBtn){
    dkBtn.disabled=true;
    if(_skipped&&!isSecretActive()) dkBtn.innerHTML=isJP?'◆ スキップ済み':'◆ SKIPPED';
  }
  if(!isCorrect&&typeof _amOnWrong==='function') _amOnWrong();
  if(typeof kotobaHaptic==='function') kotobaHaptic(isCorrect);
  processAnswer(isCorrect);
}
