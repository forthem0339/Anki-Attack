/* ══════════════════════════════════════════════════════════
   STUDY PLUS (update 28)
   5  Antrean "Due hari ini" berbasis SRS (nextReview)
   6  Pengecoh pilihan ganda dari kata sekode (kode_mirip → w.sim)
   7  Akhir sesi: daftar kata salah + "ulangi hanya yang salah"
   15 Target harian + cincin progres + pengingat lokal
   16 Mode "bedakan yang mirip"
   17 Statistik yang bisa ditindaklanjuti (10 kata terlemah + tombol latih)
   Dimuat SETELAH options-srs.js / game-core.js (membungkus getOptions, startGame, playAgain, renderMenu).
   Semua tombol memakai atribut data-sp-act + satu listener klik di bawah.
   ══════════════════════════════════════════════════════════ */
const SP_DUE_BATCH=30, SP_WEAK_N=10, SP_SIM_BATCH=30, SP_GOALS=[10,20,30,50,100];
let dailyGoal=Object.assign({target:20,remind:false,lastRemind:''},lsGet('dailyGoal',{}));
let similarDrillMode=false;           // true selama sesi "bedakan mirip" (pengecoh HANYA dari kata sekode)
window._simDrillNext=false; window._simDrillKanji=null;

function spSaveGoal(){ try{ localStorage.setItem('dailyGoal',JSON.stringify(dailyGoal)); }catch(e){} }
function _spL(en,jp){ return appLang==='jp'?jp:en; }
function _spSeen(w){ return (w.correct||0)+(w.wrong||0)>0; }
function _spProfs(){ return Object.keys(profiles||{}).filter(n=>profiles[n]&&Array.isArray(profiles[n].words)); }

/* ── 5. Antrean Due ───────────────────────────────────── */
function spDueWords(profName){
  const now=Date.now(), p=profiles[profName]; if(!p) return [];
  return p.words.filter(w=>_spSeen(w)&&(w.nextReview||0)<=now).sort((a,b)=>(a.nextReview||0)-(b.nextReview||0));
}
/* profil yang dipakai: profil aktif bila ada due, selain itu profil dengan due terbanyak */
function spDuePick(){
  if(currentProfile&&profiles[currentProfile]){ const c=spDueWords(currentProfile).length; if(c) return {name:currentProfile,count:c}; }
  let best=null;
  _spProfs().forEach(n=>{ const c=spDueWords(n).length; if(c&&(!best||c>best.count)) best={name:n,count:c}; });
  return best;
}
function spDueTotal(){ return _spProfs().reduce((s,n)=>s+spDueWords(n).length,0); }

/* siapkan pool khusus (pola sama dengan Daily Review) lalu buka layar Pilih Mode */
function spLaunch(profName,list,sim){
  if(!profiles[profName]||!list.length) return false;
  currentProfile=profName; words=[...(profiles[profName].words||[])];
  window._skipCustomKotobaOnce=true;
  _dailyReviewMissionActive=false;
  isCustomMode=true; customPool=[...list]; sessionPool=[...list];
  sessionWords=shuffle([...list]); sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length; window._gameActive=false;
  window._simDrillNext=!!sim; window._simDrillKanji=sim?new Set(list.map(w=>w.kanji)):null;
  renderMode(); return true;
}
function spStartDue(){
  const pick=spDuePick();
  if(!pick){ _showToast(_spL('Nothing due right now — nice!','今日の復習はありません！'),'#1f7a45'); return; }
  const list=spDueWords(pick.name).slice(0,SP_DUE_BATCH);
  _showToast(_spL(`Due queue: ${list.length} of ${pick.count} · ${pick.name}`,`復習キュー: ${list.length}/${pick.count} · ${pick.name}`),'#0f86ad');
  spLaunch(pick.name,list,false);
}

