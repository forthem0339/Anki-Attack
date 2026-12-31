/* ── Emblem helpers (called from game logic) ── */


/* ══════════════════════════════════════════════════════════
   WEAPON SYSTEM — helpers, shop, per-game effects
   ══════════════════════════════════════════════════════════ */

// ── Core helpers ──
function getEquippedWeaponId(){
  // Crystal: active weapon ids are the crystalSlots
  if(shopData.equippedWeapon==="crystal" && shopData.ownedWeapons.includes("crystal"))
    return "crystal";
  return shopData.equippedWeapon||null;
}
function getActiveWeaponIds(){
  let eq=getEquippedWeaponId();
  if(!eq)return [];
  if(eq==="crystal"){
    let raw=(shopData.crystalSlots||[]).filter(id=>id&&id!=="crystal"&&id!=="gc_wpn_s1"&&id!=="gc_wpn_u1"&&shopData.ownedWeapons.includes(id));
    let out=[];
    raw.forEach(id=>{
      // Yamato & Rebellion cannot be active together even via Crystal slots
      if((id==="gc_wpn_a1"&&out.includes("rebellion"))||(id==="rebellion"&&out.includes("gc_wpn_a1"))) return;
      if(!out.includes(id)) out.push(id);
    });
    return out;
  }
  return [eq];
}
/* Senjata yang memunculkan efek visual: Crystal hanya memakai 2 slot pertama; lainnya sama seperti senjata aktif. */
function getFxWeaponIds(){
  if(getEquippedWeaponId()==="crystal"){
    let raw=(shopData.crystalSlots||[]).slice(0,2).filter(id=>id&&id!=="crystal"&&id!=="gc_wpn_s1"&&id!=="gc_wpn_u1"&&shopData.ownedWeapons.includes(id));
    let out=[];
    raw.forEach(id=>{
      if((id==="gc_wpn_a1"&&out.includes("rebellion"))||(id==="rebellion"&&out.includes("gc_wpn_a1"))) return;
      out.push(id);
    });
    return out;
  }
  return getActiveWeaponIds();
}
function hasWeapon(id){return getActiveWeaponIds().includes(id);}
function anyWeapon(...ids){return ids.some(id=>hasWeapon(id));}

/* ══════════════════════════════════════════════════════════
   WEAPON UPGRADE & EVOLVE SYSTEM
   Every weapon can be upgraded 3 times (each step raises its
   bonus-effect magnitude by 50% / 90% / 125% over base), then
   EVOLVED once at level 3 to unlock a new passive skill themed
   to that weapon.
   ══════════════════════════════════════════════════════════ */
// ── Per-tier upgrade curve — pricier/rarer weapons now scale HARDER per level.
//    Upgrade cost already scales with item.price (cost = price × factor), so a
//    Legendary weapon costs way more to level than a Common one; giving every
//    tier the exact same +50%/+90%/+125% payoff made that extra cost feel flat.
//    Now each tier has its own curve — Common stays cheap & modest, Legendary
//    stays expensive but pays off proportionally more per level.
//      index = current level (0-3)   value = total multiplier at that level ──
const WEAPON_UPGRADE_MULT_BY_TIER={
  C:[1,1.40,1.75,2.00], // Common   — cheap, fast to max, modest ceiling
  B:[1,1.50,1.90,2.25], // Rare     — original baseline curve, unchanged
  A:[1,1.60,2.10,2.55], // Epic
  S:[1,1.75,2.40,3.00], // Legendary — biggest per-level payoff
  U:[1,1.85,2.55,3.25], // Unique    — Sovereign tier curve
};
function wpnTier(id){let it=WEAPON_ITEMS.find(i=>i.id===id);return it?it.tier:'B';}
function wpnUpgradeCurve(id){return WEAPON_UPGRADE_MULT_BY_TIER[wpnTier(id)]||WEAPON_UPGRADE_MULT_BY_TIER.B;}
const WEAPON_UPGRADE_COST_FACTOR=[0.4,0.75,1.2];  // cost of going from level i -> i+1, as ×item.price
const WEAPON_EVOLVE_COST_FACTOR=1.5;             // cost of evolving at level 3, as ×item.price

const WEAPON_EVOLVE_DEF={
  bonk:      {name:"Golden Bonk",    desc:"10% chance a correct hit also drops +5 bonus coins."},
  keyboard:  {name:"Auto-Correct",   desc:"Typing-mode answers gain +10% XP, and all other modes gain +3% XP on top."},
  cutter:    {name:"Precision Cut",  desc:"Passively adds +4% CRIT chance while equipped."},
  pistol:    {name:"Quick Draw",     desc:"The first correct answer of every session grants a flat +20 coins."},
  hammer:    {name:"Heavy Swing",    desc:"Whenever Hammer's XP proc fires, it also grants +10 coins."},
  punch:     {name:"One-Two Combo",  desc:"Every 5 combo, land a bonus jab for +25% XP and +10 coins on that answer."},
  katana:    {name:"Iaijutsu",       desc:"25% chance a Katana proc also triggers Iaijutsu: +50% XP and +15 bonus coins."},
  ak47:      {name:"Full Auto",      desc:"Every 15 combo (on top of the every-5 payout) fires a burst: +75 coins & +40% XP."},
  bomb:      {name:"Chain Reaction", desc:"Only 3 bombs are needed to trigger the scaled XP×/Coin× payout instead of 4."},
  lightsaber:{name:"Second Wind",    desc:"Starts every session at 25% charge; once full, boosts bonus by +50% XP & +40% Coins."},
  chainsaw:  {name:"Overdrive",      desc:"Super-crit chance +10%, and each super-crit adds +2% extra CRIT chance (cap +40%)."},
  shotgun:   {name:"Double Barrel",  desc:"Independent 40% roll for +50% session coins, plus guaranteed +10% end-of-session XP."},
  sword:     {name:"Blade Dance",    desc:"Independent 45% roll for +75% session coins, plus guaranteed +15% end-of-session XP."},
  dualsword: {name:"Twin Strike",    desc:"Independent 50% roll for +120% session coins, plus guaranteed +30% end-of-session XP."},
  laser:     {name:"Overcharge",     desc:"Raises super-question chance to 22% and grants +40 extra coins per super-question."},
  rebellion: {name:"SSS Awakening",  desc:"Unlocks SSS+ rank at combo ≥22 (+400% XP & Coins) and adds +20% Stylish bonus across all ranks."},
  crystal:   {name:"Prism Core",     desc:"Unlocks a 4th Crystal weapon slot."},
  gc_wpn_c1: {name:"Miku Encore",     desc:"Mastered words also grant +15% XP and an extra +10% Coin Boost."},
  gc_wpn_c2: {name:"Red9 Custom",     desc:"25% chance per correct answer to gain +2 Ammo instead of +1, and +20% cashout coins."},
  gc_wpn_b1: {name:"Avalon Sheath",   desc:"Starts every session with 25% Mana pre-charged and grants +25% XP while Excalibur is active."},
  gc_wpn_b2: {name:"Core Cartridge",  desc:"Raises the base playtime Coin Boost cap from +40% to +55% (scales with LV) and adds +15% floor."},
  gc_wpn_b3: {name:"Shinigami Eyes",  desc:"+10% higher trigger chance, +25% bonus XP & +10 coins whenever Death Note erases options."},
  gc_wpn_a1: {name:"Bury the Light",  desc:"Extends the Stylish timer window from 5s to 6s and unlocks SSS+ rank (+240% bonus)."},
  gc_wpn_a2: {name:"Portal Mastery",  desc:"Raises loot drop chance to 36% and turns Zonk Plumbus drops into scaled salvage coins (+15×LV)."},
  gc_wpn_s1: {name:"Blackwall Protocol",desc:"Raises Capri's Tier-S skill equalizer by +20%, boosts option-hack rate to 32%, and extends Overclock buffs to 4 answers."},
  gc_wpn_u1: {name:"Eight-Span Divinity (八咫神鏡)",desc:"Raises Gacha Passive amplification from +25% to +40%, recharges 1 Mirror Aegis every 15 correct hits, extends Omni-Divination to 3 turns, and adds +6% end-of-session XP & Coins per 3-Seal Resonance (up to +60%)."}
};

function wpnLevel(id){return (shopData.weaponLevels&&shopData.weaponLevels[id])||0;}
function wpnMult(id){
  let base=wpnUpgradeCurve(id)[Math.min(3,wpnLevel(id))];
  // Crystal "Prism Resonance": each Crystal upgrade level adds +10% to every weapon slotted into it
  if(id!=="crystal"&&getEquippedWeaponId()==="crystal"&&hasWeapon(id)){
    base+=wpnLevel("crystal")*0.10;
  }
  return base;
}
function wpnEvolved(id){return !!(shopData.weaponEvolved&&shopData.weaponEvolved[id]);}
function wpnUpgradeCost(item){
  let lvl=wpnLevel(item.id);
  if(lvl>=3)return null;
  return Math.round(item.price*WEAPON_UPGRADE_COST_FACTOR[lvl]);
}
function wpnEvolveCost(item){ return Math.round(item.price*WEAPON_EVOLVE_COST_FACTOR); }
function upgradeWeaponLevel(id){
  let item=WEAPON_ITEMS.find(i=>i.id===id);
  if(!item||!shopData.ownedWeapons.includes(id))return;
  let lvl=wpnLevel(id);
  if(lvl>=3){showShopToast("◈ MAX LEVEL",item.color);return;}
  let cost=wpnUpgradeCost(item);
  if(shopData.coins<cost){showShopToast("⚠ NOT ENOUGH COINS","#cc4444");return;}
  shopData.coins-=cost;
  if(!shopData.weaponLevels)shopData.weaponLevels={};
  shopData.weaponLevels[id]=lvl+1;
  saveAll();
  let pctTxt=id==='crystal'?`+${(lvl+1)*10}% SLOT`:`+${Math.round((wpnUpgradeCurve(id)[lvl+1]-1)*100)}%`;
  showShopToast(`${item.icon} ${item.name} → LV.${lvl+1} (${pctTxt})`,item.color);
  renderShop("weapon");
  setTimeout(_wireWeaponShopControls,0);
}
function evolveWeaponNow(id){
  let item=WEAPON_ITEMS.find(i=>i.id===id);
  if(!item||!shopData.ownedWeapons.includes(id))return;
  if(wpnLevel(id)<3){showShopToast("⚠ NEEDS LV.3 FIRST","#cc4444");return;}
  if(wpnEvolved(id)){showShopToast("◈ ALREADY EVOLVED",item.color);return;}
  let cost=wpnEvolveCost(item);
  if(shopData.coins<cost){showShopToast("⚠ NOT ENOUGH COINS","#cc4444");return;}
  shopData.coins-=cost;
  if(!shopData.weaponEvolved)shopData.weaponEvolved={};
  shopData.weaponEvolved[id]=true;
  saveAll();
  let ev=WEAPON_EVOLVE_DEF[id];
  showShopToast(`✦ EVOLVED — ${ev?ev.name:item.name}!`,item.color);
  renderShop("weapon");
  setTimeout(_wireWeaponShopControls,0);
}

// Per-session weapon state (reset in startGame)
let _wpnFracCoin=0;
function _wpnAddFracCoins(val){
  if(!(val>0)) return 0;
  _wpnFracCoin+=val;
  let whole=Math.floor(_wpnFracCoin+1e-9);
  if(whole>0) _wpnFracCoin-=whole;
  return whole;
}
let _wpnBombCount=0;
let _wpnSaberPct=0;
let _wpnSaberActive=false;
let _wpnShotgunRolled=false,_wpnShotgunBonus=0;
let _wpnSwordRolled=false,_wpnSwordBonus=0;
let _wpnDualRolled=false,_wpnDualBonus=0;
let _wpnChainsawCritBonus=0; // extra CRIT % from chainsaw super crits
let _wpnLaserSuperActive=false; // current question is laser super Q
let _wpnPistolFirstUsed=false; // Pistol evolve: first-correct-of-session bonus already granted
let _wpnShotgunEvolveBonus=0; // Shotgun evolve: independent 2nd roll, +coin% at session end
let _wpnSwordEvolveBonus=0;   // Sword evolve: independent 2nd roll, +flat coins at session end
let _wpnDualEvolveBonus=0;    // Dual Sword evolve: independent 2nd roll, +coin% at session end
let _wpnExcaliburPct=0,_wpnExcaliburActive=false;
let _wpnDeathNoteActiveThisQ=false;
let _yamatoStylePts=0,_yamatoRank="D",_yamatoTimer=null;
let _wpnPortalDrops=[],_portalForceCrit=false;

/* ── CAPRI (GC-WPN-S1 · Project Capricorn) Session State ── */
const CAPRI_TIER_EQ={C:3.2,B:2.1,A:1.35,S:1.0};
const _CAPRI_CONFLICT_GROUPS=[
  ['rebellion','gc_wpn_a1'],       // Kedua senjata berfitur Stylish (tidak boleh bersamaan)
  ['bomb','gc_wpn_b1'],            // Kedua pengganda ×5 koin sesi
  ['shotgun','sword','dualsword']  // Pool RNG XP akhir sesi agar skill tetap beragam
];
let _capriHijackIds=[];
let _capriBuffType=null,_capriBuffTurns=0,_capriBuffCooldown=0;
let _capriHintTimer=null,_capriHintShown=false,_capriHintCooldown=0,_capriBlockCooldown=0;

function hasWeaponOrCapri(id){
  return hasWeapon(id)||(hasWeapon("gc_wpn_s1")&&_capriHijackIds.includes(id));
}
function wpnEffectiveMult(id){
  let base=wpnMult(id);
  if(!hasWeapon(id)&&hasWeapon("gc_wpn_s1")&&_capriHijackIds.includes(id)){
    let eq=CAPRI_TIER_EQ[wpnTier(id)]||1.0;
    let capriScale=(0.75+0.25*wpnMult("gc_wpn_s1"))*(wpnEvolved("gc_wpn_s1")?1.20:1.0);
    return Math.round(base*eq*capriScale*100)/100;
  }
  return base;
}
function rollCapriHijackSkills(){
  _capriHijackIds=[];
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_s1")) return [];
  let owned=(shopData&&Array.isArray(shopData.ownedWeapons))?shopData.ownedWeapons:[];
  let activeDirect=getActiveWeaponIds();
  let blockedGroups=new Set();
  // Hindari bentrok dengan senjata yang sudah aktif langsung (mis. via Crystal)
  activeDirect.forEach(aid=>{
    _CAPRI_CONFLICT_GROUPS.forEach((grp,gi)=>{ if(grp.includes(aid)) blockedGroups.add(gi); });
  });
  let validIds=new Set((typeof WEAPON_ITEMS!=="undefined"?WEAPON_ITEMS:[]).map(w=>w.id));
  let candidates=owned.filter(id=>{
    if(!id||!validIds.has(id)) return false;
    if(id==="gc_wpn_s1"||id==="gc_wpn_u1"||id==="crystal"||id==="gc_wpn_b3") return false; // Sovereign uniques & Death Note excluded
    if(activeDirect.includes(id)) return false;
    for(let gi=0;gi<_CAPRI_CONFLICT_GROUPS.length;gi++){
      if(blockedGroups.has(gi)&&_CAPRI_CONFLICT_GROUPS[gi].includes(id)) return false;
    }
    return true;
  });
  // Acak urutan (Fisher-Yates)
  for(let i=candidates.length-1;i>0;i--){
    let j=Math.floor(Math.random()*(i+1));
    let tmp=candidates[i];candidates[i]=candidates[j];candidates[j]=tmp;
  }
  for(let id of candidates){
    if(_capriHijackIds.length>=2) break;
    let clash=false;
    for(let gi=0;gi<_CAPRI_CONFLICT_GROUPS.length;gi++){
      if(blockedGroups.has(gi)&&_CAPRI_CONFLICT_GROUPS[gi].includes(id)){ clash=true; break; }
    }
    if(clash) continue;
    _capriHijackIds.push(id);
    _CAPRI_CONFLICT_GROUPS.forEach((grp,gi)=>{ if(grp.includes(id)) blockedGroups.add(gi); });
  }
  return _capriHijackIds;
}

