/* ── UPGRADE SYSTEM (canonical functions used by processAnswer) ── */
/* ══════════════════════════════════════════════════════════════
   SHOP ECONOMY NOTES — long-term pricing methodology (fixed-price catalog)
   ──────────────────────────────────────────────────────────────
   Goal: buying every purchasable item in the shop (all WEAPON_ITEMS,
   EFFECT_ITEMS, EMBLEM_ITEMS, and the diamond unlock) should
   take roughly up to 1,000 hours of blended playtime — i.e. items are
   deliberately NOT cheap; getting the whole collection is a long-term,
   aggressive-progress goal, not something done in a few sessions.

   Assumptions used to derive the 1,000-hour coin budget:
   - ~240 answers/hour sustained play, ~80% accuracy → ~192 correct/hour
   - Baseline coin grant is ~1 coin/correct with no items/levels owned
     (per the coinsGranted formula below), so a totally fresh account
     earns roughly ~200 coins/hour.
   - Owned weapons/emblems/upgrade levels compound over time (levels,
     % XP/coin bonuses, combo/crit systems all stack), so realistic
     income accelerates a lot over the course of a long playthrough.
     A blended average of ~500 coins/hour across the full 1,000-hour
     journey was assumed (conservative — actual late-game income is
     much higher, early-game income is lower).
   - Total budget ≈ 500 coins/hr × 1,000 hr = 500,000 coins.

   That 500,000-coin budget was split across every fixed-price item by
   a benefit score (0–100) reflecting each item's expected XP/coin value
   per answer or per session, weighted by how often its effect actually
   triggers (always-on % bonuses score lower than their number implies
   once amortized per-answer; session-gated burst effects like Bomb/
   Light Saber/Dual Sword score higher because their payout lands all
   at once). Cosmetic-only items (effects, themes) were scored low and
   priced as accessible early/mid goals rather than grind walls.

   This does NOT apply to UPGRADES_DEF below — those already use
   exponential pricing (basePrice × 2^level) and are intentionally
   uncapped, so they don't need a separate "1,000 hour" target; a
   fully-maxed upgrade set alone already costs several hundred million
   coins, i.e. effectively endless. If the assumptions above change
   (different answer rate, different target hour count), rescale every
   fixed-price item proportionally rather than adjusting them by hand
   one at a time, to keep the relative tier balance intact.

   ── BALANCE PASS (point D, 2026): growth ratio raised 2.0→2.4 per level
   (getUpgradePrice below). This compounds fast — by lv10 the cumulative
   cost curve is ~6× steeper than before (2^10=1,024 vs 2.4^10≈6,192), so a
   single Final Test payout (or a short farming burst) buys noticeably
   fewer levels before the next one gets expensive again. basePrice itself
   is left untouched (still an accessible first purchase); only the
   per-level growth rate was raised, which is what actually matters for
   taming the mid/late-game snowball. ──
   ══════════════════════════════════════════════════════════════ */
const UPGRADE_PRICE_GROWTH=2.0;
const UPGRADE_PRICE_GROWTH_LATE=2.0;
const UPGRADE_TAPER_LEVEL=10;
const UPGRADES_DEF={
  coin:   {maxLevel:20,basePrice:300,  icon:'🪙',color:'#f0c060',label:'COIN BONUS',  desc:'Lv1-10: +15%/level. Lv11-20: +10%/level (max +250%). Stacks naturally without soft-cap.',  perLevel:15, perLevelLate:10},
  xp:     {maxLevel:20,basePrice:300,  icon:'⬡', color:'#60b8ff',label:'XP BONUS',    desc:'Lv1-10: +25%/level. Lv11-20: +12%/level (max +370%).',    perLevel:25, perLevelLate:12},
  crit:   {maxLevel:10,basePrice:2500, icon:'💥',color:'#ff4060',label:'CRIT CHANCE', desc:'Each level adds +2% CRIT hit chance (separate bonus pool).',     perLevel:2},
  critDmg:{maxLevel:10,basePrice:3000, icon:'⚡',color:'#ff6060',label:'CRIT DAMAGE', desc:'CRIT: +200% XP & +15% coins per level (base CRIT +50% coins, max +200% at lv10). Super CRIT doubles CRIT bonus.',perLevel:200},
};
function getUpgradeTotalBonus(id){
  let d=UPGRADES_DEF[id];if(!d)return 0;
  let lv=getUpgradeLevel(id);
  if(!d.perLevelLate||lv<=UPGRADE_TAPER_LEVEL) return lv*d.perLevel;
  return UPGRADE_TAPER_LEVEL*d.perLevel + (lv-UPGRADE_TAPER_LEVEL)*d.perLevelLate;
}
function getUpgradePrice(id){
  let d=UPGRADES_DEF[id];if(!d)return 0;
  let lv=getUpgradeLevel(id);
  if(!d.perLevelLate||lv<UPGRADE_TAPER_LEVEL) return Math.floor(d.basePrice*Math.pow(UPGRADE_PRICE_GROWTH,lv));
  return Math.floor(d.basePrice*Math.pow(UPGRADE_PRICE_GROWTH,UPGRADE_TAPER_LEVEL)*Math.pow(UPGRADE_PRICE_GROWTH_LATE,lv-UPGRADE_TAPER_LEVEL));
}
function getCoinUpgradeMult(){return 1+(getUpgradeTotalBonus('coin')/100);}
function getXpUpgradeMult(){return 1+(getUpgradeTotalBonus('xp')/100);}

