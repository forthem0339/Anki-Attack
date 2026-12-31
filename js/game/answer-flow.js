/* ── STYLISH RANK EFFECT (DMC / Picayune) ── */
let _stylishRankEl=null;
let _stylishRankTimeout=null;
let _stylishSwords=[]; // track sword decoration elements for cleanup
function _renderRankBadge(rank, color, word, fs, hold){
  if(uiMode==="simple")return;
  if(isSecretActive())return; // Secret Answer: suppress live feedback (would reveal combo count)
  if(window._activeStudyPlanContext && window._activeStudyPlanContext.effectsEnabled === false) return;

  if(_stylishRankEl){
    clearTimeout(_stylishRankTimeout);_stylishRankTimeout=null;
    try{if(_stylishRankEl.parentNode)_stylishRankEl.parentNode.removeChild(_stylishRankEl);}catch(e){}
    _stylishRankEl=null;
  }
  _stylishSwords.forEach(s=>{try{if(s.parentNode)s.parentNode.removeChild(s);}catch(e){}});_stylishSwords=[];

  let el=document.createElement("div");
  el.className="reb-rank";
  el.style.setProperty("--rk",color);
  el.style.setProperty("--rs",fs+"px");
  el.innerHTML=`<b>${rank}</b><i>${word}</i>`;

  let card=document.querySelector(".gm-card");
  if(card){
    let r=card.getBoundingClientRect();
    el.style.right=Math.max(6,window.innerWidth-r.right+10)+"px";
    el.style.bottom=Math.max(6,window.innerHeight-r.bottom+14)+"px";
  } else {
    el.style.right="10px"; el.style.top="96px";
  }
  document.body.appendChild(el);
  _stylishRankEl=el;

  _stylishRankTimeout=setTimeout(()=>{
    _stylishRankTimeout=null;
    if(!el.parentNode){ if(_stylishRankEl===el)_stylishRankEl=null; return; }
    el.classList.add("out");
    setTimeout(()=>{
      try{if(el.parentNode)el.parentNode.removeChild(el);}catch(e){}
      if(_stylishRankEl===el)_stylishRankEl=null;
    },280);
  },hold);
}
function showStylishRank(comboCount){
  if(!hasWeaponOrCapri("rebellion"))return;
  const ranks=[
    {min:0,  rank:"D",   color:"#8d9391", word:"DEADLY",   fs:26, hold:600},
    {min:3,  rank:"C",   color:"#14a8d8", word:"CRAZY",    fs:28, hold:600},
    {min:5,  rank:"B",   color:"#3fbf7f", word:"BINGO",    fs:30, hold:650},
    {min:8,  rank:"A",   color:"#ffb050", word:"AWESOME",  fs:32, hold:750},
    {min:12, rank:"S",   color:"#ff7a1a", word:"SUPER HOT",fs:34, hold:850},
    {min:18, rank:"SS",  color:"#ff4a3a", word:"SMOKIN'",  fs:36, hold:950},
    {min:25, rank:"SSS", color:"#ff2a55", word:"STYLISH!", fs:38, hold:1100},
  ];
  let cfg=ranks[0];
  for(let r of ranks){ if(comboCount>=r.min) cfg=r; }
  _renderRankBadge(cfg.rank,cfg.color,cfg.word,cfg.fs,cfg.hold);
}
function showYamatoStylishRank(cfg, responseMs){
  if(!cfg||!hasWeaponOrCapri("gc_wpn_a1"))return;
  let secTxt=(responseMs>0)?` · ${(responseMs/1000).toFixed(1)}S`:'';
  _renderRankBadge(cfg.rank,cfg.color,cfg.word+secTxt,cfg.fs,cfg.hold);
}