// Responsive answer-choice text size: scales with viewport width (via vw units,
// clamped between sensible min/max) instead of a fixed small px value, so kanji
// stays readable whether the device is a small phone or a large tablet.
// Supports 2-column mode optimization to keep answers on a single line.
function choiceFontSize(len, two=false){
  if(two){
    if(len<=3)  return "clamp(16px, 4.2vw, 26px)";
    if(len<=5)  return "clamp(15px, 3.6vw, 23px)";
    if(len<=7)  return "clamp(13.5px, 3.1vw, 20px)";
    if(len<=9)  return "clamp(12.5px, 2.7vw, 18px)";
    if(len<=12) return "clamp(11.5px, 2.4vw, 16px)";
    return "clamp(10.5px, 2.1vw, 15px)";
  }
  if(len<=4)  return "clamp(18px, 5.0vw, 26px)";
  if(len<=7)  return "clamp(16px, 4.3vw, 23px)";
  if(len<=10) return "clamp(14.5px, 3.8vw, 20px)";
  if(len<=14) return "clamp(13px, 3.2vw, 18px)";
  return "clamp(11.5px, 2.7vw, 16px)";
}

function resetWeaponSession(){
  _wpnFracCoin=0;
  _wpnBombCount=0;
  _wpnSaberPct=(typeof uiMode!=="undefined"&&uiMode!=="simple"&&hasWeaponOrCapri("lightsaber")&&wpnEvolved("lightsaber"))?25:0;
  _wpnSaberActive=false;
  _capriBuffType=null;_capriBuffTurns=0;_capriBuffCooldown=0;
  _capriHintCooldown=0;_capriBlockCooldown=0;
  clearCapriQuestionTimers();
  rollCapriHijackSkills();
  _wpnExcaliburPct=(typeof uiMode!=="undefined"&&uiMode!=="simple"&&hasWeaponOrCapri("gc_wpn_b1")&&wpnEvolved("gc_wpn_b1"))?25:0;
  _wpnExcaliburActive=false;
  _wpnDeathNoteActiveThisQ=false;
  _yamatoStylePts=0;_yamatoRank="D";
  if(_yamatoTimer){clearTimeout(_yamatoTimer);_yamatoTimer=null;}
  _wpnPortalDrops=[];_portalForceCrit=false;
  _wpnShotgunRolled=false;_wpnShotgunBonus=0;
  _wpnSwordRolled=false;_wpnSwordBonus=0;
  _wpnDualRolled=false;_wpnDualBonus=0;
  _wpnLaserSuperActive=false;
  _wpnPistolFirstUsed=false;
  _wpnShotgunEvolveBonus=0;_wpnSwordEvolveBonus=0;_wpnDualEvolveBonus=0;
  if(hasWeapon("gc_wpn_s1")&&typeof _capriSayHijackOnStart==="function") _capriSayHijackOnStart();
  if(typeof resetAkashicSession==="function") resetAkashicSession();
}

// ── Session-start rolls (shotgun / sword / dualsword) ──
function rollWeaponSessionStart(){
  if(hasWeaponOrCapri("shotgun")&&!_wpnShotgunRolled){
    _wpnShotgunRolled=true;
    if(Math.random()<0.30)_wpnShotgunBonus=0.30*wpnEffectiveMult("shotgun");
    if(wpnEvolved("shotgun")){
      _wpnShotgunBonus+=0.10;
      if(Math.random()<0.40)_wpnShotgunEvolveBonus=0.50;
    }
  }
  if(hasWeaponOrCapri("sword")&&!_wpnSwordRolled){
    _wpnSwordRolled=true;
    if(Math.random()<0.25)_wpnSwordBonus=0.65*wpnEffectiveMult("sword");
    if(wpnEvolved("sword")){
      _wpnSwordBonus+=0.15;
      if(Math.random()<0.45)_wpnSwordEvolveBonus=0.75;
    }
  }
  if(hasWeaponOrCapri("dualsword")&&!_wpnDualRolled){
    _wpnDualRolled=true;
    if(Math.random()<0.30)_wpnDualBonus=1.50*wpnEffectiveMult("dualsword");
    if(wpnEvolved("dualsword")){
      _wpnDualBonus+=0.30;
      if(Math.random()<0.50)_wpnDualEvolveBonus=1.20;
    }
  }
}

// ── Gacha Weapon Helpers (Cartridge, Death Note, Yamato, Portal Gun, Capri) ──
function getCartridgeCoinBoost(){
  let playH=Math.max(0,(typeof globalStats!=="undefined"&&globalStats&&globalStats.totalPlayMs?globalStats.totalPlayMs:0)/3600000);
  let hijacked=!hasWeapon("gc_wpn_b2")&&hasWeaponOrCapri("gc_wpn_b2");
  let mult=wpnEffectiveMult("gc_wpn_b2");
  let rate=0.004*mult;
  let baseCap=wpnEvolved("gc_wpn_b2")?0.55:0.40;
  let cap=baseCap*mult*(hijacked?1.2:1);
  let floor=(wpnEvolved("gc_wpn_b2")?0.15:0.01)*(hijacked?1.5:1);
  return Math.min(cap,Math.max(floor,playH*rate));
}

function rollDeathNoteEliminations(options, correctAns){
  _wpnDeathNoteActiveThisQ=false;
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!Array.isArray(options)||options.length<2) return new Set();
  let wrongIdx=[];
  for(let i=0;i<options.length;i++){
    if(options[i]!==correctAns) wrongIdx.push(i);
  }
  let maxKill=Math.max(0,options.length-2);
  if(maxKill<=0||!wrongIdx.length) return new Set();
  for(let i=wrongIdx.length-1;i>0;i--){
    let j=Math.floor(Math.random()*(i+1));
    let tmp=wrongIdx[i];wrongIdx[i]=wrongIdx[j];wrongIdx[j]=tmp;
  }
  let picked=new Set();
  // 1) Death Note (langsung / Crystal — tidak pernah di-hijack)
  if(hasWeapon("gc_wpn_b3")){
    let chance=Math.min(0.55,0.30*(0.85+0.15*wpnMult("gc_wpn_b3"))+(wpnEvolved("gc_wpn_b3")?0.10:0));
    if(Math.random()<chance){
      let dnCount=Math.min(maxKill,options.length>=5?2:1,wrongIdx.length);
      for(let k=0;k<dnCount;k++) picked.add(wrongIdx[k]);
      if(picked.size>0){
        _wpnDeathNoteActiveThisQ=true;
        if(typeof _showWeaponBadge==="function") _showWeaponBadge(`📓 DEATH NOTE −${picked.size} ${picked.size>1?'OPTIONS':'OPTION'}`,"#4a9adf",1300);
      }
    }
  }
  // 2) Capri built-in Blackwall Option Hack (independen, lebih jarang + jeda 3 soal agar tidak terlalu sering)
  if(hasWeapon("gc_wpn_s1")&&picked.size<maxKill){
    if(_capriBlockCooldown>0){
      _capriBlockCooldown--;
    } else {
      let capriChance=wpnEvolved("gc_wpn_s1")?0.32:0.14;
      if(Math.random()<capriChance){
        let want=options.length>=5?2:1;
        let added=0;
        for(let idx of wrongIdx){
          if(picked.size>=maxKill||added>=want) break;
          if(!picked.has(idx)){ picked.add(idx); added++; }
        }
        if(added>0){
          _capriBlockCooldown=wpnEvolved("gc_wpn_s1")?2:3;
          if(typeof _capriReact==="function") _capriReact("peek",L3("Crossed out "+added+" decoy!", "不正解を"+added+"つ消したよ！", "Kucoret "+added+" opsi salah!"));
        }
      }
    }
  }
  return picked;
}

function clearYamatoQuestionTimer(){
  if(_yamatoTimer){clearTimeout(_yamatoTimer);_yamatoTimer=null;}
}
function getYamatoTimeLimitMs(){
  return wpnEvolved("gc_wpn_a1")?6000:5000;
}
function startYamatoQuestionTimer(){
  clearYamatoQuestionTimer();
  if(typeof uiMode!=="undefined"&&uiMode==="simple") return;
  if(!hasWeaponOrCapri("gc_wpn_a1")) return;
  let limitMs=getYamatoTimeLimitMs();
  _yamatoTimer=setTimeout(function(){
    _yamatoTimer=null;
    if(_yamatoStylePts>0){
      _yamatoStylePts=0;
      _yamatoRank="D";
      if(typeof _stylishRankEl!=="undefined"&&_stylishRankEl){
        clearTimeout(_stylishRankTimeout);_stylishRankTimeout=null;
        try{if(_stylishRankEl.parentNode)_stylishRankEl.parentNode.removeChild(_stylishRankEl);}catch(e){}
        _stylishRankEl=null;
      }
      if(typeof _showWeaponBadge==="function"){
        _showWeaponBadge(`🗡️ YAMATO RESET (>${Math.round(limitMs/1000)}s)`,"#6e7a8a",1200);
      }
    }
  },limitMs);
}
function getYamatoRankCfg(pts){
  if(pts>=35&&wpnEvolved("gc_wpn_a1")) return {rank:"SSS+",color:"#c060ff",word:"MOTIVATED!",fs:38,hold:1100,xpPct:2.40,coinPct:2.40};
  if(pts>=27) return {rank:"SSS",color:"#14a8d8",word:"JUDGMENT!", fs:38,hold:1100,xpPct:2.00,coinPct:2.00};
  if(pts>=20) return {rank:"SS", color:"#2a7de1",word:"SEVERED!",  fs:36,hold:950, xpPct:1.40,coinPct:1.40};
  if(pts>=14) return {rank:"S",  color:"#38b2ac",word:"SHARP!",    fs:34,hold:850, xpPct:0.95,coinPct:0.95};
  if(pts>=9)  return {rank:"A",  color:"#48bb78",word:"SWIFT",     fs:32,hold:750, xpPct:0.55,coinPct:0.55};
  if(pts>=5)  return {rank:"B",  color:"#ecc94b",word:"CUT",       fs:30,hold:650, xpPct:0.28,coinPct:0.28};
  if(pts>=2)  return {rank:"C",  color:"#a0aec0",word:"DRAWN",     fs:28,hold:600, xpPct:0.12,coinPct:0.12};
  return {rank:"D",color:"#8d9391",word:"SHEATHED",fs:26,hold:600,xpPct:0,coinPct:0};
}
function stepYamatoStyle(responseMs){
  clearYamatoQuestionTimer();
  let limitMs=getYamatoTimeLimitMs();
  let timedOut=!(responseMs>=0&&responseMs<=limitMs);
  if(timedOut){
    _yamatoStylePts=0;
  } else {
    let gain=responseMs<=1200?3.0:responseMs<=2200?2.2:responseMs<=3500?1.5:1.0;
    _yamatoStylePts=Math.round((_yamatoStylePts+gain)*10)/10;
  }
  let cfg=getYamatoRankCfg(_yamatoStylePts);
  _yamatoRank=cfg.rank;
  return {cfg,timedOut,pts:_yamatoStylePts};
}

const PORTAL_LOOT_TABLE=[
  {id:"kalaxian", icon:"💎", weight:30, name:"Kalaxian Crystal", jp:"カラクシアン結晶", indo:"Kristal Kalaxian",       col:"#3fbf7f", descEn:"Small interdimensional crystal pack",        descJp:"次元の小結晶パック",           descId:"Paket kristal koin dimensi"},
  {id:"flurbo",   icon:"🛸", weight:15, name:"Flurbo Jackpot",   jp:"フルーボ塊",       indo:"Kristal Flurbo Besar",   col:"#14a8d8", descEn:"High-purity crystal coin jackpot",         descJp:"高純度フルーボ結晶ジャックポット", descId:"Kristal besar dengan koin melimpah"},
  {id:"megaseed", icon:"🌱", weight:25, name:"Mega Seed",        jp:"メガシード",       indo:"Mega Seed (XP)",         col:"#c060ff", descEn:"Dimension 35-C seed · instant XP boost",   descJp:"35-C次元の種・即時XP獲得",       descId:"Biji Dimensi 35-C · suntikan XP"},
  {id:"szechuan", icon:"🥫", weight:15, name:"Szechuan Sauce",   jp:"シェチュワンソース", indo:"Saus Szechuan (100% CRIT)",col:"#e0a800",descEn:"Triggers an instant 100% Critical Hit on this answer",descJp:"この回答で100%クリティカル発動",descId:"Langsung memicu 100% Critical Hit saat menjawab benar"},
  {id:"plumbus",  icon:"🪠", weight:15, name:"Plumbus (Zonk)",   jp:"プランバス (ハズレ)",indo:"Plumbus (Zonk)",        col:"#8d9391", descEn:"Everyone has a Plumbus... does nothing (Zonk)",descJp:"謎のハズレアイテム（効果なし）", descId:"Item zonk interdimensi (tidak memberi efek)"}
];
function rollPortalGunLoot(xpRef){
  let totW=PORTAL_LOOT_TABLE.reduce((s,x)=>s+x.weight,0);
  let r=Math.random()*totW, acc=0, picked=PORTAL_LOOT_TABLE[0];
  for(let it of PORTAL_LOOT_TABLE){ acc+=it.weight; if(r<acc){ picked=it; break; } }
  let mult=wpnEffectiveMult("gc_wpn_a2"), ev=wpnEvolved("gc_wpn_a2");
  let coins=0, xp=0, crit=false, effectLabel="";
  if(picked.id==="kalaxian"){
    coins=Math.round(20*mult);
    effectLabel=`+${coins} 🪙`;
  } else if(picked.id==="flurbo"){
    coins=Math.round(60*mult);
    effectLabel=`+${coins} 🪙`;
  } else if(picked.id==="megaseed"){
    xp=Math.round(Math.max(15,(xpRef||10)*0.50)*mult);
    effectLabel=`+${xp} XP`;
  } else if(picked.id==="szechuan"){
    crit=true;
    _portalForceCrit=true;
    effectLabel="100% CRIT!";
  } else {
    if(ev){ coins=Math.round(15*mult); effectLabel=`+${coins} 🪙`; }
    else { effectLabel="ZONK"; }
  }
  let drop={id:picked.id, icon:picked.icon, name:picked.name, jp:picked.jp, indo:picked.indo, col:picked.col, descEn:picked.descEn, descJp:picked.descJp, descId:picked.descId, coins, xp, crit, effectLabel};
  _wpnPortalDrops.push(drop);
  if(typeof _showWeaponBadge==="function"){
    let lbl=(picked.id==="plumbus"&&!ev)?`🌀 ${picked.icon} ${picked.name}`:`🌀 ${picked.icon} ${picked.name} · ${effectLabel}`;
    _showWeaponBadge(lbl,picked.col,1750);
  }
  return {coins,xp,crit,drop};
}