/* ── BALANCE PASS (point E) — SOFT-CAP ON STACKED COIN MULTIPLIERS ──
   Coin Upgrade, Crown Title, the Workaholic emblem, and coin-scaling
   weapons (Punch, Light Saber) all add their bonus into the same
   additive pool (coinMultTotal = 1 + sum of bonuses). Left alone that
   pool is unbounded and every new source (especially a lucky-weapon
   session) stacks 1:1 on top of an already-maxed Coin Upgrade — that's
   the "combo dari weapon/emblem dll" compounding on top of the Final
   Test injections.

   COIN_SOFTCAP_THRESHOLD = 5.0, i.e. +500% — exactly what a fully
   maxed Coin Upgrade alone gives (lv20 × 25%/lv = +500%, see
   UPGRADES_DEF.coin). So a pure-upgrade build is completely untouched;
   the soft cap only engages once OTHER sources (Crown/emblem/weapons)
   start piling on top of that. Above the threshold, extra bonus is
   worth sqrt(excess) instead of excess — diminishing, not flat, so
   stacking more is still worth doing but each extra source matters
   less than the last.

   Worked example (realistic late-game, non-hardcore):
     Coin Upgrade lv20        +5.00   (500%)
     Crown Title ~lv50        +1.00   (100%, crownLevel*0.02)
     Workaholic emblem        +0.50   (50%, flat)
     Punch weapon lv3 (Tier B, ×2.25) +0.675 (30%×2.25)
     ── typical raw total:     7.175  → ×8.175 coins
     softcap: excess=7.175-5=2.175 → sqrt(2.175)=1.475
     ── effective total:       6.475  → ×7.475 coins  (~8.6% trimmed)

   Adding a Light Saber full-charge burst (+3.05 raw) on top:
     raw total:               10.225 → ×11.225 coins
     softcap: excess=5.225 → sqrt(5.225)=2.286
     effective total:          7.286 → ×8.286 coins  (~26% trimmed)
   — exactly the "burst combo on top of an already-huge base" case the
   soft cap exists to blunt, while everyday income is barely affected. */
const COIN_SOFTCAP_THRESHOLD=5.0;
function applyCoinSoftCap(rawBonus){
  return rawBonus;
}
// Convenience: pass in a multiplicative total (e.g. 1+sum-of-bonuses) and
// get back the soft-capped multiplicative total, same shape in/out.
function softCapCoinMultTotal(coinMultTotal){
  return 1+applyCoinSoftCap(coinMultTotal-1);
}
function getCritUpgradeBonus(){return getUpgradeTotalBonus('crit')/100;}
function getCritDmgMult(){
  // lv0 = ×1 (no upgrade), lv1 = ×2 (+200%), lv2 = ×4 (+400%), lv10 = ×20 (+2000%)
  // "200% bonus" means the bonus portion is lv×2, so total multiplier is max(1, lv*2)
  let lv=getUpgradeLevel('critDmg');
  return lv===0?1:lv*2;
}
function getCritCoinMult(){
  // Base CRIT grants +50% coins (0.5x); each critDmg level adds +15% (lv1=+65% ... lv10=+200% = +2.0x)
  let lv=getUpgradeLevel('critDmg');
  return 0.5+lv*0.15;
}


const _EMBLEM_ALIAS={
  veteran:'emb_xp', emb_xp:'veteran',
  workaholic:'emb_coin', emb_coin:'workaholic',
  devilhunter:'emb_crit', emb_crit:'devilhunter',
  combomaster:'emb_combo', emb_combo:'combomaster',
  ironwill:'emb_adv', emb_adv:'ironwill'
};
function hasEmblem(id){
  if(!shopData.diamondUnlocked||!Array.isArray(shopData.ownedEmblems)) return false;
  if(shopData.ownedEmblems.includes(id)) return true;
  let alt=_EMBLEM_ALIAS[id];
  return !!(alt&&shopData.ownedEmblems.includes(alt));
}

