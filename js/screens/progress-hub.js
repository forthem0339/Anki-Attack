/* ══════════════════════════════════════════════════════════
   PROGRESS HUB — Daily Mission + Achievement
   Gaya "Industrial Instrument Panel" (.mm-root, ip-parts.js), pola sama dengan renderProfile:
   state halaman disimpan di variabel (bukan show/hide DOM) lalu render ulang.
     window._phTab       'missions' | 'ach'
     window._phAchFilter 'all' | 'done' | 'todo'
     window._phAchTier   'all' | '1' | '2' | '3'
   renderProgressHub / renderDailyMissions / renderAchievements memakai satu halaman yang sama
   (_phRender) — hanya tab awalnya yang berbeda. Render ulang internal tidak menambah back-stack.
   ══════════════════════════════════════════════════════════ */
function _phSet(tab){
  window._phTab=tab;
  if(!window._phAchFilter||window._phAchFilter==='all') window._phAchFilter='todo';
  if(!window._phAchTier) window._phAchTier='all';
  window._phAchMore=false;
}
function renderProgressHub(){ _phSet('missions'); _phRender(); }
function renderDailyMissions(){ _phSet('missions'); _phRender(); }
function renderAchievements(){ _phSet('ach'); _phRender(); }

function _phRender(){
  ensureDailyMissions();
  ensureDailyReviewMission();
  let isJP=appLang==='jp';
  let tab=window._phTab==='ach'?'ach':'missions';
  let flt=window._phAchFilter||'todo';
  let tierFlt=window._phAchTier||'all';
  let pad2=n=>String(n).padStart(2,'0');
  let lang=T[appLang]||T.en;

  /* ── data misi harian ── */
  let r=new Date();r.setHours(24,0,0,0);let ms=r-Date.now();
  let hL=Math.max(0,Math.floor(ms/3600000)),mL=Math.max(0,Math.floor((ms%3600000)/60000));
  let mDone=dailyMissions.done.length,mTotal=dailyMissions.missions.length;

  /* ── data achievement ── */
  let achs=getAchievements();
  let hm=getHardnessMult();
  let unlockedReset=achs.filter(a=>achievements[a.id]).length;
  let unlockedFixed=FIXED_ACHIEVEMENTS.filter(a=>achievements[a.id]).length;
  let allDone=unlockedReset===achs.length;
  let profile=currentProfile?profiles[currentProfile]:null;
  let achCtx=getAchContext(true), achG={...globalStats};
  let totalUnlocked=unlockedReset+unlockedFixed;
  let totalAchs=achs.length+FIXED_ACHIEVEMENTS.length;
  let achPct=totalAchs?Math.floor(totalUnlocked/totalAchs*100):0;
  let currentMult=1.0,nextReset=null;
  RESET_ACHIEVEMENTS.forEach(r2=>{if(resetCount>=r2.resets)currentMult=r2.mult;else if(!nextReset)nextReset=r2;});

  /* Baris ringkas (komponen .mm-arow): status kotak · nama + keterangan + bar tipis · info kanan.
     Dipakai untuk semua item "pendukung" supaya satu-satunya blok gelap besar = fokus halaman. */
  function arow(o){
    return `<div class="mm-cell"><div class="mm-arow${o.done?' done':''}"><span class="mm-ack" aria-hidden="true"></span>`
      +`<span class="mm-am"><b class="mm-an">${o.name}</b>${o.desc?`<i class="mm-ad">${o.desc}</i>`:''}`
      +(o.pct!=null?`<span class="mm-mini"><i style="width:${o.pct}%"></i><b></b></span>`:'')+`</span>`
      +`<span class="mm-ar">${o.r1?`<em>${o.r1}</em>`:''}<b>${o.r2||''}</b></span></div></div>`;
  }

  /* ══════════ TAB MISSIONS — fokus: misi hari ini → aksi Daily Review ══════════ */
  let missionsHtml='';
  if(tab==='missions'){
    let mult=getMissionRewardMult();
    let rows=dailyMissions.missions.map(m=>{
      let done=dailyMissions.done.includes(m.id);
      let prog=dailyProgress[m.type]||0;
      let pct=Math.min(100,Math.floor((prog/m.target)*100));
      let title=(lang.missionTitles&&lang.missionTitles[m.id])||m.title;
      let xp=Math.round(m.reward*mult), coins=Math.round(xp*0.2);
      return arow({name:ipEsc(title),done:done,pct:done?null:pct,desc:done?L3('COMPLETE','完了','SELESAI'):`${Math.min(prog,m.target)} / ${m.target}`,
        r1:`+${fmtNum(coins)} ${L3('COIN','コイン','KOIN')}`,r2:`+${fmtNum(xp)} XP`});
    }).join('');

    /* Daily Review — SATU tile gelap = aksi utama; ukuran lewat pills */
    let poolCount=getDailyReviewPool().length;
    let drDone=dailyReviewMission.done;
    let drLocked=poolCount<DAILY_REVIEW_MIN_POOL;
    let selSize=getDailyReviewSelectedSize(poolCount);
    let selCount=(!drDone&&!drLocked)?getDailyReviewSelection().length:Math.min(selSize,poolCount);
    let xpPrev=Math.round(selCount*3*mult), coinPrev=Math.round(xpPrev*0.25);
    let drTile;
    if(drDone){
      drTile=ipTile({label:L3('DAILY REVIEW','デイリー復習','REVIEW HARIAN'),sub:L3('DONE FOR TODAY ✓','本日は完了 ✓','SELESAI HARI INI ✓'),locked:true,wide:true,wm:'check'});
    } else if(drLocked){
      drTile=ipTile({label:L3('DAILY REVIEW','デイリー復習','REVIEW HARIAN'),sub:`${poolCount} / ${DAILY_REVIEW_MIN_POOL} ${L3('WORDS','語','KATA')}`,locked:true,wide:true,wm:'book'});
    } else {
      drTile=ipTile({label:L3('PLAY DAILY REVIEW','復習ミッション開始','MULAI REVIEW HARIAN'),sub:`${selCount} ${L3('WORDS','語','KATA')} · +${fmtNum(xpPrev)} XP · +${fmtNum(coinPrev)} ${L3('COIN','コイン','KOIN')}`,
        dark:true,wide:true,wm:'play',attr:'data-action="startDailyReviewMission"'});
    }
    let sizePills='',sizeNote='';
    if(!drLocked){
      let lockedInfo=[];
      sizePills=`<div class="mm-pills">${DAILY_REVIEW_SIZES.map(sz=>{
        let need=DAILY_REVIEW_SIZE_UNLOCK[sz]||sz;
        let unlocked=poolCount>=need;
        if(!unlocked) lockedInfo.push(`${sz} (${L3('NEEDS '+need+'+',need+'語必要','BUTUH '+need+'+')})`);
        return `<button data-drm-size="${sz}" class="mm-pill${sz===selSize?' on':''}"${(drDone||!unlocked)?' disabled':''}>${sz}</button>`;
      }).join('')}</div>`;
      let n=[];
      if(!drDone) n.push(L3('Score ≥50% to earn a reward','正解率50%以上で報酬','Skor ≥50% untuk dapat hadiah'));
      if(lockedInfo.length) n.push(L3('LOCKED: ','ロック中: ','TERKUNCI: ')+lockedInfo.join(' · '));
      if(n.length) sizeNote=`<div class="mm-note2">${n.join(' — ')}</div>`;
    }

    missionsHtml=ipSec('01',L3("TODAY'S MISSIONS",'本日のミッション','MISI HARI INI'),`${L3('RESET','リセットまで','RESET')} ${pad2(hL)}:${pad2(mL)}`)
      +`<div class="mm-rows">${rows||`<div class="mm-empty">${L3('NO MISSIONS','ミッションなし','TIDAK ADA MISI')}</div>`}</div>`
      +ipSec('02',L3('DAILY REVIEW','デイリー復習','REVIEW HARIAN'),L3('SIZE','単語数','JUMLAH'))+sizePills+`<div class="mm-list">${drTile}</div>`+sizeNote
      +`<button id="btn-drm-open" class="mm-btn ghost st-sm dr-open"><span>${L3('DAILY REVIEW','デイリー復習','REVIEW HARIAN')}</span><em>${L3('OPTIONS ▸','設定 ▸','OPSI ▸')}</em></button>`;
  }

  /* ══════════ TAB ACHIEVEMENT — fokus: NEXT UP (1 tile gelap) → sisanya baris ringkas ══════════ */
  let achHtml='';
  if(tab==='ach'){
    let all=FIXED_ACHIEVEMENTS.map(a=>({a:a,fixed:true})).concat(achs.map(a=>({a:a,fixed:false})));
    all.forEach(o=>{
      let a=o.a;
      o.done=!!achievements[a.id];
      o.pct=null;o.cur=0;o.req=0;o.unit=a.unit||'';
      o.tier=a.tier||getAchTier(a);
      if(typeof a.prog==='function'){
        let pr=a.prog(achG,achCtx); o.cur=pr[0]||0; o.req=pr[1]||1;
        o.pct=o.done?100:Math.min(100,Math.floor((Math.min(o.cur,o.req)/o.req)*100));
      }
      // lantai waktu main: progres 100% tetap menunggu jam main minimum
      let gate=a.minHours||ACH_MIN_HOURS;
      o.gate=(!o.done&&achCtx.playH<gate)?gate:0;
    });

    // 3 Tier filtering
    let tierFiltered=(tierFlt==='all')?all:all.filter(o=>String(o.tier)===String(tierFlt));

    let todo=tierFiltered.filter(o=>!o.done).map((o,i)=>(o.ord=i,o)).sort((x,y)=>((y.pct==null?-1:y.pct)-(x.pct==null?-1:x.pct))||(x.ord-y.ord));
    let doneL=tierFiltered.filter(o=>o.done);
    let showNext=(flt!=='done')&&todo.length>0&&!(allDone&&nextReset);   // saat prestige siap, aksi prestige jadi fokus
    let nextUp=showNext?todo[0]:null;
    let list=(flt==='todo'?todo:flt==='done'?doneL:todo.concat(doneL)).filter(o=>o!==nextUp);
    let LIMIT=12, more=!!window._phAchMore;
    let shown=more?list:list.slice(0,LIMIT);

    function gateTxt(o){ return o.gate?`⏱ ${(Math.floor(achCtx.playH*10)/10)}/${o.gate}h`:''; }
    function progTxt(o){ return `${fmtNum(Math.min(o.cur,o.req))}${o.unit} / ${fmtNum(o.req)}${o.unit}`; }
    function rewardTxt(a){ return `+${fmtNum(a.reward)} XP`+(a.coins?` · +${fmtNum(a.coins)} 🪙`:''); }
    function rowOf(o){
      let a=o.a;
      let tDef=ACH_TIERS[o.tier]||ACH_TIERS[1];
      let tTag=`[T${o.tier} ${isJP?tDef.nameJp:tDef.name}] `;
      let desc=ipEsc(a.desc||'')+(o.gate&&(a.minHours||0)>ACH_MIN_HOURS?` · ${isJP?'要プレイ'+a.minHours+'時間':'needs '+a.minHours+'h played'}`:'');
      let r1='';
      if(o.pct!=null&&!o.done) r1=(o.pct>=100&&o.gate)?gateTxt(o):progTxt(o);
      else if(o.fixed) r1=isJP?'固定':'FIXED';
      return arow({name:tTag+ipEsc(a.name),desc:desc,done:o.done,pct:(o.pct!=null&&!o.done)?o.pct:null,r1:r1,r2:rewardTxt(a)});
    }

    /* 0) aksi prestige (hanya bila siap / level maksimum) */
    let topHtml='';
    if(allDone&&nextReset){
      let btnText=t('prestigeBtn').replace('{M}',nextReset.mult).replace('🔁 ','');
      topHtml=ipSec('01',t('prestigeReset').replace('⟳ ',''),isJP?'準備完了':'READY')+`<div class="mm-panel">
          <div class="mm-note2" style="margin:0 0 6px;color:var(--mm-ink);">${ipEsc(t('allComplete').replace('{N}',achs.length).replace('🎉 ',''))}</div>
          <div class="mm-note2" style="margin:0 0 4px;">${isJP?`リセット ×${resetCount} · 難易度 ${currentMult}× → 次: ${nextReset.mult}×`:`Reset ×${resetCount} · Hardness ${currentMult}× → Next: ${nextReset.mult}×`}</div>
          <div class="mm-note2" style="margin:0;">${isJP?`リセット可能実績をクリアし、全閾値を${nextReset.mult}×に乗算`:`Clears resetable achievements & multiplies all thresholds by ${nextReset.mult}×`}</div>
        </div>
        <div class="mm-exitrow" style="margin:0 0 4px;"><button id="btn-do-reset" class="mm-exit" aria-label="${ipEsc(btnText)}"><span>${ipEsc(btnText)}</span>${ipIcon('up')}</button></div>`;
    } else if(allDone&&!nextReset){
      topHtml=`<div class="mm-list">${ipTile({idx:'MAX',label:isJP?'真の伝説':'TRUE LEGEND',sub:ipEsc(t('trueMax').replace('👑 ','')),dark:true,wide:true,wm:'crown'})}</div>`;
    }

    /* 1) NEXT UP — satu-satunya blok gelap besar */
    let nextHtml='';
    if(nextUp){
      let a=nextUp.a;
      let tDef=ACH_TIERS[nextUp.tier]||ACH_TIERS[1];
      let sub=ipEsc(a.desc||'');
      if(nextUp.pct!=null) sub+=` · ${progTxt(nextUp)}`+(nextUp.gate?` · ${gateTxt(nextUp)}`:'');
      nextHtml=ipSec('01',isJP?'次の目標':'NEXT UP',nextUp.pct!=null?(isJP?'最も近い':'CLOSEST'):'')+`<div class="mm-list">${
        ipTile({idx:'▶',label:`[T${nextUp.tier} ${isJP?tDef.nameJp:tDef.name}] `+ipEsc(a.name),sub:sub,dark:true,wide:true,wm:'target',lv:nextUp.pct!=null?nextUp.pct+'%':null,track:nextUp.pct,
          chips:`<span class="mm-chip">+${fmtNum(a.reward)} XP</span>`+(a.coins?`<span class="mm-chip">+${fmtNum(a.coins)} 🪙</span>`:'')+(nextUp.fixed?`<span class="mm-chip">${isJP?'固定':'FIXED'}</span>`:'')})
      }</div>`;
    }

    /* 2) 3-Tier Switcher Pills & Filter Pills */
    let t1Count=all.filter(o=>o.tier===1).length, t1Unlocked=all.filter(o=>o.tier===1&&o.done).length;
    let t2Count=all.filter(o=>o.tier===2).length, t2Unlocked=all.filter(o=>o.tier===2&&o.done).length;
    let t3Count=all.filter(o=>o.tier===3).length, t3Unlocked=all.filter(o=>o.tier===3&&o.done).length;

    let tierPills=`<div class="mm-pills" style="margin-bottom:6px;">${[
      ['all', isJP?'全ティア':'ALL TIERS', `${totalUnlocked}/${totalAchs}`],
      ['1', isJP?'T1 基本':'T1 BASIC', `${t1Unlocked}/${t1Count}`],
      ['2', isJP?'T2 中級':'T2 INTER', `${t2Unlocked}/${t2Count}`],
      ['3', isJP?'T3 達人':'T3 MASTER', `${t3Unlocked}/${t3Count}`],
    ].map(tp=>`<button data-ach-tier="${tp[0]}" class="mm-pill${tierFlt===tp[0]?' on':''}">${tp[1]} ${tp[2]}</button>`).join('')}</div>`;

    let filterHtml=tierPills+`<div class="mm-pills">${[
      ['todo',isJP?'未達成':'TODO',todo.length],
      ['done',isJP?'達成済み':'DONE',doneL.length],
      ['all',isJP?'すべて':'ALL',tierFiltered.length]
    ].map(f=>`<button data-ach-filter="${f[0]}" class="mm-pill${flt===f[0]?' on':''}">${f[1]} ${f[2]}</button>`).join('')}</div>`;

    let listLabel=flt==='done'?(isJP?'達成済み':'COMPLETED'):(nextUp?(isJP?'残り':'REMAINING'):(isJP?'実績':'ACHIEVEMENTS'));
    let moreBtn=list.length>LIMIT?`<button id="btn-ach-more" class="mm-btn ghost">${more?(isJP?'▲ 閉じる':'▲ SHOW LESS'):(isJP?`▼ すべて表示（+${list.length-LIMIT}）`:`▼ SHOW ALL (+${list.length-LIMIT})`)}</button>`:'';
    let listHtml=ipSec(nextUp||topHtml?'02':'01',listLabel,`${list.length}`)+filterHtml
      +(shown.length?`<div class="mm-rows">${shown.map(rowOf).join('')}</div>${moreBtn}`
        :`<div class="mm-empty" style="margin-bottom:8px;">${flt==='done'?(isJP?'まだ達成した実績はありません':'NOTHING UNLOCKED YET'):(isJP?'該当なし':'NOTHING HERE')}</div>`);

    let hardHtml=hm>1?`<div class="mm-note2" style="margin:8px 0 0;">${ipEsc(t('hardnessBanner').replace('{N}',resetCount).replace('{M}',hm))}</div>`:'';
    let lockHtml=(!allDone)?`<div class="mm-note2" style="margin:2px 0 0;">${ipEsc(t('prestigeRemaining').replace('{R}',achs.filter(a=>!achievements[a.id]).length).replace('{C}',resetCount))} — ${isJP?'プレステージ未解放':'PRESTIGE LOCKED'}</div>`:'';

    achHtml=topHtml+nextHtml+listHtml+hardHtml+lockHtml;
  }

  /* ── tab switcher (pills) ── */
  let tabsHtml=`<div class="mm-pills">
    <button id="tab-missions" class="mm-pill${tab==='missions'?' on':''}">${isJP?'ミッション':'MISSIONS'}</button>
    <button id="tab-achievements" class="mm-pill${tab==='ach'?' on':''}">${isJP?'実績':'ACHIEVE'}</button>
  </div>`;

  // Tombol tutorial hanya ada di tab missions, dihilangkan di achievement sesuai permintaan
  let tutorialBtnHtml=(tab==='ach')?'':ttOpenBtnHtml('btn-tut-open');

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp mm-longtitle':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:fmtNum(globalStats.grindDays||0),l:isJP?'連続日':'DAY STREAK'},{v:mDone+'/'+mTotal,l:isJP?'ミッション':'MISSIONS'},{v:totalUnlocked+'/'+totalAchs,l:isJP?'実績':'ACHIEVED'}],crumbL:'ANKI ATTACK / PROGRESS HUB',crumbR:'INDEX',title:tab==='ach'?mmT('ach'):mmT('daily'),em:isJP?'進捗':'PROGRESS',glyph:isJP?'進':'P',backId:'btn-back-progress',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${tabsHtml}
    ${tutorialBtnHtml}
    ${missionsHtml}${achHtml}
    ${ipFooter('PROGRESS HUB // '+(tab==='ach'?'ACHIEVEMENT '+achPct+'%':'MISSIONS '+mDone+'/'+mTotal))}
  </div></div>`;

  ipEnter();

  /* ── event (id/data-action lama dipertahankan) ── */
  document.getElementById('btn-back-progress').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _phRender(); });
  if(tab!=='ach') ttBindOpenBtn('btn-tut-open');
  document.getElementById('tab-missions').addEventListener('click',()=>{ window._phTab='missions'; _phRender(); });
  document.getElementById('tab-achievements').addEventListener('click',()=>{ window._phTab='ach'; _phRender(); });

  document.querySelectorAll('[data-ach-tier]').forEach(b=>b.addEventListener('click',()=>{
    window._phAchTier=b.getAttribute('data-ach-tier');
    window._phAchMore=false;
    _phRender();
  }));

  document.querySelectorAll('[data-ach-filter]').forEach(b=>b.addEventListener('click',()=>{
    window._phAchFilter=b.getAttribute('data-ach-filter');
    window._phAchMore=false;
    _phRender();
  }));

  let mb=document.getElementById('btn-ach-more');
  if(mb) mb.addEventListener('click',()=>{ window._phAchMore=!window._phAchMore; _phRender(); });
  document.querySelectorAll('[data-drm-size]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      let sz=parseInt(btn.getAttribute('data-drm-size'));
      if(!sz||sz===dailyReviewSelectedSize) return;
      setDailyReviewSelectedSize(sz);
      _phRender();
    });
  });

  let ob=document.getElementById('btn-drm-open');
  if(ob) ob.addEventListener('click',()=>ipMorphNavigate(ob,renderDailyReviewSelect,ob.querySelector('span')));

  let rb=document.getElementById('btn-do-reset');
  if(rb) rb.addEventListener('click',()=>{
    if(!nextReset)return;
    let confirmMsg=isJP
      ?`プレステージリセット #${resetCount+1}?\n\nリセット可能実績がクリアされます。\n（固定実績は保持されます）\n難易度: ${currentMult}× → ${nextReset.mult}×\n全閾値 ×${nextReset.mult}（例: 10コンボ → ${Math.ceil(10*nextReset.mult)}コンボ）\n\nXP・レベル・単語・セッションは保持されます。`
      :`PRESTIGE RESET #${resetCount+1}?\n\nResetable achievement unlocks CLEAR.\n(Fixed achievements are kept!)\nHardness: ${currentMult}× → ${nextReset.mult}×\nAll thresholds ×${nextReset.mult} (e.g. 10 combo → ${Math.ceil(10*nextReset.mult)} combo)\n\nXP, level, words and sessions are preserved.`;
    if(!confirm(confirmMsg))return;
    let fixedIds=new Set(FIXED_ACHIEVEMENTS.map(a=>a.id));
    Object.keys(achievements).forEach(k=>{if(!fixedIds.has(k))delete achievements[k];});
    resetCount++;saveAll();
    let toastEl=document.createElement("div");toastEl.className="ach-toast";toastEl.style.borderLeftColor="var(--purple)";
    let resetToastMsg=isJP?`リセット可能実績をリセット — 再度獲得しよう！`:`RESETABLE ACHIEVEMENTS CLEARED — RE-EARN THEM!`;
    toastEl.innerHTML=`<div class="ach-toast-title" style="color:var(--purple);">${isJP?'プレステージ':'PRESTIGE'} #${resetCount}</div><div class="ach-toast-name">${isJP?'難易度':'Hardness'} ${getHardnessMult()}×</div><div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--red);margin-top:4px;">${resetToastMsg}</div>`;
    document.body.appendChild(toastEl);setTimeout(()=>{toastEl.style.transition="opacity 0.3s";toastEl.style.opacity="0";setTimeout(()=>toastEl.remove(),300);},4000);
    _phRender();
  });
}
