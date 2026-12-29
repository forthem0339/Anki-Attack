/* ── MENU ── */
function renderMenu(){
  ensureDailyMissions();updateDailyStreak();
  let isJP=appLang==='jp';
  let achs=checkAchievements();
  achs.forEach((a,i)=>setTimeout(()=>showAchievementToast(a),400+i*3300));
  let currentMult=1.0;
  let rach=RESET_ACHIEVEMENTS.filter(r=>resetCount>=r.resets);
  if(rach.length>0)currentMult=rach[rach.length-1].mult;
  let resetBadge=resetCount>0?`<div class="ark-badge" style="color:var(--purple);border-color:var(--purple);background:rgba(156,85,208,0.1);">RESET ×${resetCount} | ${currentMult}× HARD</div>`:'';

  let isSimple=uiMode==="simple";
  let isAdv=!isSimple;

  // Tampilan "EQUIPPED WEAPON" di menu dihapus (senjata aktif tetap diatur di Shop).
  let weaponShowcaseHtml='';

  // ── data tampilan ──
  let lvl=globalStats.level||0, rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  let crown=(shopData.crownLevel>0)?`<span class="mm-crown" title="Crown Title LV.${shopData.crownLevel}">${typeof ipIcon==='function'?ipIcon('crown'):''}<span>${shopData.crownLevel}</span></span>`:'';
  let dmDone=dailyMissions.done.length, dmTotal=dailyMissions.missions.length;
  let dmSegs=''; for(let i=0;i<Math.min(dmTotal,8);i++) dmSegs+=`<i class="${i<dmDone?'on':''}"></i>`;
  let resetPill=resetCount>0?`<div class="mm-reset">RESET ×${resetCount} | ${currentMult}× HARD</div>`:'';

  let simpleNote=isSimple?`<div class="mm-note"><b>◎ ${mmT('simpleTitle')}</b><span>${mmT('simpleDesc')}</span></div>`:'';

  // ── tile utama (nomor urut mengikuti tile yang tampil) ──
  let _n=0; const ix=()=>String(++_n).padStart(2,'0');
  let shopTile=isAdv?mmTile({cls:'mm-c-shop',id:'btn-mm-shop',action:'renderShop:effect',idx:ix(),label:mmT('shop'),sub:mmT('coins')+' '+Number(shopData.coins||0).toLocaleString('en-US'),wm:'cart',dark:true}):'';
  let normalTile=mmTile({cls:'mm-c-normal',action:'renderProfile',idx:ix(),label:mmT('normal'),sub:mmT('normalSub'),wm:'sword'});
  let spActive=(typeof StudyPlanCore!=='undefined')?StudyPlanCore.getActivePlan():null;
  let spSub=spActive?`${spActive.levelKey.toUpperCase()} · ${spActive.totalWeeks} WKS`:(isJP?'学習計画':'Roadmap & Goals');
  let advTile=mmTile({cls:'mm-c-adv',id:'btn-mm-adventure',action:'renderStudyPlanProfiles',idx:ix(),label:mmT('adventure'),sub:spSub,wm:'pin'});
  let statTile=mmTile({cls:'mm-c-stat',action:'renderStats',idx:ix(),label:mmT('stat'),sub:mmT('statSub'),wm:'chart'});
  let achTile=isAdv?mmTile({cls:'mm-c-ach',action:'renderProgressHub',idx:ix(),label:mmT('daily'),wm:'target',
      extraTop:'<span class="mm-ach-k">'+mmT('ach')+'</span>',
      extra:`<span class="mm-ach-badge"><b>${mmT('daily')}</b><em>${dmDone}/${dmTotal}</em></span><span class="mm-ach-segs">${dmSegs}</span><span class="mm-sub">${achUnlockedCount()} ${mmT('unlocked')}</span>`}):'';
  let setTile=mmTile({cls:'mm-c-set',id:'btn-how-to-play',idx:ix(),label:mmT('settings'),sub:mmT('settingsSub'),wm:'gear'});

  let toolsHtml=[
    mmToolTile({id:'btn-benkyou-analyst',icon:'analyst',label:mmT('analyst'),sub:mmT('analystSub')}),
    mmToolTile({action:'renderKotoba',icon:'book',label:mmT('vocab'),sub:mmT('vocabSub')}),
    isAdv?mmToolTile({action:'renderHistory',icon:'clock',label:mmT('history'),sub:mmT('historySub')}):'',
    mmToolTile({action:'renderShare',icon:'account',label:mmT('backup'),sub:mmT('backupSub')})
  ].join('');

  let exitHtml=HAS_CAPACITOR?`<div class="mm-exitrow"><button id="btn-exit-app" class="mm-exit" aria-label="${mmT('exit')}"><span>${mmT('exit')}</span>${mmIcon('exit')}</button></div>`:'';

  app.innerHTML=`<div class="mm-root mm-home${isJP?' mm-jp':''}"><div class="mm-wrap">
    <div class="mm-home-head">
      <div class="mm-crumb"><span>${mmT('crumb')}</span><span>AA–${String(lvl).padStart(2,'0')}</span></div>
      <div class="mm-head"><div class="mm-title">ANKI <em>ATTACK</em></div><div class="mm-k" aria-hidden="true">A</div></div>
      <div class="mm-rule"></div>
      <div class="mm-toolbar mm-tb-slim">
        <div class="mm-seg" role="group">
          <button id="btn-mode-simple" class="${isSimple?'on':''}">◎ ${mmT('simple')}</button>
          <button id="btn-mode-adv" class="${isAdv?'on':''}">⬡ ${mmT('adv')}</button>
        </div>
        <div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>
      </div>
    </div>
    <div class="mm-home-body">
      <div class="mm-home-status">
        ${resetPill}
        ${simpleNote}
        <div class="mm-hero" id="mm-hero-level" style="cursor:pointer;" role="button" tabindex="0" title="${L3('Tap to view level and statistics','タップしてレベル・統計詳細を表示','Ketuk untuk lihat detail level & statistik')}">
          <div class="mm-hero-l">
            <div class="mm-hero-rank"><span class="mm-rk-name" style="--rk:${rank.color};">${rank.title}</span>${getRankBadgeSvg(rank.title, 20)}${crown}</div>
            ${mmXpBarHtml(pct,cur,need)}
          </div>
          <div class="mm-hero-r">${mmRingHtml(lvl,pct)}</div>
        </div>
        ${weaponShowcaseHtml}
        ${mmAnnouncementHtml()}
      </div>
      <div class="mm-home-menu">
        <div class="mm-sec mm-sec-main"><span>${mmT('main')}</span><button id="btn-mm-help" class="mm-help" aria-label="${mmT('help')}">[ ? ]</button></div>
        <div class="mm-grid${isAdv?'':' no-shop'}">${shopTile}${normalTile}${advTile}${statTile}</div>
        <div class="mm-pair${isAdv?'':' solo'}">${achTile}${setTile}</div>
      </div>
      <div class="mm-home-tools">
        <div class="mm-sec mm-sec-tools"><span>${mmT('tools')}</span></div>
        <div class="mm-tools">${toolsHtml}</div>
      </div>
    </div>
    <div class="mm-home-foot">
      ${exitHtml}
      <div class="mm-foot"><span>ANKI ATTACK</span><span><a href="privacy.html" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">PRIVACY</a> · <a href="terms.html" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;">TERMS</a></span><span>V3.8</span></div>
      <div class="mm-ticker">// ANKI ATTACK // TRAINING ACTIVE // ${globalStats.grindDays} DAY STREAK //</div>
    </div>
  </div></div>`;

  // Transisi morph: teks "NORMAL" terbang ke atas menjadi judul halaman operator
  let _shopBtn=document.querySelector('.mm-c-shop .mm-tile');
  if(_shopBtn) _shopBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_shopBtn,function(){ renderShop('effect'); }); },true);
  let _normalBtn=document.querySelector('.mm-c-normal .mm-tile');
  if(_normalBtn) _normalBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_normalBtn,renderProfile); },true);
  // Morph tile STATISTIC → judul halaman Statistic (judul = mmT('stat'), sama dengan label tile)
  let _statBtn=document.querySelector('.mm-c-stat .mm-tile');
  if(_statBtn) _statBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_statBtn,renderStats); },true);
  // Morph tile DAILY MISSION → judul Progress Hub (label tile .mm-label disembunyikan, jadi pakai teks badge)
  let _achBtn=document.querySelector('.mm-c-ach .mm-tile');
  if(_achBtn) _achBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_achBtn,renderProgressHub,_achBtn.querySelector('.mm-ach-badge b')); },true);
  // Morph tool VOCAB DATABASE → judul halaman Vocab Database (label tool = .mm-tt b, judul = mmT('vocab'))
  let _vcBtn=document.querySelector('.mm-tool[data-action="renderKotoba"]');
  if(_vcBtn) _vcBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_vcBtn,renderKotoba,_vcBtn.querySelector('.mm-tt b')); },true);
  // Morph tool SESSION HISTORY → judul halaman (label tool = .mm-tt b, judul = mmT('history'))
  let _hsBtn=document.querySelector('.mm-tool[data-action="renderHistory"]');
  if(_hsBtn) _hsBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_hsBtn,renderHistory,_hsBtn.querySelector('.mm-tt b')); },true);
  // Morph tool BACKUP & RESTORE → judul halaman (label tool = .mm-tt b, judul = mmT('backup'))
  let _bkBtn=document.querySelector('.mm-tool[data-action="renderShare"]');
  if(_bkBtn) _bkBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_bkBtn,renderShare,_bkBtn.querySelector('.mm-tt b')); },true);

  let _heroBtn=document.getElementById("mm-hero-level");
  if(_heroBtn){
    _heroBtn.addEventListener("click",function(){
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      showLevelModal();
    });
  }
  document.getElementById("btn-lang-toggle").addEventListener("click",()=>{
    cycleAppLang();renderMenu();
  });
  // Morph tile SETTINGS → judul halaman Settings & Guide (listener langsung, jadi pakai stopImmediatePropagation)
  document.getElementById("btn-how-to-play").addEventListener("click", function(e){ e.stopImmediatePropagation(); ipMorphNavigate(this,function(){ renderHowToPlay('settings'); }); },true);
  document.getElementById("btn-mm-help").addEventListener("click", function(){ renderHowToPlay('howto'); });
  // Morph tool BENKYOU ANALYST → judul halaman (label tool = .mm-tt b, judul = mmT('analyst')); listener langsung → stopImmediatePropagation
  document.getElementById("btn-benkyou-analyst").addEventListener("click", function(e){ e.stopImmediatePropagation(); ipMorphNavigate(this,renderBenkyouAnalyst,this.querySelector('.mm-tt b')); },true);
  let _advBtn=document.getElementById("btn-mm-adventure");
  if(_advBtn){
    _advBtn.addEventListener("click",function(e){
      e.stopPropagation();
      if(typeof ipMorphNavigate==='function') ipMorphNavigate(_advBtn,renderStudyPlanProfiles);
      else if(typeof renderStudyPlanProfiles==='function') renderStudyPlanProfiles();
    },true);
  }
  document.getElementById("btn-mode-simple").addEventListener("click",()=>{
    if(uiMode==="simple")return;
    uiMode="simple";saveAll();renderMenu();
  });
  document.getElementById("btn-mode-adv").addEventListener("click",()=>{
    if(uiMode==="advanced")return;
    uiMode="advanced";saveAll();renderMenu();
  });
  if(HAS_CAPACITOR){
    let exitBtn=document.getElementById("btn-exit-app");
    if(exitBtn) exitBtn.addEventListener("click",()=>{
      if(confirm(L3('Exit the app?','アプリを終了しますか？','Keluar dari aplikasi?'))){
        if(window.Capacitor.Plugins.App) window.Capacitor.Plugins.App.exitApp();
      }
    });
  }
}