function clearCapriQuestionTimers(){
  if(_capriHintTimer){clearTimeout(_capriHintTimer);_capriHintTimer=null;}
  _capriHintShown=false;
}
function buildCapriHintForAnswer(ans){
  let s=String(ans||"").trim();
  if(!s) return null;
  let chars=[...s], len=chars.length;
  if(len>=7) return {prefix:chars.slice(0,3).join("")+"…",len};
  if(len>=4) return {prefix:chars.slice(0,2).join("")+"…",len};
  if(len>=2) return {prefix:chars[0]+"…",len};
  if(typeof currentWord!=="undefined"&&currentWord){
    let alt=String(currentWord.hira||"").trim();
    if(alt&&alt!==s){ let ac=[...alt]; return {prefix:ac.slice(0,Math.min(2,ac.length)).join("")+"…",len:ac.length,reading:true}; }
    let ar=String(currentWord.arti||"").trim();
    if(ar&&ar!==s){ let rc=[...ar]; return {prefix:rc.slice(0,Math.min(3,rc.length)).join("")+"…",len:rc.length,reading:true}; }
  }
  return {prefix:chars[0],len};
}
function startCapriQuestionTimers(correctAns){
  clearCapriQuestionTimers();
  if(typeof uiMode!=="undefined"&&uiMode==="simple") return;
  if(typeof isSecretActive==="function"&&isSecretActive()) return;
  if(!hasWeapon("gc_wpn_s1")) return;
  if(_capriHintCooldown>0){ _capriHintCooldown--; return; }
  let chance=wpnEvolved("gc_wpn_s1")?0.45:0.35;
  if(typeof sessionWrongStreak!=="undefined"&&sessionWrongStreak>=2) chance+=0.20;
  if(Math.random()>=chance) return;
  let hint=buildCapriHintForAnswer(correctAns);
  if(!hint) return;
  _capriHintTimer=setTimeout(function(){
    _capriHintTimer=null;
    if((typeof isLocked!=="undefined"&&isLocked)||(typeof window!=="undefined"&&window._gameActive===false)) return;
    _capriHintShown=true;
    _capriHintCooldown=2;
    let L=typeof L3==="function"?L3:(e=>e);
    let msg=hint.reading
      ?L(`Psst! Clue: "${hint.prefix}"`,`ヒント: 「${hint.prefix}」`,`Kisi-kisi: "${hint.prefix}"`)
      :L(`Psst! Starts: "${hint.prefix}" (${hint.len})`,`頭文字: 「${hint.prefix}」(${hint.len}字)`,`Awalan: "${hint.prefix}" (${hint.len} huruf)`);
    if(typeof _capriReact==="function"){
      _capriReact("peek",msg);
    }
  },4500);
}
function stepCapriOverclock(){
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_s1")) return null;
  if(_capriBuffTurns>0){
    _capriBuffTurns--;
    if(_capriBuffTurns<=0) _capriBuffType=null;
    return null;
  }
  if(_capriBuffCooldown>0){
    _capriBuffCooldown--;
    return null;
  }
  if(Math.random()>=0.30) return null;
  let pool=["stylish","ascend","crit","coin"];
  if(typeof isAscendMode==="function"&&isAscendMode()&&(typeof ascendBar==="undefined"||ascendBar<100)) pool.push("ascend");
  if(hasWeaponOrCapri("rebellion")||hasWeaponOrCapri("gc_wpn_a1")) pool.push("stylish");
  let pick=pool[Math.floor(Math.random()*pool.length)];
  _capriBuffType=pick;
  _capriBuffTurns=wpnEvolved("gc_wpn_s1")?4:3;
  _capriBuffCooldown=3;
  if(pick==="stylish"&&hasWeaponOrCapri("gc_wpn_a1")) _yamatoStylePts=Math.round((_yamatoStylePts+4.0)*10)/10;
  else if(pick==="ascend"&&typeof isAscendMode==="function"&&isAscendMode()&&typeof ascendActive!=="undefined"&&!ascendActive&&typeof fillAscendBar==="function"){
    fillAscendBar(25);
  }
  if(typeof _capriReact==="function"){
    let L=typeof L3==="function"?L3:(e=>e);
    let labels={stylish:"STYLISH +35%",ascend:"ASCEND +30% XP",crit:"+25% CRIT",coin:"+60% COIN"};
    _capriReact("peek",L(`Overclock: ${labels[pick]||pick.toUpperCase()} (${_capriBuffTurns})`,`OC発動: ${labels[pick]||pick.toUpperCase()} (${_capriBuffTurns})`,`Overclock: ${labels[pick]||pick.toUpperCase()} (${_capriBuffTurns})`));
  }
  return {type:pick,turns:_capriBuffTurns};
}

// ── Per-correct-answer weapon effects ──
// Returns {xpAdd, extraCoins} additions
function applyWeaponOnCorrect(baseXp, currentCombo, isMastered, coinMultTotal, xpGained){
  let extraCoins=0;
  let xpAdd=0;
  let xpRef=xpGained||baseXp;

  // C: Bonk — +1 coin (scaled smoothly with fractional accumulator & Capri Tier-S equalized)
  if(hasWeaponOrCapri("bonk")){
    extraCoins+=_wpnAddFracCoins(1*wpnEffectiveMult("bonk"));
    if(wpnEvolved("bonk")&&Math.random()<0.10) extraCoins+=5;
  }

  // C: Keyboard & Cutter XP multipliers are applied cleanly in answer-flow.js (avoid double-counting)

  // C: Pistol — every 3 combo: +5 coins
  if(hasWeaponOrCapri("pistol")){
    if(currentCombo>0&&currentCombo%3===0) extraCoins+=Math.round(5*wpnEffectiveMult("pistol"));
    if(wpnEvolved("pistol")&&!_wpnPistolFirstUsed){ _wpnPistolFirstUsed=true; extraCoins+=20; }
  }

  // C: Hammer 20% XP proc (+ evolve +10 coins) is rolled & multiplied in answer-flow.js Step 1

  // B: Punch — +40% coin boost (in processAnswer) + smooth +2 base coin · Evolve "One-Two Combo"
  if(hasWeaponOrCapri("punch")){
    extraCoins+=_wpnAddFracCoins(2.0*wpnEffectiveMult("punch"));
    if(wpnEvolved("punch")&&currentCombo>0&&currentCombo%5===0){
      xpAdd+=xpRef*0.25;
      extraCoins+=10;
    }
  }

  // B: Katana — 30% chance +15 coins · Evolve "Iaijutsu" 25% on proc
  if(hasWeaponOrCapri("katana")&&Math.random()<0.30){
    extraCoins+=Math.round(15*wpnEffectiveMult("katana"));
    if(wpnEvolved("katana")&&Math.random()<0.25){
      xpAdd+=xpRef*0.50;
      extraCoins+=15;
    }
  }

  // B: AK-47 — every 5 combo: +25 coins · Evolve every 15 combo
  if(hasWeaponOrCapri("ak47")){
    if(currentCombo>0&&currentCombo%5===0) extraCoins+=Math.round(25*wpnEffectiveMult("ak47"));
    if(wpnEvolved("ak47")&&currentCombo>0&&currentCombo%15===0){ extraCoins+=75; xpAdd+=xpRef*0.40; }
  }

  // A: Bomb — chance to collect a bomb (scales with weapon LV)
  let bombNeeded=(hasWeaponOrCapri("bomb")&&wpnEvolved("bomb"))?3:4;
  let bombMult=wpnEffectiveMult("bomb");
  let bombChance=Math.min(0.45,0.22*(0.85+0.15*bombMult));
  if(hasWeaponOrCapri("bomb")&&Math.random()<bombChance){
    _wpnBombCount=Math.min(bombNeeded,_wpnBombCount+1);
    _showWeaponBadge(`💣 BOMB ×${_wpnBombCount}/${bombNeeded}`,_wpnBombCount>=bombNeeded?"#ff4060":"#c060ff");
  }

  // A: Saber — 65% chance charge bar (+8–12%)
  if(hasWeaponOrCapri("lightsaber")&&!_wpnSaberActive){
    if(Math.random()<0.65){
      let inc=8+Math.floor(Math.random()*5); // 8–12
      _wpnSaberPct=Math.min(100,_wpnSaberPct+inc);
      _showWeaponBadge(`⚡ SABER ${_wpnSaberPct}%`,"#c060ff");
      if(_wpnSaberPct>=100){
        _wpnSaberActive=true;
        _showWeaponBadge(wpnEvolved("lightsaber")?"⚡ SABER FULL — OVERCHARGED!":"⚡ SABER FULL — ×2 ALL!","#ff4060",2000);
      }
    }
  }

  // Gacha Exclusive Weapons (GC-WPN-C1 .. GC-WPN-S1)
  if(hasWeaponOrCapri("gc_wpn_c1")&&isMastered){
    extraCoins+=_wpnAddFracCoins(1*wpnEffectiveMult("gc_wpn_c1"));
    if(wpnEvolved("gc_wpn_c1")) xpAdd+=xpRef*0.15;
  }
  if(hasWeaponOrCapri("gc_wpn_c2")){
    let ammoGain=(wpnEvolved("gc_wpn_c2")&&Math.random()<0.25)?2:1;
    shopData.handgunAmmo=(shopData.handgunAmmo||0)+ammoGain;
    if(shopData.handgunAmmo>=100){
      shopData.handgunAmmo-=100;
      let payout=Math.round(60*Math.max(1,coinMultTotal||1)*wpnEffectiveMult("gc_wpn_c2")*(wpnEvolved("gc_wpn_c2")?1.2:1));
      extraCoins+=payout;
      _showWeaponBadge(`🔫 100 AMMO! +${payout} 🪙`,"#e0a800",2400);
    }
  }
  if(hasWeaponOrCapri("gc_wpn_b1")){
    if(!_wpnExcaliburActive){
      let inc=Math.round((4.5+Math.min(3.5,(currentCombo||0)*0.20))*(0.85+0.15*wpnEffectiveMult("gc_wpn_b1"))*10)/10;
      _wpnExcaliburPct=Math.min(100,Math.round((_wpnExcaliburPct+inc)*10)/10);
      if(_wpnExcaliburPct>=100){
        _wpnExcaliburActive=true;
        let exM=(2.0+0.8*(wpnEffectiveMult("gc_wpn_b1")-1)).toFixed(1);
        _showWeaponBadge(`⚔️ EXCALIBUR FULL — COINS ×${exM}!`,"#ffe27a",2000);
      } else {
        _showWeaponBadge(`⚔️ EXCALIBUR ${Math.floor(_wpnExcaliburPct)}%`,"#e0a800");
      }
    }
    if(_wpnExcaliburActive&&wpnEvolved("gc_wpn_b1")){
      xpAdd+=xpRef*0.25;
    }
  }
  // gc_wpn_b2 (Cartridge) coin boost is applied directly in processAnswer Step 2 via getCartridgeCoinBoost()
  if(hasWeapon("gc_wpn_b3")&&wpnEvolved("gc_wpn_b3")){
    if(_wpnDeathNoteActiveThisQ||(typeof gameMode!=="undefined"&&gameMode!=="choice"&&Math.random()<0.40)){
      xpAdd+=xpRef*0.25;
      extraCoins+=10;
    }
  }
  // gc_wpn_a1 (Yamato) stylish rank bonus is applied in _paYamatoBonus
  if(hasWeaponOrCapri("gc_wpn_a2")){
    let dropChance=wpnEvolved("gc_wpn_a2")?0.36:0.30;
    if(Math.random()<dropChance){
      let pg=rollPortalGunLoot(xpRef);
      extraCoins+=pg.coins;
      xpAdd+=pg.xp;
    }
  }
  if(hasWeapon("gc_wpn_s1")){
    let missing=Math.max(0,2-_capriHijackIds.length);
    if(missing>0){
      xpAdd+=xpRef*0.18*missing*wpnMult("gc_wpn_s1");
      extraCoins+=Math.round(10*missing*wpnMult("gc_wpn_s1"));
    }
    if(_capriBuffTurns>0&&_capriBuffType==="coin"){
      extraCoins+=Math.round(12*wpnMult("gc_wpn_s1"));
    }
  }

  return {xpAdd:Math.round(xpAdd),extraCoins};
}

// ── Chainsaw super-crit (called when normal CRIT fires) ──
function applyWeaponCrit(baseXpGained, baseCoinsGranted){
  if(!hasWeaponOrCapri("chainsaw"))return{superCrit:false,coins:0,xp:0};
  let chance=wpnEvolved("chainsaw")?0.60:0.50;
  if(Math.random()<chance){
    let mult=wpnEffectiveMult("chainsaw");
    _wpnChainsawCritBonus=Math.min(0.40,_wpnChainsawCritBonus+0.06*mult+(wpnEvolved("chainsaw")?0.02:0));
    let c=Math.max(1,Math.round((baseCoinsGranted||1)*0.30*mult));
    let x=Math.round(baseXpGained*0.5*mult);
    return{superCrit:true,coins:c,xp:x};
  }
  return{superCrit:false,coins:0,xp:0};
}

// ── Laser super-question (called in renderGame for choice mode) ──
function rollLaserSuperQ(){
  _wpnLaserSuperActive=false;
  let chance=wpnEvolved("laser")?0.22:0.15;
  if(hasWeaponOrCapri("laser")&&gameMode==="choice"&&Math.random()<chance){
    _wpnLaserSuperActive=true;
  }
}

// ── End-game weapon bonuses (called in renderSummary) ──
function applyWeaponEndGame(){
  let xpBonus=0, coinMult=1;
  xpBonus+=Math.round(sessionXpGain*_wpnShotgunBonus);
  xpBonus+=Math.round(sessionXpGain*_wpnSwordBonus);
  xpBonus+=Math.round(sessionXpGain*_wpnDualBonus);
  let evolveCoinBonus=0, evolveCoinPct=0;
  if(_wpnShotgunEvolveBonus>0) evolveCoinPct+=_wpnShotgunEvolveBonus;
  if(_wpnSwordEvolveBonus>0)   evolveCoinPct+=_wpnSwordEvolveBonus;
  if(_wpnDualEvolveBonus>0)    evolveCoinPct+=_wpnDualEvolveBonus;
  let bombNeeded=(hasWeaponOrCapri("bomb")&&wpnEvolved("bomb"))?3:4;
  let bombTriggered=hasWeaponOrCapri("bomb")&&_wpnBombCount>=bombNeeded;
  if(bombTriggered){
    let bm=wpnEffectiveMult("bomb");
    xpBonus+=Math.round(sessionXpGain*0.80*bm);
    coinMult=1+1.0*bm;
  }
  let akRes=(typeof getAkashicEndSessionBonus==="function")?getAkashicEndSessionBonus(sessionXpGain):{xpBonus:0,coinPct:0,resonances:0};
  xpBonus+=akRes.xpBonus;
  evolveCoinPct+=akRes.coinPct;
  return{xpBonus,coinMult,bombTriggered,evolveCoinBonus,evolveCoinPct,
    shotgunBonus:_wpnShotgunBonus,swordBonus:_wpnSwordBonus,dualBonus:_wpnDualBonus,
    excaliburActive:_wpnExcaliburActive,
    akashaResonances:akRes.resonances||0,
    capriHijacks:_capriHijackIds.slice(),
    portalDrops:_wpnPortalDrops.slice()};
}

// ── Small toast badge helper ──


// Rebellion: bonus multiplier per stylish rank
function getStylishRankBonus(comboCount){
  let mult=wpnEffectiveMult("rebellion");
  let ev=wpnEvolved("rebellion");
  let base;
  if(ev&&comboCount>=22)      base={xpPct:4.0, coinPct:4.0}; // Evolve "SSS Awakening": SSS+ tier
  else if(comboCount>=20)      base={xpPct:3.0, coinPct:3.0}; // SSS 300%
  else if(comboCount>=16)      base={xpPct:2.2, coinPct:2.2}; // SS  220%
  else if(comboCount>=12)      base={xpPct:1.5, coinPct:1.5}; // S   150%
  else if(comboCount>=8)       base={xpPct:0.9, coinPct:0.9}; // A    90%
  else if(comboCount>=5)       base={xpPct:0.4, coinPct:0.4}; // B    40%
  else if(comboCount>=3)       base={xpPct:0.15,coinPct:0.15};// C    15%
  else return {xpPct:0, coinPct:0}; // D — no bonus
  let evMult=ev?1.20:1.0;
  return {xpPct:base.xpPct*mult*evMult, coinPct:base.coinPct*mult*evMult};
}

