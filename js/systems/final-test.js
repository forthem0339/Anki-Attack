/* ══════════════════════════════════════════════════════════════
   FINAL TEST — 25/50-word mastery exam per grub.
   3 sessions per kotoba (random mode each of the 4 choice types),
   diminishing points on repeat correct answers, escalating penalty
   on repeat misses. No weapon FX/reveal/glitch — only EXP & Coin
   buffs still apply. Reward granted only if passed (≥60%), scaled
   up to ×3 on first clear.
   ══════════════════════════════════════════════════════════════ */

function ftKey(start,end){ return start+"-"+end; }

function ftEnsureStore(){
  let prof=profiles[currentProfile];
  if(!prof) return null;
  if(!prof.finalTest) prof.finalTest={history:[],progress:{}};
  if(!prof.finalTest.history) prof.finalTest.history=[];
  if(!prof.finalTest.progress) prof.finalTest.progress={};
  return prof.finalTest;
}

function ftGetProgress(key){
  let store=ftEnsureStore();
  if(!store) return null;
  return store.progress[key]||null;
}

function ftSetProgress(key,pct,tier,passed){
  let store=ftEnsureStore();
  if(!store) return false;
  let prev=store.progress[key];
  let firstClear=!!(passed&&!(prev&&prev.cleared));
  store.progress[key]={
    bestPct: prev?Math.max(prev.bestPct||0,pct):pct,
    bestTier: prev?Math.max(prev.bestTier||0,tier):tier,
    cleared: !!(passed||(prev&&prev.cleared)),
    lastPct: pct,
    lastTier: tier,
    attempts: (prev&&prev.attempts||0)+1
  };
  return firstClear;
}

function ftTierSymbol(tier){
  if(tier>=3) return '★★★';
  if(tier>=2) return '★★☆';
  if(tier>=1) return '★☆☆';
  return '—';
}
function ftTierColor(tier){
  if(tier>=3) return '#ffd700';
  if(tier>=2) return '#e8a838';
  if(tier>=1) return '#3a9a5c';
  return 'var(--text-dim)';
}
function ftTierFromPct(pct){
  if(pct>=100) return 3;
  if(pct>=85) return 2;
  if(pct>=60) return 1;
  return 0;
}

/* 50-grub combined status: derived from its two 25-halves (A=start..mid, B=mid..end)
   OR from a direct-50 attempt stored under the 50 key itself — best of both counts. */
function ftGet50CombinedStatus(start,end){
  let mid=start+25;
  let keyA=ftKey(start,mid), keyB=ftKey(mid,end), key50=ftKey(start,end);
  let pA=ftGetProgress(keyA), pB=ftGetProgress(keyB), p50=ftGetProgress(key50);
  let bothHalvesCleared=!!(pA&&pA.cleared&&pB&&pB.cleared);
  let combinedTier=0, combinedPct=0;
  if(bothHalvesCleared){
    combinedPct=Math.round((((pA.lastPct||pA.bestPct)+(pB.lastPct||pB.bestPct))/2)*10)/10;
    combinedTier=ftTierFromPct(combinedPct);
  }
  let directTier=p50?p50.bestTier:0, directPct=p50?p50.bestPct:0;
  let finalTier=Math.max(combinedTier,directTier);
  let finalPct=directTier>=combinedTier?directPct:combinedPct;
  return {
    halvesOnlyOneDone: !!(((pA&&pA.cleared)?1:0)+((pB&&pB.cleared)?1:0)===1),
    aCleared:!!(pA&&pA.cleared), bCleared:!!(pB&&pB.cleared),
    cleared: bothHalvesCleared||!!(p50&&p50.cleared),
    tier: finalTier, pct: finalPct
  };
}

/* Whether a grub (must be exactly 25 or 50 words) has cleared its Final Test —
   independent of mastery %, used to show its own "FINAL TEST CLEARED" badge. */
function ftIsCleared(start,end){
  let size=end-start;
  if(size===25) return !!(ftGetProgress(ftKey(start,end))||{}).cleared;
  if(size===50) return ftGet50CombinedStatus(start,end).cleared;
  return false; // Final Test only supports 25/50-word grubs
}
/* Small chip HTML for the block-list buttons — stacks alongside the
   mastery "ALL MASTERED"/"SOLID" tag rather than replacing it, since
   Final Test cleared ≠ grub 100% mastered (two separate achievements). */
function ftClearedBadgeFor(start,end){
  return ftIsCleared(start,end)
    ? "<span style='font-size:8px;letter-spacing:1px;color:#ffd700;font-weight:700;'>★ FINAL TEST CLEARED</span>"
    : "";
}
function ftPushHistory(entry){
  let store=ftEnsureStore();
  if(!store) return;
  store.history.unshift(entry);
  if(store.history.length>10) store.history.length=10;
}

function ftAccuracyOf(word){
  let c=(word&&word.correct)||0, w=(word&&word.wrong)||0;
  let total=c+w;
  return total>0?c/total:null;
}

function ftRewardReductionFor(acc){
  // ── BALANCE PASS (point C): ceiling raised 15%→35% for well-known words
  //    (acc>80%) so grinding already-mastered words for Final Test coins/XP
  //    is meaningfully less attractive, without touching genuinely weak
  //    words (acc<50%) which still only take the base 10% cut. ──
  if(acc==null) return 0.10;
  if(acc<0.5) return 0.10;
  if(acc<=0.8) return 0.20;
  return 0.35;
}

function ftUpdateRealWordStats(kanji,isCorrect){
  let prof=profiles[currentProfile];
  if(!prof) return;
  let word=prof.words.find(w=>w.kanji===kanji);
  if(!word){
    let src=(ftState.pool||[]).find(w=>w.kanji===kanji)||{};
    word={kanji:kanji,hira:src.hira||'',arti:src.arti||'',correct:0,wrong:0};
    prof.words.push(word);
  }
  // ── FIX: Final Test is a separate formal-exam status (finalTest.progress /
  //    ftGetProgress), not another way to grind grub mastery. It used to also
  //    bump word.coreScore here — the same field getBlockProgress() averages
  //    for the grub's mastery % — so passing (or even just attempting) a
  //    Final Test would inflate the mastery bar straight to ~100% on its own.
  //    Real correct/wrong counters still update for accuracy stats & rewards,
  //    but coreScore (mastery) is now left untouched — mastery only comes
  //    from actual practice. ──
  if(isCorrect){
    word.correct=(word.correct||0)+1;
  } else {
    word.wrong=(word.wrong||0)+1;
  }
  recordModeResult(word,'choice',isCorrect);
}

