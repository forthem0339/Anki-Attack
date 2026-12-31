/* ── STATE ── */
// Safe localStorage parser — returns fallback if missing or corrupt
function lsGet(key, fallback){
  try{let v=localStorage.getItem(key);return v!==null?JSON.parse(v):fallback;}
  catch(e){return fallback;}
}

let profiles     = lsGet("profiles", {});
let globalStats  = lsGet("globalStats", {xp:0,level:0,totalCorrect:0,totalSessions:0,grindDays:0,lastDay:'',totalPlayMs:0,firstPlayDate:''});
let playedGroups = lsGet("playedGroups", {});
let achievements = lsGet("achievements", {});
delete achievements.fix_shop_allskins; // achievement skin dihapus bersama skins
// ── ACHIEVEMENT OVERHAUL (u29): daftar & syarat diganti total (min. 10 jam main per achievement).
//    Status terbuka versi lama dibuang kecuali 4 koleksi shop yang kondisinya tidak berubah; XP/koin yang
//    sudah pernah diterima tetap milik pemain. Yang sudah memenuhi syarat baru otomatis terbuka lagi. ──
(function migrateAchievementsV2(){
  try{
    if(lsGet("achVer",1)>=2) return;
    let keep=["fix_shop_alleffects","fix_shop_allemblems","fix_shop_allweapons","fix_shop_everything"], next={};
    keep.forEach(k=>{ if(achievements[k]) next[k]=achievements[k]; });
    achievements=next;
    localStorage.setItem("achievements",JSON.stringify(achievements));
    localStorage.setItem("achVer","2");
  }catch(e){}
})();
let dailyMissions= lsGet("dailyMissions", {date:'',missions:[],done:[],progress:{}});
// ── DAILY KOTOBA REVIEW MISSION ── once-a-day bonus review session (separate from the 3 rotating daily missions above)
let dailyReviewMission = lsGet("dailyReviewMission", {date:'', done:false, size:0, words:[]});
let dailyReviewSelectedSize = lsGet("dailyReviewSelectedSize", 50); // persists across days — the player's preferred session length
let _dailyReviewMissionActive=false, _dailyReviewMissionSize=0; // transient — not persisted, tracks the currently-running session
let _dailyReviewJustFinished=false; // transient — true only while viewing the Session Result right after a Daily Review session, so "back" skips straight to the main menu instead of re-entering Game Settings (and PLAY AGAIN is hidden) — prevents accidentally replaying an already-completed daily mission
let _dailyReviewProfileOverride=null; // transient — set via the "change operator" picker when more than 1 profile exists

// ── Sanitize profiles: remove null/corrupt entries, repair missing fields ──
(function sanitizeProfiles(){
  if(!profiles || typeof profiles !== 'object'){profiles={};return;}
  Object.keys(profiles).forEach(name=>{
    let p=profiles[name];
    if(!p || typeof p !== 'object'){
      delete profiles[name]; // Remove corrupt entry
    } else {
      if(!Array.isArray(p.words)) p.words=[];
      if(typeof p.xp !== 'number') p.xp=0;
      // Repair any corrupt word entries
      p.words=p.words.filter(w=>w && typeof w==='object' && w.kanji);
      p.words.forEach(w=>{
        if(typeof w.correct !== 'number') w.correct=0;
        if(typeof w.wrong   !== 'number') w.wrong=0;
        if(!w.hira) w.hira='';
        if(!w.arti) w.arti='';
        // ── Core Score migration: assign starting value for existing words ──
        if(typeof w.coreScore !== 'number'){
          // Existing words: estimate from correct/wrong history
          let c=w.correct||0, ww=w.wrong||0;
          if(c+ww===0){ w.coreScore=20; } // never seen
          else {
            // Reconstruct estimated score: start 20, apply history (matches current +3/-1 gain/penalty)
            let est=Math.max(0,Math.min(50, 20 + c*3 - ww));
            w.coreScore=est;
          }
        }
      });
    }
  });
})();

