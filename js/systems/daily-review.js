const DAILY_REVIEW_SIZES=[50,100,150,200];
const DAILY_REVIEW_MIN_POOL=10; // need at least this many previously-seen kotoba before the mission unlocks at all (gates the 50 tier)
// How many previously-seen kotoba the database needs before each larger session size unlocks.
// e.g. under 30 seen kotoba → only the 50-word tier is selectable; 100 needs 30+, 150 needs 60+, 200 needs 100+.
const DAILY_REVIEW_SIZE_UNLOCK={50:DAILY_REVIEW_MIN_POOL,100:30,150:60,200:100};

// Stable-ish identity for a kotoba word within a profile's word list (no dedicated id field on words).
function _drmWordKey(w){return (w.kanji||'')+'␟'+(w.hira||'');}

// Which of the 4 session-size tiers are actually selectable given how many previously-seen
// kotoba are available right now.
function _drmUnlockedSizes(poolCount){
  return DAILY_REVIEW_SIZES.filter(sz=>poolCount>=(DAILY_REVIEW_SIZE_UNLOCK[sz]||sz));
}

// Resolves the player's saved size preference against what's actually unlocked for the
// current pool — falls back to the closest unlocked tier so the toggle never points at a
// size the player can't actually play.
function getDailyReviewSelectedSize(poolCount){
  let unlocked=_drmUnlockedSizes(poolCount);
  if(!unlocked.length) return DAILY_REVIEW_SIZES[0];
  if(unlocked.includes(dailyReviewSelectedSize)) return dailyReviewSelectedSize;
  return unlocked[unlocked.length-1];
}
function setDailyReviewSelectedSize(sz){
  if(!DAILY_REVIEW_SIZES.includes(sz)) return;
  dailyReviewSelectedSize=sz;
  saveAll();
}

// ── Which profile's word database to pull from ──
// `currentProfile` is an in-memory-only variable (never saved to localStorage),
// so it's null on every fresh page load until an operator is explicitly
// played via the Profile screen — even though that operator's word history
// (correct/wrong/coreScore) is already sitting in `profiles` in localStorage.
// The Missions & Achievements hub (and this mission) is reachable straight
// from the main menu without ever visiting the Profile screen, so without
// this fallback the mission always looked "empty" until the player happened
// to deploy + play a session first. Resolve a sensible profile automatically
// instead: an explicit override the player picked here, else the currently
// loaded operator, else whichever operator was played most recently, else
// the only operator that exists.
function _resolveDailyReviewProfileName(){
  if(_dailyReviewProfileOverride&&profiles[_dailyReviewProfileOverride]) return _dailyReviewProfileOverride;
  if(currentProfile&&profiles[currentProfile]) return currentProfile;
  if(sessionHistory&&sessionHistory.length){
    let last=sessionHistory.find(h=>h.profile&&profiles[h.profile]);
    if(last) return last.profile;
  }
  let names=Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object');
  if(names.length===1) return names[0];
  return null;
}

// Loads a profile's word data into the live `currentProfile`/`words` globals —
// the same state selectProfile() sets up — so every other part of the app
// (XP attribution, notes in the summary, achievements, etc.) behaves exactly
// as if the player had played that operator normally.
function _dailyReviewAdoptProfile(name){
  let p=profiles[name];
  if(!p||typeof p!=='object') return false;
  if(!Array.isArray(p.words)) p.words=[];
  currentProfile=name;
  words=[...p.words];
  return true;
}

function getDailyReviewPool(nameOverride){
  let name=nameOverride||_resolveDailyReviewProfileName();
  if(!name||!profiles[name]) return [];
  // Only trust the live `words` array when it actually belongs to the resolved
  // profile (i.e. that operator is the one loaded this session) — otherwise
  // read straight from the profile's own persisted word list.
  let srcWords=(currentProfile===name&&words&&words.length)?words:(profiles[name].words||[]);
  return srcWords.filter(w=>isCoreDataKotoba(w)); // "seen" (has correct/wrong data) — covers both half-learned and fully mastered kotoba
}