function ftBuildSessions(pool){
  let sessions=[];
  pool.forEach(w=>{
    for(let slot=1;slot<=3;slot++){
      sessions.push({kanji:w.kanji,hira:w.hira||'',arti:w.arti||'',slot,mode:FT_MODES[Math.floor(Math.random()*FT_MODES.length)]});
    }
  });
  return shuffle(sessions);
}

function ftAnswerTextFor(w,mode){
  if(mode==="kanji-hira") return {q:w.kanji,c:w.hira};
  if(mode==="kanji-arti") return {q:w.kanji,c:w.arti};
  if(mode==="hira-kanji") return {q:w.hira,c:w.kanji};
  return {q:w.arti,c:w.kanji}; // arti-kanji
}

function ftGetChoiceAnswerField(mode){
  if(mode==="kanji-hira") return "hira";
  if(mode==="kanji-arti") return "arti";
  return "kanji"; // hira-kanji, arti-kanji
}

function ftGetOptions(correct,mode,pool){
  let field=ftGetChoiceAnswerField(mode);
  let candidates=[...new Set(pool.map(w=>w[field]))].filter(x=>x&&x!==correct);
  let needed=Math.max(3,(choiceCount||4)-1);
  return shuffle(candidates).slice(0,needed);
}

/* ── ENTRY: Final Test Hub — gaya "industrial instrument panel" (.mm- / .ft-), lihat KOTOBA-UI-GUIDE.md ──
   Info utama ditunjukkan lewat gauge bertanda (ambang 60/85/100 untuk tier, 50 untuk syarat buka),
   satu kalimat status di atas, dan satu tombol aksi. Halaman 50 kata menambah dua tile A/B. */

/* Gauge batang + takik ambang + label. marks: [{at,top,sub}] — takik digambar untuk 0<at<100 */
function ftGaugeHtml(pct,marks,label){
  const v=Math.max(0,Math.min(100,pct||0));
  const ticks=marks.filter(m=>m.at>0&&m.at<100).map(m=>`<u style="left:${m.at}%"></u>`).join('');
  const labels=marks.map((m,i)=>{
    const pos=m.at<=0?'l':m.at>=100?'r':'c';
    return `<span class="${pos}${m.at>0&&v>=m.at?' hit':''}" style="left:${m.at}%;--i:${i}"><b>${m.top}</b>${m.sub?`<i>${m.sub}</i>`:''}</span>`;
  }).join('');
  return `<div class="ft-gauge" role="img" aria-label="${ipEsc(label||'')}"><div class="ft-bar"><div class="ft-track"><i class="ft-fill" style="width:${v}%"></i><b></b></div>${ticks}</div><div class="ft-axis">${labels}</div></div>`;
}