// ── Sanitize globalStats: fill missing fields ──
globalStats = Object.assign({xp:0,level:0,totalCorrect:0,totalSessions:0,grindDays:0,lastDay:'',totalPlayMs:0,firstPlayDate:''}, globalStats||{});
if(typeof globalStats.xp !== 'number') globalStats.xp=0;
if(typeof globalStats.totalPlayMs !== 'number') globalStats.totalPlayMs=0;
// One-time backfill for saves made before totalPlayMs/firstPlayDate existed: derive an
// initial value from whatever daily/study history is still around (dailyLog only keeps 60
// days and studyLog 365, so this is a floor, not a perfect lifetime total — but it's far
// better than silently starting back at 0 for existing players).
if(globalStats.totalPlayMs===0 && Array.isArray(globalStats.dailyLog) && globalStats.dailyLog.length){
  globalStats.totalPlayMs=globalStats.dailyLog.reduce((s,e)=>s+(e.playMs||0),0);
}
if(!globalStats.firstPlayDate){
  let earliest=null;
  (globalStats.dailyLog||[]).forEach(e=>{if(e.d&&(!earliest||e.d<earliest))earliest=e.d;});
  (globalStats.studyLog||[]).forEach(e=>{if(e.d&&(!earliest||e.d<earliest))earliest=e.d;});
  if(earliest) globalStats.firstPlayDate=earliest;
}

/* ── GLOBAL PROFILE ── */
let globalProfile = lsGet("globalProfile", {
  name: "Player",
  masteredKotoba: {},   // {kanji: true} — kanji mastered across all profiles
  seenKotoba: {},       // {kanji: true} — kanji ever seen across all profiles
});
if(!globalProfile.name) globalProfile.name = "Player";
if(!globalProfile.masteredKotoba) globalProfile.masteredKotoba = {};
if(!globalProfile.seenKotoba) globalProfile.seenKotoba = {};

// Rebuild seenKotoba + masteredKotoba ONLY from words actually played/touched (never unplayed built-in words!)
function rebuildGlobalKotobaMaps(){
  if(!globalProfile || typeof globalProfile !== 'object') globalProfile = { name: "Player" };
  const seen = {};
  const mastered = {};
  if(typeof profiles === 'object' && profiles){
    Object.values(profiles).forEach(p=>{
      if(!p || !Array.isArray(p.words)) return;
      p.words.forEach(w=>{
        if(!w || !w.kanji) return;
        const mast = (typeof isMasteredKotoba === 'function') ? isMasteredKotoba(w) : !!w.mastered;
        const touched = ((w.correct||0)+(w.wrong||0)>0) || ((w.coreScore||0)>0) || ((w.lastSeenAt||0)>0) || (Array.isArray(w.studyDates)&&w.studyDates.length>0) || mast;
        if(touched){
          seen[w.kanji] = true;
          if(mast) mastered[w.kanji] = true;
        }
      });
    });
  }
  globalProfile.seenKotoba = seen;
  globalProfile.masteredKotoba = mastered;
}
rebuildGlobalKotobaMaps();

let currentProfile=null,words=[],sessionWords=[],sessionPool=[],sessionSourceWords=[],gameMode="",gameType="",currentWord={};
let _newOperatorStep='closed'; // 'closed' | 'choose' | 'csv' | 'text' | 'free' — controls the New Profile creation UI
// sessionSourceWords: exact snapshot of the configured session queue (respects any "words per
// session" amount chosen at selection time). Game Settings re-shuffles sessionWords from this
// every time it's (re)opened, so a partially-played or finished session never bleeds into the
// next one — going back to the menu always gives you the full configured word count again.
// sessionPool: immutable snapshot of the full word pool chosen at group/block selection time.
// sessionWords: the actual play queue — gets consumed via pop() during a session, so it must
// NEVER be used afterwards to figure out "how many words were available" (that caused a bug
// where Game Settings showed 0 or a shrunk count after finishing/exiting a session).
let stepSize=lsGet("stepSize",25),currentStepAmount=0,answerDelay=lsGet("answerDelay",500),hardcoreMode=lsGet("hardcoreMode",false),hardcoreTimer=Math.min(10000,Math.max(2000,lsGet("hardcoreTimer",2000)));
let lives=4,timerInterval=null,isLocked=false,_delayTimer=null,_skipCooldown=false,_wordShownAt=0;
let sessionCorrect=0,sessionTotal=0,sessionWrong=0,combo=0,sessionComboMax=0;
let sessionWrongStreak=0,sessionOscillationCount=0; // for escalating wrong-answer penalty
let currentBlockStart=0,currentBlockEnd=0,isCustomMode=false,customPool=[];

