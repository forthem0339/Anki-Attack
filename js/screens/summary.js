/* ══════════════════════════════════════════════════════════
   SUMMARY / SESSION RESULT — hasil sesi permainan
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-summary.css, lihat KOTOBA-UI-GUIDE.md §19).
   Dua tahap supaya ganti bahasa TIDAK mengulang efek samping:
     renderSummary()   = logika akhir sesi, jalan SEKALI (riwayat, XP, koin, achievement, misi harian) → mengisi window._smState
     _smRender(first)  = tampilan murni dari _smState (aman dipanggil ulang; first=true hanya saat pertama muncul)
   Tidak dibuka lewat ipMorphNavigate (muncul otomatis setelah game), jadi tidak punya morph; tombol kembali tetap _kotobaGoBack.
   ══════════════════════════════════════════════════════════ */
function renderSummary(){
  if(window._gameAbandoned) return;
  window._gameActive=false;
  window._gmTurnSeq=(window._gmTurnSeq||0)+1;
  window._smWrongExpanded=false;
  // Free Roam: tidak ada jumlah soal tetap — total = semua jawaban yang diberikan
  if(window._freeRoam) sessionTotal=sessionCorrect+sessionWrong;
  // ── FIX: clear the shared custom-pool flag once the session is over so Intel
  //    Briefing doesn't keep showing a stale/frozen custom word set (e.g. from a
  //    Custom Kotoba group, Custom Amount, Custom Formation, or Group Pick session)
  //    — it should fall back to the real current zone the next time it's opened. ──
  isCustomMode=false;customPool=[];
  ascendBar=0;ascendActive=false;if(ascendTimer)clearTimeout(ascendTimer);removeAscendOverlay();
  critAscendBonus=0;glitchOriginalMode="";glitchOriginalType="";
  luckyWordActive=false;luckyBonusWordActive=false;
  // ── Autosave session history ──
  let accuracy=sessionTotal>0?Math.floor((sessionCorrect/sessionTotal)*100):0;
  let grade=accuracy>=90?"S":accuracy>=75?"A":accuracy>=55?"B":accuracy>=35?"C":"D";
  let histEntry={
    ts:Date.now(),
    profile:currentProfile,
    gameType:gameType,
    gameMode:gameMode,
    correct:sessionCorrect,
    total:sessionTotal,
    wrong:sessionWrong,
    combo:sessionComboMax,
    xpGain:sessionXpGain,
    grade:grade,
    accuracy:accuracy,
    hardcore:hardcoreMode,
    freeRoam:!!window._freeRoam,
    isCustom:isCustomMode
  };
  if(!window._freeRoam){
    sessionHistory.unshift(histEntry);
    if(sessionHistory.length>200)sessionHistory=sessionHistory.slice(0,200);
    globalStats.totalSessions=(globalStats.totalSessions||0)+1;
  }
  // ── STUDY LOG for heatmap: record XP gained today ──
  let _logDate=localDateKey(new Date());
  if(!Array.isArray(globalStats.studyLog)) globalStats.studyLog=[];
  let _logEntry=globalStats.studyLog.find(e=>e.d===_logDate);
  if(_logEntry){_logEntry.x=((_logEntry.x||0)+sessionXpGain);_logEntry.s=((_logEntry.s||0)+1);}
  else globalStats.studyLog.push({d:_logDate,x:sessionXpGain,s:1});
  if(globalStats.studyLog.length>365) globalStats.studyLog=globalStats.studyLog.slice(-365);
  // ── WEAPON end-game bonuses ──
  let _wpnEnd=uiMode!=="simple"?applyWeaponEndGame():{xpBonus:0,coinMult:1,bombTriggered:false,evolveCoinBonus:0,evolveCoinPct:0,shotgunBonus:0,swordBonus:0,dualBonus:0};
  if(window._freeRoam){   // bonus akhir sesi senjata juga hanya 30%
    const M=FREE_ROAM_MULT;
    ['xpBonus','shotgunBonus','swordBonus','dualBonus','evolveCoinBonus'].forEach(k=>{ if(_wpnEnd[k]>0) _wpnEnd[k]=Math.round(_wpnEnd[k]*M); });
    if(_wpnEnd.coinMult>1) _wpnEnd.coinMult=1+(_wpnEnd.coinMult-1)*M;
    if(_wpnEnd.evolveCoinPct>0) _wpnEnd.evolveCoinPct*=M;
  }
  let _wpnEndXp=_wpnEnd.xpBonus;
  let _wpnEndCoinMult=_wpnEnd.coinMult;
  if(_wpnEndXp>0){
    globalStats.xp+=_wpnEndXp;sessionXpGain+=_wpnEndXp;
    let wp=profiles[currentProfile];if(wp)wp.xp=(wp.xp||0)+_wpnEndXp;
  }
  let _sessCoinsBase=Math.max(0,(shopData.coins||0)-sessionCoinsStart);
  if(_wpnEndCoinMult>1){
    let bonusC=Math.round(_sessCoinsBase*(_wpnEndCoinMult-1));
    shopData.coins=(shopData.coins||0)+bonusC;
  }
  // Weapon EVOLVE passives — Double Barrel / Blade Dance / Twin Strike independent bonus rolls
  if(_wpnEnd.evolveCoinPct>0){
    shopData.coins=(shopData.coins||0)+Math.round(_sessCoinsBase*_wpnEnd.evolveCoinPct);
  }
  if(_wpnEnd.evolveCoinBonus>0){
    shopData.coins=(shopData.coins||0)+_wpnEnd.evolveCoinBonus;
  }
  // ── Gacha Character Passive End-of-Session Finisher Bonus ──
  if(uiMode!=="simple"&&typeof evalGachaPassiveEndSession==="function"){
    let _gpEnd=evalGachaPassiveEndSession(grade,sessionXpGain,_sessCoinsBase);
    if(window._freeRoam){ _gpEnd.xpBonus=Math.round(_gpEnd.xpBonus*FREE_ROAM_MULT); _gpEnd.coinBonus=Math.round(_gpEnd.coinBonus*FREE_ROAM_MULT); }
    if(_gpEnd.xpBonus>0){
      globalStats.xp+=_gpEnd.xpBonus; sessionXpGain+=_gpEnd.xpBonus;
      let wp2=profiles[currentProfile]; if(wp2) wp2.xp=(wp2.xp||0)+_gpEnd.xpBonus;
    }
    if(_gpEnd.coinBonus>0) shopData.coins=(shopData.coins||0)+_gpEnd.coinBonus;
  }
  // ── DAILY PROGRESS LOG (Today's Progress section in Game Records) ──
  logDailySession(sessionXpGain, Math.max(0,(shopData.coins||0)-sessionCoinsStart));
  globalStats.level=calcLevel(globalStats.xp);saveAllNow();
  updateDailyProgress("sessions",1);
  // ── statistik achievement (u29): hanya sesi "sah" yang dihitung, supaya sesi 1 kata tidak bisa di-farm ──
  let flags={_combo:sessionComboMax,_sessCorrect:sessionCorrect};
  if(sessionCorrect>=ACH_MIN_SESSION_CORRECT) globalStats.qualSessions=(globalStats.qualSessions||0)+1;
  if(sessionWrong===0&&sessionCorrect>=30&&sessionCorrect===sessionTotal){ globalStats.perfectSessions=(globalStats.perfectSessions||0)+1; flags._perfect=true; }
  if(hardcoreMode&&sessionTotal>=30&&sessionCorrect===sessionTotal){ globalStats.hardcoreWins=(globalStats.hardcoreWins||0)+1; flags._hardcoreWin=true; }
  if(gameMode==="sort"&&sessionCorrect>=ACH_MIN_SESSION_CORRECT){ globalStats.sortWins=(globalStats.sortWins||0)+1; flags._sortWin=true; }
  let newAchs=checkAchievements(flags);
  setTimeout(()=>newAchs.forEach((a,i)=>setTimeout(()=>showAchievementToast(a),i*3300)),800);

  // ── DAILY KOTOBA REVIEW MISSION: reward requires ≥50% accuracy, scaled by how many
  // kotoba were chosen and the player's current level. The mission still counts as done
  // for the day either way (locked until tomorrow) — abandoning the session (exitGame)
  // is the only thing that clears the active flag without marking it done, so it can be
  // retried later the same day.
  let drState=null;
  if(_dailyReviewMissionActive){
    let _drSize=_dailyReviewMissionSize||sessionSourceWords.length||0;
    let _drMult=getMissionRewardMult();
    let _drXp=Math.round(_drSize*3*_drMult);
    let _drCoins=Math.round(_drXp*0.25);
    let _drPassed=accuracy>=50;
    if(_drPassed){
      globalStats.xp+=_drXp;
      globalStats.level=calcLevel(globalStats.xp);
      shopData.coins=(shopData.coins||0)+_drCoins;
      sessionXpGain+=_drXp;
    }
    drState={passed:_drPassed,size:_drSize,xp:_drXp,coins:_drCoins};
    dailyReviewMission={...dailyReviewMission,date:new Date().toDateString(),done:true};
    saveAllNow();
    _dailyReviewJustFinished=true;
    _dailyReviewMissionActive=false;
    _dailyReviewMissionSize=0;
  }

  // ── snapshot hasil sesi untuk tampilan (render ulang saat ganti bahasa tidak menghitung apa pun lagi) ──
  let _specialsOnSum=shopData.specialEffectsOn||{};
  let _glitchOwnedSum=shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("glitchmode")&&!!_specialsOnSum["glitchmode"];
  let _luckyOwnedSum=shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("luckysession")&&!!_specialsOnSum["luckysession"];
  window._smState={
    grade:grade, accuracy:accuracy, hardcore:!!hardcoreMode, freeRoam:!!window._freeRoam,
    correct:sessionCorrect, wrong:sessionWrong, total:sessionTotal,
    xp:sessionXpGain, combo:sessionComboMax,
    coins:Math.max(0,(shopData.coins||0)-sessionCoinsStart),
    levelUp:globalStats.level>sessionLevelStart?{from:sessionLevelStart,to:globalStats.level}:null,
    dr:drState,
    glitch:_glitchOwnedSum?{reset:!!glitchModeActive,pct:Math.round(glitchBaseChance*100)}:null,
    lucky:!!_luckyOwnedSum,
    wpnEnd:_wpnEnd, saber:!!_wpnSaberActive,
    secret:(_sessionSecretActive&&sessionAnswerLog.length)
      ?sessionAnswerLog.map(e=>({kanji:e.kanji,hira:e.hira,arti:e.arti,given:e.given,correct:e.correct,isCorrect:!!e.isCorrect})):null
  };
  if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool();
  window.scrollTo(0,0);
  _smRender(true);
}