/* ── BENKYOU ANALYST: halaman baru ada di js/screens/analyst.js (renderBenkyouAnalyst); computeGrubStats tetap di sini ── */
/* Helper: per-grub stats for a profile (works for both classic 25/50 groups and Free Mode grubs) */
function computeGrubStats(profName){
  let p=profiles[profName];
  if(!p) return [];
  let groups=getProfileGroups(profName);
  let titles=p.groupTitles||[];
  return groups.map((g,idx)=>{
    let c=g.reduce((s,w)=>s+(w.correct||0),0);
    let wr=g.reduce((s,w)=>s+(w.wrong||0),0);
    let practiced=(c+wr)>0;
    let acc=practiced?Math.round(c/(c+wr)*100):null;
    let mastered=g.filter(w=>isMasteredKotoba(w)).length;
    let total=g.length;
    let pct=total>0?Math.floor(mastered/total*100):0;
    let leeches=g.filter(w=>w.isLeech).length;
    let label=p.freeMode?((titles[idx])||((appLang==='jp'?'グループ ':'Grub ')+(idx+1))):((idx*25+1)+'\u2013'+(idx*25+25));
    return {idx,label,total,mastered,pct,acc,practiced,leeches};
  });
}


/* helper: detect categories for a word (mirrors recordCategoryResult logic) */
function detectCategories(w){
  if(!w||!w.kanji)return[];
  let cats=[];
  let k=w.kanji||'';let h=w.hira||'';
  // Verb
  if(/[うくすつぬふむゆる]$/.test(h)||/[うくすつぬふむゆる]$/.test(k))cats.push('verb');
  // i-adj
  if(/い$/.test(h)||(/い$/.test(k)&&!/[あ-ん]/.test(k.slice(-2,-1))))cats.push('i-adj');
  // na-adj
  if(w.arti&&/(な|な-|na-adj|na adj)/i.test(w.arti||''))cats.push('na-adj');
  // noun (default if no other)
  if(!cats.length)cats.push('noun');
  // Short / long
  if(k.length<=2)cats.push('short');
  else if(k.length>=5)cats.push('long');
  // Kanji / kana
  if(/[一-龯]/.test(k))cats.push('kanji');
  else if(/^[ぁ-ゔァ-ヴ]+$/.test(k))cats.push('kana-only');
  return cats;
}