/* ── FINAL TEST: state & constants ── */
let ftState=null; // active Final Test session state (see startFinalTest)
const FT_CORRECT_PTS=[0,2.5,1.25,0.75]; // index = which encounter (1st/2nd/3rd) of that kotoba in this test
const FT_WRONG_PTS=[0,-0.25,-0.5,-0.75];
const FT_MODES=['kanji-hira','kanji-arti','hira-kanji','arti-kanji'];
// A Custom Kotoba group counts as "active for THIS grub" only if it belongs to the
// currently open block (blockStart/blockEnd match currentBlockStart/currentBlockEnd),
// or it's a legacy group saved before block-scoping existed (no blockStart/blockEnd,
// in which case it's intentionally global). This stops a group left checked ON in one
// grub (e.g. 50-75) from silently bleeding into a session started from another grub
// (e.g. 150-175), since the "active" checkbox itself is a per-group boolean with no
// block awareness on its own.
function _ckGroupActiveHere(g){
  if(!g||!g.active) return false;
  if(g.blockStart===undefined&&g.blockEnd===undefined) return true;
  return g.blockStart===currentBlockStart&&g.blockEnd===currentBlockEnd;
}
let sessionXpStart=0,sessionXpGain=0,sessionLevelStart=0,sessionCoinsStart=0,sessionStartTs=0;

/* ── DAILY PROGRESS LOG ── */
// globalStats.dailyLog: array of {d:"YYYY-MM-DD", playMs, seen:[kanji...], mastered:[kanji...],
// xp, coins, sessions, finalTest:bool}. Powers the "Today's Progress" / weekly view inside
// Game Records. Kept separate from studyLog (which only tracks xp/session count for the heatmap).
// Local-calendar-day key (YYYY-MM-DD), NOT UTC. Using toISOString() here would shift the
// date backward for any player east of UTC (e.g. WIB/UTC+7) — local midnight in WIB is still
// the previous UTC day, so the "TODAY" tab and daily log entries were silently attributing
// today's play to yesterday's bucket. This is the fix for that bug.
function localDateKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function todayKey(){return localDateKey(new Date());}
function getDailyEntry(dateKey){
  if(!Array.isArray(globalStats.dailyLog)) globalStats.dailyLog=[];
  let e=globalStats.dailyLog.find(x=>x.d===dateKey);
  if(!e){
    e={d:dateKey,playMs:0,seen:[],mastered:[],xp:0,coins:0,sessions:0,finalTest:false};
    globalStats.dailyLog.push(e);
    globalStats.dailyLog.sort((a,b)=>a.d<b.d?-1:(a.d>b.d?1:0));
    if(globalStats.dailyLog.length>60) globalStats.dailyLog=globalStats.dailyLog.slice(-60);
  }
  if(!Array.isArray(e.seen)) e.seen=[];
  if(!Array.isArray(e.mastered)) e.mastered=[];
  return e;
}
function trackWordSeenToday(kanji){
  if(!kanji) return;
  let e=getDailyEntry(todayKey());
  if(!e.seen.includes(kanji)) e.seen.push(kanji);
}
function trackWordMasteredToday(kanji){
  if(!kanji) return;
  let e=getDailyEntry(todayKey());
  if(!e.mastered.includes(kanji)) e.mastered.push(kanji);
}
// Called once per finished session (normal / quiz / sentence) to fold that session's
// XP, coins, and duration into today's entry.
// Adds elapsed session time to today's entry AND the all-time total (globalStats.totalPlayMs,
// never trimmed — dailyLog only keeps the last 60 days, so summing it isn't a true lifetime total).
// Also stamps firstPlayDate once, the first time any playtime is ever recorded.
function _accruePlayMs(e){
  let elapsed=sessionStartTs?Math.max(0,Date.now()-sessionStartTs):0;
  e.playMs=(e.playMs||0)+elapsed;
  globalStats.totalPlayMs=(globalStats.totalPlayMs||0)+elapsed;
  if(!globalStats.firstPlayDate) globalStats.firstPlayDate=localDateKey(new Date());
  sessionStartTs=0;
}
function logDailySession(xpGain,coinsGain){
  let e=getDailyEntry(todayKey());
  e.xp=(e.xp||0)+Math.max(0,xpGain||0);
  e.coins=(e.coins||0)+Math.max(0,coinsGain||0);
  e.sessions=(e.sessions||0)+1;
  _accruePlayMs(e);
}
// Called whenever a Final Test is finished (pass or fail) — separate from normal sessions.
function logDailyFinalTest(xpGain,coinsGain){
  let e=getDailyEntry(todayKey());
  e.xp=(e.xp||0)+Math.max(0,xpGain||0);
  e.coins=(e.coins||0)+Math.max(0,coinsGain||0);
  e.finalTest=true;
  _accruePlayMs(e);
}
/* ── ROW MODE ("BARIS KOTOBA") STATE ── */
let rowOriginalWords=[],rowStatuses=[],rowIndex=-1;
/* ── PLAY AGAIN: remembers the exact config used to start the last session ── */
let _lastStartConfig=null; // {type, sourceWords:[...]}
window._gameActive=false; // true while a game session is actually in progress (not at summary/gameover) — window-scoped so the nav-stack IIFE can read it
/* ── ASCEND STATE ── */
let ascendBar=0; // 0-100
let ascendActive=false;
let ascendTimer=null;
let _ascendOverlay=null;
let critAscendBonus=0; // accumulated CRIT % bonus from Ascend activations (session)
/* ── GLITCH MODE STATE ── */
let glitchModeActive=false; // true for current session overlay indicator
let glitchBaseChance=lsGet("glitchBaseChance",0.15); // persists, builds up over correct answers
let glitchWordActive=false;    // true when currently showing a glitch-mode word
let glitchOriginalMode="";     // saved gameMode before glitch word
let glitchOriginalType="";     // saved gameType before glitch word
/* ── LUCKY QUESTION STATE ── */
let luckyWordActive=false;    // true when the current question is a lucky question
let luckyBonusWordActive=false; // true when current word is an injected bonus kotoba
let _customAmt=10;
let dailyProgress={correct:0,sessions:0,combo:0,noerror:0};
let sessionHistory=lsGet("sessionHistory", []);
let appLang=lsGet("appLang","jp");
let vocabLang=lsGet("vocabLang","id"); if(vocabLang!=="en"&&vocabLang!=="id") vocabLang="id"; // bahasa arti kosakata bawaan (terpisah dari bahasa UI)
let exportSaveLocation=lsGet("exportSaveLocation","ask"); // 'ask' = open native share/save picker each time, 'documents' = always save straight to the Documents folder
let autoSaveIntervalMin=Math.max(0,Math.min(60,lsGet("autoSaveIntervalMin",5))); // 0 = OFF, else minutes (3, 5, 10, 15, 30)
let sfxVolume=Math.max(0,Math.min(1,lsGet("sfxVolume",0.8)));   // 0.0 – 1.0
let uiScale=Math.max(0.8,Math.min(1.4,lsGet("uiScale",1.0)));   // 0.8 – 1.4
let fontScale=Math.max(0.8,Math.min(1.4,lsGet("fontScale",1.0))); // 0.8 – 1.4