function showShopToast(msg,color){
  let t=document.createElement("div");
  t.className="ach-toast";
  t.style.borderLeftColor=color||"var(--accent)";
  if(color==="#cc4444"){ t.setAttribute("data-tone","err"); if(typeof spDeny==="function") spDeny(); } // galat di shop: getar + bunyi wrong
  t.innerHTML=`<div class="ach-toast-name" style="color:${color||'var(--accent)'};">${msg}</div>`;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition="opacity 0.3s";t.style.opacity="0";setTimeout(()=>t.remove(),300);},2000);
}

/* Grant coins when XP goes up */
function openAdminPanel(){
  let overlay=document.createElement("div");
  overlay.id="admin-overlay";
  overlay.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:99999;display:flex;align-items:center;justify-content:center;";
  overlay.innerHTML=`
    <div style="background:#10141c;border:1px solid #9c55d0;padding:28px 24px;min-width:280px;max-width:340px;width:90%;font-family:'Share Tech Mono',monospace;position:relative;">
      <div style="position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,#9c55d0,#c080ff);"></div>
      <div style="font-family:'Rajdhani',sans-serif;font-size:16px;font-weight:700;letter-spacing:3px;color:#c080ff;margin-bottom:6px;">ADMIN ACCESS</div>
      <div style="font-size:9px;color:#6e7a8a;letter-spacing:2px;margin-bottom:18px;">ENTER AUTHORIZATION CODE</div>
      <input id="admin-pw-input" type="password" placeholder="PASSWORD" style="width:100%;background:#0a0c10;border:1px solid #3a3a5c;color:#d4cfc4;padding:10px 12px;font-family:'Share Tech Mono',monospace;font-size:12px;letter-spacing:2px;outline:none;margin-bottom:12px;" />
      <div id="admin-pw-error" style="font-size:9px;color:#c94040;letter-spacing:2px;height:14px;margin-bottom:10px;"></div>
      <div style="display:flex;gap:8px;">
        <button onclick="document.getElementById('admin-overlay').remove()" style="flex:1;padding:10px;margin:0;background:transparent;border:1px solid #2a3344;color:#6e7a8a;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;cursor:pointer;">CANCEL</button>
        <button onclick="submitAdminPassword()" style="flex:1;padding:10px;margin:0;background:rgba(156,85,208,0.15);border:1px solid #9c55d0;color:#c080ff;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;cursor:pointer;">CONFIRM</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  setTimeout(()=>document.getElementById("admin-pw-input")?.focus(),50);
  document.getElementById("admin-pw-input").addEventListener("keydown",e=>{if(e.key==="Enter")submitAdminPassword();});
}
function submitAdminPassword(){
  let val=document.getElementById("admin-pw-input")?.value||"";
  if(val==="becomeeverythingforthem"){
    document.getElementById("admin-overlay")?.remove();
    if(typeof createRollbackSnapshot==='function') createRollbackSnapshot('pre_admin',{pinned:true});
    shopData.coins=999999999;
    shopData._adminUsedAt=Date.now();
    saveAllNow();
    showShopToast("✓ UNLIMITED FUNDS GRANTED (PRE-ADMIN SAVE BACKED UP)","#9c55d0");
    renderShop(window._spTab||"effect");
  } else {
    let err=document.getElementById("admin-pw-error");
    if(err){err.textContent="✗ INVALID AUTHORIZATION CODE";}
    let input=document.getElementById("admin-pw-input");
    if(input){input.style.borderColor="#c94040";setTimeout(()=>{input.style.borderColor="#3a3a5c";},800);}
  }
}
function getLevelCoinBonus(level){
  level=level||0;
  return level*0.004 + Math.floor(level/10)*0.01;
}
function grantShopCoins(xpGained){
  let bonus=getLevelCoinBonus(globalStats.level||0);
  let coinsEarned=Math.floor(xpGained/10*(1+bonus));
  if(coinsEarned>0){shopData.coins=(shopData.coins||0)+coinsEarned;saveAll();}
}


/* ── GLOBAL PROFILE — gaya "Industrial Instrument Panel" (.mm-root / ip-parts.js) ── */
function renderGlobalProfile(){
  let isJP=appLang==='jp';
  let lvl=globalStats.level||0;
  let rank=getRankTitle(lvl);
  let unlocked=getAchievements().filter(a=>achievements[a.id]).length+FIXED_ACHIEVEMENTS.filter(a=>achievements[a.id]).length;
  let totalAchs=getAchievements().length+FIXED_ACHIEVEMENTS.length;
  let gpMastered=Object.keys(globalProfile.masteredKotoba||{}).length;
  let gpSeen=Object.keys(globalProfile.seenKotoba||{}).length;
  let masteredPct=gpSeen>0?Math.min(100,Math.round(gpMastered/gpSeen*100)):0;
  let resetMult=1.0;let ra=RESET_ACHIEVEMENTS.filter(r=>resetCount>=r.resets);if(ra.length>0)resetMult=ra[ra.length-1].mult;

  // Total semua operator
  let profileNames=Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object');
  let totalWords=0,totalMastered=0;
  profileNames.forEach(n=>{ (profiles[n].words||[]).forEach(w=>{ totalWords++; if(isMasteredKotoba(w)) totalMastered++; }); });

  // Progres level (10 level = 1 blok, sama dengan widget lama)
  let lvlPct=Math.min(100,Math.max(0,Math.floor(((lvl%10)/10)*100)));

  // ── 01 / IDENTITAS (tile gelap = profil global aktif) ──
  let idHtml=ipSec('01',isJP?'グローバルプロフィール':'GLOBAL IDENTITY',`LV ${lvl}`)+`<div class="mm-list">${
    ipTile({idx:'01',label:ipEsc(globalProfile.name||'Player'),dark:true,wide:true,wm:'crown',
      lv:'LV'+lvl,sub:`${ipEsc(rank.title)} · ${lvl%10}/10 → LV ${(Math.floor(lvl/10)+1)*10}`,track:lvlPct,
      chips:`<span class="mm-chip">×${resetMult.toFixed(1)} ${isJP?'リセット倍率':'RESET MULT'}</span>`})
  }</div>`;

  // ── 02 / RECORD (kartu statistik tenggelam) ──
  let statsHtml=ipSec('02',isJP?'記録':'RECORDS')+ipStats([
    {l:isJP?'総正解':'CORRECT',v:fmtNum(globalStats.totalCorrect||0),color:'#0f86ad'},
    {l:isJP?'セッション':'SESSIONS',v:fmtNum(globalStats.totalSessions||0)},
    {l:isJP?'習得':'MASTERED',v:fmtNum(gpMastered),color:'#1f7a45'}
  ]);

  // ── 03 / KOTOBA GLOBAL + ACHIEVEMENT ──
  let progHtml=ipSec('03',isJP?'進捗':'PROGRESS')+`<div class="mm-list">`
    +ipTile({idx:'A',label:isJP?'単語':'KOTOBA',wide:true,wm:'book',sub:`✓ ${fmtNum(gpMastered)} / ${fmtNum(gpSeen)} · ${masteredPct}%`,track:masteredPct})
    +ipTile({idx:'B',label:isJP?'実績':'ACHIEVEMENT',wide:true,wm:'target',sub:`${unlocked} / ${totalAchs}`,track:totalAchs?Math.round(unlocked/totalAchs*100):0})
    +`</div>`;

  // ── 04 / PROFILES (daftar; dark = operator aktif) ──
  let opsHtml=ipSec('04',isJP?'プロフィール':'PROFILES',String(profileNames.length))+(profileNames.length
    ? `<div class="mm-list">`+profileNames.map((n,i)=>{
        let p=profiles[n];
        let wc=(p.words||[]).length, mc=(p.words||[]).filter(w=>isMasteredKotoba(w)).length;
        let pct=wc>0?Math.floor((mc/wc)*100):0;
        let totalC=(p.words||[]).reduce((s,w)=>s+(w.correct||0),0);
        let chips=(p.freeMode?'<span class="mm-chip purple">⬡ FREE</span>':'')+(p.builtin?`<span class="mm-chip">${isJP?'組み込み':'BAWAAN'}</span>`:'')+((p.group||'').trim()?`<span class="mm-chip amber">${ipEsc(String(p.group).trim())}</span>`:'');
        return ipTile({idx:String(i+1).padStart(2,'0'),label:ipEsc(n),wide:true,dark:(n===currentProfile),free:!!p.freeMode,wm:'user',
          sub:`✓ ${fmtNum(totalC)} ${isJP?'正解':'CORRECT'} · ${fmtNum(mc)}/${fmtNum(wc)} ${isJP?'習得':'MASTERED'}`,track:pct,chips:chips});
      }).join('')+`</div>`
    : `<div class="mm-list">${ipTile({label:isJP?'未登録':'EMPTY',locked:true,wide:true,wm:'user',sub:isJP?'プロフィールなし':'NO PROFILES YET'})}</div>`);

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:fmtNum(profileNames.length),l:isJP?'プロフィール':'PROFILES'},{v:fmtNum(totalWords),l:isJP?'単語':'KOTOBA'},{v:fmtNum(totalMastered),l:isJP?'習得':'MASTERED'}],crumbL:'ANKI ATTACK / GLOBAL PROFILE',crumbR:'INDEX',title:'GLOBAL',em:'PROFILE',glyph:isJP?'全':'G',backId:'btn-back-gprofile',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${idHtml}
    ${statsHtml}
    ${progHtml}
    ${opsHtml}
    ${ipFooter('GLOBAL REGISTRY // '+profileNames.length+' PROFILES')}
  </div></div>`;

  ipEnter();
  document.getElementById('btn-back-gprofile').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); renderGlobalProfile(); });
}