// The day's actual kotoba selection for the Daily Review Mission. Picked ONCE per calendar
// day (weighted toward weak points via _weightedPickWeak) and cached on dailyReviewMission.words
// so it stays put across re-renders/visits — then thrown away and re-picked from scratch the
// next time ensureDailyReviewMission() sees a new date, giving a true daily reshuffle instead
// of the same weak-point words surfacing over and over. Also re-rolls (same day) if the player
// toggles the size selector to a different tier.
function getDailyReviewSelection(nameOverride){
  ensureDailyReviewMission();
  let pool=getDailyReviewPool(nameOverride);
  if(!pool.length) return [];
  let desired=Math.min(getDailyReviewSelectedSize(pool.length),pool.length);
  if(dailyReviewMission.words&&dailyReviewMission.words.length&&dailyReviewMission.size===desired){
    let byKey={};
    pool.forEach(w=>{byKey[_drmWordKey(w)]=w;});
    let sel=dailyReviewMission.words.map(k=>byKey[k]).filter(Boolean);
    if(sel.length===dailyReviewMission.words.length) return sel; // cached set still fully resolves — reuse it
    // Some stored keys no longer resolve (profile/word-list changed underneath us) — fall through and reroll.
  }
  let sample=_weightedPickWeak(pool,desired);
  dailyReviewMission.size=desired;
  dailyReviewMission.words=sample.map(_drmWordKey);
  saveAll();
  return sample;
}

// Weighted random sample WITHOUT replacement, biased toward low coreScore
// (weak points), via the Efraimidis–Spirakis A-Res algorithm: give every
// candidate a random key raised to the power 1/weight, then take the top N
// keys. A much heavier weight makes a word far likelier to be picked, but
// nothing is ever fully excluded — stronger words can still show up.
function _weightedPickWeak(pool,n){
  if(pool.length<=n) return pool.slice();
  let keyed=pool.map(w=>{
    let score=getCoreScore(w);
    let weight=Math.max(1,Math.pow(51-score,1.6)); // lower score (weaker) => much bigger weight
    let u=Math.random()||1e-9;
    return {w,key:Math.pow(u,1/weight)};
  });
  keyed.sort((a,b)=>b.key-a.key);
  return keyed.slice(0,n).map(k=>k.w);
}

function startDailyReviewMission(){
  ensureDailyReviewMission();
  let isJP=appLang==='jp';
  if(dailyReviewMission.done){
    alert(isJP?'今日のデイリー復習ミッションは既に完了しています。':"Today's Daily Review Mission is already complete.");
    return;
  }
  let profName=_resolveDailyReviewProfileName();
  if(!profName){
    alert(isJP?'先にプロフィールを選択してください（プロフィール未選択）。':'Select a profile first — none selected.');
    return;
  }
  if(currentProfile!==profName) _dailyReviewAdoptProfile(profName);
  let pool=getDailyReviewPool();
  if(pool.length<DAILY_REVIEW_MIN_POOL){
    alert(isJP?`復習できる単語がまだ足りません（${DAILY_REVIEW_MIN_POOL}語以上プレイしてください）。`:`Not enough previously-seen kotoba yet — play at least ${DAILY_REVIEW_MIN_POOL} words first.`);
    return;
  }
  let sample=getDailyReviewSelection(profName);
  if(!sample.length){
    alert(isJP?`復習できる単語がまだ足りません（${DAILY_REVIEW_MIN_POOL}語以上プレイしてください）。`:`Not enough previously-seen kotoba yet — play at least ${DAILY_REVIEW_MIN_POOL} words first.`);
    return;
  }
  // ── Skip Custom Kotoba once for fixed Daily Review pool without wiping saved preference ──
  window._skipCustomKotobaOnce=true;
  isCustomMode=true;
  customPool=[...sample];
  sessionPool=[...customPool];
  sessionWords=shuffle([...customPool]);
  sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length;
  _dailyReviewMissionActive=true;
  _dailyReviewMissionSize=sessionWords.length;
  window._gameActive=false;
  renderMode();
}

/* ══════════════════════════════════════════════════════════
   DAILY REVIEW — gaya "Industrial Instrument Panel" (.mm-root + .st-/.dr- dari css/theme-stats.css)
   Pilih operator (bila >1) + jumlah kata, lihat kekuatan pool, lalu mulai. Ubah pilihan → isi menyapu masuk
   (render ulang internal, tidak menambah back-stack). Dibuka dari tombol DAILY REVIEW di Progress Hub (morph).
   ══════════════════════════════════════════════════════════ */