/* ── 6 & 16. Pengecoh sekode ──────────────────────────── */
function _spAns(w){ return gameType==='kanji-hira'?w.hira:gameType==='kanji-arti'?w.arti:w.kanji; }
function spSimAnswers(correct){
  const m=getWordFull(currentWord); if(!m||!m.sim) return [];
  const out=[];
  getSimilarGroup(m).forEach(w=>{ if(w.kanji===m.kanji) return; const a=_spAns(w); if(a&&a!==correct&&!out.includes(a)) out.push(a); });
  return out;
}
const _spBaseGetOptions=getOptions;
getOptions=function(correct){
  if(bamboozleMode) return _spBaseGetOptions(correct);
  const needed=choiceCount-1, sim=spSimAnswers(correct);
  if(!sim.length) return _spBaseGetOptions(correct);
  /* biasa: sisakan 1 pengecoh acak; mode "bedakan mirip": semua dari kata sekode bila cukup */
  const cap=similarDrillMode||needed<3?needed:needed-1;
  const pick=shuffle([...sim]).slice(0,cap);
  if(pick.length>=needed) return pick;
  const fill=_spBaseGetOptions(correct).filter(x=>!pick.includes(x));
  return shuffle(pick.concat(fill)).slice(0,needed);
};

function spSimilarPool(profName){
  const p=profiles[profName]; if(!p) return [];
  const cnt={}; p.words.forEach(w=>{ if(w.sim) cnt[w.sim]=(cnt[w.sim]||0)+1; });
  return p.words.filter(w=>w.sim&&cnt[w.sim]>1);
}
function spStartSimilar(){
  let name=currentProfile&&spSimilarPool(currentProfile).length?currentProfile:null, size=0;
  if(!name) _spProfs().forEach(n=>{ const c=spSimilarPool(n).length; if(c>size){ size=c; name=n; } });
  if(!name){ _showToast(_spL('No words with a similarity code yet.','類似コードのある単語がありません。'),'#8a8f8d'); return; }
  const pool=spSimilarPool(name);
  /* utamakan kata yang pernah salah, lalu acak */
  const list=shuffle([...pool]).sort((a,b)=>(b.wrong||0)-(a.wrong||0)).slice(0,SP_SIM_BATCH);
  spLaunch(name,list,true);
}
/* konsumsi bendera tepat di startGame; replay (main ulang / ulangi salah) mempertahankannya */
const _spStartGame=startGame;
startGame=function(type){
  similarDrillMode=!!(window._simDrillNext&&window._simDrillKanji&&sessionWords.every(w=>window._simDrillKanji.has(w.kanji)));
  window._simDrillNext=false;
  return _spStartGame.apply(this,arguments);
};
const _spPlayAgain=playAgain;
playAgain=function(){ window._simDrillNext=similarDrillMode; return _spPlayAgain.apply(this,arguments); };