/* ── SHOP STATE ── */
let shopData=lsGet("shopData",{
  coins:0
});
// Skin/tema UI sudah dihapus dari shop — buang sisa data lama dari save yang sudah ada
delete shopData.ownedUIs;
delete shopData.activeUI;
if(!shopData.ownedEffects){
  shopData.ownedEffects=["highlight"];
} else {
  if(!shopData.ownedEffects.includes("highlight")) shopData.ownedEffects.unshift("highlight");
  if(!shopData.slashBought){
    shopData.ownedEffects=shopData.ownedEffects.filter(id=>id!=="slash");
    if(shopData.activeEffect==="slash") shopData.activeEffect="highlight";
  }
}
if(!shopData.activeEffect) shopData.activeEffect="highlight";
if(!shopData.ownedSpecialEffects)shopData.ownedSpecialEffects=[];
if(shopData.specialEffectOn===undefined)shopData.specialEffectOn=false;
if(!shopData.activeSpecialEffect)shopData.activeSpecialEffect="ascend";
if(!shopData.specialEffectsOn){
  // Migrate old single-special state to new per-special map
  shopData.specialEffectsOn={};
  if(shopData.specialEffectOn&&shopData.activeSpecialEffect){
    shopData.specialEffectsOn[shopData.activeSpecialEffect]=true;
  }
}
if(!Array.isArray(shopData.ownedSfx)) shopData.ownedSfx=["sfx_default"];
else if(!shopData.ownedSfx.includes("sfx_default")) shopData.ownedSfx.unshift("sfx_default");
if(!shopData.activeSfx) shopData.activeSfx="sfx_default";

/* ── DIAMOND SHOP STATE ── */
if(!shopData.diamondUnlocked)shopData.diamondUnlocked=false;
if(!shopData.ownedEmblems)shopData.ownedEmblems=[];
if(!shopData.activeEmblems)shopData.activeEmblems={}; // id → true/false toggle