function renderDailyReviewSelect(){ _drRender(false); }

function _drRender(swap){
  ensureDailyReviewMission();
  const isJP=appLang==='jp';
  const L=(en,jp)=>isJP?jp:en;
  const hl=s=>`<b>${s}</b>`;
  const names=Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object');
  const profName=_resolveDailyReviewProfileName();
  const hadRoot=!!document.querySelector('.st-root');
  const head=(sum)=>`${ipHeader({sum:sum||[],crumbL:'ANKI ATTACK / DAILY REVIEW',crumbR:'INDEX',title:L('DAILY REVIEW','デイリー復習'),em:L('SESSION','セッション'),glyph:isJP?'復':'D',backId:'btn-back-drm',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}`;
  const wire=()=>{
    document.getElementById('btn-back-drm').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
    document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _drRender(false); });
  };

  /* ── belum ada operator ── */
  if(!profName){
    app.innerHTML=`<div class="mm-root st-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">${head()}
      <div class="st-body"><div class="st-ins">${L(`No profile yet — ${hl('create one')} and add some kotoba first.`,`プロフィールがまだありません — 先に${hl('プレイ')}してください。`)}</div>
      <div class="mm-list">${ipTile({label:isJP?'ゲームスタート':'START GAME',sub:isJP?'プロフィールを作成':'CREATE PROFILE',dark:true,wide:true,wm:'play',attr:'data-action="renderProfile"'})}</div></div>
      ${ipFooter('DAILY REVIEW // NO PROFILE')}</div></div>`;
    ipEnter(); wire(); return;
  }

  const pool=getDailyReviewPool(profName), poolCount=pool.length;
  const done=!!dailyReviewMission.done, locked=poolCount<DAILY_REVIEW_MIN_POOL;
  const r=new Date(); r.setHours(24,0,0,0); const ms=r-Date.now();
  const hL=Math.max(0,Math.floor(ms/3600000)), mL=Math.max(0,Math.floor((ms%3600000)/60000));
  const mult=getMissionRewardMult();
  const selSize=getDailyReviewSelectedSize(poolCount);
  const n=Math.min(selSize,poolCount);
  const xpPrev=Math.round(n*3*mult), coinPrev=Math.round(xpPrev*0.25);

  /* kekuatan pool: kritis / lemah / mantap / dikuasai (berdasarkan coreScore) */
  let c1=0,c2=0,c3=0,c4=0;
  pool.forEach(w=>{const s=getCoreScore(w); if(s<=10)c1++; else if(s<25)c2++; else if(s<37)c3++; else c4++;});
  const pc=x=>poolCount>0?(x/poolCount*100):0;
  const weakN=c1+c2;

  /* status satu kalimat */
  let insight;
  if(done) insight=L(`${hl('✓ COMPLETED')} for today · resets in ${hl(hL+'h '+mL+'m')}`,`${hl('✓ 完了')} · リセットまで ${hl(hL+'時間'+mL+'分')}`);
  else if(locked) insight=L(`Not enough words yet — ${hl(poolCount+'/'+DAILY_REVIEW_MIN_POOL)} seen. Play a few sessions first.`,`単語が足りません — ${hl(poolCount+'/'+DAILY_REVIEW_MIN_POOL)}。まずプレイしてください。`);
  else insight=L(`${hl(weakN)} weak words in your pool get picked ${hl('far more often')}. Reward for finishing — win or lose. Once a day.`,`苦手な${hl(weakN)}語が${hl('優先的に')}出題されます。結果に関わらず完了で報酬。1日1回。`);

  /* operator */
  const sw=names.length>1?`<div class="mm-pills">${names.map(nm=>`<button class="mm-pill${nm===profName?' on':''}" data-drm-prof="${ipEsc(nm)}">${ipEsc(nm)}</button>`).join('')}</div>`:'';

  /* 4 pilihan jumlah kata */
  const L4=['A','B','C','D'];
  const opts=DAILY_REVIEW_SIZES.map((sz,i)=>{
    const need=DAILY_REVIEW_SIZE_UNLOCK[sz]||sz, unl=poolCount>=need, on=sz===selSize&&unl&&!locked;
    const m=Math.min(sz,poolCount), xp=Math.round(m*3*mult), cn=Math.round(xp*0.25);
    const dis=done||locked||!unl;
    return ipTile({idx:L4[i],label:String(sz),sub:unl?`+${fmtNum(xp)} XP · +${fmtNum(cn)} ${L('COIN','コイン')}`:L(`NEEDS ${need}+ WORDS`,`${need}語以上必要`),
      dark:on&&!done,locked:dis&&!on,chips:(unl&&poolCount<sz)?`<span class="mm-chip">${L('ALL','全')} ${m}</span>`:'',
      attr:`data-dr-size="${sz}"${dis?' disabled':''}`,aria:sz+' words'});
  }).join('');

  /* tombol mulai */
  let go;
  if(done) go=`<button class="mm-btn ghost" disabled>✓ ${L('DONE FOR TODAY','本日は完了')}</button>`;
  else if(locked) go=`<button class="mm-btn ghost" disabled>${ipIcon('lock')||''}<span>${L('LOCKED','ロック中')} · ${poolCount}/${DAILY_REVIEW_MIN_POOL}</span></button>`;
  else go=`<button class="mm-btn dark dr-go" data-action="startDailyReviewMission">${ipIcon('play')}<span>${L('START REVIEW','復習スタート')} · ${n}</span><em>+${fmtNum(xpPrev)} XP · +${fmtNum(coinPrev)}</em></button>`;

  const poolHtml=poolCount?`<div class="mm-cell"><div class="st-card"><div class="st-vh lt"><span>${L('POOL STRENGTH','プール強度')}</span><span><b data-n="${poolCount}">${fmtNum(poolCount)}</b> ${L('WORDS','語')}</span></div>
      <div class="st-stack lt" role="img"><i class="c1" style="width:${pc(c1)}%"></i><i class="c2" style="width:${pc(c2)}%"></i><i class="c3" style="width:${pc(c3)}%"></i><i class="c4" style="width:${pc(c4)}%"></i><b></b></div>
      <div class="st-leg lt"><span class="k1">${L('CRITICAL','危険')} <b>${fmtNum(c1)}</b></span><span class="k2">${L('WEAK','苦手')} <b>${fmtNum(c2)}</b></span><span class="k3">${L('SOLID','安定')} <b>${fmtNum(c3)}</b></span><span class="k4">${L('MASTERED','習得')} <b>${fmtNum(c4)}</b></span></div></div></div>`:'';

  const body=`<div class="st-ins">${insight}</div>`
    +ipSec('01',L('PROFILE','プロフィール'),`${ipEsc(profName)}`)+sw
    +poolHtml
    +ipSec(poolHtml?'02':'02',L('WORD COUNT','出題数'),`${n} ${L('SELECTED','選択中')}`)
    +`<div class="mm-list two">${opts}</div>`+go;

  app.innerHTML=`<div class="mm-root st-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head([{v:fmtNum(poolCount),l:L('POOL','プール')},{v:fmtNum(weakN),l:L('WEAK','苦手')},{v:done?'✓':(hL+':'+String(mL).padStart(2,'0')),l:done?L('DONE','完了'):L('RESET','リセット')}])}
    <div class="st-body">${body}</div>
    ${ipFooter('DAILY REVIEW // '+(done?'COMPLETE':locked?'LOCKED':'READY'))}
  </div></div>`;
  ipEnter();
  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    const root=document.querySelector('.st-root'); root.classList.add('st-swap');
    [...root.querySelectorAll('.st-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,9)*45)+'ms'));
    setTimeout(()=>root.classList.remove('st-swap'),900);
  }
  if(typeof _stCountUp==='function') _stCountUp();
  wire();

  document.querySelectorAll('[data-drm-prof]').forEach(b=>b.addEventListener('click',()=>{
    const nm=b.getAttribute('data-drm-prof'); if(!profiles[nm]||nm===profName) return;
    _dailyReviewProfileOverride=nm; _drRender(true);
  }));
  document.querySelectorAll('[data-dr-size]').forEach(b=>b.addEventListener('click',()=>{
    const sz=parseInt(b.getAttribute('data-dr-size')); if(!sz||sz===dailyReviewSelectedSize||b.disabled) return;
    setDailyReviewSelectedSize(sz); _drRender(true);
  }));
}