/* Total waktu main (globalStats.totalPlayMs): <1 jam = "42m", ≥1 jam = "12h 05m", ≥100 jam = "123h" */
function _mmPlaytime(){
  let ms=globalStats.totalPlayMs||0, h=Math.floor(ms/3600000), m=Math.floor((ms%3600000)/60000);
  if(h>=100) return h+'h';
  if(h>0) return h+'h '+String(m).padStart(2,'0')+'m';
  return ms>0?m+'m':'0m';
}

/* ── MODAL POPUP LEVEL & STATISTIK (ketuk hero level di menu utama) ── */
function showLevelModal(){
  const isJP=appLang==='jp';
  const L=(en,jp)=>isJP?jp:en;

  let lvl=globalStats.level||0;
  let rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp);
  let need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));

  const ALL_RANKS=[
    {level:0,title:"BEGINNER",color:"#475569"},
    {level:10,title:"ROOKIE",color:"#64748b"},
    {level:25,title:"EXPLORER",color:"#3b82f6"},
    {level:50,title:"CHALLENGER",color:"#06b6d4"},
    {level:80,title:"EXPERT",color:"#22c55e"},
    {level:120,title:"MASTER",color:"#f97316"},
    {level:150,title:"GRANDMASTER",color:"#ef4444"},
    {level:200,title:"LEGEND",color:"#eab308"},
    {level:250,title:"MYTHIC",color:"#f59e0b"},
    {level:300,title:"IMMORTAL",color:"#b84dff"},
    {level:350,title:"SUPREME",color:"#ff66cc"},
    {level:400,title:"CELESTIAL",color:"#00f0ff"},
    {level:450,title:"TRANSCENDENT",color:"#e0245e"},
    {level:500,title:"APEX",color:"#ff0055"}
  ];

  let nextRank=ALL_RANKS.find(r=>r.level>lvl);
  let nextRankHtml=nextRank
    ? `<div class="lvl-next-rank"><span class="lvl-nr-tag">${L('NEXT RANK','次のランク')}</span><span class="lvl-nr-val" style="--rk:${nextRank.color};color:${nextRank.color}">${getRankBadgeSvg(nextRank.title, 18)}<b>${nextRank.title}</b> · LV.${nextRank.level} <small>(${nextRank.level-lvl} ${L('levels left','レベル後')})</small></span></div>`
    : `<div class="lvl-next-rank"><span class="lvl-nr-tag">${L('RANK STATUS','ランク状況')}</span><span class="lvl-nr-val" style="color:var(--mm-cyan)">${getRankBadgeSvg('APEX', 18)}<b>${L('MAX RANK REACHED','最高ランク到達')}</b></span></div>`;

  let playStr=_mmPlaytime();

  let activeDays=1;
  if(globalStats.firstPlayDate){
    const fp=new Date(globalStats.firstPlayDate+'T00:00:00'), nl=new Date(); nl.setHours(0,0,0,0);
    activeDays=Math.max(1,Math.round((nl-fp)/86400000)+1);
  }
  let streak=globalStats.grindDays||0;

  let totalLearned=0, totalMastered=0, totalWords=0;
  Object.keys(profiles||{}).forEach(pn=>{
    let p=profiles[pn];
    (p&&p.words||[]).forEach(w=>{
      if(!w) return;
      totalWords++;
      if((w.correct||0)>0||isCoreDataKotoba(w)) totalLearned++;
      if(isMasteredKotoba(w)) totalMastered++;
    });
  });

  let rankRows=ALL_RANKS.map(r=>{
    let isCurrent=(rank.title===r.title);
    let isReached=(lvl>=r.level);
    let statusClass=isCurrent?'current':(isReached?'reached':'locked');
    let statusLabel=isCurrent?L('CURRENT','現在'):(isReached?'✓':L('LOCK','未達'));
    return `<div class="lvl-rk-row ${statusClass}">
      <span class="lvl-rk-badge" style="color:${r.color};">${getRankBadgeSvg(r.title, 22)}</span>
      <span class="lvl-rk-lv">LV.${r.level}</span>
      <span class="lvl-rk-name" style="--rk:${r.color};color:${r.color}">${r.title}</span>
      <span class="lvl-rk-st">${statusLabel}</span>
    </div>`;
  }).join('');

  let overlay=document.createElement('div');
  overlay.className='mm-root kl-ov lvl-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`<div class="kl-box lvl-modal-box" role="dialog" aria-modal="true">
    <div class="kl-box-h">
      <span class="kl-box-t">${L('OPERATOR LEVEL & STATS','オペレーターレベル・統計')}</span>
      <span class="kl-box-s">AA–${String(lvl).padStart(2,'0')}</span>
    </div>
    
    <div class="lvl-hero-card">
      <div class="lvl-hero-top">
        <div class="lvl-hero-gauge">
          ${mmRingHtml(lvl,pct)}
        </div>
        <div class="lvl-hero-info">
          <div class="lvl-hero-num">LEVEL <b>${lvl}</b></div>
          <div class="lvl-hero-rank" style="--rk:${rank.color};color:${rank.color};"><span>${rank.title}</span>${getRankBadgeSvg(rank.title, 20)}</div>
          <div class="lvl-hero-xp">XP <b>${fmtNum(cur)}</b> / ${fmtNum(need)} · ${pct}%</div>
        </div>
      </div>
      <div class="mm-xp-track" style="margin-top:10px;"><span class="mm-xp-fill" style="width:${pct}%"></span><span class="mm-xp-ticks"></span></div>
      ${nextRankHtml}
    </div>

    <div class="lvl-stats-grid">
      <div class="lvl-stat-card">
        <span class="lvl-sc-lbl">${L('TOTAL PLAYTIME','総プレイ時間')}</span>
        <b class="lvl-sc-val">${playStr}</b>
      </div>
      <div class="lvl-stat-card">
        <span class="lvl-sc-lbl">${L('DAYS PLAYED','活動日数')}</span>
        <b class="lvl-sc-val">${activeDays} ${L('Days','日')} <small style="font-size:10px;font-weight:normal;opacity:0.8;">(${streak}d streak)</small></b>
      </div>
      <div class="lvl-stat-card">
        <span class="lvl-sc-lbl">${L('LEARNED KOTOBA','学習済単語')}</span>
        <b class="lvl-sc-val" style="color:var(--mm-cyan);">${fmtNum(totalLearned)} <small style="font-size:10px;font-weight:normal;color:var(--mm-dim);">/ ${fmtNum(totalWords)}</small></b>
      </div>
      <div class="lvl-stat-card">
        <span class="lvl-sc-lbl">${L('MASTERED KOTOBA','習得済単語')}</span>
        <b class="lvl-sc-val" style="color:var(--green);">${fmtNum(totalMastered)}</b>
      </div>
    </div>

    <div class="mm-sec" style="margin:14px 0 6px;"><span>${L('RANK ROSTER','ランク一覧')}</span><span>0–500 LV</span></div>
    <div class="lvl-rk-list">
      ${rankRows}
    </div>

    <div class="kl-acts" style="margin-top:14px;">
      <button class="mm-btn dark" id="btn-lvl-modal-close" style="width:100%;">${L('CLOSE','閉じる')}</button>
    </div>
  </div>`;

  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(overlay,'lvlpop'):(()=>{ overlay.remove(); });
  overlay.querySelector('#btn-lvl-modal-close').addEventListener('click',close);
}