/* ── CROWN SECTION STATE ──
   Unlocks once every Diamond emblem is owned. crownLevel=0 means the Crown
   Title hasn't been bought yet; buying it sets crownLevel=1, and it can then
   be upgraded indefinitely. crownKotobaBank is a spendable pool of correct
   answers (separate from the lifetime globalStats.totalCorrect counter) that
   fills up as you play and gets spent on each Crown upgrade. */
if(!shopData.crownLevel)shopData.crownLevel=0;
if(!shopData.crownKotobaBank)shopData.crownKotobaBank=0;

/* ── UPGRADE STATE ── */
if(!shopData.upgrades)shopData.upgrades={coin:0,xp:0,crit:0,critDmg:0};
/* ── WEAPON STATE ── */
if(!shopData.ownedWeapons)shopData.ownedWeapons=[];
if(!shopData.equippedWeapon)shopData.equippedWeapon=null;
if(!shopData.weaponLevels)shopData.weaponLevels={};   // {weaponId: 0-3}
if(!shopData.weaponEvolved)shopData.weaponEvolved={}; // {weaponId: true}
if(!shopData.crystalSlots)shopData.crystalSlots=[];
if(shopData.weaponFxOpacity===undefined)shopData.weaponFxOpacity=1.0; // 0.1 – 1.0
if(shopData.weaponFxSize===undefined)shopData.weaponFxSize=1.0; // 0.5 – 2.0
if(!shopData.weaponFxEnabled)shopData.weaponFxEnabled={}; // per-weapon FX on/off (default all on)
/* ── GACHA STATE ── */
if(!shopData.gachaOwned||typeof shopData.gachaOwned!=='object')shopData.gachaOwned={}; // {itemId: count}
if(!Array.isArray(shopData.gachaHistory))shopData.gachaHistory=[]; // riwayat pull terbaru
if(typeof shopData.gachaTotalPulls!=='number')shopData.gachaTotalPulls=0;
if(typeof shopData.gachaT4Pity!=='number')shopData.gachaT4Pity=0; // pity 5x Tier 4 → jaminan item NEW
if(typeof shopData.gachaUniquePoints!=='number'||shopData.gachaUniquePoints<0)shopData.gachaUniquePoints=0; // poin resonansi UNIQUE (+5% per 1000 poin, reset saat dapat UNIQUE)
if(typeof shopData.gachaUniquePity!=='number')shopData.gachaUniquePity=0; // pity 3x UNIQUE → jaminan item NEW
if(typeof shopData.gachaPassiveUnlocked!=='number'||shopData.gachaPassiveUnlocked<1)shopData.gachaPassiveUnlocked=1; // 1 bawaan, slot 2 & 3 dibeli
shopData.gachaPassiveUnlocked=Math.min(3,Math.max(1,Math.floor(shopData.gachaPassiveUnlocked)));
if(!Array.isArray(shopData.gachaPassiveSlots))shopData.gachaPassiveSlots=[null,null,null];
while(shopData.gachaPassiveSlots.length<3)shopData.gachaPassiveSlots.push(null);
if(shopData.gachaPassiveSlots.length>3)shopData.gachaPassiveSlots=shopData.gachaPassiveSlots.slice(0,3);
// ── Statistics tracking ──

/* ── LEVENSHTEIN DISTANCE (for typo tolerance in type mode) ── */
function levenshtein(a,b){
  let m=a.length,n=b.length;
  let dp=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i===0?j:j===0?i:0));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)
    dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]:1+Math.min(dp[i-1][j],dp[i][j-1],dp[i-1][j-1]);
  return dp[m][n];
}
/* Returns: "correct" | "close1" | "close2" | "close3" | "wrong"
   close1=1 typo, close2=2 typos, close3=3 typos */
function checkTypoTolerance(given, correct){
  let g=given.trim().toLowerCase(), c=correct.trim().toLowerCase();
  if(g===c) return "correct";
  let dist=levenshtein(g,c);
  if(dist===1) return "close1";
  if(dist===2) return "close2";
  if(dist===3) return "close3";
  return "wrong";
}
/* ── NUMBER ABBREVIATION (financial style) ──
   fmtNum(n)  → "999", "1K", "12.5K", "1.2M", "3.4B"
   Use for XP / coin display when numbers get large.
   Exact format preserved below ~1000 so small numbers stay crisp. */