/* ── CUSTOM GROUP PICK ── */
function renderCustomGroupPick(){
  if(!words.length){alert(appLang==='jp'?'単語がありません！':'No words available!');renderGroup();return;}
  let isJP=appLang==='jp';
  let total=words.length;
  let size=25;
  // Build group cards
  let groupCards='';
  for(let s=0;s<total;s+=size){
    let e=Math.min(s+size,total);
    let _bp4=getBlockProgress(s,e),pct=_bp4.pct,rank=getRankStyle(_bp4);
    let gid='grp-'+s+'-'+e;
    let count=e-s;
    groupCards+=`<div class="cgp-card" id="${gid}" data-start="${s}" data-end="${e}" onclick="cgpToggle('${gid}',${s},${e})" style="background:var(--bg-card);border:2px solid var(--border);padding:10px 12px;cursor:pointer;user-select:none;position:relative;overflow:hidden;transition:all 0.15s;clip-path:polygon(6px 0%,100% 0%,100% calc(100% - 6px),calc(100% - 6px) 100%,0% 100%,0% 6px);">
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="cgp-check" id="chk-${gid}" style="width:18px;height:18px;border:2px solid var(--border);flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:12px;transition:all 0.15s;"></div>
        <div style="flex:1;min-width:0;">
          <div style="font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;color:var(--text-bright);letter-spacing:1px;">${s+1}–${e} <span style="font-size:10px;color:var(--text-dim);font-family:'Share Tech Mono',monospace;letter-spacing:1px;">(${count} ${isJP?'語':'words'})</span></div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:4px;">
            <div style="flex:1;min-width:0;height:3px;background:var(--border);overflow:hidden;"><div style="height:100%;width:${pct}%;background:${rank.color};box-shadow:0 0 4px ${rank.color};transition:width 0.4s;"></div></div>
            <div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:${rank.color};letter-spacing:1px;white-space:nowrap;flex-shrink:0;">${pct}%${rank.emoji}</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  app.innerHTML=`<div class="container">
    <div class="ark-header">
      <button class="back" data-action="goBack">${isJP?'戻る':'BACK'}</button>
      <div class="ark-title">${isJP?'グループ <span>選択</span>':'Custom <span>Group Pick</span>'}</div>
    </div>

    <div class="ark-section" style="color:var(--blue);">⊞ ${isJP?'グループを選択':'SELECT GROUPS'}</div>
    <div style="background:var(--bg-card);border:1px solid var(--border);border-left:3px solid var(--blue);padding:10px 14px;margin-bottom:10px;font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--text-dim);line-height:1.7;">
      ${isJP
        ? '25問単位のグループを複数選択してください。<br>選択後、<span style="color:var(--accent);">1セッションの出題数</span>を設定できます。'
        : 'Pick any groups of 25 words. You can combine as many as you like.<br>Then set <span style="color:var(--accent);">how many words</span> you want per session.'}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;">
      ${groupCards}
    </div>

    <div style="display:flex;gap:8px;margin-bottom:14px;">
      <button onclick="cgpSelectAll()" style="flex:1;justify-content:center;font-size:11px;padding:7px;border-color:var(--border);color:var(--text-dim);">☑ ${isJP?'全選択':'SELECT ALL'}</button>
      <button onclick="cgpClearAll()" style="flex:1;justify-content:center;font-size:11px;padding:7px;border-color:var(--border);color:var(--text-dim);">☐ ${isJP?'全解除':'CLEAR ALL'}</button>
    </div>

    <div id="cgp-count-panel" style="display:none;background:var(--bg-card);border:1px solid var(--border);border-top:3px solid var(--blue);padding:18px 16px;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%);margin-bottom:10px;">
      <div style="font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:3px;color:var(--blue);margin-bottom:12px;">
        ◈ ${isJP?'セッション出題数':'WORDS PER SESSION'} <span id="cgp-pool-label" style="color:var(--text-dim);"></span>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        <button id="cgp-minus10" style="width:52px;min-width:52px;justify-content:center;padding:8px 6px;font-size:13px;">−10</button>
        <button id="cgp-minus1"  style="width:44px;min-width:44px;justify-content:center;padding:8px 6px;font-size:13px;">−1</button>
        <div style="flex:1;text-align:center;">
          <div id="cgp-amt-display" style="font-family:'Rajdhani',sans-serif;font-size:52px;font-weight:700;color:var(--blue);line-height:1;text-shadow:0 0 20px rgba(58,114,176,0.5);">25</div>
          <div style="font-family:'Share Tech Mono',monospace;font-size:8px;color:var(--text-dim);letter-spacing:2px;margin-top:2px;">${isJP?'問':'WORDS'}</div>
        </div>
        <button id="cgp-plus1"   style="width:44px;min-width:44px;justify-content:center;padding:8px 6px;font-size:13px;">+1</button>
        <button id="cgp-plus10"  style="width:52px;min-width:52px;justify-content:center;padding:8px 6px;font-size:13px;">+10</button>
      </div>
      <input id="cgp-slider" type="range" min="1" max="25" value="25" style="margin-bottom:4px;">
      <div style="display:flex;justify-content:space-between;font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--text-dim);letter-spacing:1px;">
        <span>1</span><span id="cgp-slider-max">25</span>
      </div>
      <div id="cgp-toggle-row" style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;"></div>
    </div>

    <div id="cgp-empty-msg" style="display:none;background:rgba(201,64,64,0.07);border:1px solid rgba(201,64,64,0.3);border-left:3px solid var(--red);padding:10px 14px;font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--red);margin-bottom:10px;">
      ⚠ ${isJP?'グループを1つ以上選択してください':'Select at least one group to continue'}
    </div>

    <button id="cgp-deploy" onclick="startCustomGroupPick()" style="justify-content:center;font-size:16px;letter-spacing:3px;border-color:var(--blue);color:var(--blue);background:rgba(58,114,176,0.08);">
      ⊞ &nbsp;${isJP?'開始':'START REVIEW'}
    </button>
  </div>`;

  // State
  window._cgpSelected = new Set();
  window._cgpAmt = 25;
  window._cgpPoolSize = 0;

  function cgpRefreshCountPanel(){
    let total=0;
    window._cgpSelected.forEach(key=>{
      let [s,e]=key.split('-').map(Number);
      total+=Math.min(e,words.length)-s;
    });
    window._cgpPoolSize=total;
    let panel=document.getElementById('cgp-count-panel');
    let emptyMsg=document.getElementById('cgp-empty-msg');
    if(total===0){panel.style.display='none';emptyMsg.style.display='none';return;}
    emptyMsg.style.display='none';
    panel.style.display='';
    window._cgpAmt=Math.min(window._cgpAmt,total);
    if(window._cgpAmt<1)window._cgpAmt=Math.min(25,total);
    let slider=document.getElementById('cgp-slider');
    let display=document.getElementById('cgp-amt-display');
    let poolLabel=document.getElementById('cgp-pool-label');
    let sliderMax=document.getElementById('cgp-slider-max');
    slider.max=total;
    slider.value=window._cgpAmt;
    sliderMax.textContent=total;
    display.textContent=window._cgpAmt;
    poolLabel.textContent='('+(isJP?'プール:':'pool:')+' '+total+' '+(isJP?'語':'words')+ ')';
    // Build quick-pick toggles (multiples of 25 up to pool size)
    let toggleRow=document.getElementById('cgp-toggle-row');
    let toggles='';
    let steps=[25,50,75,100,125,150,200];
    steps.forEach(s=>{
      if(s<=total){
        let active=(window._cgpAmt===s);
        toggles+=`<button onclick="cgpSetAmt(${s})" style="flex:0 0 auto;padding:5px 10px;font-size:11px;width:auto;letter-spacing:1px;border-color:${active?'var(--blue)':'var(--border)'};color:${active?'var(--blue)':'var(--text-dim)'};background:${active?'rgba(58,114,176,0.15)':'transparent'};">${s}</button>`;
      }
    });
    // also add ALL option
    let allActive=(window._cgpAmt===total);
    toggles+=`<button onclick="cgpSetAmt(${total})" style="flex:0 0 auto;padding:5px 10px;font-size:11px;width:auto;letter-spacing:1px;border-color:${allActive?'var(--blue)':'var(--border)'};color:${allActive?'var(--blue)':'var(--text-dim)'};background:${allActive?'rgba(58,114,176,0.15)':'transparent'};">ALL</button>`;
    toggleRow.innerHTML=toggles;
  }

  window.cgpSetAmt=function(n){
    window._cgpAmt=Math.max(1,Math.min(window._cgpPoolSize,n));
    let slider=document.getElementById('cgp-slider');
    let display=document.getElementById('cgp-amt-display');
    if(slider)slider.value=window._cgpAmt;
    if(display)display.textContent=window._cgpAmt;
    cgpRefreshCountPanel();
  };

  window.cgpToggle=function(gid,s,e){
    let key=s+'-'+e;
    let card=document.getElementById(gid);
    let chk=document.getElementById('chk-'+gid);
    if(window._cgpSelected.has(key)){
      window._cgpSelected.delete(key);
      card.style.borderColor='var(--border)';
      card.style.background='var(--bg-card)';
      card.style.boxShadow='';
      if(chk){chk.style.borderColor='var(--border)';chk.style.background='';chk.style.color='';chk.textContent='';}
    } else {
      window._cgpSelected.add(key);
      card.style.borderColor='var(--blue)';
      card.style.background='rgba(58,114,176,0.08)';
      card.style.boxShadow='0 0 12px rgba(58,114,176,0.15)';
      if(chk){chk.style.borderColor='var(--blue)';chk.style.background='var(--blue)';chk.style.color='#fff';chk.textContent='✓';}
    }
    cgpRefreshCountPanel();
  };

  window.cgpSelectAll=function(){
    document.querySelectorAll('.cgp-card').forEach(card=>{
      let s=parseInt(card.dataset.start),e=parseInt(card.dataset.end);
      let key=s+'-'+e,gid=card.id;
      window._cgpSelected.add(key);
      card.style.borderColor='var(--blue)';
      card.style.background='rgba(58,114,176,0.08)';
      card.style.boxShadow='0 0 12px rgba(58,114,176,0.15)';
      let chk=document.getElementById('chk-'+gid);
      if(chk){chk.style.borderColor='var(--blue)';chk.style.background='var(--blue)';chk.style.color='#fff';chk.textContent='✓';}
    });
    cgpRefreshCountPanel();
  };

  window.cgpClearAll=function(){
    document.querySelectorAll('.cgp-card').forEach(card=>{
      let s=parseInt(card.dataset.start),e=parseInt(card.dataset.end);
      let key=s+'-'+e,gid=card.id;
      window._cgpSelected.delete(key);
      card.style.borderColor='var(--border)';
      card.style.background='var(--bg-card)';
      card.style.boxShadow='';
      let chk=document.getElementById('chk-'+gid);
      if(chk){chk.style.borderColor='var(--border)';chk.style.background='';chk.style.color='';chk.textContent='';}
    });
    cgpRefreshCountPanel();
  };

  // Slider + button listeners
  document.getElementById('cgp-slider').addEventListener('input',function(){
    window._cgpAmt=parseInt(this.value);
    document.getElementById('cgp-amt-display').textContent=window._cgpAmt;
    cgpRefreshCountPanel();
  });
  document.getElementById('cgp-minus10').addEventListener('click',()=>{window.cgpSetAmt(window._cgpAmt-10);});
  document.getElementById('cgp-minus1').addEventListener('click',()=>{window.cgpSetAmt(window._cgpAmt-1);});
  document.getElementById('cgp-plus1').addEventListener('click',()=>{window.cgpSetAmt(window._cgpAmt+1);});
  document.getElementById('cgp-plus10').addEventListener('click',()=>{window.cgpSetAmt(window._cgpAmt+10);});
}

function startCustomGroupPick(){
  let isJP=appLang==='jp';
  if(!window._cgpSelected||window._cgpSelected.size===0){
    let msg=document.getElementById('cgp-empty-msg');
    if(msg)msg.style.display='';
    return;
  }
  window._skipCustomKotobaOnce=false;
  isCustomMode=true;
  customPool=[];
  // Build pool from selected groups in order
  let keys=[...window._cgpSelected].sort((a,b)=>parseInt(a)-parseInt(b));
  keys.forEach(key=>{
    let [s,e]=key.split('-').map(Number);
    customPool.push(...words.slice(s,e));
  });
  // Shuffle then slice to requested amount
  sessionPool=[...customPool];
  let shuffled=shuffle([...customPool]);
  let amt=window._cgpAmt||shuffled.length;
  sessionWords=shuffled.slice(0,amt);
  sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length;
  renderMode();
}