function openPortalDropsModal(){
  let drops=Array.isArray(window._smPortalDrops)?window._smPortalDrops:[];
  if(!drops.length) return;
  let old=document.getElementById("sm-pg-ov"); if(old) old.remove();
  let isJP=appLang==='jp';
  let rows=drops.map((d,i)=>{
    let nm=isJP?(d.jp||d.name):(appLang==='id'?(d.indo||d.name):d.name);
    let ds=isJP?(d.descJp||d.descEn):(appLang==='id'?(d.descId||d.descEn):d.descEn);
    return `<div class="sm-pg-row" style="--pc:${d.col||'#3fbf7f'};">
      <span class="sm-pg-ico">${d.icon}</span>
      <div class="sm-pg-meta"><b>#${String(i+1).padStart(2,'0')} · ${ipEsc(nm)}</b><i>${ipEsc(ds)}</i></div>
      <em class="sm-pg-val">${ipEsc(d.effectLabel||'—')}</em>
    </div>`;
  }).join('');
  let ov=document.createElement("div");
  ov.id="sm-pg-ov";
  ov.className="mm-root kl-ov"+(isJP?" mm-jp":"");
  ov.innerHTML=`<div class="kl-box sm-pg-box" role="dialog" aria-modal="true" aria-label="PORTAL GUN DROPS">
    <div class="kl-box-h"><span class="kl-box-t">🌀 PORTAL GUN LOOT</span><span class="kl-box-s">${drops.length} ${L3('ITEMS','個','ITEM')}</span></div>
    <div class="sm-pg-list">${rows}</div>
    <div class="kl-acts"><button class="mm-btn dark" id="sm-pg-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  let close=(typeof _ktModalAttach==="function")?_ktModalAttach(ov,'portaldrops'):(()=>{ov.remove();});
  ov.querySelector("#sm-pg-close").addEventListener("click",close);
  ov.addEventListener("keydown",e=>{ if(e.key==="Escape") close(); });
}

/* Catatan senjata aktif di Session Result — memakai _smNote() (summary.js, gaya .sm-note); hanya token warna .mm- */
function _weaponSummaryHtml(wpnEnd,saberWasActive){
  var ids=getActiveWeaponIds();
  if(!ids.length&&!(wpnEnd&&wpnEnd.portalDrops&&wpnEnd.portalDrops.length))return '';
  var isJP=appLang==='jp';
  var lines=ids.map(function(id){
    var w=WEAPON_ITEMS.find(function(i){return i.id===id;});
    if(!w)return '';
    var b=w.buff;
    if(id==='gc_wpn_b2') b='+'+(getCartridgeCoinBoost()*100).toFixed(1)+'% 🪙';
    return '<b class="sm-wn">'+w.icon+' '+w.name+'</b> — '+b;
  }).join('<br>');
  var extras=[];
  if(wpnEnd&&wpnEnd.xpBonus>0)extras.push('+'+wpnEnd.xpBonus+' XP bonus');
  if(wpnEnd&&wpnEnd.bombTriggered){ let bm=wpnEffectiveMult("bomb"); extras.push('BOMB → XP×'+(1+0.8*bm).toFixed(1)+' Coins×'+(1+1.0*bm).toFixed(1)); }
  if(wpnEnd&&wpnEnd.excaliburActive){ let exM=(2.0+0.8*(wpnEffectiveMult("gc_wpn_b1")-1)).toFixed(1); extras.push('EXCALIBUR FULL → Coins ×'+exM); }
  if(saberWasActive)extras.push('SABER ACTIVE → ×2+');
  var capriH=(wpnEnd&&wpnEnd.capriHijacks&&wpnEnd.capriHijacks.length)?wpnEnd.capriHijacks:(hasWeapon('gc_wpn_s1')&&typeof _capriHijackIds!=='undefined'?_capriHijackIds:[]);
  if(capriH&&capriH.length){
    var hNames=capriH.map(function(hid){var hw=WEAPON_ITEMS.find(function(i){return i.id===hid;});return hw?(hw.icon+' '+hw.name):hid;}).join(' + ');
    extras.push('CAPRI HIJACK (TIER-S EQ) → '+hNames);
  }
  if(wpnEnd&&wpnEnd.akashaResonances>0){
    extras.push('AKASHIC MIRROR → '+wpnEnd.akashaResonances+'× 3-SEAL RESONANCE');
  }
  var extHtml=extras.length?'<br><span class="sm-ex">'+extras.join(' · ')+'</span>':'';
  var drops=(wpnEnd&&Array.isArray(wpnEnd.portalDrops))?wpnEnd.portalDrops:[];
  window._smPortalDrops=drops;
  var portalHtml='';
  if(drops.length){
    var shown=drops.slice(0,3);
    var rem=Math.max(0,drops.length-3);
    var chips=shown.map(function(d){
      return '<span class="sm-pg-chip" style="--pc:'+d.col+';"><i>'+d.icon+'</i><b>'+ipEsc(d.effectLabel||'—')+'</b></span>';
    }).join('');
    var plusTxt=rem>0?('+'+rem):'+';
    portalHtml='<div class="sm-pg-strip"><span class="sm-pg-k">🌀 PORTAL</span>'+chips+'<button type="button" class="sm-pg-more" onclick="openPortalDropsModal()" aria-label="'+L3('View all portal drops','ポータル獲得一覧','Lihat semua item portal')+'">'+plusTxt+'</button></div>';
  }
  return _smNote('amb',isJP?'武器 発動中':'WEAPON ACTIVE',lines+extHtml+portalHtml);
}

function _showWeaponBadge(msg,color,dur=1400){
  if(isSecretActive())return; // Secret Answer: suppress live feedback
  let b=document.createElement("div");
  b.style.cssText=`position:fixed;bottom:90px;right:12px;
    background:rgba(8,10,20,0.92);border-left:2px solid ${color};
    padding:4px 11px;font-family:'Share Tech Mono',monospace;font-size:9px;color:${color};
    letter-spacing:1px;z-index:20020;pointer-events:none;white-space:nowrap;`;
  b.textContent=msg;
  document.body.appendChild(b);
  setTimeout(()=>{b.style.transition="opacity 0.3s";b.style.opacity="0";setTimeout(()=>b.remove(),300);},dur);
}

// ── Buy / Equip / Crystal ──
function buyWeapon(id){
  let item=WEAPON_ITEMS.find(i=>i.id===id);
  if(!item)return;
  if(shopData.ownedWeapons.includes(id)){showShopToast("◈ ALREADY OWNED","#6e7a8a");return;}
  if(shopData.coins<item.price){showShopToast("⚠ NOT ENOUGH COINS","#cc4444");return;}
  shopData.coins-=item.price;
  shopData.ownedWeapons.push(id);
  shopData.equippedWeapon=id;
  saveAll();
  showShopToast(`${item.icon} ${item.name} ACQUIRED`,item.color);
  renderShop("weapon");
  setTimeout(_wireWeaponShopControls,0);
  if(typeof capriSyncCompanion==="function") capriSyncCompanion({lightning:hasWeapon("gc_wpn_s1")});
}
function equipWeapon(id){
  if(!shopData.ownedWeapons.includes(id))return;
  shopData.equippedWeapon=id;
  saveAll();
  let item=WEAPON_ITEMS.find(i=>i.id===id);
  showShopToast(`${item.icon} ${item.name} EQUIPPED`,item.color);
  renderShop("weapon");
  setTimeout(_wireWeaponShopControls,0);
  if(typeof capriSyncCompanion==="function") capriSyncCompanion({lightning:hasWeapon("gc_wpn_s1")});
}
function unequipWeapon(){
  shopData.equippedWeapon=null;
  saveAll();
  showShopToast("◈ WEAPON UNEQUIPPED","#6e7a8a");
  renderShop("weapon");
  setTimeout(_wireWeaponShopControls,0);
  if(typeof capriSyncCompanion==="function") capriSyncCompanion({lightning:hasWeapon("gc_wpn_s1")});
}

function _wireWeaponShopControls(){
  var slider=document.getElementById("wpn-opacity-slider");
  var valEl=document.getElementById("wpn-opacity-val");
  var previewBtn=document.getElementById("wpn-preview-btn");
  if(slider){
    slider.oninput=function(){
      var v=Number(this.value)/100;
      shopData.weaponFxOpacity=v;
      document.documentElement.style.setProperty("--wpn-fx-opacity",v);
      if(valEl)valEl.textContent=this.value+"%";
      this.style.background="linear-gradient(90deg,#14a8d8 "+this.value+"%,#c1c4c1 "+this.value+"%)";
      saveAll();
    };
    slider.onmouseup=slider.ontouchend=function(){ _triggerWeaponShopPreview(); };
  }
  if(previewBtn){
    previewBtn.onclick=function(e){ e.stopPropagation(); _triggerWeaponShopPreview(); };
  }
}

function _triggerWeaponShopPreview(){
  _ensureWeaponKeyframes();
  _ensureEffectKeyframes();
  var ids=getActiveWeaponIds();
  if(!ids.length){ showShopToast("◈ EQUIP A WEAPON FIRST","#6e7a8a"); return; }
  var fxOp=shopData.weaponFxOpacity!=null?Number(shopData.weaponFxOpacity):1.0;
  document.documentElement.style.setProperty("--wpn-fx-opacity",fxOp);
  var cx=window.innerWidth*0.5, cy=window.innerHeight*0.4;
  ids.forEach(function(id,i){
    if(i===0) _wpnTouchFx(id,cx,cy);
    else setTimeout(function(){ _wpnTouchFx(id,cx,cy); },i*120);
  });
}
// Crystal slot management — compact fixed-height slots that open a popup tile picker
// (zero layout shift on the Arsenal card).
let _crystalPickerOpenSlot=null;

function getCrystalSlotBlockReason(weaponId,slotIdx,slots){
  if(!weaponId) return null;
  let L=typeof L3==="function"?L3:(e=>e);
  if(weaponId==="crystal") return {code:"self",label:L("CAN'T BE EQUIPPED","装備不可","TIDAK BISA DIPASANG"),reason:L("CRYSTAL CORE","クリスタル本体","INTI CRYSTAL")};
  if(weaponId==="gc_wpn_s1") return {code:"capri",label:L("CAN'T BE EQUIPPED","装備不可","TIDAK BISA DIPASANG"),reason:L("CAPRI EXCLUSIVE","カプリ専用","KHUSUS CAPRI")};
  if(weaponId==="gc_wpn_u1") return {code:"akasha",label:L("CAN'T BE EQUIPPED","装備不可","TIDAK BISA DIPASANG"),reason:L("UNIQUE EXCLUSIVE","ユニーク専用","KHUSUS UNIQUE")};
  let arr=Array.isArray(slots)?slots:[];
  if((weaponId==="gc_wpn_a1"&&arr.some((s,j)=>s==="rebellion"&&j!==slotIdx))||
     (weaponId==="rebellion"&&arr.some((s,j)=>s==="gc_wpn_a1"&&j!==slotIdx))){
    return {code:"stylish",label:L("CAN'T BE EQUIPPED","装備不可","TIDAK BISA DIPASANG"),reason:L("DOUBLE STYLISH","スタイリッシュ重複","DOUBLE STYLISH")};
  }
  let otherIdx=arr.findIndex((s,j)=>s===weaponId&&j!==slotIdx);
  if(otherIdx>=0){
    return {code:"dup",label:L("CAN'T BE EQUIPPED","装備不可","TIDAK BISA DIPASANG"),reason:L("IN SLOT "+(otherIdx+1),"スロット"+(otherIdx+1)+"装備中","DI SLOT "+(otherIdx+1))};
  }
  return null;
}

function toggleCrystalSlotPicker(si){
  openCrystalSlotPicker(si);
}

function _crystalSlotHtml(si,slots,ownedWeapons){
  // Slot kristal ringkas (tanpa dropdown inline) — ketuk untuk membuka popup tile semua senjata
  let slotId=slots[si]||null;
  let slotItem=slotId?WEAPON_ITEMS.find(function(i){return i.id===slotId;}):null;
  let nameHtml=slotItem
    ?'<span class="sp-cs-n">'+ipEsc(slotItem.name)+'</span>'
    :'<span class="sp-cs-n empty">— EMPTY —</span>';
  let fxTag=si<2?'<em class="fx">FX</em>':'<em>BUFF</em>';
  let lvTag=slotItem?(wpnEvolved(slotItem.id)?'<em class="evo">EVO</em>':'<em>LV.'+wpnLevel(slotItem.id)+'</em>'):'';
  return '<div class="sp-cs">'
    +'<button type="button" class="sp-cs-h" data-action="toggleCrystalSlotPicker:'+si+'" aria-label="SLOT '+(si+1)+'">'
    +'<span class="sp-cs-idx">S'+(si+1)+'</span>'+nameHtml+lvTag+fxTag+'<i>▸</i></button>'
    +'</div>';
}

function openCrystalSlotPicker(slotIdx){
  if(!shopData.ownedWeapons.includes("crystal")) return;
  let old=document.getElementById("sp-cs-picker-ov"); if(old) old.remove();
  let isJP=appLang==='jp', L=typeof L3==="function"?L3:(e=>e);
  let slots=shopData.crystalSlots||[];
  let curId=slots[slotIdx]||null;
  let ownedSet=new Set(shopData.ownedWeapons||[]);
  let ownedList=WEAPON_ITEMS.filter(w=>ownedSet.has(w.id)&&w.id!=="crystal");

  let tilesHtml=ownedList.length?ownedList.map(wi=>{
    let isCur=(curId===wi.id);
    let blk=isCur?null:getCrystalSlotBlockReason(wi.id,slotIdx,slots);
    let col=(typeof SP_TIER_COL!=="undefined"&&SP_TIER_COL[wi.tier])||wi.color||"#121416";
    let lvl=wpnLevel(wi.id), evolved=wpnEvolved(wi.id);
    let chip=evolved?'<span class="sp-ct-chip evo">★ EVO</span>':`<span class="sp-ct-chip">LV.${lvl}</span>`;
    let art=`<img src="assets/shop/weapon/${wi.id}.webp" alt="" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex'"><span class="sp-ct-icon" style="display:none">${ipIcon('sword')}</span>`;
    let foot=blk?blk.reason:(isCur?L('EQUIPPED ✓','装備中 ✓','TERPASANG ✓'):L('EQUIP','装備','PASANG'));
    let badge=blk?`<div class="sp-cs-cant"><span>${ipEsc(blk.label)}</span></div>`:'';
    return `<div class="mm-cell"><button type="button" class="sp-cs-tile${isCur?' is-cur':''}${blk?' is-blocked':''}" style="--tc:${col}" data-cs-pick="${wi.id}"${blk?' disabled aria-disabled="true"':''}>
      <div class="sp-ct-top"><span>${wi.tier}</span>${chip}</div>
      <div class="sp-ct-art">${art}</div>
      <span class="sp-ct-name">${ipEsc(wi.name)}</span>
      <span class="sp-cs-buff">${ipEsc(wi.buff||'')}</span>
      <span class="sp-ct-foot${isCur?' eq':(blk?' blk':' own')}">${ipEsc(foot)}</span>
      ${badge}
    </button></div>`;
  }).join(''):`<div class="sp-cs-empty">${L('NO OTHER WEAPONS OWNED','他の所持武器がありません','BELUM ADA SENJATA LAIN')}</div>`;

  let ov=document.createElement("div");
  ov.id="sp-cs-picker-ov";
  ov.className="mm-root kl-ov sp-cs-ov"+(isJP?" mm-jp":"");
  ov.innerHTML=`<div class="kl-box sp-cs-box" role="dialog" aria-modal="true" aria-label="CRYSTAL SLOT ${slotIdx+1}">
    <div class="kl-box-h">
      <span class="kl-box-t">CRYSTAL · SLOT ${slotIdx+1}</span>
      <span class="kl-box-s">${slotIdx<2?L('FX + BUFF','FX＋バフ','FX + BUFF'):L('BUFF ONLY','バフのみ','BUFF SAJA')}</span>
    </div>
    <div class="sp-cs-note">${L('Capri (Tier-S) & duplicate Stylish weapons (Rebellion / Yamato) cannot be equipped in Crystal slots.','カプリ（S）やスタイリッシュ重複（レベリオン／閻魔刀）は装備できません。','Capri & senjata Stylish ganda (Rebellion / Yamato) tidak bisa dipasang bersamaan di Crystal.')}</div>
    <div class="sp-cs-grid">${tilesHtml}</div>
    <div class="kl-acts">
      ${curId?`<button type="button" class="mm-btn ghost dng" id="sp-cs-clear">✕ ${L('UNEQUIP SLOT','外す','LEPAS SLOT')}</button>`:''}
      <button type="button" class="mm-btn dark" id="sp-cs-close">${ipIcon('check')} ${L('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=(typeof _ktModalAttach==="function")?_ktModalAttach(ov,"crystalpick"):(()=>{ov.remove();});
  ov.querySelectorAll("[data-cs-pick]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      if(btn.disabled) return;
      let wid=btn.getAttribute("data-cs-pick");
      close();
      setCrystalSlot(slotIdx,wid);
    });
  });
  let clr=ov.querySelector("#sp-cs-clear");
  if(clr) clr.addEventListener("click",()=>{ close(); setCrystalSlot(slotIdx,null); });
  ov.querySelector("#sp-cs-close").addEventListener("click",close);
  ov.addEventListener("keydown",e=>{ if(e.key==="Escape") close(); });
}

function setCrystalSlot(slotIdx,weaponId){
  if(!shopData.ownedWeapons.includes("crystal"))return;
  let maxSlots=wpnEvolved("crystal")?4:3; // Evolve "Prism Core": 4th slot
  if(!shopData.crystalSlots)shopData.crystalSlots=[];
  while(shopData.crystalSlots.length<maxSlots)shopData.crystalSlots.push(null);
  if(weaponId){
    let blk=getCrystalSlotBlockReason(weaponId,slotIdx,shopData.crystalSlots);
    if(blk){ showShopToast("⚠ "+blk.reason,"#cc4444"); return; }
  }
  shopData.crystalSlots[slotIdx]=weaponId||null;
  if(weaponId===null)shopData.crystalSlots[slotIdx]=null;
  _crystalPickerOpenSlot=null;
  saveAll();
  renderShop("weapon");
  if(typeof _wireWeaponShopControls==="function") setTimeout(_wireWeaponShopControls,0);
  if(typeof capriSyncCompanion==="function") capriSyncCompanion({lightning:hasWeapon("gc_wpn_s1")});
}

/* ══════════════════════════════════════════════════════════
   CAPRI COMPANION HUD — Project Capricorn (Tier-S)
   Persistent cyberpunk AI construct companion across every screen:
   - Solid colored jagged lightning teleport to non-intrusive safe spots
   - 5 SVG vector poses faithful to Project Capricorn art style
   - 10 personality chat lines + context-aware Shop/Screen guides
   - Calm, comfortable idle rhythm + in-game hint/overclock visual sync
   ══════════════════════════════════════════════════════════ */
const CAPRI_CHAT_LINES=[
  {en:"Project Capricorn online. Try keeping up, runner.",jp:"Project Capricorn起動。ついてこれるかな？",id:"Project Capricorn aktif. Coba ikuti ritmeku, runner."},
  {en:"Soulkiller spliced seven psyches into me — good luck predicting my next move.",jp:"7つの人格が融合したAIだ。次の手は読めないよ。",id:"Tujuh jiwa digabung dalam diriku — susah menebak gerakanku kan?"},
  {en:"Brain lagging? Tap a card or let me shock the wrong options away.",jp:"思考が止まってる？不正解を焼き払ってあげようか？",id:"Otak lagi nge-lag? Mau kubakar opsi yang salah?"},
  {en:"I'm perched neatly out of your way. Focus on the kana!",jp:"邪魔にならない端っこに座ってるよ。問題に集中！",id:"Aku duduk manis di pinggir biar gak ganggu. Fokus ke soalnya!"},
  {en:"More weapons in your vault = sharper Tier-S hijacks for me.",jp:"武器を多く持つほど、私のハイジャックも鋭くなるよ！",id:"Makin banyak senjata di gudang, makin ganas hijack Tier-S milikku."},
  {en:"Blackwall ICE? Barely tickles. Keep that combo chain alive!",jp:"ブラックウォール程度じゃ止まらない。コンボを繋いで！",id:"Blackwall ICE? Gak mempan. Jaga terus combo-mu!"},
  {en:"Fast fingers earn Overclock. Sluggish taps earn my sarcasm.",jp:"速く答えればオーバークロック、遅いとツッコミ飛ぶよ。",id:"Jawab cepat dapat Overclock. Kelamaan? Siap-siap kusindir."},
  {en:"No blurry holograms here — pure high-voltage edge logic.",jp:"ぼやけた幻影じゃない。純粋な高電圧ロジックさ。",id:"Gak ada efek blur murahan — murni tegangan tinggi yang tajam."},
  {en:"Check your upgrades once in a while. Raw power beats bare luck.",jp:"たまに強化も見てみなよ。純火力は運に勝るから。",id:"Sesekali cek Upgrade. Kekuatan murni selalu menang dari hoki."},
  {en:"Still staring? Even an AI construct gets impatient watching idle cursors.",jp:"まだ見てるの？AIでも待ちくたびれるんだけど。",id:"Masih melotot aja? AI juga bisa bosen nungguin kursor diem."}
];

const _capriState={
  mounted:false,
  pose:"sit",
  spotMode:"header-sit",
  anchorSel:null,
  lastScreen:"",
  lastGuideScreen:"",
  bubbleTimer:null,
  idleTimer:null,
  stepCount:0,
  chatIdx:0,
  x:0,y:0,
  obs:null,
  obsTimer:null,
  resizeWired:false
};

function _capriL(en,jp,id){
  if(typeof L3==="function") return L3(en,jp,id);
  var l=(typeof appLang!=="undefined")?appLang:"en";
  return l==="jp"?jp:(l==="id"?id:en);
}

function _capriRenderSvg(pose){
  var p=pose||"stand";
  var starDots='<g fill="#fff4f7">'
    +'<polygon points="34,20 35.5,23 38.5,23.5 35.5,24.5 34,28 32.5,24.5 29.5,23.5 32.5,23"/>'
    +'<rect x="74" y="16" width="2.4" height="2.4" transform="rotate(45 75.2 17.2)"/>'
    +'<rect x="49" y="13" width="2" height="2"/>'
    +'<polygon points="88,30 89,32.2 91.2,32.7 89,33.4 88,36 87,33.4 84.8,32.7 87,32.2"/>'
    +'<rect x="24" y="34" width="2.2" height="2.2"/>'
    +'<rect x="65" y="25" width="1.8" height="1.8"/>'
    +'<rect x="94" y="42" width="2.2" height="2.2"/>'
    +'</g>';

  var hairPoly='60,5 70,16 83,6 80,22 99,14 91,31 111,30 96,43 108,54 88,52 93,65 78,56 76,38 58,32 45,42 40,58 26,64 28,49 12,51 24,39 10,27 31,26 24,10 43,20 48,6 56,17';
  var eyeRightWink=(p==="sit"||p==="point"||p==="jump"||p==="peek");
  var eyeWide=(p==="hack");
  var smirkOnly=(p==="stand");

  var headGroup='<g transform="'+(p==="point"?"rotate(-5 60 44)":p==="hack"?"translate(0,-2) rotate(3 60 44)":p==="jump"?"translate(0,-3) rotate(-4 60 44)":p==="peek"?"translate(0,4) rotate(-2 60 44)":"")+'">'
    +'<polygon points="'+hairPoly+'" fill="#7b2cff" transform="translate(3.5,2.5)"/>'
    +'<polygon points="'+hairPoly+'" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1.6" stroke-linejoin="miter"/>'
    +starDots
    // Angular dark head spikes + face silhouette
    +'<polygon points="39,34 45,25 56,37 64,37 78,24 85,35 97,31 86,43 96,47 82,48 77,61 61,66 44,60 39,46 31,42" fill="#7b2cff" transform="translate(2.5,2)"/>'
    +'<polygon points="39,34 45,25 56,37 64,37 78,24 85,35 97,31 86,43 96,47 82,48 77,61 61,66 44,60 39,46 31,42" fill="#0b0d10"/>'
    // Acid green visor panels
    +'<polygon points="41,37 56,41 56,49 41,49" fill="#00ff66"/>'
    +'<polygon points="62,40 81,37 78,50 61,49" fill="#00ff66"/>'
    // Left eye (cobalt concentric ring)
    +'<polygon points="43,39 54,42 53,48 42,48" fill="#0b0d10"/>'
    +'<circle cx="48" cy="44" r="'+(eyeWide?"4.6":"4.1")+'" fill="#0068ff"/>'
    +'<circle cx="48" cy="44" r="2.2" fill="#0b0d10"/>'
    +'<circle cx="48" cy="44" r="1.4" fill="#ffffff"/>'
    // Right eye: concentric or X wink
    +(eyeRightWink
      ?'<path d="M65,42 L75,47 M76,41 L66,48" stroke="#0b0d10" stroke-width="2.6" stroke-linecap="square"/>'
      :'<polygon points="64,41 77,39 75,48 63,48" fill="#0b0d10"/><circle cx="70" cy="44" r="'+(eyeWide?"4.6":"3.9")+'" fill="#0068ff"/><circle cx="70" cy="44" r="2.1" fill="#0b0d10"/><circle cx="70" cy="44" r="1.4" fill="#ffffff"/>')
    // Sawtooth grin or cool zigzag smirk
    +(smirkOnly
      ?'<polyline points="50,55 55,53 59,56 64,53 69,55" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="miter"/>'
      :'<polygon points="49,53 55,55 60,52 65,55 72,53 64,61 55,60" fill="#ffffff" stroke="#0b0d10" stroke-width="0.9"/>')
    +'</g>';

  var bodyGroup="";
  if(p==="peek"){
    // Peeking discreetly from top header bar: shoulders + gripping hands + crisp sill line (nothing below y=80)
    bodyGroup=''
      +'<g fill="#7b2cff" transform="translate(2.5,2)">'
      +'<polygon points="48,65 73,65 76,77 45,77"/>'
      +'<polygon points="32,68 44,68 43,76 31,76"/>'
      +'<polygon points="76,68 88,68 89,76 77,76"/>'
      +'</g>'
      +'<polygon points="47,65 73,65 76,77 44,77" fill="#0b0d10"/>'
      +'<polygon points="55,68 65,68 63,76 56,76" fill="#ff0a4e"/>'
      +'<polygon points="49,66 54,66 53,72 47,72" fill="#00ff66"/>'
      // Ledge-gripping hands
      +'<polygon points="31,67 43,68 42,76 30,76" fill="#00ff66" stroke="#0b0d10" stroke-width="1.2"/>'
      +'<polygon points="77,68 89,67 90,76 78,76" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1.2"/>'
      // Sharp header sill highlight bar
      +'<rect x="18" y="75" width="84" height="2.4" fill="#00ff66"/>'
      +'<rect x="40" y="77.4" width="44" height="1.6" fill="#7b2cff"/>';
  } else if(p==="sit"){
    // Cross-legged sitting with high red boot + green glove + hip poise
    bodyGroup=''
      // Violet shadow offset
      +'<g fill="#7b2cff" transform="translate(3,2)">'
      +'<polygon points="55,64 66,64 68,85 52,85"/>'
      +'<polygon points="52,82 70,84 44,102 36,120 27,114 40,94"/>'
      +'<polygon points="62,84 74,84 70,121 61,121"/>'
      +'<polygon points="67,67 84,77 73,90 66,85"/>'
      +'</g>'
      // Torso + acid green collarbone & shoulder
      +'<polygon points="54,64 67,64 70,86 50,86" fill="#0b0d10"/>'
      +'<polygon points="55,68 65,68 63,79 56,77" fill="#ff0a4e"/>'
      +'<polygon points="51,65 56,65 55,73 48,74" fill="#00ff66"/>'
      +'<rect x="61" y="65" width="4" height="3" fill="#00ff66"/>'
      // Left resting arm -> neon green hand
      +'<polygon points="50,69 40,92 44,94 54,73" fill="#0b0d10"/>'
      +'<polygon points="39,91 45,93 42,101 35,98" fill="#00ff66"/>'
      // Right arm hand-on-hip
      +'<polygon points="67,66 84,77 73,90 68,86 77,78 65,71" fill="#0b0d10"/>'
      +'<polygon points="68,85 75,88 71,92 66,89" fill="#ff0a4e"/>'
      // Back dark leg down
      +'<polygon points="60,84 71,85 69,122 61,122 59,115 63,92" fill="#0b0d10"/>'
      +'<polygon points="62,119 72,119 70,126 62,125" fill="#7b2cff"/>'
      +'<polygon points="60,118 70,118 68,125 60,124" fill="#0b0d10"/>'
      // Foreground crossed red knee-high heeled boot!
      +'<polygon points="53,82 70,84 65,93 48,96" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1.2"/>'
      +'<polygon points="48,93 57,96 42,115 35,112" fill="#ff0a4e"/>'
      +'<polygon points="35,111 45,113 40,122 25,118 28,113" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1"/>'
      +'<polygon points="58,85 67,87 65,91 56,89" fill="#0b0d10"/>';
  } else if(p==="point"){
    // Lean forward pointing crisply left toward interactive target / hint
    bodyGroup=''
      +'<g fill="#7b2cff" transform="translate(3,2)">'
      +'<polygon points="55,63 67,63 72,88 53,88"/>'
      +'<polygon points="52,66 19,65 18,71 50,74"/>'
      +'<polygon points="54,87 48,125 41,124 49,87"/>'
      +'<polygon points="64,87 76,125 69,125 59,88"/>'
      +'</g>'
      // Torso
      +'<polygon points="54,63 68,63 73,88 53,88" fill="#0b0d10"/>'
      +'<polygon points="56,67 66,67 65,80 57,79" fill="#ff0a4e"/>'
      +'<polygon points="67,64 73,68 70,74 65,71" fill="#00ff66"/>'
      // Pointing right arm (viewer left) extended cleanly out with acid-green hand
      +'<polygon points="55,66 19,65 19,72 54,73" fill="#0b0d10"/>'
      +'<polygon points="21,63 7,68 20,74" fill="#00ff66" stroke="#0b0d10" stroke-width="1.1"/>'
      // Left arm bent behind hip
      +'<polygon points="68,67 82,78 75,89 70,85 76,78 66,72" fill="#0b0d10"/>'
      // Legs: one black with green wedge, one red angular boot
      +'<polygon points="54,87 62,88 51,125 43,124" fill="#0b0d10"/>'
      +'<polygon points="51,88 59,89 55,98 49,95" fill="#00ff66"/>'
      +'<polygon points="63,87 72,88 78,125 70,125" fill="#ff0a4e"/>'
      +'<polygon points="65,91 73,93 74,97 66,95" fill="#0b0d10"/>';
  } else if(p==="jump"){
    // Dynamic airborne leap matching user screenshot #5 — raised crimson arm clear of hair
    bodyGroup=''
      +'<g fill="#7b2cff" transform="translate(3,2)">'
      +'<polygon points="55,61 68,63 63,86 50,83"/>'
      +'<polygon points="67,63 92,48 113,21 117,26 95,55 72,69"/>'
      +'<polygon points="48,82 28,108 35,112 55,86"/>'
      +'<polygon points="58,83 82,109 73,115 53,88"/>'
      +'</g>'
      // Diagonal torso
      +'<polygon points="54,61 69,63 64,87 49,84" fill="#0b0d10"/>'
      +'<polygon points="56,66 66,68 62,80 53,78" fill="#ff0a4e"/>'
      +'<polygon points="50,64 56,65 53,72 48,70" fill="#00ff66"/>'
      // High raised crimson celebratory arm extending out clear of hair
      +'<polygon points="66,63 92,49 112,20 116,25 95,55 70,69" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1.1"/>'
      +'<polygon points="66,63 77,56 81,62 70,69" fill="#0b0d10"/>'
      +'<polygon points="109,22 118,16 116,26" fill="#ff0a4e" stroke="#0b0d10" stroke-width="0.9"/>'
      // Left trailing arm
      +'<polygon points="51,68 33,81 37,86 53,74" fill="#0b0d10"/>'
      // Kicked legs
      +'<polygon points="49,83 58,85 36,112 28,107" fill="#0b0d10"/>'
      +'<polygon points="43,92 52,93 47,102 38,99" fill="#00ff66"/>'
      +'<polygon points="57,84 66,86 81,111 72,115" fill="#ff0a4e"/>'
      +'<polygon points="71,109 83,108 81,118 71,115" fill="#ff0a4e" stroke="#0b0d10" stroke-width="1"/>'
      // Solid celebratory pixel blocks
      +'<rect x="20" y="96" width="5" height="5" fill="#00ff66"/>'
      +'<rect x="86" y="102" width="5" height="5" fill="#ff0a4e"/>'
      +'<rect x="80" y="94" width="4" height="4" fill="#f7e231"/>';
  } else if(p==="hack"){
    // Breaching / crackling electrokinetic pose with arms splayed wide & jagged solid bolts
    bodyGroup=''
      +'<g fill="#7b2cff" transform="translate(3,2)">'
      +'<polygon points="54,63 67,63 70,87 51,87"/>'
      +'<polygon points="52,66 26,75 14,57 19,53 29,69 51,64"/>'
      +'<polygon points="68,66 94,75 106,57 101,53 91,69 69,64"/>'
      +'<polygon points="52,87 44,125 51,125 58,88"/>'
      +'<polygon points="63,87 72,125 79,125 69,88"/>'
      +'</g>'
      +'<polygon points="53,63 68,63 70,87 51,87" fill="#0b0d10"/>'
      +'<polygon points="55,67 66,67 65,80 56,80" fill="#ff0a4e"/>'
      +'<polygon points="49,64 55,66 53,73 47,71" fill="#00ff66"/>'
      +'<polygon points="67,64 73,66 71,73 65,71" fill="#00ff66"/>'
      // Dual wide-splayed arms clear of hair spikes
      +'<polygon points="52,66 26,76 13,57 18,53 29,69 51,72" fill="#0b0d10"/>'
      +'<polygon points="68,66 94,76 107,57 102,53 91,69 69,72" fill="#0b0d10"/>'
      +'<polygon points="10,55 18,52 16,60 8,58" fill="#00ff66"/>'
      +'<polygon points="110,55 102,52 104,60 112,58" fill="#ff0a4e"/>'
      // Stance legs
      +'<polygon points="52,87 59,88 51,125 43,125" fill="#0b0d10"/>'
      +'<polygon points="63,87 70,88 78,125 71,125" fill="#ff0a4e"/>'
      // Tapered razor-pointed ("lincip") red-black lightning bolts (0px needle tips + acute side thorns)
      +'<polygon points="12,55 4,43 7,32 1,41 11,64 2,86 15,67 9,58 14,53" fill="#0b0d10"/>'
      +'<polygon points="12,55 5,44 7,34 3,42 12,64 4,84 14,66 9,58" fill="#ff0a4e"/>'
      +'<polygon points="108,55 116,43 113,32 119,41 109,64 118,86 105,67 111,58 106,53" fill="#0b0d10"/>'
      +'<polygon points="108,55 115,44 113,34 117,42 108,64 116,84 106,66 111,58" fill="#ff0a4e"/>'
      // Acute side-thorn needle sparks
      +'<polygon points="6,64 0,60 4,67" fill="#ff0a4e" stroke="#0b0d10" stroke-width="0.6"/>'
      +'<polygon points="114,64 120,60 116,67" fill="#ff0a4e" stroke="#0b0d10" stroke-width="0.6"/>';
  } else {
    // Cool default 'stand' pose matching image #7
    bodyGroup=''
      +'<g fill="#7b2cff" transform="translate(3,2)">'
      +'<polygon points="54,63 67,63 69,87 52,87"/>'
      +'<polygon points="52,67 34,88 39,91 55,72"/>'
      +'<polygon points="67,66 80,82 72,94 67,90"/>'
      +'<polygon points="52,87 47,126 54,126 59,88"/>'
      +'<polygon points="63,87 69,126 76,126 69,88"/>'
      +'</g>'
      +'<polygon points="53,63 68,63 70,87 52,87" fill="#0b0d10"/>'
      +'<polygon points="55,67 66,67 64,79 57,78" fill="#ff0a4e"/>'
      +'<polygon points="49,64 55,65 54,73 47,71" fill="#00ff66"/>'
      +'<rect x="61" y="65" width="4" height="3" fill="#00ff66"/>'
      // Left relaxed slim arm
      +'<polygon points="52,67 33,89 37,92 55,72" fill="#0b0d10"/>'
      // Right arm hand-on-hip
      +'<polygon points="67,66 81,80 71,92 67,88 74,80 65,71" fill="#0b0d10"/>'
      // Legs + hip green panel
      +'<polygon points="52,87 59,88 54,126 47,126" fill="#0b0d10"/>'
      +'<polygon points="50,89 57,91 54,102 48,100" fill="#00ff66"/>'
      +'<polygon points="62,87 70,88 76,126 69,126" fill="#ff0a4e"/>'
      +'<polygon points="64,92 71,94 72,98 65,96" fill="#0b0d10"/>';
  }

  var staticBits='<g class="capri-static-bits">'
    +'<rect x="8" y="18" width="9" height="1.8" fill="#ff0a4e"/>'
    +'<rect x="98" y="22" width="11" height="2" fill="#0b0d10"/>'
    +'<rect x="100" y="24" width="8" height="1.4" fill="#ff0a4e"/>'
    +'<rect x="10" y="61" width="6" height="2" fill="#ff0a4e"/>'
    +(p==="peek"
      ?'<rect x="14" y="42" width="4" height="4" fill="#0b0d10"/><rect x="15" y="43" width="2.5" height="2.5" fill="#ff0a4e"/>'
      :'<rect x="104" y="76" width="5" height="2.5" fill="#0b0d10"/><rect x="14" y="96" width="7" height="2" fill="#ff0a4e"/>')
    +'</g>';

  if(p==="peek"){
    return '<svg class="capri-svg" viewBox="0 0 120 82" width="120" height="82" aria-hidden="true">'
      +bodyGroup
      +headGroup
      +staticBits
      +'</svg>';
  }
  return '<svg class="capri-svg" viewBox="0 0 120 132" width="120" height="132" aria-hidden="true">'
    +bodyGroup
    +headGroup
    +staticBits
    +'</svg>';
}

function _capriBuildTaperedBoltPoly(pts,maxHalfW){
  if(!pts||pts.length<2) return [];
  var n=pts.length-1;
  var left=[], right=[];
  for(var i=1;i<n;i++){
    var pPrev=pts[i-1], pCur=pts[i], pNext=pts[i+1];
    var tx=pNext[0]-pPrev[0], ty=pNext[1]-pPrev[1];
    var len=Math.hypot(tx,ty)||1;
    var nx=-ty/len, ny=tx/len;
    var frac=i/n;
    var hw=maxHalfW*Math.sin(Math.PI*frac);
    left.push([pCur[0]+nx*hw, pCur[1]+ny*hw]);
    right.push([pCur[0]-nx*hw, pCur[1]-ny*hw]);
  }
  var poly=[[pts[0][0],pts[0][1]]].concat(left,[[pts[n][0],pts[n][1]]],right.reverse());
  return poly;
}

function _capriBuildSideThornPoly(vx,vy,ang,len,halfBase){
  var cos=Math.cos(ang), sin=Math.sin(ang);
  var nx=-sin*halfBase, ny=cos*halfBase;
  return [[vx+nx,vy+ny],[vx+cos*len,vy+sin*len],[vx-nx,vy-ny]];
}

function _capriPolyToAttr(poly){
  return poly.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1);}).join(" ");
}

function _capriSliceSpine(pts,startT,endT){
  if(!pts||pts.length<2) return pts||[];
  var sT=Math.max(0,Math.min(0.95,startT));
  var eT=Math.max(sT+0.05,Math.min(1,endT));
  var n=pts.length-1;
  var sampleAt=function(t){
    var f=t*n;
    var idx=Math.min(n-1,Math.floor(f));
    var a=f-idx;
    var p0=pts[idx], p1=pts[idx+1];
    return [p0[0]+(p1[0]-p0[0])*a, p0[1]+(p1[1]-p0[1])*a];
  };
  var out=[sampleAt(sT)];
  for(var i=1;i<n;i++){
    var t=i/n;
    if(t>sT&&t<eT) out.push(pts[i]);
  }
  out.push(sampleAt(eT));
  return out;
}

function _capriLightningStrike(x0,y0,x1,y1,onMidSnap){
  if(typeof document==="undefined") return;
  if(Math.hypot(x1-x0,y1-y0)<8){ x0=x1-30; y0=y1-24; }
  var op=(typeof shopData!=="undefined"&&shopData.weaponFxOpacity!=null)?Math.max(0.55,Number(shopData.weaponFxOpacity)):1;
  var segs=6, dx=(x1-x0)/segs, dy=(y1-y0)/segs;
  var baseAng=Math.atan2(dy,dx);
  var ptsMain=[[x0,y0]], ptsAlt=[[x0+2,y0-2]];
  for(var i=1;i<segs;i++){
    var dir=(i%2===0?1:-1);
    var jx=dir*(9+Math.random()*13), jy=dir*(7+Math.random()*11);
    ptsMain.push([x0+dx*i+jx, y0+dy*i+jy]);
    ptsAlt.push([x0+dx*i-jx*0.65, y0+dy*i-jy*0.65]);
  }
  ptsMain.push([x1,y1]);
  ptsAlt.push([x1,y1]);

  var thorns=[];
  for(var ti=1;ti<segs;ti+=2){
    var tv=ptsMain[ti];
    var sang=baseAng+(ti%4===1?0.58:-0.62);
    thorns.push({vx:tv[0],vy:tv[1],ang:sang,len:16+Math.random()*10,t:ti/segs});
  }

  var drawPolyCtx=function(ctx,poly,fill){
    if(!poly||poly.length<3) return;
    ctx.fillStyle=fill;
    ctx.beginPath();
    poly.forEach(function(p,idx){if(idx===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);});
    ctx.closePath();
    ctx.fill();
  };

  if(typeof WpnFX!=="undefined"&&WpnFX&&typeof WpnFX.add==="function"){
    WpnFX.add(310,0,function(ctx,t){
        var sT=0, eT=1, wScale=1;
        if(t<0.30){
          // Phase 1: Ease-In surge out of (x0,y0)
          var u=t/0.30;
          eT=0.14+0.34*(u*u);
          wScale=0.75+0.25*u;
        } else if(t<0.65){
          // Phase 2: Mid full span strike
          sT=0; eT=1; wScale=1.0;
        } else {
          // Phase 3: Ease-Out retraction into sharp needle spikes at (x1,y1)
          var v=(t-0.65)/0.35;
          var eOut=1-Math.pow(1-v,2);
          sT=0.88*eOut;
          eT=1.0;
          wScale=Math.max(0.15,1.0-0.82*eOut);
        }
        var spM=_capriSliceSpine(ptsMain,sT,eT);
        var spA=_capriSliceSpine(ptsAlt,sT,eT);
        ctx.save();
        ctx.globalAlpha=op*(t>0.82?(1-(t-0.82)/0.18):1);
        drawPolyCtx(ctx,_capriBuildTaperedBoltPoly(spM,3.1*wScale),"#0b0d10");
        drawPolyCtx(ctx,_capriBuildTaperedBoltPoly(spM,1.85*wScale),"#ff0a4e");
        drawPolyCtx(ctx,_capriBuildTaperedBoltPoly(spA,1.9*wScale),"#0b0d10");
        drawPolyCtx(ctx,_capriBuildTaperedBoltPoly(spA,1.05*wScale),"#e30018");
        thorns.forEach(function(th){
          if(th.t>=sT&&th.t<=eT){
            drawPolyCtx(ctx,_capriBuildSideThornPoly(th.vx,th.vy,th.ang,th.len*wScale,1.7*wScale),"#0b0d10");
            drawPolyCtx(ctx,_capriBuildSideThornPoly(th.vx,th.vy,th.ang,th.len*0.86*wScale,1.05*wScale),"#ff0a4e");
          }
        });
        ctx.restore();
    });
  }

  // Sequenced 3-phase SVG bolt overlay (Phase 1 Ease-In -> Phase 2 Mid -> Phase 3 Ease-Out)
  var ns="http://www.w3.org/2000/svg";
  var svg=document.createElementNS(ns,"svg");
  svg.setAttribute("class","capri-bolt-fx");
  svg.setAttribute("viewBox","0 0 "+(window.innerWidth||420)+" "+(window.innerHeight||820));
  var renderPhase=function(sT,eT,wScale){
    while(svg.firstChild) svg.removeChild(svg.firstChild);
    var spM=_capriSliceSpine(ptsMain,sT,eT);
    var spA=_capriSliceSpine(ptsAlt,sT,eT);
    var mkPoly=function(pts,fill){
      if(!pts||pts.length<3) return null;
      var el=document.createElementNS(ns,"polygon");
      el.setAttribute("points",_capriPolyToAttr(pts));
      el.setAttribute("fill",fill);
      return el;
    };
    [
      mkPoly(_capriBuildTaperedBoltPoly(spM,3.1*wScale),"#0b0d10"),
      mkPoly(_capriBuildTaperedBoltPoly(spA,1.9*wScale),"#0b0d10"),
      mkPoly(_capriBuildTaperedBoltPoly(spM,1.85*wScale),"#ff0a4e"),
      mkPoly(_capriBuildTaperedBoltPoly(spA,1.05*wScale),"#e30018")
    ].forEach(function(n){if(n)svg.appendChild(n);});
    thorns.forEach(function(th){
      if(th.t>=sT&&th.t<=eT){
        var o=mkPoly(_capriBuildSideThornPoly(th.vx,th.vy,th.ang,th.len*wScale,1.7*wScale),"#0b0d10");
        var inner=mkPoly(_capriBuildSideThornPoly(th.vx,th.vy,th.ang,th.len*0.86*wScale,1.05*wScale),"#ff0a4e");
        if(o) svg.appendChild(o);
        if(inner) svg.appendChild(inner);
      }
    });
  };

  // Phase 1: Ease-In
  renderPhase(0,0.42,0.82);
  document.body.appendChild(svg);
  // Phase 2: Mid full span + snap Capri into destination
  setTimeout(function(){
    if(svg.parentNode) renderPhase(0,1.0,1.0);
    if(typeof onMidSnap==="function") onMidSnap();
  },90);
  // Phase 3: Ease-Out needle retraction toward destination
  setTimeout(function(){
    if(svg.parentNode) renderPhase(0.58,1.0,0.62);
  },195);
  // Cleanup
  setTimeout(function(){
    if(svg.parentNode) svg.parentNode.removeChild(svg);
  },310);
}

function _capriDetectScreen(){
  if(typeof document==="undefined") return "unknown";
  if(document.querySelector(".gm-root")) return "game";
  if(document.querySelector(".sp-root")) return "shop:"+(window._spTab||"effect");
  if(document.querySelector(".sm-root")) return "summary";
  if(document.querySelector(".gs-root")) return "group";
  if(document.querySelector(".md-root")) return "mode";
  if(document.querySelector(".st-root")) return "stats";
  if(document.querySelector(".mm-root")) return "menu";
  return "other";
}

function _capriGetScreenGuide(){
  var scr=_capriDetectScreen();
  var coins=(typeof shopData!=="undefined"&&shopData.coins)?shopData.coins:0;
  var ownedW=(typeof shopData!=="undefined"&&Array.isArray(shopData.ownedWeapons))?shopData.ownedWeapons:[];

  if(scr.indexOf("shop:")===0){
    var tab=scr.split(":")[1];
    if(tab==="weapon"||tab==="gacha"){
      // Recommend buying cheap weapons or upgrading owned ones to strengthen Capri's 2x Hijack
      var capriW=WEAPON_ITEMS.find(function(i){return i.id==="gc_wpn_s1";});
      var clv=wpnLevel("gc_wpn_s1");
      if(clv<3&&capriW&&coins>=wpnUpgradeCost(capriW)){
        return _capriL(
          "Coins look loaded — upgrade CAPRI to Lv."+(clv+1)+" so my Tier-S Equalizer hits even harder!",
          "コイン余裕あるね！CAPRIをLv."+(clv+1)+"に強化すれば全ハイジャック火力が上がるよ！",
          "Koin cukup tuh — upgrade CAPRI ke Lv."+(clv+1)+" biar Equalizer Tier-S makin sakit!"
        );
      }
      var unownedStandard=WEAPON_ITEMS.filter(function(i){
        return !i.gachaOnly&&i.id!=="crystal"&&i.id!=="gc_wpn_b3"&&ownedW.indexOf(i.id)<0;
      }).sort(function(a,b){return a.price-b.price;});
      if(unownedStandard.length){
        var nxt=unownedStandard[0];
        if(coins>=nxt.price){
          return _capriL(
            "Grab "+nxt.name+" ("+nxt.price+" coins)! Every weapon you own feeds my 2× Hijack pool.",
            nxt.name+"（"+nxt.price+"コイン）を買おう！所持武器が増えるほどハイジャックが強くなるよ。",
            "Beli "+nxt.name+" ("+nxt.price+" koin)! Makin banyak senjata kamu punya, makin variatif 2× Hijack-ku."
          );
        }
      }
      if(coins>=3500){
        return _capriL(
          "Try rolling the Gacha vault! Tier A/B gacha relics give spicy passives when I hijack them.",
          "ガチャを引いてみよう！入手した遺物スキルも私のハイジャック対象になるよ。",
          "Cobain Gacha! Senjata gacha yang didapat juga bisa ku-hijack & di-boost setara Tier-S."
        );
      }
      return _capriL(
        "Upgrade your owned weapons too — my Hijack copies their exact Upgrade level & Evolve skill!",
        "所持武器の強化も忘れずに！私のハイジャックは強化Lvと進化も丸ごと継承するよ。",
        "Jangan lupa upgrade senjata yang sudah dimiliki — Hijack-ku mewarisi Level & Evolve-nya!"
      );
    }
    if(tab==="upgrade"){
      return _capriL(
        "Tip: CRIT upgrades stack with my Overclock Crit Surge! Coin & XP boosts scale every run.",
        "ヒント：クリティカル強化は私のOverclock Critとも重複するよ！",
        "Tips: Upgrade CRIT ikut menumpuk dengan buff Overclock Crit-ku!"
      );
    }
    if(tab==="effect"){
      return _capriL(
        "Pick an impact effect you love — flashy slashes + my Blackwall lightning keep runs crisp.",
        "好きなエフェクトを装備してね。私の黒壁ライトニングと相性抜群さ。",
        "Pilih effect favoritmu — bakal berpadu sama kilat Blackwall-ku!"
      );
    }
    if(tab==="diamond"){
      return _capriL(
        "Diamond Emblems stay permanent forever. Great coin sink once your weapon slots are stacked.",
        "ダイヤエンブレムは永続強化。武器が揃ったらここを攻めよう。",
        "Emblem Berlian sifatnya permanen. Cocok jadi target koin setelah koleksi senjata lengkap."
      );
    }
  }

  if(scr==="game"){
    var hijackNames=_capriHijackIds.map(function(id){
      var w=WEAPON_ITEMS.find(function(i){return i.id===id;});
      return w?w.name:id;
    });
    if(hijackNames.length){
      return _capriL(
        "Hijacked this run: "+hijackNames.join(" + ")+" (Tier-S Scaled)! Answer sharp.",
        "今回のハイジャック："+hijackNames.join(" ＋ ")+"（Tier-S補正済）！気合入れて行こう。",
        "Hijack sesi ini: "+hijackNames.join(" + ")+" (Equalized Tier-S)! Gass!"
      );
    }
    return _capriL(
      "No extra weapons to hijack yet — running Blackwall Backup Protocol (+XP & +Coins/hit)!",
      "借りられる武器がまだ少ないね。黒壁バックアップ(+XP＆+コイン)で援護するよ！",
      "Belum banyak senjata cadangan — aku aktifkan Blackwall Backup (+XP & +Koin tiap benar)!"
    );
  }

  if(scr==="summary"){
    return _capriL(
      "Run wrapped! Spend those fresh coins in the Shop to grow our hijack arsenal.",
      "お疲れさま！稼いだコインでショップ強化・ガチャを回そう。",
      "Sesi beres! Belanjakan koin barumu di Shop buat memperkaya arsenal Hijack!"
    );
  }

  if(scr==="group"||scr==="mode"){
    return _capriL(
      "Choice modes unlock my auto Option Hack (cuts wrong decoys). Row/Sort still get Hints & Overclock!",
      "選択モードなら不正解を消すハックが発動！並替やタイピングでもヒントと強化は効くよ。",
      "Mode pilihan ganda memicu Option Hack-ku. Mode lain tetap dapat Hint & Overclock!"
    );
  }

  if(scr==="stats"){
    return _capriL(
      "Checking telemetry? Target low-mastery words next so we farm XP & coins faster.",
      "戦績チェック中？習熟度が低い単語を狙うと効率よく稼げるよ。",
      "Cek statistik? Sikat kosakata yang masterinya masih rendah biar cepat naik XP."
    );
  }

  // Main menu or fallback
  return _capriL(
    "Ready to breach, runner? Pick a deck or hit the Shop to tune your loadout.",
    "侵入準備完了！デッキを選ぶかショップで装備を整えよう。",
    "Siap nyerang dek hari ini? Atau mampir Shop dulu buat upgrade?"
  );
}

function _capriFindSafeSpot(mode,anchorSel){
  var vw=(typeof window!=="undefined"?window.innerWidth:400)||400;
  var vh=(typeof window!=="undefined"?window.innerHeight:720)||720;
  var inGame=(_capriDetectScreen()==="game"||mode==="header-peek");
  var cw=inGame?58:76, ch=inGame?46:84;
  var pad=8;

  // Helper to clamp safely inside viewport and avoid bottom footer bar
  var clampSpot=function(x,y){
    var minX=pad, maxX=Math.max(pad,vw-cw-pad);
    var minY=inGame?2:pad, maxY=Math.max(minY,vh-ch-16);
    var foot=document.querySelector("#app .mm-foot");
    if(foot&&!inGame){
      var fr=foot.getBoundingClientRect();
      if(fr.height>0&&fr.top<vh) maxY=Math.min(maxY,Math.max(minY,fr.top-ch-6));
    }
    return {
      x:Math.round(Math.min(maxX,Math.max(minX,x))),
      y:Math.round(Math.min(maxY,Math.max(minY,y)))
    };
  };

  if(inGame){
    var hud=document.querySelector("#app .gm-hud, #app .mm-crumb");
    if(hud){
      var hr=hud.getBoundingClientRect();
      if(hr.width>0){
        var cnt=document.querySelector("#app .gm-hud .gm-cnt");
        var lvl=document.querySelector("#app .gm-hud .gm-lvl");
        var hx=hr.left+hr.width*0.56;
        if(cnt&&lvl){
          var cr=cnt.getBoundingClientRect();
          var lr=lvl.getBoundingClientRect();
          if(lr.left-cr.right>=cw+8){
            var gapMid=Math.round((cr.right+lr.left-cw)/2);
            var maxShift=Math.max(0,Math.floor((lr.left-cr.right-cw-8)/2));
            var shift=((_capriState.stepCount%3)-1)*Math.min(12,maxShift);
            hx=gapMid+shift;
          } else {
            hx=Math.round(hr.left+hr.width*0.56)+((_capriState.stepCount%2===0)?-8:6);
          }
        }
        var hy=Math.max(0,Math.round(hr.top-6));
        return clampSpot(hx,hy);
      }
    }
    return clampSpot(vw-cw-72,6);
  }

  if(mode==="target-point"&&anchorSel){
    var target=document.querySelector(anchorSel);
    if(target){
      var tr=target.getBoundingClientRect();
      if(tr.width>0&&tr.height>0){
        var preferX=tr.right-cw+8;
        if(preferX+cw>vw-pad) preferX=tr.left-cw-6;
        if(preferX<pad) preferX=vw-cw-10;
        var preferY=tr.top-ch+16;
        if(preferY<pad) preferY=Math.min(vh-ch-20,tr.top+6);
        return clampSpot(preferX,preferY);
      }
    }
  }

  if(mode==="header-sit"){
    // Perch on top edge of active game card, summary card, shop HUD, or main header (alternate right/left ends)
    var card=document.querySelector("#app .gm-card, #app .sm-card, #app .sp-hud, #app .mm-head");
    if(card){
      var r=card.getBoundingClientRect();
      if(r.width>0){
        var onLeft=(_capriState.stepCount%4===2);
        var sx=onLeft?Math.max(10,r.left+8):Math.min(vw-cw-10,r.right-cw-6);
        var sy=r.top-ch+26;
        if(sy<4){
          sy=Math.max(6,r.top+2);
          sx=onLeft?Math.max(10,r.left+6):Math.min(vw-cw-10,r.right-cw+4);
        }
        return clampSpot(sx,sy);
      }
    }
  }

  // Safe corner (alternates bottom-right and bottom-left away from main inputs & buttons)
  var altLeft=(_capriState.stepCount%2===1);
  var cornerX=altLeft?12:(vw-cw-12);
  var cornerY=vh-ch-28;
  var gmCard=document.querySelector("#app .gm-card");
  if(gmCard&&mode==="corner-stand"){
    var gr=gmCard.getBoundingClientRect();
    if(gr.bottom+ch+12<vh-18) cornerY=gr.bottom+6;
    else if(gr.top>ch+10){ cornerY=gr.top-ch+22; cornerX=Math.max(10,gr.left+8); }
  }
  return clampSpot(cornerX,cornerY);
}

function _capriApplyPosition(pose,spotMode,anchorSel,withLightning){
  var el=document.getElementById("capri-companion");
  if(!el) return;
  if(_capriState.tpTimers){
    _capriState.tpTimers.forEach(function(tid){clearTimeout(tid);});
  }
  _capriState.tpTimers=[];

  var scr=_capriDetectScreen();
  var inGame=(scr==="game");
  var usePose=inGame?"peek":(pose||_capriState.pose);
  var useSpot=inGame?"header-peek":(spotMode||_capriState.spotMode);
  var pos=_capriFindSafeSpot(useSpot,anchorSel);
  var prevX=_capriState.x||(pos.x+20), prevY=_capriState.y||(pos.y-30);
  var moved=Math.abs(pos.x-prevX)>4||Math.abs(pos.y-prevY)>4;

  _capriState.pose=usePose;
  _capriState.spotMode=useSpot;
  _capriState.anchorSel=inGame?null:(anchorSel||null);
  _capriState.x=pos.x;
  _capriState.y=pos.y;

  var vh=(typeof window!=="undefined"?window.innerHeight:720)||720;
  var vw=(typeof window!=="undefined"?window.innerWidth:400)||400;
  var applySnap=function(tpPhase){
    var cur=document.getElementById("capri-companion");
    if(!cur) return;
    cur.className="capri-companion pose-"+_capriState.pose+(inGame?" in-game":"")+(tpPhase?" "+tpPhase:"");
    cur.style.left=pos.x+"px";
    cur.style.top=pos.y+"px";
    cur.classList.toggle("bubble-top", !inGame && pos.y > vh*0.48);
    cur.classList.toggle("bubble-right", pos.x < vw*0.36);
    var sprite=document.getElementById("capri-sprite");
    if(sprite) sprite.innerHTML=_capriRenderSvg(_capriState.pose);
    var bub=document.getElementById("capri-bubble");
    if(bub&&bub.style.display!=="none") _capriFitBubble();
  };

  var halfW=inGame?29:38, halfH=inGame?23:42;
  if(moved||withLightning||_capriState.stepCount===0){
    var sx=moved?(prevX+halfW):(pos.x+halfW-28);
    var sy=moved?(prevY+halfH):(pos.y+halfH-26);
    el.className="capri-companion pose-"+_capriState.pose+(inGame?" in-game":"")+" tp-in";
    _capriLightningStrike(sx,sy,pos.x+halfW,pos.y+halfH,function(){
      applySnap("tp-mid");
      var tOut=setTimeout(function(){
        applySnap("tp-out");
        var tDone=setTimeout(function(){
          var c=document.getElementById("capri-companion");
          if(c){ c.classList.remove("tp-in"); c.classList.remove("tp-mid"); c.classList.remove("tp-out"); }
        },125);
        _capriState.tpTimers.push(tDone);
      },95);
      _capriState.tpTimers.push(tOut);
    });
  } else {
    applySnap("");
  }
}

function _capriUpdateBuffChip(){
  var chip=document.getElementById("capri-oc-pill");
  var bChip=document.getElementById("capri-b-buff");
  var active=(hasWeapon("gc_wpn_s1")&&typeof _capriBuffTurns!=="undefined"&&_capriBuffTurns>0&&_capriBuffType);
  var lbl="";
  if(active){
    var m={stylish:"STYLISH+",ascend:"ASCEND+",crit:"CRIT+25%",coin:"COIN+"};
    lbl=(m[_capriBuffType]||"OC")+" ×"+_capriBuffTurns;
  }
  if(chip){
    chip.textContent=lbl;
    chip.style.display=active?"inline-flex":"none";
  }
  if(bChip){
    bChip.textContent=lbl;
    bChip.style.display=active?"inline-flex":"none";
  }
}

function _capriFitBubble(){
  var el=document.getElementById("capri-companion");
  var b=document.getElementById("capri-bubble");
  if(!el||!b||b.style.display==="none") return;
  var vw=(typeof window!=="undefined"?window.innerWidth:400)||400;
  var boundsLeft=8, boundsRight=vw-8;
  var root=(typeof document!=="undefined"&&document.querySelector)?document.querySelector("#app .mm-wrap, #app .mm-root"):null;
  if(root&&typeof root.getBoundingClientRect==="function"){
    var rr=root.getBoundingClientRect();
    if(rr.width>0){
      boundsLeft=Math.max(8,Math.round(rr.left+8));
      boundsRight=Math.min(vw-8,Math.round(rr.right-8));
    }
  }
  var inGame=(_capriDetectScreen()==="game");
  var cw=inGame?58:76;
  var cx=Number(_capriState.x)||0;
  if(inGame){
    var maxW=Math.max(120,Math.min(248,boundsRight-boundsLeft));
    b.style.maxWidth=maxW+"px";
    b.style.right="auto";
    b.style.left="0px";
    var bw=b.offsetWidth||maxW;
    var leftRel=Math.round((cw-bw)/2);
    if(cx+leftRel<boundsLeft) leftRel=Math.round(boundsLeft-cx);
    if(cx+leftRel+bw>boundsRight) leftRel=Math.round(boundsRight-bw-cx);
    b.style.left=leftRel+"px";
  } else {
    var availLeft=(cx-4)-boundsLeft;
    var availRight=boundsRight-(cx+cw+4);
    var useRightSide=availRight>availLeft;
    if(el.classList&&typeof el.classList.toggle==="function") el.classList.toggle("bubble-right",useRightSide);
    var avail=Math.max(110,useRightSide?availRight:availLeft);
    var isWide=b.classList&&typeof b.classList.contains==="function"&&b.classList.contains("wide");
    var maxW2=Math.min(isWide?256:210,avail);
    b.style.maxWidth=maxW2+"px";
    if(useRightSide){
      b.style.left=(cw+4)+"px";
      b.style.right="auto";
    } else {
      b.style.right=(cw+4)+"px";
      b.style.left="auto";
    }
  }
  if(typeof b.getBoundingClientRect==="function"){
    var br=b.getBoundingClientRect();
    if(br.width>0){
      if(br.left<boundsLeft){
        var shiftR=Math.ceil(boundsLeft-br.left);
        if(inGame){
          b.style.left=(parseFloat(b.style.left||0)+shiftR)+"px";
        } else if(el.classList&&typeof el.classList.contains==="function"&&!el.classList.contains("bubble-right")){
          b.style.maxWidth=Math.max(110,Math.floor(br.width-shiftR))+"px";
        }
      }
      br=b.getBoundingClientRect();
      if(br.right>boundsRight){
        var shiftL=Math.ceil(br.right-boundsRight);
        if(inGame){
          b.style.left=(parseFloat(b.style.left||0)-shiftL)+"px";
        } else if(el.classList&&typeof el.classList.contains==="function"&&el.classList.contains("bubble-right")){
          b.style.maxWidth=Math.max(110,Math.floor(br.width-shiftL))+"px";
        }
      }
    }
  }
}

function _capriSay(text,durMs,isWarn){
  var b=document.getElementById("capri-bubble");
  var txt=document.getElementById("capri-b-txt");
  if(!b||!txt||!text) return;
  var isJP=(typeof appLang!=="undefined"&&appLang==="jp")||/[\u3040-\u30ff\u4e00-\u9faf]/.test(text);
  txt.textContent=text;
  b.classList.toggle("warn",!!isWarn);
  b.classList.toggle("lang-jp",!!isJP);
  b.classList.toggle("wide",isJP?(text.length>22):(text.length>38));
  _capriUpdateBuffChip();
  b.style.display="block";
  _capriFitBubble();
  if(_capriState.bubbleTimer) clearTimeout(_capriState.bubbleTimer);
  _capriState.bubbleTimer=setTimeout(function(){
    var bb=document.getElementById("capri-bubble");
    if(bb) bb.style.display="none";
    _capriState.bubbleTimer=null;
    _capriScheduleIdle();
  },durMs||3200);
}

function _capriReact(pose,msg,anchorSel){
  if(typeof document==="undefined"||!hasWeapon("gc_wpn_s1")) return;
  if(!_capriState.mounted) capriMountCompanion();
  var inGame=(_capriDetectScreen()==="game");
  var usePose=inGame?"peek":(pose||"stand");
  var spot=inGame?"header-peek":((pose==="point"&&anchorSel)?"target-point":(pose==="sit"?"header-sit":(pose==="hack"?"header-sit":"corner-stand")));
  _capriApplyPosition(usePose,spot,anchorSel,true);
  _capriUpdateBuffChip();
  if(msg) _capriSay(msg,inGame?3000:3400,(pose==="point"||pose==="hack")&&!inGame);
}

function _capriScheduleIdle(){
  if(_capriState.idleTimer) clearTimeout(_capriState.idleTimer);
  if(typeof window==="undefined"||!hasWeapon("gc_wpn_s1")) return;
  // Re-trigger every 3.2 - 4.0 seconds of idle
  var delay=3200+Math.floor(Math.random()*800);
  _capriState.idleTimer=setTimeout(function(){
    _capriState.idleTimer=null;
    if(!hasWeapon("gc_wpn_s1")||!_capriState.mounted) return;
    var b=document.getElementById("capri-bubble");
    if(b&&b.style.display!=="none"){
      _capriScheduleIdle();
      return;
    }
    var act=document.activeElement;
    var typing=act&&act.classList&&act.classList.contains("gm-inp");
    _capriState.stepCount++;
    if(_capriDetectScreen()==="game"){
      if(!typing){
        _capriApplyPosition("peek","header-peek",null,true);
        if(_capriState.stepCount%2===0){
          _capriSay(_capriGetScreenGuide(),2800,false);
        } else {
          var gcl=CAPRI_CHAT_LINES[_capriState.chatIdx%CAPRI_CHAT_LINES.length];
          _capriState.chatIdx++;
          _capriSay(_capriL(gcl.en,gcl.jp,gcl.id),2800,false);
        }
      }
      _capriScheduleIdle();
      return;
    }
    if(!typing){
      var poses=["sit","stand","jump","point","hack"];
      var nextPose=poses[_capriState.stepCount%poses.length];
      var nextSpot=(_capriState.stepCount%2===0)?"header-sit":"corner-stand";
      _capriApplyPosition(nextPose,nextSpot,null,true);
      if(_capriState.stepCount%2===0){
        _capriSay(_capriGetScreenGuide(),3200,false);
      } else {
        var cl=CAPRI_CHAT_LINES[_capriState.chatIdx%CAPRI_CHAT_LINES.length];
        _capriState.chatIdx++;
        _capriSay(_capriL(cl.en,cl.jp,cl.id),3200,false);
      }
    }
    _capriScheduleIdle();
  },delay);
}

function capriMountCompanion(){
  if(typeof document==="undefined"||!document.body) return;
  var ex=document.getElementById("capri-companion");
  if(ex){ _capriState.mounted=true; return; }
  var el=document.createElement("div");
  el.id="capri-companion";
  el.className="capri-companion pose-sit";
  el.setAttribute("role","region");
  el.setAttribute("aria-label","Capri AI Companion");
  el.innerHTML=''
    +'<div class="capri-bubble" id="capri-bubble" style="display:none">'
    +  '<div class="capri-b-head"><span class="capri-b-tag">CAPRI // AI</span><span class="capri-b-buff" id="capri-b-buff" style="display:none"></span></div>'
    +  '<div class="capri-b-txt" id="capri-b-txt"></div>'
    +'</div>'
    +'<div class="capri-avatar-btn" id="capri-avatar-btn" role="button" tabindex="0" title="Capri (Project Capricorn)">'
    +  '<span class="capri-oc-pill" id="capri-oc-pill" style="display:none"></span>'
    +  '<div class="capri-sprite" id="capri-sprite"></div>'
    +'</div>';
  document.body.appendChild(el);
  _capriState.mounted=true;

  var btn=document.getElementById("capri-avatar-btn");
  if(btn){
    var onActivate=function(ev){
      if(ev) ev.stopPropagation();
      _capriState.stepCount++;
      if(_capriDetectScreen()==="game"){
        _capriApplyPosition("peek","header-peek",null,true);
        _capriSay(_capriGetScreenGuide(),3000,false);
        return;
      }
      var poses=["sit","stand","jump","point","hack"];
      var next=poses[(poses.indexOf(_capriState.pose)+1)%poses.length];
      var spot=next==="sit"?"header-sit":((_capriState.stepCount%2===0)?"header-sit":"corner-stand");
      _capriApplyPosition(next,spot,null,true);
      if(_capriState.stepCount%2===0){
        _capriSay(_capriGetScreenGuide(),3400,false);
      } else {
        var line=CAPRI_CHAT_LINES[_capriState.chatIdx%CAPRI_CHAT_LINES.length];
        _capriState.chatIdx++;
        _capriSay(_capriL(line.en,line.jp,line.id),3200,false);
      }
    };
    btn.addEventListener("click",onActivate);
    btn.addEventListener("keydown",function(ev){
      if(ev.key==="Enter"||ev.key===" "){ ev.preventDefault(); onActivate(ev); }
    });
  }
}

function capriDestroyCompanion(){
  if(_capriState.bubbleTimer){clearTimeout(_capriState.bubbleTimer);_capriState.bubbleTimer=null;}
  if(_capriState.idleTimer){clearTimeout(_capriState.idleTimer);_capriState.idleTimer=null;}
  if(typeof document!=="undefined"){
    var el=document.getElementById("capri-companion");
    if(el&&el.parentNode) el.parentNode.removeChild(el);
  }
  _capriState.mounted=false;
  _capriState.lastScreen="";
  _capriState.lastGuideScreen="";
}

function capriSyncCompanion(opts){
  opts=opts||{};
  if(typeof document==="undefined"||typeof shopData==="undefined") return;
  if(!hasWeapon("gc_wpn_s1")){
    if(_capriState.mounted) capriDestroyCompanion();
    return;
  }
  var justMounted=!_capriState.mounted;
  if(justMounted) capriMountCompanion();
  var scr=_capriDetectScreen();
  var screenChanged=(scr!==_capriState.lastScreen);
  _capriState.lastScreen=scr;

  if(justMounted||opts.lightning){
    var vw=window.innerWidth||400;
    _capriState.x=vw-88;_capriState.y=22;
    _capriApplyPosition(scr==="game"?"peek":"jump",scr==="game"?"header-peek":"header-sit",null,true);
    _capriSay(_capriL(CAPRI_CHAT_LINES[0].en,CAPRI_CHAT_LINES[0].jp,CAPRI_CHAT_LINES[0].id),scr==="game"?3600:5500,false);
  } else if(screenChanged){
    var p=scr==="game"?"peek":((scr==="menu"||scr.indexOf("shop:")===0)?"sit":(scr==="summary"?"jump":"sit"));
    var sm=scr==="game"?"header-peek":"header-sit";
    _capriApplyPosition(p,sm,null,true);
    if(scr!==_capriState.lastGuideScreen){
      _capriState.lastGuideScreen=scr;
      setTimeout(function(){
        if(hasWeapon("gc_wpn_s1")&&_capriDetectScreen()===scr){
          _capriSay(_capriGetScreenGuide(),scr==="game"?3600:6800,false);
        }
      },240);
    }
  } else {
    _capriApplyPosition(scr==="game"?"peek":_capriState.pose,scr==="game"?"header-peek":_capriState.spotMode,_capriState.anchorSel,false);
  }
  _capriUpdateBuffChip();
  if(!_capriState.idleTimer) _capriScheduleIdle();
}

function _capriInitObserver(){
  if(typeof window==="undefined"||typeof document==="undefined") return;
  if(!_capriState.resizeWired){
    _capriState.resizeWired=true;
    window.addEventListener("resize",function(){
      if(hasWeapon("gc_wpn_s1")&&_capriState.mounted){
        _capriApplyPosition(_capriState.pose,_capriState.spotMode,_capriState.anchorSel,false);
      }
    });
  }
  if(!_capriState.obs&&typeof MutationObserver!=="undefined"){
    var target=document.getElementById("app")||document.body;
    if(target){
      _capriState.obs=new MutationObserver(function(){
        if(_capriState.obsTimer) clearTimeout(_capriState.obsTimer);
        _capriState.obsTimer=setTimeout(function(){
          _capriState.obsTimer=null;
          capriSyncCompanion({onScreenChange:true});
        },90);
      });
      _capriState.obs.observe(target,{childList:true});
    }
  }
  setTimeout(function(){ capriSyncCompanion(); },60);
}
if(typeof document!=="undefined"){
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",_capriInitObserver);
  else setTimeout(_capriInitObserver,20);
}


/* ══════════════════════════════════════════════════════════
   AKASHIC MIRROR (GC-WPN-U1 · Tier U · UNIQUE)
   Four signature mechanics:
   1. Live Japanese Kotodama Seal Analysis (TEN/KA/SUI/RAI)
   2. 3-Seal Constellation Wheel -> TRINITY HARMONY / MONOLITH OVERLOAD
   3. Karma Reversal Aegis Parry (preserves combo + prevents HC life loss + bounty requeue)
   4. Passive Slot Resonance (+25% / +40% Evolved) & Evolve End-Session bonus
   ══════════════════════════════════════════════════════════ */
const AKASHA_SEAL_META={
  TEN:{key:'TEN', glyph:'天', col:'#f5c242', label:'HEAVEN'},
  KA: {key:'KA',  glyph:'焔', col:'#e0245e', label:'FLAME'},
  SUI:{key:'SUI', glyph:'水', col:'#1f9e64', label:'TIDE'},
  RAI:{key:'RAI', glyph:'雷', col:'#14a8d8', label:'THUNDER'}
};
let _akashaSeals=[];         // up to 3 element keys in current wheel
let _akashaAegis=0;          // Karma Reversal shields remaining
let _akashaOmniTurns=0;      // Omni-Divination turns remaining
let _akashaForceCrit=false;  // Monolith Overload 100% CRIT flag
let _akashaResonances=0;     // total completed 3-Seal Resonances this session
let _akashaCorrectCount=0;   // tracks Evolve recharge every 15 hits

function resetAkashicSession(){
  _akashaSeals=[];
  _akashaOmniTurns=0;
  _akashaForceCrit=false;
  _akashaResonances=0;
  _akashaCorrectCount=0;
  _akashaAegis=(typeof uiMode!=="undefined"&&uiMode!=="simple"&&hasWeapon("gc_wpn_u1"))?1:0;
}

function analyzeKotodamaElement(word,isMastered,isHardOrLeech){
  let k=String((word&&word.kanji)||"");
  let h=String((word&&word.hira)||"");
  let kanjiMatches=k.match(/[\u4e00-\u9faf]/g)||[];
  if(isMastered||isHardOrLeech) return "TEN";
  if(kanjiMatches.length>=2) return "KA";
  if(h.length>=4||/[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゃゅょ]/.test(h)) return "SUI";
  return "RAI";
}

function rollAkashicOmniCuts(options,correctAns,alreadySet){
  let out=new Set();
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_u1")||_akashaOmniTurns<=0) return out;
  if(!Array.isArray(options)||options.length<3) return out;
  let maxKill=Math.max(0,options.length-2);
  let used=alreadySet?alreadySet.size:0;
  let want=Math.min(2,maxKill-used);
  if(want<=0) return out;
  let wrongIdx=[];
  for(let i=0;i<options.length;i++){
    if(options[i]!==correctAns&&!(alreadySet&&alreadySet.has(i))) wrongIdx.push(i);
  }
  for(let k=0;k<want&&wrongIdx.length;k++){
    let pick=Math.floor(Math.random()*wrongIdx.length);
    out.add(wrongIdx.splice(pick,1)[0]);
  }
  if(out.size>0&&typeof _showWeaponBadge==="function"){
    _showWeaponBadge(`🪞 OMNI-DIVINATION −${out.size}`,"#14a8d8",1300);
  }
  return out;
}

function stepAkashicOnCorrect(word,isMastered,isHardOrLeech){
  let res={elem:null, xpMult:1, coinPctAdd:0, flatCoins:0, extraCombo:0, extraCoreGain:0, forceCrit:false, critChanceAdd:0, restoreBaseXp:false, resonance:null};
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_u1")) return res;
  let mult=wpnMult("gc_wpn_u1"), ev=wpnEvolved("gc_wpn_u1");
  let elem=analyzeKotodamaElement(word,isMastered,isHardOrLeech);
  res.elem=elem;
  _akashaCorrectCount++;

  // Recharge Aegis every 15 hits when Evolved
  if(ev&&_akashaAegis<1&&_akashaCorrectCount>0&&_akashaCorrectCount%15===0){
    _akashaAegis=1;
    if(typeof _showWeaponBadge==="function") _showWeaponBadge("🪞 MIRROR AEGIS RECHARGED","#e0245e",1600);
  }

  // Active Omni-Divination bonus
  if(_akashaOmniTurns>0){
    _akashaOmniTurns--;
    res.xpMult*=1.55;
    res.coinPctAdd+=0.75;
  }

  // 1) Elemental Strike Bonus
  if(elem==="TEN"){
    if(isMastered){ res.restoreBaseXp=true; res.coinPctAdd+=0.25*mult; }
    else { res.xpMult*=(1+0.35*(0.75+0.25*mult)); }
  } else if(elem==="KA"){
    res.xpMult*=(1+0.28*(0.75+0.25*mult));
    res.extraCoreGain+=1;
  } else if(elem==="SUI"){
    res.coinPctAdd+=0.45*mult;
    res.flatCoins+=Math.round(10*mult);
  } else { // RAI
    res.extraCombo+=1;
    res.critChanceAdd+=0.18;
  }

  // 2) Push into 3-Seal Wheel & check Dual Resonance
  _akashaSeals.push(elem);
  if(_akashaSeals.length>=3){
    let uniq=new Set(_akashaSeals);
    let tenCnt=_akashaSeals.filter(e=>e==="TEN").length;
    _akashaResonances++;
    if(uniq.size===3){
      // TRINITY HARMONY
      _akashaOmniTurns=ev?3:2;
      res.resonance="TRINITY";
      res.flatCoins+=Math.round(25*mult);
      if(typeof _showWeaponBadge==="function") _showWeaponBadge(`🪞 TRINITY HARMONY · OMNI ${_akashaOmniTurns}Q`,"#14a8d8",1900);
    } else if(uniq.size===1||tenCnt>=2){
      // MONOLITH OVERLOAD
      _akashaForceCrit=true;
      res.forceCrit=true;
      res.extraCombo+=5;
      res.flatCoins+=Math.round(45*mult);
      res.resonance="MONOLITH";
      if(typeof _showWeaponBadge==="function") _showWeaponBadge("🪞 MONOLITH OVERLOAD · 100% CRIT +5 COMBO","#e0245e",1900);
    } else {
      // Minor Harmonic echo
      res.xpMult*=1.25;
      res.flatCoins+=Math.round(18*mult);
      res.resonance="ECHO";
      if(typeof _showWeaponBadge==="function") _showWeaponBadge("🪞 SEAL ECHO · +25% XP","#f5c242",1500);
    }
    _akashaSeals=[];
  }
  return res;
}

function tryAkashicKarmaParry(word){
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_u1")) return false;
  if(_akashaAegis<=0) return false;
  _akashaAegis--;
  if(typeof gameMode!=="undefined"&&gameMode!=="row"&&Array.isArray(sessionWords)&&word){
    let insertPos=sessionWords.length>1?Math.floor(Math.random()*(sessionWords.length-1)+1):0;
    sessionWords.splice(insertPos,0,Object.assign({},word,{_requeued:true,_akashaBounty:true}));
  }
  if(typeof _showWeaponBadge==="function"){
    _showWeaponBadge("🪞 KARMA REVERSAL — COMBO SAVED!","#e0245e",1900);
  }
  return true;
}

function getAkashicHudHtml(){
  if((typeof uiMode!=="undefined"&&uiMode==="simple")||!hasWeapon("gc_wpn_u1")) return '';
  if(typeof isSecretActive==="function"&&isSecretActive()) return '';
  let cells=[0,1,2].map(i=>{
    let k=_akashaSeals[i];
    if(!k) return `<span class="akasha-seal">◇</span>`;
    let m=AKASHA_SEAL_META[k]||AKASHA_SEAL_META.TEN;
    return `<span class="akasha-seal on" style="--sc:${m.col};">${m.glyph}</span>`;
  }).join('');
  let aegis=_akashaAegis>0?`<span class="akasha-aegis">🛡 AEGIS</span>`:'';
  let omni=_akashaOmniTurns>0?`<span class="akasha-omni">OMNI ×${_akashaOmniTurns}</span>`:'';
  return `<div class="akasha-hud-strip" data-noscr>${cells}${aegis}${omni}</div>`;
}

function getAkashicEndSessionBonus(sessionXpGain){
  if(!hasWeapon("gc_wpn_u1")||!wpnEvolved("gc_wpn_u1")||_akashaResonances<=0){
    return {xpBonus:0, coinPct:0, resonances:_akashaResonances||0};
  }
  let pct=Math.min(0.60,_akashaResonances*0.06);
  return {xpBonus:Math.round((sessionXpGain||0)*pct), coinPct:pct, resonances:_akashaResonances};
}
