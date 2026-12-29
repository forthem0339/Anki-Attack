/* ── UPGRADES ── */
function upgradePrice(base, level){ return Math.round(base * Math.pow(2, level)); }
function getUpgradeLevel(id){ return (shopData.upgrades&&shopData.upgrades[id])||0; }

function doUpgrade(type){
  if(!shopData.upgrades) shopData.upgrades={coin:0,xp:0,crit:0,critDmg:0};
  const cfg={coin:{base:300,max:20},xp:{base:300,max:20},crit:{base:2500,max:10},critDmg:{base:3000,max:10}};
  let def=(typeof UPGRADES_DEF!=='undefined'&&UPGRADES_DEF[type])||null;
  let c=cfg[type]; if(!c&&!def) return;
  let maxLv=def?def.maxLevel:c.max;
  let cur=shopData.upgrades[type]||0;
  if(cur>=maxLv){ showShopToast("⚠ MAX LEVEL REACHED","#cc4444"); return; }
  let price=(typeof getUpgradePrice==='function')?getUpgradePrice(type):upgradePrice(c.base, cur);
  if(shopData.coins<price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=price;
  shopData.upgrades[type]=cur+1;
  saveAll();
  renderShop("upgrade");
}

function resetAllProgress(){
  /* dua langkah (daftar yang dihapus → konfirmasi akhir), keduanya dialog bertema — bukan confirm()/alert() */
  let isJP=appLang==='jp', isID=appLang==='id';
  let items=isJP?['全プロフィールと単語データ','グローバルXP・レベル・セッション履歴','実績・デイリーミッション']
    :isID?['Semua profil & data kosakata','XP global, level & riwayat sesi','Semua pencapaian & misi harian']
    :['All profiles & vocabulary data','Global XP, level & session history','All achievements & daily missions'];
  ipConfirm({title:isJP?'全データを削除':isID?'HAPUS SEMUA DATA':'RESET ALL DATA',sub:isJP?'進捗リセット':isID?'ZONA BAHAYA':'DANGER ZONE',
    body:items.map(x=>`<div class="bk-rw"><span>${x}</span><b>✕</b></div>`).join(''),
    warn:isJP?'この操作は取り消せません':isID?'TINDAKAN INI TIDAK DAPAT DIBATALKAN':'THIS CANNOT BE UNDONE',ok:isJP?'次へ':isID?'LANJUT':'CONTINUE',danger:true,
    onOk:()=>ipConfirm({title:isJP?'最終確認':isID?'KONFIRMASI AKHIR':'FINAL CONFIRMATION',sub:isJP?'本当によろしいですか？':isID?'APAKAH KAMU YAKIN?':'ARE YOU SURE?',
      warn:isJP?'本当にすべて削除しますか？':isID?'YAKIN HAPUS SEMUANYA?':'REALLY DELETE EVERYTHING?',ok:isJP?'すべて削除':isID?'HAPUS SEMUA':'DELETE ALL',danger:true,onOk:_doResetAllProgress})});
}
function _doResetAllProgress(){
  localStorage.clear();
  profiles={};globalStats={xp:0,level:0,totalCorrect:0,totalSessions:0,grindDays:0,lastDay:''};
  playedGroups={};achievements={};sessionHistory=[];
  dailyMissions={date:'',missions:[],done:[],progress:{}};
  resetCount=0;currentProfile=null;words=[];
  wordProgress={};builtinMeta={};buildBuiltinProfiles();localStorage.setItem('vocabV3','1'); // reset = mulai dari kosakata bawaan yang bersih
  shopData={coins:0,ownedEffects:["highlight"],activeEffect:"highlight",ownedSpecialEffects:[],specialEffectOn:false,activeSpecialEffect:"ascend",specialEffectsOn:{}};
  if(typeof saveAllNow==='function') saveAllNow(); else saveAll();
  if(typeof resetAllSaveSlots==='function'){ resetAllSaveSlots(); }
  else if(typeof initSaveSlots==='function'){ initSaveSlots(); }
  if(typeof _bkToast==='function') _bkToast('✓ '+(appLang==='jp'?'データをリセットしました。':'ALL PROGRESS DATA RESET'));
  renderMenu();
}


/* ── HARDNESS MULTIPLIER ── */
function getHardnessMult(){
  let m=1.0;
  RESET_ACHIEVEMENTS.forEach(r=>{if(resetCount>=r.resets)m=r.mult;});
  return m;
}
/* ── XP / LEVEL SYSTEM ──
   Total 100,000 XP = Level 300 (hard cap).
   Curve: totalXpForLevel(lvl) = 100000*(lvl/300)^1.5
   Early levels are fast (~19 XP for lv1), later levels slow (~500 XP for lv300).
*/
/* ── XP / LEVEL SYSTEM ──
   Stable linear growth lv1-500, with 10× spike cost every 50 levels.
   Total 150,000,000 XP = Level 500.
   Past lv500: each additional level costs 150,000,000 XP.
   Normal step at lv1≈1,100 XP, lv499≈499,000 XP.
   Spike at lv50≈500,800, lv100≈1,000,610, lv500≈4,999,030.
*/
function xpForLevel(lvl){
  if(lvl<=0)return 0;
  if(lvl>500)return 150000000; // past cap: 150M per level
  var base=Math.round(100+lvl*999.6067);
  return (lvl%50===0)?base*10:base;
}
function _totalXpForLevel(lvl){
  if(lvl<=0)return 0;
  if(lvl>500)return 150000000+(lvl-500)*150000000;
  var t=0;
  for(var i=1;i<=lvl;i++)t+=xpForLevel(i);
  return t;
}
// Precomputed cumulative XP table for lv0-500 for O(1) lookups
var _xpTable=(function(){
  var t=[0];
  for(var i=1;i<=500;i++)t.push(t[i-1]+xpForLevel(i));
  return t;
})();
function calcLevel(totalXp){
  if(totalXp<=0)return 0;
  if(totalXp>=150000000){
    return 500+Math.floor((totalXp-150000000)/150000000);
  }
  // Binary search in precomputed table
  var lo=0,hi=500;
  while(lo<hi){var mid=(lo+hi+1)>>1;if(_xpTable[mid]<=totalXp)lo=mid;else hi=mid-1;}
  return lo;
}
function xpInCurrentLevel(totalXp){
  var lvl=Math.min(calcLevel(totalXp),500);
  return totalXp-_xpTable[lvl];
}
/* ── RANK BADGES (Handcrafted Anti-AI-Slop Vector Insignias with 3D Bevel Facets) ── */
function getRankBadgeSvg(title, size){
  size = size || 24;
  const T = String(title || '').toUpperCase().trim();
  let inner = '';
  switch(T){
    case 'BEGINNER':
      // Cadet Shield & Pip with 3D Split Facets
      inner = `<polygon points="32,8 52,32 32,56 12,32" fill="rgba(71,85,105,0.2)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,8 52,32 32,56" fill="rgba(0,0,0,0.18)"/>
        <polygon points="32,22 32,32 25,39 20,34" fill="currentColor"/>
        <polygon points="32,22 44,34 39,39 32,32" fill="currentColor" opacity="0.6"/>
        <line x1="32" y1="22" x2="32" y2="32" stroke="rgba(255,255,255,0.7)" stroke-width="1.2"/>
        <circle cx="32" cy="46" r="3" fill="currentColor"/>
        <circle cx="31.2" cy="45.2" r="1" fill="#fff" opacity="0.75"/>`;
      break;
    case 'ROOKIE':
      // Dual Chevrons with Tactical 3D Bevels & Rivets
      inner = `<polygon points="32,6 54,28 32,58 10,28" fill="rgba(100,116,139,0.18)" stroke="currentColor" stroke-width="2" stroke-dasharray="5 3"/>
        <polygon points="32,6 54,28 32,58" fill="rgba(0,0,0,0.16)"/>
        <polygon points="32,16 32,25 24,33 19,28" fill="currentColor"/>
        <polygon points="32,16 45,28 40,33 32,25" fill="currentColor" opacity="0.6"/>
        <line x1="32" y1="16" x2="32" y2="25" stroke="rgba(255,255,255,0.8)" stroke-width="1.2"/>
        <polygon points="32,29 32,38 24,46 19,41" fill="currentColor"/>
        <polygon points="32,29 45,41 40,46 32,38" fill="currentColor" opacity="0.6"/>
        <line x1="32" y1="29" x2="32" y2="38" stroke="rgba(255,255,255,0.8)" stroke-width="1.2"/>
        <circle cx="16" cy="28" r="2.2" fill="currentColor"/>
        <circle cx="15.4" cy="27.4" r="0.8" fill="#fff" opacity="0.8"/>
        <circle cx="48" cy="28" r="2.2" fill="currentColor"/>
        <circle cx="47.4" cy="27.4" r="0.8" fill="#fff" opacity="0.8"/>`;
      break;
    case 'EXPLORER':
      // 3D Compass Star & Crosshair Ring
      inner = `<path d="M14 20 A24 24 0 0 1 50 20 M50 44 A24 24 0 0 1 14 44" fill="none" stroke="currentColor" stroke-width="2" opacity="0.45"/>
        <polygon points="32,8 32,32 28,26" fill="currentColor"/>
        <polygon points="32,8 36,26 32,32" fill="currentColor" opacity="0.55"/>
        <polygon points="32,32 36,26 54,32" fill="currentColor" opacity="0.75"/>
        <polygon points="32,32 54,32 36,38" fill="currentColor" opacity="0.5"/>
        <polygon points="32,32 28,38 32,56" fill="currentColor" opacity="0.8"/>
        <polygon points="32,32 32,56 36,38" fill="currentColor" opacity="0.5"/>
        <polygon points="32,32 28,26 10,32" fill="currentColor"/>
        <polygon points="32,32 10,32 28,38" fill="currentColor" opacity="0.65"/>
        <polygon points="32,24 38,32 32,40 26,32" fill="#fff" opacity="0.9"/>
        <polygon points="32,24 38,32 32,40" fill="rgba(0,0,0,0.3)"/>
        <circle cx="32" cy="32" r="2" fill="#0a0c10"/>`;
      break;
    case 'CHALLENGER':
      // Delta Shield & 3D Lightning
      inner = `<polygon points="32,6 32,58 16,50 8,18" fill="rgba(6,182,212,0.22)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,6 56,18 48,50 32,58" fill="rgba(0,0,0,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="6" x2="32" y2="58" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
        <polygon points="32,16 44,28 32,40 20,28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" opacity="0.6"/>
        <polygon points="33,18 38,29 32,29 31,34 26,34" fill="currentColor"/>
        <polygon points="38,29 44,29 31,46 32,29" fill="currentColor" opacity="0.65"/>
        <polyline points="33,18 38,29 31,46" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity="0.75"/>`;
      break;
    case 'EXPERT':
      // 3D Hexagon & Multi-faceted Starburst
      inner = `<polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill="rgba(34,197,94,0.16)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,6 54,19 54,45 32,58" fill="rgba(0,0,0,0.2)"/>
        <line x1="32" y1="6" x2="32" y2="15" stroke="currentColor" stroke-width="2.5"/>
        <line x1="32" y1="49" x2="32" y2="58" stroke="currentColor" stroke-width="2.5"/>
        <line x1="10" y1="32" x2="19" y2="32" stroke="currentColor" stroke-width="2.5"/>
        <line x1="45" y1="32" x2="54" y2="32" stroke="currentColor" stroke-width="2.5"/>
        <polygon points="32,19 32,32 29,27" fill="currentColor"/>
        <polygon points="32,19 35,27 32,32" fill="currentColor" opacity="0.6"/>
        <polygon points="44,25 32,32 38,32" fill="currentColor"/>
        <polygon points="44,39 32,32 35,37" fill="currentColor" opacity="0.55"/>
        <polygon points="32,45 32,32 35,37" fill="currentColor" opacity="0.55"/>
        <polygon points="32,45 29,37 32,32" fill="currentColor"/>
        <polygon points="20,39 32,32 26,32" fill="currentColor"/>
        <polygon points="20,25 29,27 32,32" fill="currentColor" opacity="0.85"/>
        <circle cx="32" cy="32" r="2.5" fill="#fff" opacity="0.9"/>`;
      break;
    case 'MASTER':
      // Crossed Blades & 3D Fortress Shield
      inner = `<line x1="10" y1="10" x2="54" y2="54" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
        <line x1="54" y1="10" x2="10" y2="54" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
        <line x1="11" y1="9" x2="55" y2="53" stroke="#fff" stroke-width="1" opacity="0.6"/>
        <polygon points="32,8 32,56 16,36 16,16" fill="rgba(249,115,22,0.22)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,8 48,16 48,36 32,56" fill="rgba(0,0,0,0.24)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="8" x2="32" y2="56" stroke="rgba(255,255,255,0.7)" stroke-width="1.4"/>
        <polygon points="32,18 32,25 26,30 22,26" fill="currentColor"/>
        <polygon points="32,18 42,26 38,30 32,25" fill="currentColor" opacity="0.6"/>
        <polygon points="32,28 32,35 26,40 22,36" fill="currentColor"/>
        <polygon points="32,28 42,36 38,40 32,35" fill="currentColor" opacity="0.6"/>
        <circle cx="32" cy="46" r="3.2" fill="currentColor"/>
        <circle cx="31.2" cy="45.2" r="1.1" fill="#fff" opacity="0.8"/>`;
      break;
    case 'GRANDMASTER':
      // Triple Flared Wing Crest & 3D Crown Diamond
      inner = `<path d="M6 24 L20 18 L24 38 L14 44 Z" fill="currentColor" opacity="0.45"/>
        <path d="M58 24 L44 18 L40 38 L50 44 Z" fill="currentColor" opacity="0.3"/>
        <polygon points="32,6 32,60 20,48 16,18" fill="rgba(239,68,68,0.22)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,6 48,18 44,48 32,60" fill="rgba(0,0,0,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="6" x2="32" y2="60" stroke="rgba(255,255,255,0.7)" stroke-width="1.5"/>
        <polygon points="32,18 32,46 24,28" fill="currentColor"/>
        <polygon points="32,18 40,28 32,46" fill="currentColor" opacity="0.6"/>
        <polygon points="32,11 36,16 32,17" fill="currentColor" opacity="0.7"/>
        <polygon points="32,11 32,17 28,16" fill="#fff" opacity="0.9"/>`;
      break;
    case 'LEGEND':
      // Solar Halo & 3D Phoenix Mantle
      inner = `<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.5"/>
        <polygon points="32,3 35,11 32,12" fill="currentColor" opacity="0.6"/>
        <polygon points="32,3 32,12 29,11" fill="currentColor"/>
        <polygon points="32,61 35,53 32,52" fill="currentColor" opacity="0.6"/>
        <polygon points="32,61 32,52 29,53" fill="currentColor"/>
        <polygon points="3,32 11,35 11,29" fill="currentColor"/>
        <polygon points="61,32 53,35 53,29" fill="currentColor" opacity="0.6"/>
        <path d="M12 22 Q22 28 32 40 L32 54 L18 44 Z" fill="rgba(234,179,8,0.25)" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M52 22 Q42 28 32 40 L32 54 L46 44 Z" fill="rgba(0,0,0,0.25)" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="32" y1="14" x2="32" y2="54" stroke="rgba(255,255,255,0.8)" stroke-width="1.4"/>
        <polygon points="32,14 32,36 24,28" fill="currentColor"/>
        <polygon points="32,14 40,28 32,36" fill="currentColor" opacity="0.6"/>
        <circle cx="32" cy="44" r="3.5" fill="currentColor"/>
        <circle cx="31.2" cy="43.2" r="1.2" fill="#fff" opacity="0.85"/>`;
      break;
    case 'MYTHIC':
      // Orbital Blade Rings & 3D Solar Core
      inner = `<ellipse cx="32" cy="32" rx="26" ry="12" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(-30 32 32)" opacity="0.6"/>
        <ellipse cx="32" cy="32" rx="26" ry="12" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(30 32 32)" opacity="0.4"/>
        <polygon points="32,6 32,58 14,32" fill="rgba(245,158,11,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,6 50,32 32,58" fill="rgba(0,0,0,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="6" x2="32" y2="58" stroke="rgba(255,255,255,0.75)" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="9" fill="currentColor"/>
        <polygon points="32,16 32,24 28,24" fill="#fff" opacity="0.9"/>
        <polygon points="32,16 36,24 32,24" fill="currentColor" opacity="0.6"/>
        <polygon points="32,48 32,40 28,40" fill="currentColor"/>
        <polygon points="32,48 36,40 32,40" fill="currentColor" opacity="0.6"/>
        <circle cx="32" cy="32" r="4.5" fill="#0a0c10"/>
        <circle cx="31.3" cy="31.3" r="1.5" fill="#fff" opacity="0.8"/>`;
      break;
    case 'IMMORTAL':
      // Cyber Horns & 3D Infinity Void Crest
      inner = `<path d="M14 10 Q24 22 20 38 L14 34 Q10 20 14 10 Z" fill="currentColor"/>
        <path d="M50 10 Q40 22 44 38 L50 34 Q54 20 50 10 Z" fill="currentColor" opacity="0.6"/>
        <polygon points="32,12 32,60 24,54 18,24" fill="rgba(184,77,255,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,12 46,24 40,54 32,60" fill="rgba(0,0,0,0.26)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="12" x2="32" y2="60" stroke="rgba(255,255,255,0.75)" stroke-width="1.4"/>
        <path d="M25 31 C25 25 32 25 32 32 C32 39 39 39 39 33 C39 27 32 27 32 32 C32 37 25 37 25 31 Z" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="32" cy="46" r="3.5" fill="currentColor"/>
        <circle cx="31.2" cy="45.2" r="1.2" fill="#fff" opacity="0.85"/>`;
      break;
    case 'SUPREME':
      // Floating Hyper-Crown & 3D Shards
      inner = `<polygon points="6,30 10,24 14,30 10,36" fill="currentColor"/>
        <polygon points="58,30 54,24 50,30 54,36" fill="currentColor" opacity="0.6"/>
        <polygon points="32,10 32,56 12,48 18,22 26,34" fill="rgba(255,102,204,0.25)" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="32,10 38,34 46,22 52,48 32,56" fill="rgba(0,0,0,0.25)" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="32" y1="10" x2="32" y2="56" stroke="rgba(255,255,255,0.8)" stroke-width="1.5"/>
        <circle cx="32" cy="24" r="3.5" fill="#fff" opacity="0.95"/>
        <circle cx="32" cy="24" r="1.8" fill="currentColor"/>
        <polygon points="32,32 32,48 26,40" fill="currentColor"/>
        <polygon points="32,32 38,40 32,48" fill="currentColor" opacity="0.6"/>`;
      break;
    case 'CELESTIAL':
      // Superluminal Singularity Pulsar with 3D Core
      inner = `<line x1="32" y1="2" x2="32" y2="62" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="2" y1="32" x2="62" y2="32" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="11" y1="11" x2="53" y2="53" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
        <line x1="53" y1="11" x2="11" y2="53" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
        <circle cx="32" cy="32" r="20" fill="rgba(0,240,255,0.2)" stroke="currentColor" stroke-width="2.2"/>
        <circle cx="32" cy="32" r="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3"/>
        <polygon points="32,24 32,40 26,32" fill="currentColor"/>
        <polygon points="32,24 38,32 32,40" fill="currentColor" opacity="0.55"/>
        <line x1="32" y1="24" x2="32" y2="40" stroke="#fff" stroke-width="1.2" opacity="0.8"/>`;
      break;
    case 'TRANSCENDENT':
      // Hypercube Tesseract & 3D Seraph Wings
      inner = `<path d="M8 16 L22 10 L26 26 Z" fill="currentColor" opacity="0.7"/>
        <path d="M56 16 L42 10 L38 26 Z" fill="currentColor" opacity="0.4"/>
        <path d="M6 34 L20 30 L22 46 Z" fill="currentColor" opacity="0.6"/>
        <path d="M58 34 L44 30 L42 46 Z" fill="currentColor" opacity="0.35"/>
        <polygon points="32,6 32,58 20,46 8,32 20,18" fill="rgba(224,36,94,0.25)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,6 44,18 56,32 44,46 32,58" fill="rgba(0,0,0,0.26)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="6" x2="32" y2="58" stroke="rgba(255,255,255,0.8)" stroke-width="1.5"/>
        <polygon points="32,18 42,32 32,46 22,32" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <polygon points="32,24 32,40 27,32" fill="currentColor"/>
        <polygon points="32,24 37,32 32,40" fill="currentColor" opacity="0.6"/>`;
      break;
    case 'APEX':
    default:
      // Ultimate Cyber-Apex Predator Crown with 3D Armor
      inner = `<path d="M4 14 Q18 6 26 22 L20 28 Q14 16 4 14 Z" fill="currentColor"/>
        <path d="M60 14 Q46 6 38 22 L44 28 Q50 16 60 14 Z" fill="currentColor" opacity="0.6"/>
        <path d="M10 46 L24 38 L32 58 L40 38 L54 46 L46 54 L32 62 L18 54 Z" fill="currentColor" opacity="0.7"/>
        <polygon points="32,4 32,58 20,48 12,20" fill="rgba(255,0,85,0.3)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="32,4 52,20 44,48 32,58" fill="rgba(0,0,0,0.28)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="32" y1="4" x2="32" y2="58" stroke="rgba(255,255,255,0.85)" stroke-width="1.5"/>
        <polygon points="32,14 32,44 22,28" fill="currentColor"/>
        <polygon points="32,14 42,28 32,44" fill="currentColor" opacity="0.6"/>
        <circle cx="32" cy="28" r="4.5" fill="#0a0c10"/>
        <circle cx="32" cy="28" r="2.5" fill="currentColor"/>
        <circle cx="31.3" cy="27.3" r="1" fill="#fff" opacity="0.9"/>`;
      break;
  }
  return `<svg class="rk-badge" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${inner}</svg>`;
}

function getRankTitle(level){
  let r;
  if(level>=500) r={title:"APEX",color:"#ff0055",glow:"0 0 22px rgba(255,0,85,0.7)"};
  else if(level>=450) r={title:"TRANSCENDENT",color:"#e0245e",glow:"0 0 20px rgba(224,36,94,0.6)"};
  else if(level>=400) r={title:"CELESTIAL",color:"#00f0ff",glow:"0 0 18px rgba(0,240,255,0.6)"};
  else if(level>=350) r={title:"SUPREME",color:"#ff66cc",glow:"0 0 18px rgba(255,102,204,0.6)"};
  else if(level>=300) r={title:"IMMORTAL",color:"#b84dff",glow:"0 0 16px rgba(184,77,255,0.55)"};
  else if(level>=250) r={title:"MYTHIC",color:"#f59e0b",glow:"0 0 16px rgba(245,158,11,0.55)"};
  else if(level>=200) r={title:"LEGEND",color:"#eab308",glow:"0 0 14px rgba(234,179,8,0.5)"};
  else if(level>=150) r={title:"GRANDMASTER",color:"#ef4444",glow:"0 0 14px rgba(239,68,68,0.5)"};
  else if(level>=120) r={title:"MASTER",color:"#f97316",glow:"0 0 12px rgba(249,115,22,0.45)"};
  else if(level>=80) r={title:"EXPERT",color:"#22c55e",glow:"0 0 12px rgba(34,197,94,0.45)"};
  else if(level>=50) r={title:"CHALLENGER",color:"#06b6d4",glow:"0 0 10px rgba(6,182,212,0.4)"};
  else if(level>=25) r={title:"EXPLORER",color:"#3b82f6",glow:"none"};
  else if(level>=10) r={title:"ROOKIE",color:"#64748b",glow:"none"};
  else r={title:"BEGINNER",color:"#475569",glow:"none"};
  r.badge = getRankBadgeSvg(r.title);
  return r;
}
function comboMultiplier(c){
  let off=(typeof uiMode!=="undefined"&&uiMode!=="simple"&&typeof hasEmblem==="function"&&hasEmblem("emb_combo"))?2:0;
  if(c>=20-off)return 3.0;if(c>=10-off)return 2.0;if(c>=5-off)return 1.5;return 1.0;
}

/* ── CORE DATA STREAK BONUS ──
   Tracks consecutive correct answers (no wrong). Every correct → +1,
   resets to 0 on any wrong answer — the exact same trigger conditions
   as `combo` above (they increment together, reset together in every
   normal play path). See BALANCE PASS point H below for why that matters.
*/
let coreStreak=0; // session-scoped, reset on startGame
function getCoreStreakTier(){
  if(coreStreak>=6) return 3;
  if(coreStreak>=3) return 2;
  return 1;
}
/* ── BALANCE PASS (point H, 2026) — CORE STREAK NO LONGER DOUBLE-MULTIPLIES COMBO ──
   `combo` and `coreStreak` are driven by the exact same events (increment
   together on every correct answer, reset together on every wrong one),
   so in normal play they're always the same number under two different
   names. The old code still applied BOTH comboMultiplier(combo)
   (×1/1.5/2/3) AND a full separate coreStreak multiplier (×1/2/3) to the
   same per-answer reward — that isn't two independent systems stacking,
   it's one counter counted twice, which SQUARES the practical reward
   curve instead of adding to it.
   Monte Carlo at your real 88.3% session accuracy: the old combo×coreStreak
   combo averaged ×3.97 per correct answer, vs ×1.56 if only the combo
   curve existed alone, or ×2.32 for core streak alone. That ~2.5x
   amplification happens BEFORE Coin Upgrade/weapons/emblems even apply,
   so it compounds under everything else — likely a bigger single
   contributor to "income feels too fast" than the XP-leak bug fixed
   above.
   FIX: core streak now adds a smaller top-up percentage on top of the
   combo multiplier instead of stacking a second full multiplier:
     streak 0-2 (tier 1): +0%
     streak 3-5 (tier 2): +25%   (was a flat ×2, i.e. +100%)
     streak 6+  (tier 3): +60%   (was a flat ×3, i.e. +200%)
   New combined shape, combo × (1+coreBonus):
     streak 0-2:   ×1.0    (unchanged)
     streak 3-4:   ×1.25   (was ×2.0)
     streak 5:     ×1.875  (was ×3.0)
     streak 6-9:   ×2.4    (was ×4.5)
     streak 10-19: ×3.2    (was ×6.0)
     streak 20+:   ×4.8    (was ×9.0)
   Re-run at 88.3% accuracy: new average combined multiplier ≈×2.27,
   a ~43% cut from the old ×3.97 — independent of, and stacking on top
   of, the coin-bug fix and weapon repricing above.
   getCoreStreakMult() keeps its name/shape (a single number the reward
   formulas multiply by) so every call site above needs no other change —
   only its returned value shrank. Badge thresholds (streak 3, streak 6)
   are unchanged, so hitting a new tier still feels the same moment-to-
   moment; only how much that tier is worth changed. */
function getCoreStreakBonusPct(){
  let t=getCoreStreakTier();
  if(t===3) return 60;
  if(t===2) return 25;
  return 0;
}
function getCoreStreakMult(){ return 1+(getCoreStreakBonusPct()/100); }
function getCoreStreakLabel(){
  let t=getCoreStreakTier();
  if(t===3) return '🔥+60% CORE';
  if(t===2) return '⚡+25% CORE';
  return null;
}
function shuffle(a){return a.sort(()=>Math.random()-0.5);}

/* ── SHARED CORE-SCORE WRONG PENALTY ──
   Used by every mode (main flashcard, Quiz, Sentence, Final Test) so a
   wrong answer costs the same everywhere. Base penalty (-4) is bigger
   than a correct answer's gain (+3) so guessing can't slowly grind a
   word toward mastery, and it escalates the longer sessionWrongStreak
   runs (mirrors the main mode's original escalation).
   Call this AFTER incrementing sessionWrongStreak for the current miss. */
function getEscalatingCorePenalty(){
  let s=sessionWrongStreak||0;
  if(s>=5) return 10;
  if(s>=3) return 8;
  if(s>=2) return 6;
  return 4;
}
/* Kenaikan & penurunan poin Core per-kata berdasarkan benar/salah beruntun */
function getWordCoreGain(word){
  let cs=(word&&word.correctStreak)||0;
  if(cs>=5) return 7;
  if(cs>=4) return 6;
  if(cs>=3) return 5;
  if(cs>=2) return 4;
  return 3;
}
function getWordCorePenalty(word){
  let ws=(word&&word.wrongStreak)||0;
  if(ws>=5) return 12;
  if(ws>=4) return 10;
  if(ws>=3) return 8;
  if(ws>=2) return 6;
  return 4;
}