function renderFinalTestHub(start,end){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en, hl=s=>`<b>${s}</b>`;
  const size=end-start;
  if(size!==25&&size!==50){
    alert(isJP?'ファイナルテストは25語または50語のグループのみ対応しています。':'Final Test is only available for 25 or 50-word groups.');
    renderCurrentStepKotoba();
    return;
  }
  const hadRoot=!!document.querySelector('.ft-root');
  const NEED=50, PASS=60, nQ=size*3;
  const bp=getBlockProgress(start,end), mastery=Math.round(bp.pct||0), eligible=bp.pct>=NEED;
  const mid=start+25;

  /* ── rekor: 25 kata = satu kunci; 50 kata = gabungan A+B atau percobaan langsung ── */
  let best=null,tier=0,cleared=false,attempts=0,pA=null,pB=null,combined=null;
  if(size===25){
    const p=ftGetProgress(ftKey(start,end));
    if(p){ best=p.bestPct; tier=p.bestTier||0; cleared=!!p.cleared; attempts=p.attempts||0; }
  } else {
    pA=ftGetProgress(ftKey(start,mid)); pB=ftGetProgress(ftKey(mid,end));
    const p50=ftGetProgress(ftKey(start,end));
    combined=ftGet50CombinedStatus(start,end);
    tier=combined.tier; cleared=combined.cleared;
    best=combined.cleared?combined.pct:(p50?p50.bestPct:null);
    attempts=(pA?pA.attempts||0:0)+(pB?pB.attempts||0:0)+(p50?p50.attempts||0:0);
  }
  const hasRec=best!=null;

  /* ── satu kalimat status ── */
  let insight;
  if(!eligible) insight=L(`Grub mastery is ${hl(mastery+'%')} — reach ${hl(NEED+'%')} to unlock${size===50?' the all-50 test':' this test'}.`,`習熟度は${hl(mastery+'%')} — ${hl(NEED+'%')}で${size===50?'50語まとめ受験が':'このテストが'}解放されます。`);
  else if(!cleared) insight=L(`Score ${hl(PASS+'%+')} to pass. First clear pays up to ${hl('×3')} reward.`,`${hl(PASS+'%以上')}で合格。初回クリアは最大${hl('×3')}報酬。`);
  else insight=L(`${hl('✓ CLEARED')} — replays pay only ${hl('×0.45')}. Beat your best to raise the tier.`,`${hl('✓ クリア済')} — 再挑戦は${hl('×0.45')}報酬。ベスト更新でTierアップ。`);

  /* ── 01 BEST RESULT: gauge tier ── */
  let n=0; const num=()=>String(++n).padStart(2,'0');
  const tierSeg=`<span class="ft-seg">${[1,2,3].map(i=>`<i class="${i<=tier?'on':''}" style="--i:${i}"></i>`).join('')}</span>`;
  const halves=size===50?((pA&&pA.cleared?1:0)+(pB&&pB.cleared?1:0)):0;
  const statusChip=(!hasRec&&halves>0)?`<span class="mm-chip amber">${halves}/2 ${L('HALVES','半分')}</span>`
    :!hasRec?`<span class="mm-chip">${L('NO ATTEMPT','未挑戦')}</span>`
    :cleared?`<span class="mm-chip green">✓ ${L('CLEARED','クリア')}</span>`:`<span class="mm-chip amber">${L('NOT CLEARED','未クリア')}</span>`;
  const bestHtml=`<div class="mm-cell"><div class="ft-card">
      <div class="ft-top">
        <div class="ft-big"><b${hasRec?` data-n="${best}" data-suf="%"`:' class="nil"'}>${hasRec?best+'%':'—'}</b><span>${L('BEST','ベスト')}</span></div>
        <div class="ft-tier">${tierSeg}<em>TIER ${tier}/3</em></div>
        ${statusChip}
      </div>
      ${ftGaugeHtml(hasRec?best:0,[{at:0,top:'0'},{at:60,top:'60',sub:'★'},{at:85,top:'85',sub:'★★'},{at:100,top:'100',sub:'★★★'}],L('Best result','ベスト記録'))}
    </div></div>`;
  const secBest=ipSec(num(),L('BEST RESULT','ベスト記録'),attempts?`${attempts} ${attempts===1?L('ATTEMPT','回'):L('ATTEMPTS','回')}`:'');

  /* ── 02 ACCESS: hanya tampil bila terkunci (menjelaskan jaraknya ke 50%) ── */
  let accessHtml='',secAccess='';
  if(!eligible){
    secAccess=ipSec(num(),L('ACCESS','解放条件'),L('LOCKED','ロック中'));
    accessHtml=`<div class="mm-cell"><div class="ft-card locked" id="ft-access">
      <div class="ft-top">
        <div class="ft-big"><b data-n="${mastery}" data-suf="%">${mastery}%</b><span>${L('GRUB MASTERY','習熟度')}</span></div>
        <span class="mm-chip amber">${NEED-mastery}% ${L('TO GO','不足')}</span>
      </div>
      ${ftGaugeHtml(mastery,[{at:0,top:'0'},{at:NEED,top:String(NEED),sub:L('MIN','必要')},{at:100,top:'100'}],L('Grub mastery','習熟度'))}
    </div></div>`;
  }

  /* ── aksi utama ── */
  const goBtn=(label,s,e,part,ok,qCount)=>ok
    ?`<button class="mm-btn dark ft-act" data-action="startFinalTest:${s}:${e}:${part}" data-ft-start="1">${ipIcon('play')}<span>${label}</span><em>${qCount} ${L('Q','問')}</em></button>`
    :`<button class="mm-btn ghost ft-act" data-ft-locked="access" aria-disabled="true">${ipIcon('lock')}<span>${L('LOCKED','ロック中')}</span><em>${mastery} / ${NEED}%</em></button>`;
  const mainBtn=goBtn(size===25?L('START FINAL TEST','テスト開始'):L('ALL 50 AT ONCE','50語まとめて'),start,end,'direct',eligible,nQ);

  const secGo=ipSec(num(),size===50?L('ALL AT ONCE','まとめて受験'):L('START','開始'),'');

  /* ── 50 kata: dua tile A / B ── */
  let splitHtml='';
  if(size===50){
    const half=(idx,s,e,p,tag)=>{
      const b=getBlockProgress(s,e), m=Math.round(b.pct||0), ok=b.pct>=NEED;
      const t=p?(p.bestTier||0):0;
      const chips=p&&p.cleared?`<span class="mm-chip green">✓ ${p.bestPct}%</span>`:!ok?`<span class="mm-chip amber">${L('NEED','必要')} ${NEED}%</span>`:`<span class="mm-chip">${L('NOT TAKEN','未挑戦')}</span>`;
      return ipTile({idx,label:L('GRUB ','グループ')+idx,sub:`${s+1}–${e} · ${m}%`,wide:true,wm:'list',lv:t>0?ftTierSymbol(t):null,chips,track:m,locked:!ok,
        attr:ok?`data-action="startFinalTest:${s}:${e}:${tag}" data-ft-start="1"`:`data-ft-locked="tile" aria-disabled="true"`,
        aria:`${L('Start grub','開始 グループ')} ${idx} ${s+1}-${e}`});
    };
    splitHtml=ipSec(num(),L('OR SPLIT BY 25','または25語ずつ'),`${halves}/2 ${L('CLEARED','クリア')}`)
      +`<div class="mm-list two">${half('A',start,mid,pA,'A')}${half('B',mid,end,pB,'B')}</div>`
      +(combined.halvesOnlyOneDone?`<div class="st-ins">${L(`${hl('HALF COMPLETE')} — clear the other half to earn the full 50-word title.`,`${hl('半分完了')} — もう一方も合格すると50語タイトルを獲得。`)}</div>`:'');
  }

  app.innerHTML=`<div class="mm-root st-root ft-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:fmtNum(nQ),l:L('QUESTIONS','問題数')},{v:PASS+'%',l:L('TO PASS','合格')},{v:mastery+'%',l:L('MASTERY','習熟度')}],crumbL:'ANKI ATTACK / FINAL TEST',crumbR:'INDEX',title:L('FINAL TEST','ファイナル'),em:`${L('ZONE','テスト')} ${start+1}–${end}`,glyph:isJP?'試':'F',backId:'btn-back-ft',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    <div class="st-body">
      <div class="st-ins">${insight}</div>
      ${secBest}${bestHtml}
      ${secAccess}${accessHtml}
      ${secGo}${mainBtn}
      ${splitHtml}
    </div>
    ${ipFooter('FINAL TEST // '+(eligible?(cleared?'CLEARED':'READY'):'LOCKED'))}
  </div></div>`;

  ipEnter();
  if(!hadRoot&&typeof _stCountUp==='function') _stCountUp();
  _ftWireHub(start,end);
}