/* ── Per-question answer log (feeds Secret Answer's end-of-session reveal) ── */
function _logSessionAnswer(isCorrect,given,correct){
  sessionAnswerLog.push({
    kanji:currentWord.kanji||'',
    hira:currentWord.hira||'',
    arti:currentWord.arti||'',
    isCorrect:!!isCorrect,
    given:(given==null?'':String(given)),
    correct:(correct==null?'':String(correct)),
    mode:gameMode,
    type:gameType
  });
}
/* Combo Master: tiap kelipatan 10 combo → +25 XP +25 koin (advanced) */
function _paComboMaster(prof){
    if(uiMode!=="simple"&&hasEmblem("combomaster")&&combo>0&&combo%10===0){
      let cmXp=25,cmCoins=25;
      prof.xp=(prof.xp||0)+cmXp;
      globalStats.xp+=cmXp;sessionXpGain+=cmXp;
      shopData.coins=(shopData.coins||0)+cmCoins;
      if(!isSecretActive() && !window._activeStudyPlanContext){
        let badge=document.createElement("div");
        badge.style.cssText=`position:fixed;top:50px;left:50%;transform:translateX(-50%);
          background:rgba(10,16,0,0.95);border:1px solid #ff8c30;border-left:3px solid #ff8c30;
          padding:6px 16px;font-family:'Share Tech Mono',monospace;font-size:10px;color:#ff8c30;
          letter-spacing:2px;z-index:20010;pointer-events:none;white-space:nowrap;
          box-shadow:0 0 12px rgba(255,140,48,0.4);`;
        badge.textContent=`🔥 ${combo} COMBO! +${cmXp} XP · +${cmCoins} 🪙`;
        document.body.appendChild(badge);
        setTimeout(()=>{badge.style.transition="opacity 0.4s";badge.style.opacity="0";setTimeout(()=>badge.remove(),400);},1600);
      }
    }
}
/* Badge pengali core-streak saat naik tier (streak 3 dan 6) */
function _paCoreStreakBadge(){
    if(coreStreak===3||coreStreak===6){
      let cLabel=getCoreStreakLabel();
      if(cLabel&&!isSecretActive()){
        let cBadge=document.createElement("div");
        cBadge.style.cssText=`position:fixed;top:50px;left:50%;transform:translateX(-50%);
          background:rgba(8,10,20,0.97);border:1px solid #e8a838;border-left:3px solid #e8a838;
          padding:5px 16px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;color:#e8a838;
          letter-spacing:3px;z-index:20012;pointer-events:none;white-space:nowrap;
          box-shadow:0 0 12px rgba(232,168,56,0.5);`;
        cBadge.textContent=cLabel+' MULTIPLIER!';
        document.body.appendChild(cBadge);
        setTimeout(()=>{cBadge.style.transition="opacity 0.4s";cBadge.style.opacity="0";setTimeout(()=>cBadge.remove(),400);},1500);
      }
    }
}
/* Rebellion: bonus XP/koin dari stylish rank + ascend power */
function _paRebellionBonus(prof,xpGained,_adv,coinsGranted){
    if(_adv&&hasWeaponOrCapri("rebellion")){
      if(combo>=3){
        let rb=getStylishRankBonus(combo);
        if(rb.xpPct>0){
          let rbXp=Math.round(xpGained*rb.xpPct);
          let rbCoins=Math.round((coinsGranted||1)*0.25*rb.coinPct+1);
          prof.xp=(prof.xp||0)+rbXp;
          globalStats.xp+=rbXp;sessionXpGain+=rbXp;
          shopData.coins=(shopData.coins||0)+rbCoins;
          if(!isSecretActive() && !window._activeStudyPlanContext){
            let isAwk=wpnEvolved("rebellion")&&combo>=22;
            let rbRankName=isAwk?"SSS+":combo>=20?"SSS":combo>=16?"SS":combo>=12?"S":combo>=8?"A":combo>=5?"B":"C";
            let rbColor=isAwk?"#ff0088":combo>=20?"#ff0066":combo>=16?"#ff2040":combo>=12?"#ff4422":combo>=8?"#ff8820":combo>=5?"#ddbb44":"#cc9944";
            let rb2=document.createElement("div");
            rb2.style.cssText="position:fixed;bottom:70px;right:16px;background:rgba(6,2,0,0.97);border:1px solid "+rbColor+";border-left:3px solid "+rbColor+";padding:4px 12px;font-family:'Rajdhani',sans-serif;font-size:11px;font-weight:700;color:"+rbColor+";letter-spacing:2px;z-index:20015;pointer-events:none;white-space:nowrap;box-shadow:0 0 10px "+rbColor+"66;";
            rb2.textContent="🗡️ "+rbRankName+" +"+rbXp+"XP +"+rbCoins+"🪙";
            document.body.appendChild(rb2);
            setTimeout(()=>{rb2.style.transition="opacity 0.4s";rb2.style.opacity="0";setTimeout(()=>rb2.remove(),400);},1200);
          }
        }
      }
    }
}
/* Yamato: bonus XP/koin dari speed stylish rank (maks 5 detik per soal) */
function _paYamatoBonus(prof,xpGained,_adv,coinsGranted,responseMs,ymRes){
    if(!_adv||!hasWeaponOrCapri("gc_wpn_a1")) return;
    let res=ymRes||(typeof stepYamatoStyle==="function"?stepYamatoStyle(responseMs):null);
    if(!res||!res.cfg) return;
    let cfg=res.cfg;
    if(cfg.xpPct<=0&&cfg.coinPct<=0) return;
    let mult=wpnEffectiveMult("gc_wpn_a1");
    let ymXp=Math.round(xpGained*cfg.xpPct*mult);
    let ymCoins=Math.round((coinsGranted||1)*0.12*(cfg.coinPct*mult)+1);
    prof.xp=(prof.xp||0)+ymXp;
    globalStats.xp+=ymXp;sessionXpGain+=ymXp;
    shopData.coins=(shopData.coins||0)+ymCoins;
    if(!isSecretActive() && !window._activeStudyPlanContext){
      let el=document.createElement("div");
      el.style.cssText="position:fixed;bottom:70px;right:16px;background:rgba(4,12,24,0.97);border:1px solid "+cfg.color+";border-left:3px solid "+cfg.color+";padding:4px 12px;font-family:'Rajdhani',sans-serif;font-size:11px;font-weight:700;color:"+cfg.color+";letter-spacing:2px;z-index:20015;pointer-events:none;white-space:nowrap;box-shadow:0 0 10px "+cfg.color+"66;";
      let secTxt=responseMs>0?` (${(responseMs/1000).toFixed(1)}s)`:'';
      el.textContent="🗡️ "+cfg.rank+secTxt+" +"+ymXp+"XP +"+ymCoins+"🪙";
      document.body.appendChild(el);
      setTimeout(()=>{el.style.transition="opacity 0.4s";el.style.opacity="0";setTimeout(()=>el.remove(),400);},1200);
    }
}
/* CRIT → CRIT DMG → Super CRIT (chainsaw) */
function _paApplyCrit(prof,xpGained,coinsGranted,_adv,extraCrit){
    extraCrit=extraCrit||{};
    let _forcedPortalCrit=!!(typeof _portalForceCrit!=="undefined"&&_portalForceCrit);
    if(_forcedPortalCrit) _portalForceCrit=false;
    let _forcedAkashaCrit=!!(typeof _akashaForceCrit!=="undefined"&&_akashaForceCrit);
    if(_forcedAkashaCrit) _akashaForceCrit=false;
    let _upgCritBonus=getCritUpgradeBonus(); // crit chance upgrade: level * 0.02
    let _cutterCritBonus=(_adv&&hasWeaponOrCapri("cutter")&&wpnEvolved("cutter"))?0.04:0;
    let _chainsawPassive=(_adv&&hasWeaponOrCapri("chainsaw"))?0.08:0;
    let _chainsawStack=(_adv&&hasWeaponOrCapri("chainsaw"))?(_wpnChainsawCritBonus||0):0;
    let _capriCritBonus=(_adv&&hasWeapon("gc_wpn_s1")&&typeof _capriBuffTurns!=="undefined"&&_capriBuffTurns>0&&_capriBuffType==="crit")?0.25:0;
    let _passiveCritAdd=(extraCrit.critChanceAdd||0);
    let _critEligible=_adv&&(_forcedPortalCrit||_forcedAkashaCrit||hasCritEffect()||_upgCritBonus>0||_cutterCritBonus>0||_chainsawPassive>0||_chainsawStack>0||_capriCritBonus>0||_passiveCritAdd>0);
    let _critChance=(_forcedPortalCrit||_forcedAkashaCrit)?1:((hasCritEffect()?(getCritChance()+_chainsawPassive):(_upgCritBonus+_chainsawPassive+_chainsawStack))+_cutterCritBonus+_capriCritBonus+_passiveCritAdd);
    if(_critEligible&&Math.random()<_critChance){

      // ── Step 2: CRIT DMG buff adds on top of the base answer rewards ──
      let _critDmgMult=getCritDmgMult()+(extraCrit.critXpMultAdd||0);
      let _critCoinMult=getCritCoinMult();
      // Glitch question: CRIT coins ×2 on top of everything
      let _glitchCritCoinBonus=glitchWordActive?2:1;
      let critDmgXp   =Math.round(xpGained*_critDmgMult);
      let critDmgCoins=Math.round(coinsGranted*_critCoinMult*_glitchCritCoinBonus)+(extraCrit.critFlatCoins||0);
      prof.xp=(prof.xp||0)+critDmgXp;
      globalStats.xp+=critDmgXp; sessionXpGain+=critDmgXp;
      shopData.coins=(shopData.coins||0)+critDmgCoins;

      // ── Step 3: Super CRIT (chainsaw, 50%/60% chance) ──
      // Doubles the CRIT DMG bonus and adds Chainsaw's scaled XP & coin proc
      let cwRes=applyWeaponCrit(xpGained,coinsGranted);
      if(cwRes.superCrit){
        // Super CRIT: only show super CRIT effect, skip normal CRIT effect
        if(!window._activeStudyPlanContext || window._activeStudyPlanContext.effectsEnabled !== false){
          _fx_superCrit();
        }
        let superXp   =Math.round(critDmgXp + cwRes.xp);
        let superCoins=Math.round(critDmgCoins + cwRes.coins);
        prof.xp=(prof.xp||0)+superXp;
        globalStats.xp+=superXp; sessionXpGain+=superXp;
        shopData.coins=(shopData.coins||0)+superCoins;
        if(!isSecretActive() && !window._activeStudyPlanContext){
          _showSuperCritDmgToast(superXp, superCoins, _critDmgMult);
        }
      } else {
        // Normal CRIT only — show CRIT effect
        if(!window._activeStudyPlanContext || window._activeStudyPlanContext.effectsEnabled !== false){
          _fx_critHit();
        }
      }

      if(!isSecretActive() && !window._activeStudyPlanContext){
        _showCritToast(critDmgXp, critDmgCoins, _critDmgMult, cwRes.superCrit);
      }
      saveAll();
    }
}
/* Jawaban salah: penalti core score, second chance, hardcore. Mengembalikan false bila game over. */
function _paApplyWrong(word,prof){
    _SFX.wrong(); // ── wrong answer sound ──
    if(typeof clearYamatoQuestionTimer==="function") clearYamatoQuestionTimer();
    if(typeof clearCapriQuestionTimers==="function") clearCapriQuestionTimers();
    if(typeof _capriReact==="function"&&!isSecretActive()&&((typeof sessionWrongStreak!=="undefined"&&sessionWrongStreak>=1)||Math.random()<0.28)){
      _capriReact("peek", L3("Signal slipped! Shake it off.", "ミス！切り替えて次！", "Meleset! Fokus ke node berikutnya!"));
    }
    if(typeof _yamatoStylePts!=="undefined"){ _yamatoStylePts=0; _yamatoRank="D"; }
    let _comboBeforeWrong=combo; // capture before it gets reset below, needed to detect oscillation
    let _isHardOrLeech=!!(word&&(word.isLeech||word.mark||(typeof computeAdaptiveDifficulty==='function'&&computeAdaptiveDifficulty(word)>=70)));
    let _akParried=(typeof tryAkashicKarmaParry==='function')?tryAkashicKarmaParry(currentWord):false;
    let _gpWrong=(typeof evalGachaPassiveOnWrong==='function')?evalGachaPassiveOnWrong({comboBefore:_comboBeforeWrong,isHardOrLeech:_isHardOrLeech}):{preserveCombo:false,nextCombo:0,corePenaltyReduce:0,extraSecondChancePct:0,shieldName:''};
    if(_akParried){
      combo=_comboBeforeWrong;
    } else if(_gpWrong.preserveCombo){
      combo=_gpWrong.nextCombo;
      if(!isSecretActive()&&typeof _showWeaponBadge==='function') _showWeaponBadge(`🛡 ${_gpWrong.shieldName}: COMBO ${combo}`,"#14a8d8",1400);
    } else {
      combo=0;
    }
    sessionWrong++;
    if(window._activeStudyPlanContext && window._activeStudyPlanContext.isFreeGame){
      // Free Game di Study Plan: casual warmup tanpa pinalti core score atau penambahan counter salah
      coreStreak=0;
      return true;
    }
    word.wrong++;
    word.wrongStreak=(word.wrongStreak||0)+1;
    word.correctStreak=0;
    if(gameMode==="row"&&rowIndex>=0&&rowIndex<rowStatuses.length) rowStatuses[rowIndex]='wrong';
    recordModeResult(word, gameMode, false);
    recordCategoryResult(word, false);
    coreStreak=0; // reset core data streak on wrong answer
    // ── ESCALATING WRONG PENALTY ──
    sessionWrongStreak=(sessionWrongStreak||0)+1;
    if(_comboBeforeWrong<2) sessionOscillationCount=(sessionOscillationCount||0)+1; else sessionOscillationCount=0;
    let corePenalty=Math.max(getEscalatingCorePenalty(), typeof getWordCorePenalty==='function'?getWordCorePenalty(word):4);
    if(sessionOscillationCount>=3) corePenalty=Math.max(corePenalty,8);
    if(_gpWrong.corePenaltyReduce>0) corePenalty=Math.max(1,corePenalty-_gpWrong.corePenaltyReduce);
    // ── SECOND CHANCE FAILED: this exact word was already re-queued once after a
    //    miss (currentWord._requeued) and the player STILL got it wrong — that's
    //    strong evidence the word isn't sticking at all, so the core score takes
    //    a much bigger hit than a normal repeat mistake. ──
    let _secondChanceFailed=!!currentWord._requeued;
    if(_secondChanceFailed) corePenalty=Math.max(corePenalty*2, corePenalty+5);
    if(window._freeRoam) corePenalty=Math.max(1, Math.round(corePenalty*0.3));
    if(typeof word.coreScore!=='number') word.coreScore=20;
    word.coreScore=Math.max(0, word.coreScore-corePenalty);
    if(window._activeStudyPlanContext && !window._activeStudyPlanContext.isFreeGame && window.StudyPlanCore){
      window.StudyPlanCore.recordAnswerInPlan(window._activeStudyPlanContext.planId, word.kanji, false, 0, corePenalty, window._activeStudyPlanContext.mode);
    }
    if(_secondChanceFailed&&!isSecretActive()){
      let scBadge=document.createElement("div");
      scBadge.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:rgba(154,20,20,0.22);border:1px solid #e33030;padding:6px 16px;font-family:'Share Tech Mono',monospace;font-size:11px;color:#ff5050;letter-spacing:2px;z-index:10002;pointer-events:none;";
      scBadge.textContent="⚠ "+(appLang==='jp'?`再挑戦失敗 — コア -${corePenalty}`:`SECOND CHANCE FAILED — CORE -${corePenalty}`);
      document.body.appendChild(scBadge);
      setTimeout(()=>{scBadge.style.transition="opacity 0.4s";scBadge.style.opacity="0";setTimeout(()=>scBadge.remove(),400);},1400);
    }
    // Ascend bar does NOT reset on wrong, only loses a small amount
    if(isAscendMode()&&!ascendActive){ ascendBar=Math.max(0,ascendBar-5); updateAscendBarUI(); }
    // Second Chance: re-queue this word later in the session
    // (disabled in row mode — the tile row tracks a fixed 1:1 index into the session pool)
    let _effSC=Math.min(100,(secondChance||0)+(_gpWrong.extraSecondChancePct||0));
    if(!_akParried && gameMode!=="row" && _effSC>0 && Math.random()*100 < _effSC){
      // Insert a fresh copy of currentWord at a random position in remaining sessionWords (not at the very end to avoid immediate repeat)
      let insertPos=sessionWords.length>1?Math.floor(Math.random()*(sessionWords.length-1)+1):0;
      let requeueWord={...currentWord,_requeued:true};
      sessionWords.splice(insertPos,0,requeueWord);
      // Show a brief re-queue toast indicator
      let badge=document.createElement("div");
      badge.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:rgba(58,154,92,0.18);border:1px solid var(--green);padding:6px 16px;font-family:'Share Tech Mono',monospace;font-size:11px;color:var(--green);letter-spacing:2px;z-index:10002;pointer-events:none;";
      badge.textContent="🔄 "+(appLang==='jp'?'再出題キュー':'RE-QUEUED');
      document.body.appendChild(badge);
      setTimeout(()=>{badge.style.transition="opacity 0.4s";badge.style.opacity="0";setTimeout(()=>badge.remove(),400);},1200);
    }
    if(hardcoreMode && !_akParried){
      lives--;
      globalStats.xp=Math.max(0,globalStats.xp-10);
      prof.xp=Math.max(0,(prof.xp||0)-10);
      if(lives<=0){updateSRS(word,false);globalStats.level=calcLevel(globalStats.xp);saveAllNow();showGameOver();return false;}
    }
  return true;
}
/* Catat tanggal belajar kata (heatmap) */
function _paTrackStudyDate(word){
  // ── STUDY DATE TRACKING (for heatmap): record today's study ──
  let _todayStr=localDateKey(new Date());
  if(!Array.isArray(word.studyDates)) word.studyDates=[];
  if(word.studyDates[word.studyDates.length-1]!==_todayStr) word.studyDates.push(_todayStr);
  if(word.studyDates.length>180) word.studyDates=word.studyDates.slice(-180);
}
/* Glitch mode: pulihkan mode asli / picu glitch berikutnya / naikkan peluang */
function _paGlitchStep(){
  // ── GLITCH MODE: restore original mode after a glitch word, or maybe trigger new glitch ──
  if(glitchWordActive){
    // Just finished a glitch word — restore original mode
    gameMode=glitchOriginalMode;
    gameType=glitchOriginalType;
    glitchWordActive=false;
    glitchOriginalMode="";glitchOriginalType="";
  } else if(uiMode!=="simple"&&glitchModeActive&&gameMode!=="row"&&Math.random()<glitchBaseChance){
    // Trigger a glitch for the NEXT word (skipped in row mode, which keeps a fixed tile layout)
    glitchBaseChance=0.15;
    saveAll();
    glitchWordActive=true;
    glitchOriginalMode=gameMode;
    glitchOriginalType=gameType;
    const MODES=["choice","typing","sort"];
    const TYPES_NORMAL=["kanji-hira","kanji-arti","hira-kanji","arti-kanji"];
    let newMode=MODES[Math.floor(Math.random()*MODES.length)];
    let typePool=TYPES_NORMAL;
    let newType=typePool[Math.floor(Math.random()*typePool.length)];
    if(newMode===glitchOriginalMode&&newType===glitchOriginalType&&MODES.length>1){
      newMode=MODES[(MODES.indexOf(newMode)+1)%MODES.length];
    }
    gameMode=newMode;
    gameType=newType;
  }
  // Glitch chance build-up: 30% per answer to +1% base chance (max 95%)
  if(uiMode!=="simple"&&glitchModeActive&&!glitchWordActive&&Math.random()<0.30){
    glitchBaseChance=Math.min(0.95,glitchBaseChance+0.05);
    saveAll();
  }
}
/* Lucky question: bersihkan flag, kata bonus, atau gulung soal lucky berikutnya */
function _paLuckyStep(isCorrect){
  // ── LUCKY QUESTION SYSTEM ──
  // Check if lucky special is owned and on
  let _luckySpOn=shopData.specialEffectsOn||{};
  let _hasLucky=shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("luckysession")&&!!_luckySpOn["luckysession"];

  if(luckyBonusWordActive){
    // Just finished bonus kotoba — clear flag, no further injection
    luckyBonusWordActive=false;
    luckyWordActive=false;
  } else if(luckyWordActive){
    // Just finished a lucky question — clear flag
    // 30% chance to inject a bonus kotoba word next
    luckyWordActive=false;
    if(_hasLucky&&isCorrect&&Math.random()<0.30){
      // Pick a random word from profile words not in current session
      let prof2=profiles[currentProfile];
      let allWords=(prof2&&prof2.words)||words||[];
      let pool=allWords.filter(w=>w&&w.kanji&&!sessionWords.find(sw=>sw.kanji===w.kanji)&&w.kanji!==currentWord.kanji);
      if(pool.length>0){
        let bonusWord={...pool[Math.floor(Math.random()*pool.length)],_luckyBonus:true};
        sessionWords.push(bonusWord); // push to end so it's next (pop from end)
        luckyBonusWordActive=true;
        luckyWordActive=true; // also mark as lucky so it gets bonuses
        _showLuckyBonusToast();
      }
    }
  } else if(_hasLucky&&Math.random()<0.20){
    // Roll for next question to be lucky
    luckyWordActive=true;
  }
}