/* ── 7. Kata salah di akhir sesi ──────────────────────── */
function spWrongList(){
  const m=new Map();
  (sessionAnswerLog||[]).forEach(e=>{
    if(!e.kanji) return; const r=m.get(e.kanji)||{kanji:e.kanji,hira:e.hira,arti:e.arti,n:0};
    if(!e.isCorrect) r.n++; m.set(e.kanji,r);
  });
  return [...m.values()].filter(r=>r.n>0).sort((a,b)=>b.n-a.n);
}
function _spCompactMarkHtml(markVal){
  if(typeof getMarkInfo!=='function') return '';
  const info=getMarkInfo(markVal);
  if(!info) return '';
  return `<em class="sp-mk-ico ${info.cls}" title="${ipEsc(info.en)}" aria-label="${ipEsc(info.en)}">${info.icon}</em>`;
}
function _spWrongRowHtml(r){
  const fw=(typeof getWordFull==='function')?getWordFull({kanji:r.kanji}):null;
  const mkBadge=(fw&&fw.mark)?_spCompactMarkHtml(fw.mark):'';
  return `<li class="sp-wrong-item"><button type="button" class="sp-wrong-btn" data-sp-word="${ipEsc(r.kanji)}"><b>${_wiEsc(r.kanji)}</b>${mkBadge}<span>${_wiEsc(r.hira&&r.hira!==r.kanji?r.hira:'')}</span><em>${_wiEsc(r.arti)}</em><i class="sp-miss-cnt">${r.n}×</i></button></li>`;
}
function _spWrongInnerHtml(){
  const bad=spWrongList();
  if(!bad.length) return '';
  const LIMIT=10;
  const rows=bad.slice(0,LIMIT).map(_spWrongRowHtml).join('');
  const popBtn=bad.length>LIMIT
    ?`<button type="button" class="mm-btn ghost st-sm sp-wrong-toggle" data-sp-act="open-wrong-all">${L3('VIEW ALL MISSED ('+bad.length+')','すべて表示 ('+bad.length+')','LIHAT SEMUA ('+bad.length+')')}</button>`
    :'';
  return ipSec('04',L3('MISSED WORDS','間違えた単語','KATA SALAH'),String(bad.length))+`<ul class="sp-wrong">${rows}</ul>${popBtn}`;
}
function spWrongHtml(){
  const inner=_spWrongInnerHtml();
  if(!inner) return '';
  return `<div id="sm-wrong-wrap">${inner}</div>`;
}
function _spRefreshWrongWrap(){
  const wrap=document.getElementById('sm-wrong-wrap');
  if(wrap) wrap.innerHTML=_spWrongInnerHtml();
  const popList=document.getElementById('sp-wrong-pop-list');
  if(popList){
    const bad=spWrongList();
    popList.innerHTML=bad.map(_spWrongRowHtml).join('');
  }
}
function openAllMissedWordsModal(){
  const bad=spWrongList();
  if(!bad.length) return;
  let prev=document.getElementById('sp-wrong-all-ov');
  if(prev) prev.remove();
  const isJP=appLang==='jp', L=L3;
  const ov=document.createElement('div');
  ov.id='sp-wrong-all-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box sp-miss-box" role="dialog" aria-modal="true" aria-label="${L('MISSED WORDS','間違えた単語','KATA SALAH')}">
    <div class="kl-box-h"><span class="kl-box-t">${L('MISSED WORDS','間違えた単語','KATA SALAH')}</span><span class="kl-box-s">${bad.length} ${L('KOTOBA','語','KOTOBA')}</span></div>
    <ul class="sp-wrong sp-wrong-pop" id="sp-wrong-pop-list">${bad.map(_spWrongRowHtml).join('')}</ul>
    <div class="kl-acts"><button type="button" class="mm-btn dark" id="sp-wrong-all-close">${L('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  const close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'spallmissed'):(()=>{ov.remove();});
  ov.querySelector('#sp-wrong-all-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}
function _spFindWordWithProf(kanji){
  let profName=typeof currentProfile!=='undefined'?currentProfile:'';
  let w=(profName&&profiles[profName]&&(profiles[profName].words||[]).find(x=>x.kanji===kanji))||null;
  if(!w){
    for(let pn of Object.keys(profiles||{})){
      let hit=(profiles[pn]&&profiles[pn].words||[]).find(x=>x.kanji===kanji);
      if(hit){ w=hit; profName=pn; break; }
    }
  }
  return {w,profName};
}
function openMissedWordPopup(kanji){
  const bad=spWrongList();
  if(!bad.length) return;
  let pos=bad.findIndex(r=>r.kanji===kanji);
  if(pos<0) pos=0;
  const entry=bad[pos];
  const found=_spFindWordWithProf(entry.kanji);
  const w=found.w||{kanji:entry.kanji,hira:entry.hira||'',arti:entry.arti||'',correct:0,wrong:entry.n};
  const profName=found.profName||'';
  const isJP=appLang==='jp', L=L3;
  const t=(typeof _klTierOf==='function')?_klTierOf(w):1;
  const cs=(typeof getCoreScore==='function')?getCoreScore(w):20;
  const un=t===1, hasExpl=!!(w.expl&&String(w.expl).trim());
  const tl=isJP?['未学習','要注意','学習中','定着','習得']:appLang==='id'?['BELUM','KRITIS','BELAJAR','MANTAP','DIKUASAI']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  const prevKanji=pos>0?bad[pos-1].kanji:null;
  const nextKanji=(pos>=0&&pos<bad.length-1)?bad[pos+1].kanji:null;
  const chipsHtml=(typeof _wordMetaChipsHtml==='function')?_wordMetaChipsHtml(w,profName):'';
  const mkHtml=(typeof markSelectorHtml==='function')?markSelectorHtml(w.kanji,'sm-pop-mk-bar'):'';

  let ov=document.getElementById('sm-word-pop-ov'), fresh=!ov;
  if(fresh){ ov=document.createElement('div'); ov.id='sm-word-pop-ov'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':''); }
  ov.innerHTML=`<div class="kl-box kl-pop k${t}" role="dialog" aria-modal="true" aria-label="${ipEsc(w.kanji)}">
    <div class="kl-box-h"><span class="kl-box-t">${L('MISSED','間違い','SALAH')} · ${entry.n}×</span><span class="kl-box-s">${profName?ipEsc(profName)+' · ':''}${pos+1} / ${bad.length}</span></div>
    <div class="kl-dt">
      <div class="kl-dh"><div><div class="kl-bk">${ipEsc(w.kanji)}</div>${w.hira?`<span class="kl-by">${ipEsc(w.hira)}</span>`:''}</div><span class="mm-chip kl-tg">${tl[t-1]}</span></div>
      ${w.arti?`<div class="kl-ba">${ipEsc(w.arti)}</div>`:''}
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(w.correct||0)}</b>${L('CORRECT','正解','BENAR')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(w.wrong||0)}</b>${L('WRONG','不正解','SALAH')}</span>
        <span><b>${un?'–':cs}</b>${un?'':'/50'} ${L('SCORE','スコア','SKOR')}</span>
      </div>
      ${chipsHtml}
      ${mkHtml}
      ${hasExpl?`<div class="kl-ex">${ipEsc(w.expl)}</div>`:''}
      <button type="button" class="mm-btn ghost st-sm" id="sm-pop-expl">${ipIcon('edit')} ${hasExpl?L('EDIT NOTE','解説を編集','EDIT CATATAN'):L('ADD NOTE','解説を追加','TAMBAH CATATAN')}</button>
    </div>
    <div class="kl-pop-nav"><button type="button" class="mm-btn ghost" id="sm-pop-prev"${prevKanji?'':' disabled'}>◄ ${L('PREV','前','SEBELUM')}</button><button type="button" class="mm-btn ghost" id="sm-pop-next"${nextKanji?'':' disabled'}>${L('NEXT','次','LANJUT')} ►</button></div>
    <div class="kl-acts"><button type="button" class="mm-btn dark" id="sm-pop-x">${ipIcon('check')} ${L('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  if(fresh){
    window._smPopClose=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'smword'):(()=>{ov.remove();});
    ov.addEventListener('keydown',e=>{ if(e.key==='Escape'&&window._smPopClose) window._smPopClose(); });
  }
  const refreshAll=()=>{ _spRefreshWrongWrap(); openMissedWordPopup(entry.kanji); };
  ov.querySelector('#sm-pop-x').addEventListener('click',()=>{ if(window._smPopClose) window._smPopClose(); });
  ov.querySelector('#sm-pop-prev').addEventListener('click',()=>{ if(prevKanji) openMissedWordPopup(prevKanji); });
  ov.querySelector('#sm-pop-next').addEventListener('click',()=>{ if(nextKanji) openMissedWordPopup(nextKanji); });
  ov.querySelector('#sm-pop-expl').addEventListener('click',()=>{
    if(typeof openExplEditor==='function'){
      openExplEditor(w,{onSave:()=>{ refreshAll(); if(typeof _showToast==='function') _showToast(L('✓ NOTE UPDATED','✓ 解説を更新しました','✓ CATATAN DIPERBARUI')); }});
    }
  });
  const mkBar=ov.querySelector('.sm-pop-mk-bar');
  if(mkBar) mkBar.addEventListener('click',e=>{
    const btn=e.target.closest('.mk-pill'); if(!btn) return;
    const type=btn.getAttribute('data-mk-type');
    const next=toggleWordMark(w.kanji,type);
    const info=getMarkInfo(next);
    if(typeof _showToast==='function') _showToast(info?`✓ ${info.icon} ${isJP?info.jp:info.en}`:(isJP?'☆ マーク解除':'☆ UNMARKED'), info?info.color:'#64748b');
    refreshAll();
  });
  ov.scrollTop=0;
}
function spRetryBtnHtml(again){
  if(!again||!spWrongList().length) return '';
  return `<button class="mm-btn dark" data-sp-act="retry-wrong">${_spL('RETRY MISSED ONLY','間違いだけ再挑戦')}</button>`;
}
function spRetryWrong(){
  const bad=new Set(spWrongList().map(r=>r.kanji));
  const src=(_lastStartConfig&&_lastStartConfig.sourceWords)||[];
  const list=src.filter(w=>bad.has(w.kanji)); if(!list.length) return;
  sessionWords=[...list]; sessionSourceWords=[...list]; sessionPool=[...list];
  window._simDrillNext=similarDrillMode; window._simDrillKanji=new Set(list.map(w=>w.kanji));
  startGame(_lastStartConfig.rawType);
}

/* ── 15. Target harian ────────────────────────────────── */
function spSeenToday(){
  const e=(globalStats.dailyLog||[]).find(x=>x.d===todayKey());
  return e&&Array.isArray(e.seen)?e.seen.length:0;
}
function spRingSvg(pct){
  const p=Math.max(0,Math.min(100,pct));
  return `<svg viewBox="0 0 36 36" class="sp-ring" aria-hidden="true"><circle cx="18" cy="18" r="15.9" class="bg"/><circle cx="18" cy="18" r="15.9" class="fg${p>=100?' done':''}" stroke-dasharray="${p} 100" pathLength="100"/></svg>`;
}
function spGoalLineHtml(){
  const n=spSeenToday(), t=dailyGoal.target, ok=n>=t;
  return `<div class="sp-goalline${ok?' ok':''}">${ok?'✓ ':''}${_spL('DAILY TARGET','今日の目標')} ${n}/${t}</div>`;
}
function spMenuHtml(){
  const n=spSeenToday(), t=dailyGoal.target, pct=Math.round(n/t*100), L=_spL;
  const due=spDueTotal(), pick=spDuePick();
  let simN=0; _spProfs().forEach(p=>{ simN+=spSimilarPool(p).length; });
  return `<div class="sp-panel">
    <div class="sp-goal">${spRingSvg(pct)}<div class="sp-goal-t"><b>${n}<small>/${t}</small></b><span>${L('words today','今日の単語')}${pct>=100?' ✓':''}</span></div>
      <div class="sp-goal-b"><button class="sp-mini" data-sp-act="goal-cycle">${L('TARGET','目標')} ${t}</button><button class="sp-mini${dailyGoal.remind?' on':''}" data-sp-act="remind">${L('REMIND','通知')} ${dailyGoal.remind?'ON':'OFF'}</button></div></div>
    <div class="sp-btns">
      <button class="sp-btn${due?' hot':''}" data-sp-act="due"><b>${L('DUE TODAY','今日の復習')}</b><em>${due?due+(pick?' · '+pick.name:''):L('all clear','なし')}</em></button>
      <button class="sp-btn" data-sp-act="similar"><b>${L('TELL APART','見分け')}</b><em>${simN?simN+' '+L('words','語'):L('no codes','なし')}</em></button>
    </div></div>`;
}
function spMaybeRemind(){
  try{
    if(!dailyGoal.remind||dailyGoal.lastRemind===todayKey()||new Date().getHours()<17) return;
    const n=spSeenToday(); if(n>=dailyGoal.target) return;
    dailyGoal.lastRemind=todayKey(); spSaveGoal();
    const msg=_spL(`Daily target: ${n}/${dailyGoal.target} words — keep going!`,`今日の目標: ${n}/${dailyGoal.target}語`);
    _showToast(msg,'#8f4a00');
    if('Notification' in window&&Notification.permission==='granted') new Notification('Kotoba Trainer',{body:msg});
  }catch(e){}
}
const _spRenderMenu=renderMenu;
renderMenu=function(){
  window._simDrillNext=false;
  const r=_spRenderMenu.apply(this,arguments);
  spMaybeRemind(); return r;
};

/* ── 17. Statistik yang bisa ditindaklanjuti ──────────── */
function spWeakWords(profName,n){
  const p=profiles[profName]; if(!p) return [];
  return p.words.filter(w=>(w.wrong||0)>=1&&(w.correct||0)+(w.wrong||0)>=2)
    .map(w=>({w,s:((w.wrong||0)+0.5)/((w.correct||0)+(w.wrong||0)+1)+(w.isLeech?0.2:0)}))
    .sort((a,b)=>b.s-a.s).slice(0,n||SP_WEAK_N).map(x=>x.w);
}
function spWeakCardHtml(idx){
  const L=_spL, cp=currentProfile&&profiles[currentProfile]?currentProfile:null; if(!cp) return '';
  const weak=spWeakWords(cp), due=spDueWords(cp).length;
  const rows=weak.map(w=>{ const t=(w.correct||0)+(w.wrong||0), acc=Math.round((w.correct||0)/t*100);
    return `<li><b>${_wiEsc(w.kanji)}</b><em>${_wiEsc(w.arti)}</em><span class="sp-acc" style="--a:${acc}%">${acc}% · ${w.wrong}✗</span></li>`; }).join('');
  return ipSec(idx,L('ACT ON IT','今すぐ対策'),cp)
    +`<div class="sp-act">
      <div class="sp-act-row"><span>${L('Due now','今日の復習')}: <b>${due}</b></span><button class="sp-mini on" data-sp-act="due">${L('START DUE','復習開始')}</button></div>
      ${weak.length?`<div class="sp-act-h">${L(`${weak.length} weakest words`,`苦手 ${weak.length} 語`)}</div><ul class="sp-weak">${rows}</ul>
      <button class="mm-btn dark" data-sp-act="weak">${L('DRILL THESE WORDS','この単語を練習')}</button>`
      :`<div class="sp-act-h">${L('No weak words yet — answer a few more.','まだ苦手な単語はありません。')}</div>`}
    </div>`;
}
function spStartWeak(){
  if(!currentProfile) return; const list=spWeakWords(currentProfile);
  if(list.length) spLaunch(currentProfile,list,false);
}

/* ── satu listener untuk semua tombol data-sp-act & missed-word ── */
document.addEventListener('click',function(e){
  const wBtn=e.target.closest&&e.target.closest('[data-sp-word]');
  if(wBtn){
    if(window._smLock) return;
    e.preventDefault(); e.stopPropagation();
    if(typeof _SFX!=='undefined'&&_SFX.click) try{ _SFX.click(); }catch(x){}
    openMissedWordPopup(wBtn.getAttribute('data-sp-word'));
    return;
  }
  const b=e.target.closest&&e.target.closest('[data-sp-act]'); if(!b) return;
  const act=b.getAttribute('data-sp-act');
  if(act==='retry-wrong'&&window._smLock) return;
  e.preventDefault(); e.stopPropagation();
  if(typeof _SFX!=='undefined'&&_SFX.click) try{ _SFX.click(); }catch(x){}
  if(act==='due') spStartDue();
  else if(act==='similar') spStartSimilar();
  else if(act==='weak') spStartWeak();
  else if(act==='retry-wrong') spRetryWrong();
  else if(act==='open-wrong-all') openAllMissedWordsModal();
  else if(act==='goal-cycle'){ dailyGoal.target=SP_GOALS[(SP_GOALS.indexOf(dailyGoal.target)+1)%SP_GOALS.length]; spSaveGoal(); renderMenu(); }
  else if(act==='remind'){
    dailyGoal.remind=!dailyGoal.remind; dailyGoal.lastRemind=''; spSaveGoal();
    if(dailyGoal.remind&&'Notification' in window&&Notification.permission==='default') try{ Notification.requestPermission(); }catch(x){}
    renderMenu();
  }
},true);