/* Pasang event hub: tombol mulai (animasi peluncuran) & item terkunci (getar + tunjukkan alasannya) */
function _ftWireHub(start,end){
  const reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches);
  const sfx=k=>{ try{ if(typeof _SFX!=='undefined'&&_SFX[k]) _SFX[k](); }catch(_e){} };

  document.getElementById('btn-back-ft').addEventListener('click',function(){ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',function(){ cycleAppLang(); renderFinalTestHub(start,end); });

  /* mulai: cyan menyapu tombol, sisanya meredup, lalu ujian dimulai (data-action tetap ada sebagai cadangan) */
  document.querySelectorAll('[data-ft-start]').forEach(btn=>{
    btn.addEventListener('click',function(ev){
      ev.stopPropagation();
      if(window._ftLaunching||(typeof _navCooldown!=='undefined'&&_navCooldown)) return;
      window._ftLaunching=true; sfx('click');
      if(typeof _setNavCooldown==='function') _setNavCooldown();
      const a=btn.getAttribute('data-action').split(':');
      const go=()=>{ window._ftLaunching=false; startFinalTest(parseInt(a[1]),parseInt(a[2]),a[3]); };
      if(reduce){ go(); return; }
      const root=document.querySelector('.ft-root'); if(root) root.classList.add('ft-go');
      (btn.closest('.mm-cell')||btn).classList.add('ft-fire');
      const p=document.createElement('i'); p.className='ft-pulse'; btn.appendChild(p);
      setTimeout(go,460);
    });
  });

  /* terkunci: getar; bila ada kartu ACCESS, kartu itu berkedip merah & digulir ke layar */
  document.querySelectorAll('[data-ft-locked]').forEach(btn=>{
    btn.addEventListener('click',function(ev){
      ev.stopPropagation();
      sfx('wrong');
      const tgt=(btn.closest('.mm-cell')||btn);
      tgt.classList.remove('ft-shake'); void tgt.offsetWidth; tgt.classList.add('ft-shake');
      setTimeout(()=>tgt.classList.remove('ft-shake'),520);
      if(btn.getAttribute('data-ft-locked')==='access'){
        const card=document.getElementById('ft-access');
        if(card){
          card.classList.remove('ft-flash'); void card.offsetWidth; card.classList.add('ft-flash');
          const r=card.getBoundingClientRect();
          if(!reduce&&(r.top<0||r.bottom>window.innerHeight)) card.scrollIntoView({block:'center',behavior:'smooth'});
          setTimeout(()=>card.classList.remove('ft-flash'),950);
        }
      }
    });
  });
}

/* ── Launch a Final Test session ── */
function startFinalTest(start,end,splitPart){
  let pool=words.slice(start,end);
  if(!pool.length){alert('No words in this grub.');renderFinalTestHub(start,end);return;}
  let key=ftKey(start,end);
  let preAccuracy={};
  let prof=profiles[currentProfile];
  pool.forEach(w=>{
    let pw=prof&&prof.words.find(x=>x.kanji===w.kanji);
    preAccuracy[w.kanji]=ftAccuracyOf(pw||{});
  });
  ftState={
    key, rangeStart:start, rangeEnd:end, splitPart:(splitPart==='direct'?null:splitPart),
    pool, queue:ftBuildSessions(pool), idx:0, locked:false,
    score:0, maxScore:pool.length*4.5,
    encounterCount:{}, wordLog:{}, preAccuracy
  };
  sessionStartTs=Date.now();
  window._gameActive=true;
  ftRenderQuestion();
}

function ftExitTest(){
  if(document.getElementById('ft-exit-overlay')) return;
  let isJP=appLang==='jp';
  let overlay=document.createElement('div');
  overlay.id='ft-exit-overlay';
  overlay.className='mm-root gm-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`
    <div class="gm-dlg">
      <div class="gm-dlg-k">FINAL TEST</div>
      <div class="gm-dlg-t">${isJP?'ファイナルテストを中断しますか？':'Abandon Final Test?'}</div>
      <div class="gm-dlg-w">
        <span>✗ ${isJP?'進行状況は失われます':'Progress will be lost'}</span>
        <span>✗ ${isJP?'報酬は獲得されません':'No rewards will be earned'}</span>
      </div>
      <div class="gm-dlg-b">
        <button id="ft-exit-cancel" class="mm-btn dark">${isJP?'続ける':'CONTINUE'}</button>
        <button id="ft-exit-confirm" class="mm-btn ghost gm-abort">${isJP?'中断する':'ABANDON'}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  document.getElementById('ft-exit-cancel').addEventListener('click',()=>{
    overlay.remove();
  });
  document.getElementById('ft-exit-confirm').addEventListener('click',()=>{
    overlay.remove();
    window._gameActive=false;
    let rs=ftState?ftState.rangeStart:0, re=ftState?ftState.rangeEnd:0;
    ftState=null;
    renderFinalTestHub(rs,re);
  });
}

function _ftWrap(inner,cls){
  if(typeof _gmWrap==='function') return _gmWrap(inner,cls);
  let isJP=appLang==='jp';
  let again=!!(typeof app!=='undefined'&&app&&app.querySelector&&app.querySelector('.gm-root'));
  return `<div class="mm-root gm-root${isJP?' mm-jp':''}${again?' ip-done':''}${cls?' '+cls:''}"><div class="mm-wrap">${inner}</div></div>`;
}

function _ftEnter(){
  if(typeof _gmEnter==='function'){ _gmEnter(); return; }
  if(typeof ipEnter==='function') ipEnter();
}

function ftRenderQuestion(){
  let isJP=appLang==='jp';
  let session=ftState.queue[ftState.idx];
  let word=ftState.pool.find(w=>w.kanji===session.kanji)||session;
  let ac=ftAnswerTextFor(word,session.mode);
  let q=ac.q, c=ac.c;
  let options=shuffle([c,...ftGetOptions(c,session.mode,ftState.pool)]);
  let cur=ftState.idx+1, tot=ftState.queue.length;
  let scorePct=Math.max(0,Math.round((ftState.score/ftState.maxScore)*1000)/10);
  let curTier=ftTierFromPct(scorePct);

  const FT_MODE_LABELS={
    "kanji-hira": isJP ? "漢字 → ひらがな" : "KANJI → HIRAGANA",
    "kanji-arti": isJP ? "漢字 → 意味" : "KANJI → MEANING",
    "hira-kanji": isJP ? "ひらがな → 漢字" : "HIRAGANA → KANJI",
    "arti-kanji": isJP ? "意味 → 漢字" : "MEANING → KANJI",
  };
  let modeLabel=FT_MODE_LABELS[session.mode]||(isJP ? "問題" : "QUESTION");
  let partLabel=ftState.splitPart ? `PART ${ftState.splitPart} (${ftState.rangeStart+1}–${ftState.rangeEnd})` : `${ftState.rangeStart+1}–${ftState.rangeEnd}`;

  let hudHtml=`<div class="mm-crumb"><span>ANKI ATTACK / FINAL TEST</span><span>${partLabel}</span></div>
    <div class="gm-hud mm-toolbar">
      <div class="mm-seg"><button class="back" data-action="ftExitTest">◄ ${isJP?'中断':'EXIT'}</button></div>
      <div class="gm-cnt"><b>${String(cur).padStart(2,'0')}</b><span>/ ${tot}</span></div>
      <div class="gm-lvl"><b style="color:var(--mm-cyan);">${scorePct}%</b><span>${isJP?'スコア':'SCORE'} (≥60%)</span></div>
    </div>
    <span class="mm-mini gm-prog"><i style="width:${Math.round(((cur-1)/tot)*100)}%"></i><b></b></span>`;

  let tierChipHtml=curTier>=3
    ?`<span class="mm-chip" style="color:#ffd700;font-weight:700;">★★★ T3</span>`
    :curTier>=2
    ?`<span class="mm-chip" style="color:#e8a838;font-weight:700;">★★☆ T2</span>`
    :curTier>=1
    ?`<span class="mm-chip green" style="font-weight:700;">★☆☆ T1</span>`
    :`<span class="mm-chip amber">${scorePct}% / 60%</span>`;

  let cardHtml=`<div class="mm-cell gm-cellq"><div class="gm-card">
    <div class="gm-st-top">
      <span class="gm-k">01 / ${modeLabel}</span>
      <span class="gm-st-chips">
        <span class="mm-chip">${isJP?'ラウンド':'ROUND'} ${session.slot}/3</span>
        ${tierChipHtml}
        <button type="button" class="gm-copy" data-copy-q aria-label="${isJP?'問題文をコピー':'Copy question text'}">${isJP?'コピー':'COPY'}</button>
      </span>
    </div>
    <div class="gm-q">${ipEsc(q)}</div>
    <span class="mm-wm">${ipIcon('star')}</span>
  </div></div>`;

  let two=(typeof _gmTwoCols==='function')?_gmTwoCols(options.length):(options.length>=2&&options.length%2===0);
  let btns=options.map((opt,i)=>`<div class="mm-cell" style="--i:${i}">
    <button class="choiceBtn ftChoiceBtn gm-opt" data-idx="${i}" data-k="${String.fromCharCode(65+i)}" style="font-size:${typeof choiceFontSize==='function'?choiceFontSize(opt.length, two):'18px'};">${ipEsc(opt)}</button>
  </div>`).join('');
  let choicesHtml=`<div id="choice-options-wrap" class="gm-opts${two?' two':''}">${btns}</div>`;

  let inner=`${hudHtml}
    <div class="gm-board">
      ${cardHtml}
      <div class="gm-ans">${choicesHtml}</div>
    </div>
    ${ipFooter(isJP?'ファイナルテスト進行中':'FINAL TEST // IN PROGRESS')}`;
  app.innerHTML=_ftWrap(inner,'gm-live ft-game');
  _ftEnter();

  document.querySelectorAll(".ftChoiceBtn").forEach(btn=>{
    const pick=()=>{
      if(ftState.locked) return;
      let idx=parseInt(btn.getAttribute("data-idx"));
      ftAnswer(options[idx],c,options);
    };
    let _pd=false;
    btn.addEventListener("pointerdown",e=>{
      if(e.button>0||btn.disabled) return;
      _pd=true; pick();
    },{passive:true});
    btn.addEventListener("click",()=>{
      if(_pd){ _pd=false; return; }
      pick();
    });
  });

  let keyHandler=(e)=>{
    if(!ftState||ftState.locked) return;
    let k=e.key;
    let idx=-1;
    if(k>='1'&&k<=String(options.length)) idx=parseInt(k)-1;
    else if(k>='a'&&k<='d') idx=k.charCodeAt(0)-97;
    else if(k>='A'&&k<='D') idx=k.charCodeAt(0)-65;
    if(idx>=0&&idx<options.length){
      window.removeEventListener('keydown',keyHandler);
      ftAnswer(options[idx],c,options);
    }
  };
  window.addEventListener('keydown',keyHandler,{once:true});
}

function ftAnswer(sel,correct,options){
  if(ftState.locked) return;
  ftState.locked=true;
  let session=ftState.queue[ftState.idx];
  let isCorrect=(sel===correct);

  try {
    if(typeof _SFX !== 'undefined'){
      if(isCorrect && _SFX.correct) _SFX.correct();
      else if(!isCorrect && _SFX.wrong) _SFX.wrong();
    }
    if(typeof kotobaHaptic==='function') kotobaHaptic(isCorrect);
  } catch(_e){}

  ftState.encounterCount[session.kanji]=(ftState.encounterCount[session.kanji]||0)+1;
  let n=Math.min(3,ftState.encounterCount[session.kanji]);
  let pts=isCorrect?FT_CORRECT_PTS[n]:FT_WRONG_PTS[n];
  ftState.score+=pts;

  if(!ftState.wordLog[session.kanji]) ftState.wordLog[session.kanji]={kanji:session.kanji,hira:session.hira,arti:session.arti,correct:0,wrong:0};
  if(isCorrect) ftState.wordLog[session.kanji].correct++; else ftState.wordLog[session.kanji].wrong++;

  ftUpdateRealWordStats(session.kanji,isCorrect);

  let useFx=isCorrect && (typeof _answerFxReplacesHighlight==='function' ? _answerFxReplacesHighlight() : false);
  document.querySelectorAll(".ftChoiceBtn").forEach(b=>{
    b.disabled=true;
    let idx=parseInt(b.getAttribute("data-idx"));
    let val=options[idx];
    if(val===correct){
      if(useFx){
        b.classList.add("hit");
        window._fxAnchorEl=b;
      } else {
        b.classList.add("correct");
      }
    } else if(val===sel){
      b.classList.add("wrong");
    }
  });

  if(isCorrect && typeof showSlashEffect==='function'){
    showSlashEffect();
  }

  let delayMs=typeof answerDelay==='number'?answerDelay:520;
  setTimeout(()=>{
    ftState.idx++;
    ftState.locked=false;
    if(ftState.idx>=ftState.queue.length) ftFinish();
    else ftRenderQuestion();
  },delayMs);
}

function ftCalculateReward(pct,passed,firstClear){
  if(!passed) return {xp:0,coins:0,firstClear:false,mult:0};
  let baseXpPerWord=8, baseCoinPerWord=6;
  let xpMult=getXpUpgradeMult(), coinMult=getCoinUpgradeMult();
  if(hasWeapon("keyboard")) xpMult+=0.02*wpnMult("keyboard");
  if(hasWeapon("cutter")) xpMult+=0.015*wpnMult("cutter");
  if(shopData.crownLevel>0){ xpMult+=shopData.crownLevel*0.02; coinMult+=shopData.crownLevel*0.02; }
  if(typeof hasEmblem==='function'&&hasEmblem("workaholic")) coinMult+=0.5;
  coinMult=softCapCoinMultTotal(coinMult); // point E — same soft cap as normal play, see note near softCapCoinMultTotal()

  let totalXp=0,totalCoins=0;
  ftState.pool.forEach(w=>{
    let acc=ftState.preAccuracy[w.kanji];
    let red=ftRewardReductionFor(acc);
    totalXp+=baseXpPerWord*xpMult*(1-red);
    totalCoins+=baseCoinPerWord*coinMult*(1-red);
  });
  // ── BALANCE PASS (point B): a retest after firstClear used to still pay
  //    out 100% of base reward (clearMult=1) with no cap on repeats — that's
  //    unlimited-farming territory once a grub is cleared. Retests now only
  //    pay REPLAY_REWARD_MULT (45%) of base, so firstClear (up to ×3) stays
  //    the big, intentional payout, while replay grinding is a clearly worse
  //    deal than just playing normal grub modes for coins/XP. ──
  let REPLAY_REWARD_MULT=0.45;
  let clearMult=firstClear?Math.min(3,(pct/100)*3):REPLAY_REWARD_MULT;
  totalXp=Math.round(totalXp*clearMult);
  totalCoins=Math.round(totalCoins*clearMult);
  return {xp:totalXp,coins:totalCoins,firstClear,mult:clearMult};
}

function ftFinish(){
  window._gameActive=false;
  let pctRaw=(ftState.score/ftState.maxScore)*100;
  let pct=Math.max(0,Math.round(pctRaw*10)/10);
  let tier=ftTierFromPct(pct);
  let passed=pct>=60;
  let firstClear=ftSetProgress(ftState.key,pct,tier,passed);
  let reward=ftCalculateReward(pct,passed,firstClear);
  let prof=profiles[currentProfile];
  if(reward.xp>0){ prof.xp=(prof.xp||0)+reward.xp; globalStats.xp+=reward.xp; }
  if(reward.coins>0){ shopData.coins=(shopData.coins||0)+reward.coins; }

  try {
    if(typeof _SFX !== 'undefined'){
      if(passed && _SFX.levelUp) _SFX.levelUp();
      else if(!passed && _SFX.wrong) _SFX.wrong();
    }
  } catch(_e){}

  let focusWords=Object.values(ftState.wordLog)
    .map(w=>({...w,acc:(w.correct+w.wrong)>0?Math.round((w.correct/(w.correct+w.wrong))*100):0}))
    .sort((a,b)=>a.acc-b.acc)
    .slice(0,10);

  ftPushHistory({
    ts:Date.now(), key:ftState.key, rangeStart:ftState.rangeStart, rangeEnd:ftState.rangeEnd,
    splitPart:ftState.splitPart, pct, tier, passed, firstClear,
    reward:{xp:reward.xp,coins:reward.coins}, focusWords
  });
  logDailyFinalTest(reward.xp||0, reward.coins||0);
  saveAllNow();

  let rs=ftState.rangeStart, re=ftState.rangeEnd;
  ftRenderResult(pct,tier,passed,reward,rs,re,focusWords);
}

function ftRenderResult(pct,tier,passed,reward,rs,re,focusWords){
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  reward = reward || { xp: 0, coins: 0, firstClear: false, mult: 1 };
  focusWords = focusWords || (ftState && ftState.wordLog ? Object.values(ftState.wordLog).map(w=>({...w,acc:(w.correct+w.wrong)>0?Math.round((w.correct/(w.correct+w.wrong))*100):0})).sort((a,b)=>a.acc-b.acc).slice(0,10) : []);

  const gradeSymbol = passed ? (tier >= 3 ? '★★★' : tier >= 2 ? '★★☆' : '★☆☆') : '—';
  const gradeCls = passed ? (tier >= 3 ? 'g-S' : tier >= 2 ? 'g-A' : 'g-B') : 'g-D';
  const statusChip = passed
    ? `<span class="mm-chip green">✓ ${L('PASSED','合格')}</span>`
    : `<span class="mm-chip red">✗ ${L('NOT PASSED','不合格')}</span>`;

  const gaugeMarks = [
    { at: 0, top: '0' },
    { at: 60, top: '60', sub: '★' },
    { at: 85, top: '85', sub: '★★' },
    { at: 100, top: '100', sub: '★★★' }
  ];
  const gaugeHtml = ftGaugeHtml(pct, gaugeMarks, L('Final Test Score','ファイナルスコア'));

  const cardHtml = `<div class="mm-cell"><div class="sm-card ${gradeCls}">
    <div class="sm-top">
      <div class="sm-grade"><b>${gradeSymbol}</b><span>${passed ? L('PASSED · TIER '+tier,'合格 · Tier '+tier) : L('NOT PASSED','不合格')}</span></div>
      <div class="sm-acc"><b data-n="${pct}" data-suf="%">${pct}%</b><span>${L('SCORE','スコア')}</span></div>
      ${statusChip}
    </div>
    ${gaugeHtml}
  </div></div>`;

  const statsHtml = ipStats([
    { l: L('STATUS','判定'), v: passed ? L('PASS','合格') : L('FAIL','不合格'), color: passed ? '#1f7a45' : 'var(--mm-red)' },
    { l: L('MIN PASS','合格ライン'), v: '60%' },
    { l: L('TIER','ランク'), v: tier > 0 ? `TIER ${tier}/3` : L('NONE','なし'), color: ftTierColor(tier) }
  ]);

  let notes = [];
  if (reward.xp > 0 || reward.coins > 0) {
    notes.push(`<div class="mm-panel sm-note ok">
      <div class="sm-nt">
        <b>${L('REWARD GRANTED','獲得報酬')}</b>
        <em>+${fmtNum(reward.xp)} XP · +${fmtNum(reward.coins)} ${L('COINS','コイン')}</em>
      </div>
      ${reward.firstClear
        ? `<span><span class="sm-wn">${L('FIRST CLEAR BONUS','初回クリアボーナス')}:</span> <span class="sm-ex">×${reward.mult.toFixed(2)}</span></span>`
        : `<span>${L('Retest reward rate','再挑戦報酬率')}: 45%</span>`}
    </div>`);
  } else {
    notes.push(`<div class="mm-panel sm-note bad">
      <div class="sm-nt">
        <b>${L('NO REWARD','報酬なし')}</b>
        <em>0 XP · 0 ${L('COINS','コイン')}</em>
      </div>
      <span>${L('Score 60% or higher to pass this exam and earn rewards.','60%以上のスコアで合格し、報酬を獲得できます。')}</span>
    </div>`);
  }

  let weakHtml = '';
  let weakList = (focusWords || []).filter(w => w.wrong > 0 || w.acc < 100);
  if (weakList.length) {
    let rows = weakList.map(w => `<div class="sm-wr">
      <span class="sm-wk">${ipEsc(w.kanji)}</span>
      <div>
        <span class="sm-wd">${ipEsc(w.hira || '')}${w.arti ? ' — ' + ipEsc(w.arti) : ''}</span>
        <span class="${w.acc < 50 ? 'sm-wb' : 'sm-wd'}">${L('Accuracy','正解率')}: <b>${w.acc}%</b> (${w.correct}/${w.correct + w.wrong})</span>
      </div>
    </div>`).join('');
    weakHtml = ipSec('03', L('WORDS NEEDING FOCUS','要復習単語'), `${weakList.length} ${L('WORDS','語')}`)
      + `<div class="mm-panel sm-secret">${rows}</div>`;
  }

  const actionHtml = `<div class="mm-acts sm-acts">
    <button class="mm-btn dark" id="btn-ft-res-hub">
      ${ipIcon('play')}<span>${isJP ? 'ファイナルテストへ戻る' : 'BACK TO FINAL TEST HUB'}</span>
    </button>
  </div>`;

  app.innerHTML = `<div class="mm-root sm-root ft-res${isJP ? ' mm-jp' : ''}"><div class="mm-wrap">
    ${ipHeader({
      sum: [
        { v: `${pct}%`, l: L('SCORE','スコア') },
        { v: `TIER ${tier}/3`, l: L('TIER','ランク') },
        { v: passed ? L('PASS','合格') : L('FAIL','不合格'), l: L('STATUS','判定') }
      ],
      crumbL: 'ANKI ATTACK / FINAL TEST RESULT',
      crumbR: 'INDEX',
      title: L('FINAL TEST','ファイナル'),
      em: L('RESULT','結果'),
      glyph: passed ? '★' : '✗',
      backId: 'btn-back-ft-res',
      right: `<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
    })}
    ${ipSec('01', L('EXAM RESULT','テスト結果'), passed ? L('PASSED','合格') : L('FAILED','不合格'))}
    ${cardHtml}
    ${statsHtml}
    ${ipSec('02', L('EVENTS','イベント'), passed ? '1' : '0')}
    ${notes.join('')}
    ${weakHtml}
    ${actionHtml}
    ${ipFooter('FINAL TEST // ' + (passed ? 'CLEARED' : 'FAILED'))}
  </div></div>`;

  ipEnter();
  if (typeof _stCountUp === 'function') _stCountUp();
  const goBackToHub = () => {
    ftState = null;
    renderFinalTestHub(rs, re);
  };
  let btnBack = document.getElementById('btn-back-ft-res');
  if (btnBack) btnBack.addEventListener('click', goBackToHub);
  let btnHub = document.getElementById('btn-ft-res-hub');
  if (btnHub) btnHub.addEventListener('click', goBackToHub);
  let btnLang = document.getElementById('btn-lang-toggle');
  if (btnLang) {
    btnLang.addEventListener('click', () => {
      cycleAppLang();
      ftRenderResult(pct, tier, passed, reward, rs, re, focusWords);
    });
  }
}

/* ── Word List: tab FINAL — riwayat Final Test untuk blok ini (gaya .mm- / .bf-, lihat KOTOBA-UI-GUIDE.md §17) ──
   Dipanggil _bfBodyHtml() (screens/step-select.js). Riwayat = satu kartu baris (tepi kiri = tier), ketuk → ftViewHistory (layar detail lama).
   Tile FINAL TEST (id bf-open-final) dihubungkan ke morph oleh _bfWire(). custom=true → blok custom tidak punya Final Test. */
function buildFinalTab(start,end,custom){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  const size=end-start;
  if(custom||(size!==25&&size!==50)){
    return ipSec('01',L('FINAL TEST','ファイナルテスト'),L('UNAVAILABLE','対象外'))
      +`<div class="mm-list">${ipTile({label:L('NOT AVAILABLE','利用不可'),locked:true,wide:true,wm:'star',
        sub:custom?L('CUSTOM BLOCKS HAVE NO FINAL TEST','カスタムブロックは対象外'):L('25 OR 50 KOTOBA GROUPS ONLY','25語または50語のグループのみ')})}</div>`;
  }
  const store=ftEnsureStore();
  const hist=(store?store.history:[]).filter(h=>h.rangeStart>=start&&h.rangeEnd<=end);
  const bars=t=>`<span class="bf-tr" aria-hidden="true">${[1,2,3].map(i=>`<i class="${i<=t?'on':''}"></i>`).join('')}</span>`;
  const rows=hist.map(h=>{
    const real=store.history.indexOf(h), d=new Date(h.ts), t=h.tier||0;
    const label=h.splitPart?`${h.rangeStart+1}–${h.rangeEnd} (${h.splitPart})`:`${h.rangeStart+1}–${h.rangeEnd}`;
    return `<button class="bf-fh t${t}" data-action="ftViewHistory:${real}" aria-label="${ipEsc(label)} ${h.pct}%">
      <span class="bf-fr">${ipEsc(label)}</span><span class="bf-fp">${h.pct}%</span>
      <span class="bf-fd">${bars(t)}${ipEsc(d.toLocaleDateString())} ${ipEsc(d.toLocaleTimeString())}</span>
      <span class="mm-chip ${h.passed?'green':'red'}">${h.passed?'✓ '+L('PASSED','合格'):'✗ '+L('FAILED','不合格')}</span></button>`;
  }).join('');
  const list=hist.length?`<div class="mm-cell"><div class="bf-fl">${rows}</div></div>`
    :`<div class="mm-list">${ipTile({label:L('NO ATTEMPTS','記録なし'),locked:true,wide:true,wm:'star',sub:L('NO FINAL TEST RECORDED FOR THIS BLOCK','このブロックの記録はまだありません')})}</div>`;
  return ipSec('01',L('HISTORY','履歴'),hist.length?`${hist.length} · ${L('LAST 10','直近10件')}`:L('LAST 10','直近10件'))
    +list
    +ipSec('02',L('START','開始'))
    +`<div class="mm-list">${ipTile({id:'bf-open-final',idx:'A',label:L('FINAL TEST','ファイナルテスト'),sub:L('OPEN FINAL TEST HUB','ファイナルテストを開く'),dark:true,wide:true,wm:'star',
        attr:`data-action="renderFinalTestHub:${start}:${end}"`})}</div>`;
}

function ftViewHistory(idx){
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let store=ftEnsureStore();
  let h=store&&store.history[parseInt(idx)];
  if(!h){ renderCurrentStepKotoba(); return; }
  let d=new Date(h.ts);
  let rangeLabel=h.splitPart?`${h.rangeStart+1}–${h.rangeEnd} (${h.splitPart})`:`${h.rangeStart+1}–${h.rangeEnd}`;

  let rows=(h.focusWords||[]).map(w=>`<div class="sm-wr">
    <span class="sm-wk">${ipEsc(w.kanji)}</span>
    <div>
      <span class="sm-wd">${ipEsc(w.hira||'')}${w.arti?' — '+ipEsc(w.arti):''}</span>
      <span class="${w.acc<50?'sm-wb':'sm-wd'}">${L('Accuracy','正解率')}: <b>${w.acc}%</b> (${w.correct}/${w.correct+w.wrong})</span>
    </div>
  </div>`).join('');

  let listHtml=rows.length
    ?`<div class="mm-panel sm-secret">${rows}</div>`
    :`<div class="mm-panel sm-perfect">${L('No weak words recorded for this attempt.','記録された要復習単語はありません。')}</div>`;

  app.innerHTML=`<div class="mm-root st-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({
      sum:[{v:`${h.pct}%`,l:L('SCORE','スコア')},{v:`TIER ${h.tier||0}/3`,l:L('TIER','ランク')},{v:h.passed?L('PASS','合格'):L('FAIL','不合格'),l:L('STATUS','判定')}],
      crumbL:'ANKI ATTACK / FINAL TEST HISTORY',
      crumbR:'INDEX',
      title:L('HISTORY','履歴'),
      em:rangeLabel,
      glyph:'試',
      backId:'btn-back-ft-hist',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
    })}
    ${ipSec('01',L('ATTEMPT DETAILS','挑戦詳細'),`${d.toLocaleDateString()} ${d.toLocaleTimeString()}`)}
    <div class="mm-cell"><div class="ft-card">
      <div class="ft-top">
        <div class="ft-big"><b data-n="${h.pct}" data-suf="%">${h.pct}%</b><span>${L('SCORE','スコア')}</span></div>
        <div class="ft-tier">${ftTierSymbol(h.tier||0)}<em>TIER ${h.tier||0}/3</em></div>
        <span class="mm-chip ${h.passed?'green':'red'}">${h.passed?'✓ '+L('PASSED','合格'):'✗ '+L('FAILED','不合格')}</span>
      </div>
      ${ftGaugeHtml(h.pct,[{at:0,top:'0'},{at:60,top:'60',sub:'★'},{at:85,top:'85',sub:'★★'},{at:100,top:'100',sub:'★★★'}],L('Score','スコア'))}
    </div></div>
    ${ipSec('02',L('WORDS NEEDING FOCUS','要復習単語'),`${(h.focusWords||[]).length} ${L('WORDS','語')}`)}
    ${listHtml}
    <div class="mm-acts sm-acts">
      <button class="mm-btn dark" data-action="renderFinalTestHub:${h.rangeStart}:${h.rangeEnd}">${ipIcon('play')}<span>${L('OPEN FINAL TEST HUB','ファイナルテストを開く')}</span></button>
    </div>
    ${ipFooter('FINAL TEST RECORD // '+rangeLabel)}
  </div></div>`;
  ipEnter();
  if(typeof _stCountUp==='function') _stCountUp();
  document.getElementById('btn-back-ft-hist').addEventListener('click',()=>renderCurrentStepKotoba());
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{
    cycleAppLang(); ftViewHistory(idx);
  });
}