function fmtNum(n){
  n=Number(n)||0;
  if(n<1000) return String(n);
  if(n<1e6){let v=n/1e3;return (v%1===0?v.toFixed(0):v.toFixed(v<10?2:1))+'K';}
  if(n<1e9){let v=n/1e6;return (v%1===0?v.toFixed(0):v.toFixed(v<10?2:1))+'M';}
  let v=n/1e9;return (v%1===0?v.toFixed(0):v.toFixed(2))+'B';
}

let resetCount=lsGet("resetCount",0); // how many times player has done a full reset
let choiceCount=Math.max(4,Math.min(8,lsGet("choiceCount",4))); // number of choices in multi-choice mode (4–8)
let sessionWordLimit=lsGet("sessionWordLimit",0); // 0 = no limit; otherwise cap words per session (10–100)
let randomOptions=lsGet("randomOptions",lsGet("intenseBenkyouMode",false)); // MERGED: was two separate modifiers (Random Distractors + Intense Benkyou) that both just made distractors harder/wider-pool — now one toggle. Pulls distractors from ALL profiles, ranked by kanji+hira structural similarity, mixed with some pure randomness. Migrates the old intenseBenkyouMode value on first load so nobody's saved setting gets silently reset.
let bamboozleMode=lsGet("bamboozleMode",false); // generate visually-similar fake answers by mutating characters
let secondChance=Math.max(0,Math.min(100,lsGet("secondChance",0))); // 0 = off; 1-100 = % chance wrong word re-queued
let srsEnabled=lsGet("srsEnabled",true); // toggle SM-2 spaced repetition algorithm
let hardFocusMode=lsGet("hardFocusMode",false); // bias session toward low-coreScore (hard) words
let revealChoicesMode=lsGet("revealChoicesMode",false); // choice mode: show the question first, hide answer options until player taps "Show Answers"
let autoShowMeaningMode=lsGet("autoShowMeaningMode",false); // automatically display word meaning right after answering
let secretAnswerMode=lsGet("secretAnswerMode",false); // hide all in-game correct/wrong indicators (combo, crit, laser, ascend bar, toasts) — revealed only in end-of-session report
let freeRoamMode=lsGet("freeRoamMode",false); // when ON, the session never ends by itself (queue refills) and XP + coins are scaled to FREE_ROAM_MULT
const FREE_ROAM_MULT=0.3;
let customKotobaMode=lsGet("customKotobaMode",false); // when ON, session word pool is built from the profile's marked-active Custom Kotoba group(s) instead of the normal deployment size selection
let lastCombatTab=lsGet("lastCombatTab","choice"); // "choice" | "write" | "sort" | "row"
let lastMissionSize=lsGet("lastMissionSize",25); // 25 | 50 | 0 | -1 | -2 | -3
let widgetDailyCount=Math.max(5,Math.min(50,lsGet("widgetDailyCount",20))); // Android 2x2 daily widget kotoba target (5-50)
let sessionAnswerLog=[]; // per-question log for this session: {kanji,hira,arti,isCorrect,given,correct,mode} — used by Secret Answer's end-of-session reveal
let _sessionSecretActive=false; // snapshot of secretAnswerMode taken at the moment the current session started
let uiMode=lsGet("uiMode","advanced"); // "simple" | "advanced"
let bonusPanelCollapsed=lsGet("bonusPanelCollapsed",false);
function toggleBonusPanel(){
  bonusPanelCollapsed=!bonusPanelCollapsed;
  try{localStorage.setItem("bonusPanelCollapsed",JSON.stringify(bonusPanelCollapsed));}catch(e){}
  renderMenu();
}
let extVocabEnabled=lsGet("extVocabEnabled",false); // inject words from outside current profile
let extVocabPercent=Math.max(5,Math.min(70,lsGet("extVocabPercent",20))); // % of session words from external profiles (5–70%)
let extVocabLevels=lsGet("extVocabLevels",["N5","N4","N3","N2","N1"]); // allowed JLPT levels
let extVocabStatus=lsGet("extVocabStatus","all"); // "all" | "seen" | "learned" | "mastered" | "unseen"
let sortTileMode=lsGet("sortTileMode","chunks"); // "chars" = individual letters, "chunks" = syllable groups
var kotobaView=lsGet("kotobaView","list"); if(kotobaView!=="tiles"&&kotobaView!=="list") kotobaView="list";
var kotobaHideFuri=lsGet("kotobaHideFuri",false);
var kotobaHideArti=lsGet("kotobaHideArti",false);
if(!Array.isArray(sessionHistory)) sessionHistory=[];