function _smSfx(k){ try{ if(typeof _SFX!=='undefined'&&_SFX[k]) _SFX[k](); }catch(e){} }

/* catatan bergaris-kiri (hadiah, status, bonus) — .mm-panel.sm-note + varian warna token: cy / ok / bad / pur / amb */
function _smNote(cls,title,body,val){
  return `<div class="mm-panel sm-note ${cls}"><div class="sm-nt"><b>${title}</b>${val!=null?`<em>${val}</em>`:''}</div>${body?`<span>${body}</span>`:''}</div>`;
}

function _smRender(first){
  const S=window._smState;
  if(!S){ renderMenu(); return; }
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en, g=S.grade;
  const again=!!(_lastStartConfig&&!_dailyReviewJustFinished);
  const dis=first?' disabled':'';

  /* ── catatan (EVENTS) ── */
  let notes=[];
  if(S.freeRoam) notes.push(_smNote('pur',L('FREE ROAM','フリーローミング'),L('Endless practice · XP & coins at '+Math.round(FREE_ROAM_MULT*100)+'%','エンドレス練習 · XP・コイン '+Math.round(FREE_ROAM_MULT*100)+'%'),'×'+FREE_ROAM_MULT));
  if(S.levelUp) notes.push(_smNote('cy',L('LEVEL UP','レベルアップ'),'',S.levelUp.from+' → '+S.levelUp.to));
  if(S.dr){
    if(S.dr.passed) notes.push(_smNote('pur',L('DAILY REVIEW SESSION COMPLETE','デイリー復習セッション完了'),
      `+${fmtNum(S.dr.xp)} XP · +${fmtNum(S.dr.coins)} ${L('COINS','コイン')} · ${S.dr.size} ${L('words','語')}`));
    else notes.push(_smNote('bad',L('DAILY REVIEW MISSION — NO REWARD','デイリー復習ミッション — 報酬なし'),
      L("Accuracy was below 50%, so no reward this time. Today's mission is used up.",'正解率が50%未満だったため報酬はありません。本日はこれで終了です。')));
  }
  if(S.glitch) notes.push(_smNote('bad',L('GLITCH CHARGE','グリッチチャージ')+(S.glitch.reset?L(' — RESET TO 20%',' — 20%にリセット'):''),'',S.glitch.pct+'%'));
  if(S.lucky) notes.push(_smNote('ok',L('LUCKY QUESTION','ラッキー問題'),L('35% chance per question · +100% XP · +10 coins','各問題35% · XP+100% · コイン+10'),'ON'));
  if(typeof _weaponSummaryHtml==='function'){ let _ws=_weaponSummaryHtml(S.wpnEnd,S.saber); if(_ws) notes.push(_ws); }
  if(typeof _gachaPassiveSummaryHtml==='function'){ let _ps=_gachaPassiveSummaryHtml(); if(_ps) notes.push(_ps); }

  /* ── Secret Answer: urutan jawaban + daftar salah ── */
  let secret='';
  if(S.secret){
    const wr=S.secret.filter(e=>!e.isCorrect);
    const seq=S.secret.map(e=>`<span class="sm-sq ${e.isCorrect?'ok':'no'}" title="${ipEsc(e.kanji)}">${e.isCorrect?'✓':'✗'}</span>`).join('');
    const rows=wr.length?wr.map(e=>`<div class="sm-wr">
        <span class="sm-wk">${ipEsc(e.kanji)}</span>
        <div><span class="sm-wd">${ipEsc(e.hira||'')}${e.arti?' — '+ipEsc(e.arti):''}</span>
          <span class="sm-wb">${L('You answered','回答')}: <b>${ipEsc(e.given||L('(no answer)','(未回答)'))}</b></span>
          <span class="sm-wg">${L('Correct','正解')}: <b>${ipEsc(e.correct)}</b></span></div>
      </div>`).join(''):`<div class="sm-perfect">${L('No mistakes — perfect run!','ノーミス！パーフェクトラン')}</div>`;
    secret=`${ipSec('03',L('SECRET ANSWER','シークレット回答'),`${wr.length} ${L('WRONG','不正解')}`)}
      <div class="mm-panel sm-secret"><div class="sm-seq">${seq}</div>${rows}</div>`;
  }

  /* ── gauge akurasi: takik = batas nilai C / B / A / S ── */
  const marks=[{at:0,top:'0'},{at:35,top:'C',sub:'35'},{at:55,top:'B',sub:'55'},{at:75,top:'A',sub:'75'},{at:90,top:'S',sub:'90'}];
  const gauge=ftGaugeHtml(S.accuracy,marks,`${t('accuracy')} ${S.accuracy}%`);

  const mainLabel=_dailyReviewJustFinished?L('MAIN MENU','メインメニューへ'):t('backMenu');
  const langBtn=`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`;

  const statRow=(idx,label,val,color,pct)=>`<div class="sm-srow" style="--sc:${color||'var(--mm-ink)'};">
    <span class="sm-sidx">${idx}</span>
    <div class="sm-smeta">
      <span class="sm-slbl">${label}</span>
      ${pct!=null?`<span class="sm-sbar"><i style="width:${pct}%"></i></span>`:''}
    </div>
    <b class="sm-sval">${val}</b>
  </div>`;
  const corPct=S.total?Math.round(S.correct/S.total*100):0;
  const wrgPct=S.total?Math.round(S.wrong/S.total*100):0;
  const statsStackHtml=`<div class="sm-stat-stack">
    ${statRow('01',L3('CORRECT','正解','BENAR'),fmtNum(S.correct),'#1f7a45',corPct)}
    ${statRow('02',L3('WRONG','不正解','SALAH'),fmtNum(S.wrong),S.wrong?'var(--mm-red)':'var(--mm-dim)',wrgPct)}
    ${statRow('03',L3('TOTAL','合計','TOTAL'),fmtNum(S.total),'var(--mm-ink)')}
    ${statRow('04',L3('XP EARNED','獲得XP','XP DIDAPAT'),'+'+fmtNum(S.xp),'#095f7d')}
    ${statRow('05',L3('COINS EARNED','獲得コイン','KOIN DIDAPAT'),'+'+fmtNum(S.coins),'#c76a00')}
    ${statRow('06',L3('MAX COMBO','最大コンボ','MAX COMBO'),'×'+fmtNum(S.combo),'var(--purple)')}
  </div>`;

  app.innerHTML=`<div class="mm-root sm-root${isJP?' mm-jp':''}${first?'':' ip-done'}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:'+'+fmtNum(S.xp),l:'XP'},{v:'+'+fmtNum(S.coins),l:L('COINS','コイン')},{v:'×'+S.combo,l:L('MAX COMBO','最大コンボ')}],crumbL:'ANKI ATTACK / SESSION RESULT',title:L('SESSION','セッション'),em:L('RESULT','結果'),glyph:g,backId:'btn-back',right:langBtn})}
    ${ipSec('01',L('RESULT','結果'),`${S.correct}/${S.total}`)}
    <div class="mm-cell"><div class="sm-card g-${g}">
      <div class="sm-top">
        <div class="sm-grade"><b>${g}</b><span>${t('grade')}</span></div>
        <div class="sm-acc"><b>${S.accuracy}%</b><span>${t('accuracy')}</span></div>
        ${S.hardcore?'<span class="mm-chip red">HARDCORE</span>':''}
      </div>
      ${gauge}
    </div></div>
    ${statsStackHtml}
    ${notes.length?ipSec('02',L('EVENTS','イベント'),String(notes.length))+notes.join(''):''}
    ${secret}
    ${spGoalLineHtml()}${spWrongHtml()}
    <div class="sm-acts">
      ${spRetryBtnHtml(again)}
      ${again?`<button class="mm-btn dark" id="playAgainBtn"${dis}>${ipIcon('play')} <span>${L('PLAY AGAIN','もう一度プレイ')}</span></button>`:''}
      <button class="mm-btn ghost" id="backBtn"${dis}>${ipIcon('back')} <span>${mainLabel}</span></button>
    </div>
    ${ipFooter('SESSION RESULT // GRADE '+g)}
  </div></div>`;

  /* tombol baru aktif setelah 500ms (cegah ketukan hantu dari tap jawaban terakhir) */
  window._smLock=!!first;
  if(first) setTimeout(()=>{
    window._smLock=false;
    ['btn-back','backBtn','playAgainBtn'].forEach(id=>{ let b=document.getElementById(id); if(b) b.disabled=false; });
  },500);

  const goBack=()=>{
    if(window._smLock) return;
    _smSfx('click');
    if(_dailyReviewJustFinished){
      // Daily Review Mission is locked for the day now — skip past Game Settings
      // (and the finished game screen) straight back to the main menu so the
      // player can't accidentally re-enter and replay it.
      _dailyReviewJustFinished=false;
      if(typeof window._kotobaResetTo==="function") window._kotobaResetTo("renderMenu");
      else renderMenu();
      return;
    }
    if(window._studyPlanJustFinished){
      window._studyPlanJustFinished=false;
      if(typeof window._kotobaResetTo==="function") window._kotobaResetTo("renderStudyPlanHub");
      else if(typeof renderStudyPlanHub==="function") renderStudyPlanHub();
      return;
    }
    if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderGroup();
  };
  document.getElementById('btn-back').addEventListener('click',goBack);
  document.getElementById('backBtn').addEventListener('click',goBack);
  let pab=document.getElementById('playAgainBtn');
  if(pab) pab.addEventListener('click',()=>{ if(window._smLock) return; _smSfx('click'); playAgain(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _smRender(false); });
  if(typeof ipEnter==='function') ipEnter();
}

/* ── STATS ── */
/* ── TODAY'S PROGRESS (weekly view inside Game Records) ── */
function _findWordArti(kanji){
  for(let pn in profiles){
    let w=(profiles[pn].words||[]).find(x=>x.kanji===kanji);
    if(w) return w.arti||'';
  }
  return '';
}
function _renderKotobaChips(list,color){
  if(!list||!list.length) return `<div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--text-dim);padding:6px 0;">—</div>`;
  return `<div style="display:flex;flex-wrap:wrap;gap:5px;max-height:180px;overflow-y:auto;padding:2px;">
    ${list.map(k=>{
      let arti=(_findWordArti(k)||'').replace(/"/g,'&quot;');
      return `<span title="${arti}" style="font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:700;color:${color};background:${color}14;border:1px solid ${color}44;padding:3px 8px;">${(k||'').replace(/</g,'&lt;')}</span>`;
    }).join('')}
  </div>`;
}
/* ══════════════════════════════════════════════════════════
   TODAY'S PROGRESS — gaya "Industrial Instrument Panel" (.mm-root + .st- dari css/theme-stats.css)
   state: window._tpDay (0 = hari ini … 6), window._tpMore {seen,mastered} (tampil semua)
   Strip 7 hari = selector sekaligus grafik XP mingguan. Ganti hari → isi menyapu masuk (tanpa tambah back-stack).
   ══════════════════════════════════════════════════════════ */
function renderTodayProgress(){
  window._tpDay=0; window._tpMore={};
  _tpRender(false);
}
function _tpRender(swap){
  const isJP=appLang==='jp';
  const L=L3;
  if(!Array.isArray(globalStats.dailyLog)) globalStats.dailyLog=[];
  const today=new Date();
  const days=[];
  for(let i=0;i<7;i++){
    const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-i), key=localDateKey(d);
    const e=globalStats.dailyLog.find(x=>x.d===key)||{playMs:0,seen:[],mastered:[],xp:0,coins:0,sessions:0,finalTest:false};
    const label=i===0?L('TODAY','今日','HARI INI'):i===1?L('YDAY','昨日','KEMARIN'):d.toLocaleDateString(isJP?'ja-JP':appLang==='id'?'id-ID':'en-US',{weekday:'short'});
    days.push({i,key,label,date:key.slice(5),e});
  }
  if(typeof window._tpDay!=='number'||window._tpDay<0||window._tpDay>6) window._tpDay=0;
  const idx=window._tpDay, cur=days[idx], e=cur.e;
  const more=window._tpMore||(window._tpMore={});
  const hl=s=>`<b>${s}</b>`;

  /* ── ringkasan minggu ── */
  const week=days.slice().reverse();                       // lama → baru (kiri → kanan)
  const maxXp=Math.max(...days.map(d=>d.e.xp||0),1);
  const wkXp=days.reduce((s,d)=>s+(d.e.xp||0),0);
  const actDays=days.filter(d=>(d.e.xp||0)>0||(d.e.playMs||0)>0||(d.e.sessions||0)>0);
  const avgXp=actDays.length?Math.round(wkXp/actDays.length):0;

  /* ── strip 7 hari: tombol + batang XP ── */
  const strip=`<div class="tp-strip" role="tablist">${week.map((d,k)=>{
      const h=(d.e.xp||0)>0?Math.max(6,Math.round(d.e.xp/maxXp*100)):0;
      return `<button class="tp-d${d.i===idx?' on':''}${(d.e.xp||0)>0?'':' nil'}" style="--i:${k}" data-tp-day="${d.i}" role="tab" aria-selected="${d.i===idx}" aria-label="${ipEsc(d.label)} · XP ${d.e.xp||0}">
        <span class="tp-bar"><i style="height:${h}%"></i></span><span class="tp-l">${ipEsc(d.label)}</span></button>`;
    }).join('')}</div>`;

  /* ── data hari terpilih ── */
  const hrs=Math.floor((e.playMs||0)/3600000), mins=Math.floor(((e.playMs||0)%3600000)/60000);
  const playStr=(e.playMs||0)>0?(hrs>0?`${hrs}h ${mins}m`:`${mins}m`):'—';
  const seen=e.seen||[], mast=e.mastered||[];
  const active=(e.xp||0)>0||(e.playMs||0)>0||(e.sessions||0)>0||seen.length>0;
  const dayName=idx===0?L('TODAY','今日','HARI INI'):idx===1?L('YESTERDAY','昨日','KEMARIN'):cur.date;
  let insight;
  if(!active) insight=L(`No activity on ${hl(dayName)}.`,`${hl(dayName)}の記録はありません。`,`Tidak ada aktivitas pada ${hl(dayName)}.`);
  else {
    const vs=(avgXp>0&&(e.xp||0)>0)?(e.xp/avgXp):0;
    const vsTxt=vs?(vs>=1?`${hl('▲ '+vs.toFixed(1)+'×')}`:`${hl('▼ '+vs.toFixed(1)+'×')}`)+L(' your 7-day avg',' 週平均比',' rata-rata 7 hari'):'';
    insight=`${hl(dayName)} · ${hl('+'+fmtNum(e.xp||0))} XP · ${hl(e.sessions||0)} ${L('sessions','セッション','sesi')}${vsTxt?' · '+vsTxt:''}`;
  }

  const cell=(l,v,o)=>{o=o||{};return `<div class="mm-stat st-c"><span>${l}</span><b${o.color?` style="color:${o.color}"`:''}${o.n!=null?` data-n="${o.n}" data-suf="${o.suf||''}"`:''}>${v}</b></div>`;};
  const stats=`<div class="mm-stats st-g st-g4">
      ${cell(L('PLAY','時間','MAIN'),playStr,{color:'#0f86ad'})}
      ${cell('XP','+'+fmtNum(e.xp||0),{color:'#0f86ad',n:e.xp||0,suf:''})}
      ${cell(L('COINS','コイン','KOIN'),'+'+fmtNum(e.coins||0),{n:e.coins||0})}
      ${cell(L('RUNS','回数','SESI'),fmtNum(e.sessions||0),{n:e.sessions||0})}
    </div>`;
  const finalTag=e.finalTest?`<span class="mm-chip green">✓ ${L('FINAL TEST DONE','ファイナル完了','FINAL TEST SELESAI')}</span>`:`<span class="mm-chip">${L('FINAL TEST · NOT YET','ファイナル未実施','FINAL TEST · BELUM')}</span>`;

  /* ── daftar kata: chip ketuk → arti tampil di baris readout ── */
  const LIM=24;
  const wordBlock=(key,idxN,title,list,tone)=>{
    const all=!!more[key], shown=all?list:list.slice(0,LIM);
    const chips=shown.map((k,i)=>{const a=_findWordArti(k)||'';return `<button class="tp-k ${tone}" style="--i:${Math.min(i,30)}" data-st-txt="${ipEsc(k+(a?' — '+a:''))}">${ipEsc(k)}</button>`;}).join('');
    return ipSec(idxN,title,`${list.length}`)
      +(list.length?`<div class="mm-cell"><div class="st-card"><div class="tp-chips">${chips}</div>
          <div class="st-read" data-st-read>${L('TAP A WORD FOR ITS MEANING','単語をタップで意味を表示')}</div></div></div>`
          +(list.length>LIM?`<button class="mm-btn ghost st-sm" data-tp-more="${key}">${all?L('▲ SHOW LESS','▲ 閉じる'):L(`▼ SHOW ALL (+${list.length-LIM})`,`▼ すべて表示 (+${list.length-LIM})`)}</button>`:'')
        :`<div class="mm-empty" style="margin-bottom:8px;">${L('NONE YET','まだなし')}</div>`);
  };
  const ratio=seen.length?Math.round(mast.length/seen.length*100):0;
  const ratioBar=seen.length?`<div class="mm-cell"><div class="st-card tp-ratio"><div class="tp-rh"><span>${L('MASTERED / ENCOUNTERED','習得 / 出会い')}</span><span><b>${mast.length}</b> / ${seen.length} · ${ratio}%</span></div>
      <span class="mm-mini"><i class="st-gx" style="width:${ratio}%"></i><b></b></span></div></div>`:'';

  const body=ins0(insight)+stats
    +ipSec('01',L('WORDS','単語'),finalTag)
    +ratioBar
    +wordBlock('seen','02',L('ENCOUNTERED','出会った単語'),seen,'ink')
    +wordBlock('mastered','03',L('MASTERED','習得した単語'),mast,'green');
  function ins0(h){return `<div class="st-ins">${h}</div>`;}

  const hadRoot=!!document.querySelector('.st-root');
  app.innerHTML=`<div class="mm-root st-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:fmtNum(globalStats.grindDays||0)+(isJP?'日':'d'),l:L('STREAK','連続')},{v:actDays.length+'/7',l:L('ACTIVE','活動日')},{v:fmtNum(wkXp),l:L('WEEK XP','週XP')}],crumbL:'ANKI ATTACK / TODAY',crumbR:'INDEX',title:L('TODAY','今日'),em:L('PROGRESS','進捗'),glyph:isJP?'今':'T',backId:'btn-back-today',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${ipSec('',L('LAST 7 DAYS','直近7日'),avgXp?`${L('AVG','平均')} ${fmtNum(avgXp)} XP`:'')}
    ${strip}
    <div class="st-body">${body}</div>
    ${ipFooter('TODAY // '+cur.key)}
  </div></div>`;
  ipEnter();

  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    const root=document.querySelector('.st-root'); root.classList.add('st-swap');
    [...root.querySelectorAll('.st-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,9)*45)+'ms'));
    setTimeout(()=>root.classList.remove('st-swap'),900);
  }
  if(typeof _stCountUp==='function') _stCountUp();

  /* ── event ── */
  document.getElementById('btn-back-today').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _tpRender(false); });
  document.querySelectorAll('[data-tp-day]').forEach(b=>b.addEventListener('click',()=>{
    const n=parseInt(b.getAttribute('data-tp-day')); if(n===window._tpDay) return;
    window._tpDay=n; window._tpMore={}; _tpRender(true);
  }));
  document.querySelectorAll('[data-tp-more]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.getAttribute('data-tp-more'); window._tpMore[k]=!window._tpMore[k];
    const y=window.scrollY; _tpRender(false); window.scrollTo(0,y);
  }));
  document.querySelectorAll('.tp-k').forEach(b=>b.addEventListener('click',()=>{
    const card=b.closest('.st-card'); if(!card) return;
    card.querySelectorAll('.tp-k.sel').forEach(x=>x.classList.remove('sel'));
    void b.offsetWidth; b.classList.add('sel');
    const r=card.querySelector('[data-st-read]');
    if(r){ r.textContent=b.getAttribute('data-st-txt')||''; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
  }));
}