function _gmShowAutoMeaning(word){
  if(typeof autoShowMeaningMode==='undefined'||!autoShowMeaningMode||!word) return;
  let needArti=(gameType==='kanji-hira'||gameType==='hira-kanji');
  let val=needArti?(typeof getArti==='function'?getArti(word):(word.arti||'')):(word.hira||'');
  if(!val) return;
  let fg=document.getElementById('furigana');
  if(fg){
    if(fg.style.display!=='block') fg.style.display='block';
    return;
  }
  let el=document.getElementById('gm-auto-meaning');
  if(!el) return;
  let lbl=needArti?(appLang==='jp'?'意味':(appLang==='id'?'ARTI':'MEANING')):(appLang==='jp'?'ひらがな':'HIRAGANA');
  el.innerHTML=`<span class="gm-fg-k">${lbl}</span>${ipEsc(val)}`;
  el.hidden=false;
  el.style.display='block';
}
function processAnswer(isCorrect){
  const _turnSeq=(window._gmTurnSeq||0);
  if(!window._gmLockedAt) window._gmLockedAt=Date.now();
  let _responseMs=(_wordShownAt>0)?(Date.now()-_wordShownAt):0;
  if(typeof clearYamatoQuestionTimer==="function") clearYamatoQuestionTimer();
  if(typeof clearCapriQuestionTimers==="function") clearCapriQuestionTimers();
  let prof=profiles[currentProfile];
  if(!prof){renderMenu();return;}
  let word=prof.words.find(w=>w.kanji===currentWord.kanji);
  if(!word){word={kanji:currentWord.kanji,hira:currentWord.hira||'',arti:currentWord.arti||'',correct:0,wrong:0,totalResponseMs:0,responseCount:0,fastestResponseMs:0,slowestResponseMs:0,lastSeenAt:0};prof.words.push(word);}
  _gmShowAutoMeaning(word);
  recordResponseTime(word, _responseMs);
  const _frX0=globalStats.xp,_frP0=prof.xp||0,_frC0=shopData.coins||0,_frS0=sessionXpGain; // Free Roam: snapshot sebelum hadiah
  if(hardcoreMode)clearTimeout(timerInterval);
  let isMastered=isMasteredKotoba(word);
  trackWordSeenToday(word.kanji);
  let xpBase=isMastered?6:10,flags={}; // mastered words give 60% base XP

  if(isCorrect){
    _SFX.correct(); // ── correct answer sound ──
    sessionWrongStreak=0; // any correct answer breaks a run of consecutive mistakes
    showSlashEffect(); // efek jawaban benar (menggantikan highlight hijau pada tombol)
    showWeaponTouchAnim(_lastPX,_lastPY);
    combo++;
    let _adv=uiMode!=="simple"; // passives/buffs only in advanced mode
    let _isHardOrLeech=!!(word&&(word.isLeech||word.mark||(typeof computeAdaptiveDifficulty==='function'&&computeAdaptiveDifficulty(word)>=70)));
    let _gpRes=(typeof evalGachaPassiveOnCorrect==='function')?evalGachaPassiveOnCorrect({isMastered,isHardOrLeech:_isHardOrLeech,isRequeued:!!currentWord._requeued,responseMs:_responseMs,gameMode,combo}):{xpMult:1,coinPctAdd:0,extraCombo:0,flatCoins:0,flatXp:0,extraCoreGain:0,critChanceAdd:0,critXpMultAdd:0,critFlatCoins:0,labels:[]};
    let _akRes=(typeof stepAkashicOnCorrect==='function')?stepAkashicOnCorrect(word,isMastered,_isHardOrLeech):{xpMult:1,coinPctAdd:0,flatCoins:0,extraCombo:0,extraCoreGain:0,critChanceAdd:0,restoreBaseXp:false};
    if(_gpRes.extraCombo>0) combo+=_gpRes.extraCombo;
    if(_akRes.extraCombo>0) combo+=_akRes.extraCombo;
    if(combo>sessionComboMax)sessionComboMax=combo;
    if(_akRes.restoreBaseXp) xpBase=10;
    if(_gpRes.labels&&_gpRes.labels.length&&!isSecretActive()&&typeof _showWeaponBadge==='function'){
      _showWeaponBadge(_gpRes.labels[0],"#14a8d8",1200);
    }
    showStylishRank(combo);
    let _ymRes=null;
    if(_adv&&hasWeaponOrCapri("gc_wpn_a1")&&typeof stepYamatoStyle==="function"){
      _ymRes=stepYamatoStyle(_responseMs);
      if(typeof showYamatoStylishRank==="function") showYamatoStylishRank(_ymRes.cfg,_responseMs);
    }
    // Combo Master: every 10 combo milestone → +25 XP +25 coins (advanced only)
    _paComboMaster(prof);
    let mult=comboMultiplier(combo);

    // ── CORE DATA STREAK MULTIPLIER ──
    coreStreak++; // increment before calculating (starts at 1 for first correct)
    let coreStreakMult=getCoreStreakMult();

    // ── STEP 1: Gather ALL XP multipliers into one total ──
    let randomBonus=_adv&&bamboozleMode?1.2:_adv&&randomOptions?1.3:1.0;
    let ascendBonus=_adv&&ascendActive&&isAscendMode()?1.3:1.0;
    let luckyBonus=_adv&&luckyWordActive?2.0:1.0;
    let veteranBonus=_adv&&hasEmblem("veteran")?1.3:1.0;
    let crownXpBonus=_adv&&shopData.crownLevel>0?(1+shopData.crownLevel*0.02):1.0; // +2% XP per Crown level
    let keyboardBonus=_adv&&hasWeaponOrCapri("keyboard")?(1+0.06*wpnEffectiveMult("keyboard")+(wpnEvolved("keyboard")?(gameMode==="typing"?0.10:0.03):0)):1.0;
    let cutterBonus=_adv&&hasWeaponOrCapri("cutter")?(1+0.04*wpnEffectiveMult("cutter")):1.0;
    let _hammerProc=_adv&&hasWeaponOrCapri("hammer")&&Math.random()<0.20;
    let hammerBonus=_hammerProc?(1+0.30*wpnEffectiveMult("hammer")):1.0;
    let saberBonus=_adv&&_wpnSaberActive?(1+1.0*wpnEffectiveMult("lightsaber")+(wpnEvolved("lightsaber")?0.5:0)):1.0; // Evolve "Second Wind": +50% extra once charged
    let heartHcMult=(_adv&&hardcoreMode&&hasWeaponOrCapri("heart"))?2.2:1.0;
    let upgradeXpMult=getXpUpgradeMult(); // +100% per XP upgrade level
    let rowModeBonus=gameMode==="row"?1.6:1.0; // Baris Kotoba: answering a whole row deserves a bigger point payout
    let laserSuperMult=(_adv&&_wpnLaserSuperActive&&gameMode==="choice")?(1+1.5*wpnEffectiveMult("laser")):1.0;
    // ── INJECTED EXTERNAL VOCAB: +20% bonus on correct answer ──
    let isExtWord = !!(word && (word._isExtVocab || (window._sessionExtKanjiSet && window._sessionExtKanjiSet.has(word.kanji))));
    let extBonus = isExtWord ? 1.2 : 1.0;
    let gachaBadgeXpMult = (_adv && typeof getGachaBadgeXpMult === 'function') ? getGachaBadgeXpMult() : 1.0;
    let capriXpMult=(_adv&&hasWeapon("gc_wpn_s1")&&typeof _capriBuffTurns!=="undefined"&&_capriBuffTurns>0)?(_capriBuffType==="stylish"?1.35:(_capriBuffType==="ascend"?1.30:1.0)):1.0;
    let _karmicBountyMult=currentWord._akashaBounty?2.2:1.0;
    let xpGained=Math.round(xpBase*mult*coreStreakMult*(hardcoreMode?1.5:1)*randomBonus*ascendBonus*luckyBonus*veteranBonus*crownXpBonus*keyboardBonus*cutterBonus*hammerBonus*saberBonus*heartHcMult*upgradeXpMult*rowModeBonus*laserSuperMult*extBonus*gachaBadgeXpMult*capriXpMult*_gpRes.xpMult*_akRes.xpMult*_karmicBountyMult);
    // FIX: coin base should NOT shrink just because a kotoba is already mastered.
    // Only XP is meant to taper off for mastered words — coins stay at the normal (10) base
    // so grinding mastered words for coins is still worthwhile.
    let coinXpBase=10;
    // ── BUG FIX (2026): upgradeXpMult was being applied to the COIN base too,
    //    meaning the XP Bonus upgrade silently multiplied coin income on top
    //    of the Coin Bonus upgrade's own effect. XP Bonus is only meant to
    //    affect xpGained above — it is deliberately excluded here. ──
    let coinBaseXpGained=Math.round(coinXpBase*mult*coreStreakMult*(hardcoreMode?1.5:1)*randomBonus*luckyBonus*heartHcMult*rowModeBonus*extBonus);

    // ── Show core streak badge when tier changes (at streak 3 and 6) ──
    _paCoreStreakBadge();
    if(isExtWord && typeof _showWeaponBadge==='function'){
      _showWeaponBadge("+20% EXT BONUS!", "#14a8d8", 1400);
    }

    // ── STEP 2: Gather ALL coin multipliers — compute base coin grant with all % bonuses stacked ──
    let coinMultTotal=getCoinUpgradeMult(); // +15%/lv (lv1-10), +10%/lv (lv11-20)
    if(_adv&&hardcoreMode&&hasWeaponOrCapri("heart")) coinMultTotal+=1.2; // +120%
    if(_adv&&hasEmblem("workaholic"))           coinMultTotal+=0.5; // +50%
    if(_adv&&shopData.crownLevel>0)             coinMultTotal+=shopData.crownLevel*0.02; // +2% per Crown level
    if(_adv&&hasWeaponOrCapri("punch"))         coinMultTotal+=0.40*wpnEffectiveMult("punch"); // scaled +40% base
    if(_adv&&_wpnSaberActive)                   coinMultTotal+=0.60*wpnEffectiveMult("lightsaber")+(wpnEvolved("lightsaber")?0.40:0); // scaled +60% base, Evolve +40% extra
    if(_adv&&hasWeaponOrCapri("gc_wpn_c1")&&isMastered) coinMultTotal+=0.25*wpnEffectiveMult("gc_wpn_c1")+(wpnEvolved("gc_wpn_c1")?0.10:0);
    if(_adv&&hasWeaponOrCapri("gc_wpn_b2")&&typeof getCartridgeCoinBoost==="function") coinMultTotal+=getCartridgeCoinBoost();
    if(_adv&&hasWeapon("gc_wpn_s1")&&typeof _capriBuffTurns!=="undefined"&&_capriBuffTurns>0){
      if(_capriBuffType==="coin") coinMultTotal+=0.60*wpnMult("gc_wpn_s1");
      else if(_capriBuffType==="stylish") coinMultTotal+=0.25;
    }
    if(_adv){ coinMultTotal+=(_gpRes.coinPctAdd||0)+(_akRes.coinPctAdd||0); }
    coinMultTotal=softCapCoinMultTotal(coinMultTotal);
    let _lvlCoinBonus=(typeof getLevelCoinBonus==='function')?getLevelCoinBonus(globalStats.level||0):(((globalStats.level||0)*0.004)+Math.floor((globalStats.level||0)/10)*0.01);
    let baseCoinsGranted=Math.max(1,Math.floor(coinBaseXpGained/10*(1+_lvlCoinBonus)));
    let coinsGranted=Math.ceil(baseCoinsGranted*coinMultTotal)+(_gpRes.flatCoins||0)+(_akRes.flatCoins||0)+(currentWord._akashaBounty?35:0);
    if(coinsGranted>0) shopData.coins=(shopData.coins||0)+coinsGranted;

    // ── Commit XP ──
    word.correct++;sessionCorrect++;
    word.correctStreak=(word.correctStreak||0)+1;
    word.wrongStreak=0;
    if(gameMode==="row"&&rowIndex>=0&&rowIndex<rowStatuses.length) rowStatuses[rowIndex]='correct';
    recordModeResult(word, gameMode, true);
    recordCategoryResult(word, true);
    // Core Score: meningkat progresif saat benar beruntun (3→4→5→6→7), cap 50
    let _baseCoreGain=typeof getWordCoreGain==='function'?getWordCoreGain(word):3;
    let coreGain=(window._freeRoam?Math.max(1,Math.round(_baseCoreGain*0.4)):_baseCoreGain)+(_gpRes.extraCoreGain||0)+(_akRes.extraCoreGain||0);
    if(typeof word.coreScore!=='number') word.coreScore=20;
    word.coreScore=Math.min(50, word.coreScore+coreGain);
    if(window._activeStudyPlanContext && !window._activeStudyPlanContext.isFreeGame && window.StudyPlanCore){
      window.StudyPlanCore.recordAnswerInPlan(window._activeStudyPlanContext.planId, word.kanji, true, coreGain, 0, window._activeStudyPlanContext.mode);
    }
    if(!isMastered&&isMasteredKotoba(word)) trackWordMasteredToday(word.kanji);
    let _totalXpCommit=xpGained+(_gpRes.flatXp||0);
    prof.xp=(prof.xp||0)+_totalXpCommit;
    globalStats.xp+=_totalXpCommit;sessionXpGain+=_totalXpCommit;

    // ── STEP 3: Weapon skill flat/bonus adds ON TOP of total ──
    if(_adv){
      let wpnResult=applyWeaponOnCorrect(xpBase,combo,isMastered,coinMultTotal,xpGained);
      if(typeof _wpnExcaliburActive!=="undefined"&&_wpnExcaliburActive&&coinsGranted>0){
        let exMult=2.0+0.8*(wpnEffectiveMult("gc_wpn_b1")-1);
        let exAdd=Math.round(coinsGranted*(exMult-1));
        shopData.coins=(shopData.coins||0)+exAdd;
        coinsGranted+=exAdd;
      }
      if(_hammerProc&&wpnEvolved("hammer")) shopData.coins=(shopData.coins||0)+10;
      if(wpnResult.extraCoins>0) shopData.coins=(shopData.coins||0)+wpnResult.extraCoins;
      if(wpnResult.xpAdd>0){prof.xp=(prof.xp||0)+wpnResult.xpAdd;globalStats.xp+=wpnResult.xpAdd;sessionXpGain+=wpnResult.xpAdd;}
    }
    // Laser super-question reward
    if(_adv&&_wpnLaserSuperActive&&gameMode==="choice"){
      let laserCoins=Math.round(45*wpnEffectiveMult("laser"))+(wpnEvolved("laser")?40:0); // Evolve "Overcharge": +40 flat
      shopData.coins=(shopData.coins||0)+laserCoins;
      _showWeaponBadge(`🔆 SUPER Q! +${laserCoins}🪙`,"#c060ff",1600);
      _wpnLaserSuperActive=false;
    }
    // Rebellion / Yamato: stylish rank XP+coin bonus
    _paRebellionBonus(prof,xpGained,_adv,coinsGranted);
    _paYamatoBonus(prof,xpGained,_adv,coinsGranted,_responseMs,_ymRes);
    // Lucky question bonus coins
    if(_adv&&luckyWordActive){
      shopData.coins=(shopData.coins||0)+10;
      _showLuckyXPToast(xpGained);
    }
    // ── CRIT CHECK ──
    // Flow: CRIT fires → CRIT DMG adds bonus on top → Super CRIT (chainsaw) adds (base+critDmg) again
    _paApplyCrit(prof,xpGained,coinsGranted,_adv,{critChanceAdd:(_gpRes.critChanceAdd||0)+(_akRes.critChanceAdd||0),critXpMultAdd:_gpRes.critXpMultAdd||0,critFlatCoins:_gpRes.critFlatCoins||0});
    if(_adv&&typeof stepCapriOverclock==="function"){
      let ocRes=stepCapriOverclock();
      if(!ocRes&&hasWeapon("gc_wpn_s1")&&combo>0&&combo%10===0&&typeof _capriReact==="function"&&!isSecretActive()){
        _capriReact("peek", L3("Combo "+combo+"! Clean speed!", combo+"コンボ！いい調子！", "Combo "+combo+"! Rapi banget!"));
      } else if(typeof _capriUpdateBuffChip==="function"){
        _capriUpdateBuffChip();
      }
    }
    globalStats.totalCorrect=(globalStats.totalCorrect||0)+1;
    shopData.crownKotobaBank=(shopData.crownKotobaBank||0)+1;
    flags._combo=sessionComboMax;
    if(sessionWrong===0&&sessionCorrect>=10)flags._perfect=true;
    updateDailyProgress("correct",1);
    if(combo>(dailyProgress.combo||0)){updateDailyProgress("combo",combo-(dailyProgress.combo||0));}
    if(sessionWrong===0)updateDailyProgress("noerror",1);
    // Ascend bar fill: base 8 per correct, combo gives more (advanced only)
    if(uiMode!=="simple"&&isAscendMode()&&!ascendActive){
      let barFill=8+(combo>=3?(combo>=6?10:5):0);
      fillAscendBar(barFill);
    }
    // Glitch mode chance build-up: moved to post-answer section below

  } else {
    if(!_paApplyWrong(word,prof)) return;
  }

  /* Efek visual & suara sudah dipicu di atas. Pembukuan berat (SRS, level, simpan, achievement, jadwal soal berikut)
     dijalankan SETELAH frame pertama tergambar → animasi muncul tanpa menunggu perhitungan selesai. */
  const _paFinish=function(){
  if(_turnSeq!==window._gmTurnSeq||window._gameActive===false||window._gameAbandoned) return;   // sesi sudah ditinggalkan / berganti giliran
  // ── LEECH SYSTEM: update after every answer ──
  updateLeechStatus(word);
  _paTrackStudyDate(word);

  updateSRS(word,isCorrect);
  if(window._freeRoam) _frScaleDeltas(prof,_frX0,_frP0,_frC0,_frS0);   // Free Roam: XP & koin hanya 30%
  let oldLevel=globalStats.level;
  globalStats.level=calcLevel(globalStats.xp);
  saveAll();

  _paGlitchStep();

  _paLuckyStep(isCorrect);

  let newAchs=checkAchievements(flags,{live:true});
  newAchs.forEach((a,i)=>setTimeout(()=>showAchievementToast(a),i*3300));

  let isLevelUp=globalStats.level>oldLevel;
  let delayMs=isLevelUp?answerDelay:(answerDelay+_amWrongExtra(isCorrect));
  window._gmDelayState={turnSeq:_turnSeq,ms:delayMs,levelUp:isLevelUp,nextLevel:globalStats.level};
  if(isLevelUp){
    _delayTimer=setTimeout(()=>{
      _delayTimer=null; // clear so skip listeners don't race with the overlay
      if(_turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
      showLevelUp(globalStats.level,()=>{
        if(_turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
        _skipCooldown=true;
        setTimeout(()=>{ if(_turnSeq===window._gmTurnSeq) nextWord(); setTimeout(()=>{ _skipCooldown=false; },350); },200);
      });
    },delayMs);
  } else {
    _delayTimer=setTimeout(()=>{
      if(_turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
      nextWord();
    },delayMs);
  }
  };
  if(window.requestAnimationFrame) requestAnimationFrame(function(){ setTimeout(_paFinish,0); }); else _paFinish();
}

window._gmPauseDelay=function(){
  if(isLocked&&_delayTimer!==null){
    clearTimeout(_delayTimer);
    _delayTimer=null;
    window._gmDelayPaused=true;
  }
};
window._gmResumeDelay=function(){
  if(!window._gmDelayPaused||!isLocked||!window._gameActive||window._gameAbandoned){
    window._gmDelayPaused=false;
    return;
  }
  window._gmDelayPaused=false;
  let st=window._gmDelayState;
  if(!st||st.turnSeq!==window._gmTurnSeq) return;
  window._gmLockedAt=Date.now();
  if(st.levelUp){
    _delayTimer=setTimeout(()=>{
      _delayTimer=null;
      if(st.turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
      showLevelUp(st.nextLevel,()=>{
        if(st.turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
        _skipCooldown=true;
        setTimeout(()=>{ if(st.turnSeq===window._gmTurnSeq) nextWord(); setTimeout(()=>{ _skipCooldown=false; },350); },200);
      });
    },600);
  } else {
    _delayTimer=setTimeout(()=>{
      if(st.turnSeq!==window._gmTurnSeq||!window._gameActive||window._gameAbandoned) return;
      nextWord();
    },1800);
  }
};

function exitGame(){
  if(typeof ftState !== 'undefined' && ftState && typeof ftExitTest === 'function'){
    ftExitTest();
    return;
  }
  // Guard: if the abandon-confirm overlay is already showing (e.g. hardware back
  // pressed more than once), don't stack a second one.
  if(document.getElementById('exit-warning-overlay')) return;
  // Pause hardcore timer while dialog is open, remembering remaining time
  let _pausedRemaining=null;
  if(hardcoreMode){
    clearTimeout(timerInterval);
    timerInterval=null;
    let tf=document.getElementById("timerFill");
    let _effHcMs=(typeof getEffectiveHardcoreTimerMs==='function')?getEffectiveHardcoreTimerMs():hardcoreTimer;
    if(tf){
      // Compute remaining ms from the bar's current visual width fraction
      let computed=parseFloat(getComputedStyle(tf).width);
      let parent=tf.parentElement;
      let total=parent&&parent.offsetWidth?parent.offsetWidth:1;
      let frac=Math.max(0,Math.min(1,computed/total));
      _pausedRemaining=Math.round(frac*_effHcMs);
      // Freeze bar at current position
      tf.style.transition="none";
      tf.style.width=(frac*100)+"%";
    }
  }
  // Show abandon warning overlay before leaving
  let overlay=document.createElement('div');
  overlay.id='exit-warning-overlay';
  overlay.className='mm-root gm-ov'+(appLang==='jp'?' mm-jp':'');
  const _fr=!!window._freeRoam;
  overlay.innerHTML=_fr?`
    <div class="gm-dlg">
      <div class="gm-dlg-k">FREE ROAM</div>
      <div class="gm-dlg-t">${appLang==='jp'?'フリーローミングを終了しますか？':'End Free Roam?'}</div>
      <div class="gm-dlg-w fr"><span>✓ ${appLang==='jp'?`ここまでのXP・コインは保持 (${Math.round(FREE_ROAM_MULT*100)}%)`:`XP & coins earned so far are kept (${Math.round(FREE_ROAM_MULT*100)}%)`}</span></div>
      <div class="gm-dlg-b">
        <button id="exit-cancel-btn" class="mm-btn dark">${appLang==='jp'?'続ける':'CONTINUE'}</button>
        <button id="exit-confirm-btn" class="mm-btn ghost">${appLang==='jp'?'終了して結果へ':'END & RESULT'}</button>
      </div>
    </div>`:`
    <div class="gm-dlg">
      <div class="gm-dlg-k">QUIT SESSION</div>
      <div class="gm-dlg-t">${appLang==='jp'?'セッションを中断しますか？':'Quit Session?'}</div>
      <div class="gm-dlg-w">
        <span>✗ ${appLang==='jp'?'XPは獲得されません':'No XP will be earned'}</span>
        <span>✗ ${appLang==='jp'?'コインは獲得されません':'No coins will be earned'}</span>
        <span>✗ ${appLang==='jp'?'進捗はカウントされません':'Session progress won\'t count'}</span>${hardcoreMode?`<span class="hc">✗ ${appLang==='jp'?'ハードコアペナルティ: -30XP':'Hardcore penalty: -30 XP'}</span>`:''}
      </div>
      <div class="gm-dlg-b">
        <button id="exit-cancel-btn" class="mm-btn dark">${appLang==='jp'?'続ける':'CONTINUE'}</button>
        <button id="exit-confirm-btn" class="mm-btn ghost gm-abort">${appLang==='jp'?'中断する':'ABANDON'}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  document.getElementById('exit-cancel-btn').addEventListener('click',()=>{
    overlay.remove();
    if(hardcoreMode){
      let _effHcMs2=(typeof getEffectiveHardcoreTimerMs==='function')?getEffectiveHardcoreTimerMs():hardcoreTimer;
      let resumeMs=(_pausedRemaining!=null&&_pausedRemaining>0)?_pausedRemaining:_effHcMs2;
      let tf=document.getElementById("timerFill");
      if(tf){
        // Keep bar at frozen position, animate to 0 over remaining time
        tf.style.transition="none";
        tf.style.width=(resumeMs/_effHcMs2*100)+"%";
        setTimeout(()=>{
          tf.style.transition="width linear "+resumeMs+"ms";
          tf.style.width="0%";
        },50);
      }
      timerInterval=setTimeout(handleHardcoreFail,resumeMs);
    }
  });
  document.getElementById('exit-confirm-btn').addEventListener('click',()=>{
    overlay.remove();
    if(typeof clearYamatoQuestionTimer==="function") clearYamatoQuestionTimer();
    if(typeof clearCapriQuestionTimers==="function") clearCapriQuestionTimers();
    if(_fr){   // Free Roam: tidak ada penalti — hentikan timer, akhiri antrean, tampilkan hasil sesi
      window._frEnded=true;
      clearTimeout(_delayTimer);_delayTimer=null;clearTimeout(timerInterval);timerInterval=null;
      renderSummary();
      return;
    }
    ascendBar=0;ascendActive=false;if(ascendTimer)clearTimeout(ascendTimer);removeAscendOverlay();
    critAscendBonus=0;
    glitchWordActive=false;glitchOriginalMode="";glitchOriginalType="";
    clearTimeout(_delayTimer);_delayTimer=null;clearTimeout(timerInterval);timerInterval=null;
    isLocked=false;_skipCooldown=false;
    window._gmTurnSeq=(window._gmTurnSeq||0)+1;
    window._gmDelayPaused=false;window._gmDelayState=null;
    window._gameAbandoned=true;
    window._gameActive=false;
    window._activeStudyPlanContext=null;
    if(typeof window._spRestoreGameCfg==='function') window._spRestoreGameCfg();
    if(typeof window._spSavedChoiceCount==='number'){ choiceCount=window._spSavedChoiceCount; delete window._spSavedChoiceCount; }
    if(hardcoreMode){globalStats.xp=Math.max(0,globalStats.xp-30);saveAll();}
    // ── Abandoning a Daily Review Mission session pays out nothing and does NOT
    //    mark today's mission as done — the flag just resets so it can be retried. ──
    _dailyReviewMissionActive=false;_dailyReviewMissionSize=0;
    // ── FIX: clear the shared custom-pool flag on exit so Word List doesn't
    //    keep showing a stale/frozen custom word set (e.g. a Custom Kotoba group)
    //    after leaving the session — it should fall back to the real current zone. ──
    isCustomMode=false;customPool=[];
    if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderMode();
  });
}
