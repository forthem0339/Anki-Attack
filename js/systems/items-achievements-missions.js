/* ── ACHIEVEMENTS (OVERHAUL u29) ──────────────────────────────────────────
   Aturan desain:
   • Tidak ada achievement "jawab 5x benar". Syarat terkecil pun ≈ 10+ jam main.
   • Patokan jam = asumsi ekonomi game ini sendiri (economy.js): ~192 jawaban benar / jam,
     ~240 jawaban / jam. Menguasai 1 kata (coreScore 20→37) butuh minimal 6 jawaban benar
     berturut-turut tanpa salah, realistisnya ≈ 2× lipat (salah + review).
   • LANTAI WAKTU: tiap achievement baru bisa terbuka kalau total waktu main ≥ minHours
     (default ACH_MIN_HOURS = 10 jam; achievement skill-based bisa lebih tinggi). Jadi walau
     ada yang "kebetulan" selesai cepat (jawab super cepat, XP upgrade tinggi), tetap tidak
     bisa dibuka sebelum 10 jam benar-benar dimainkan (totalPlayMs).
   • Hadiah = XP + koin, naik mengikuti lama pengerjaan (≈ XP 1.000 / jam, koin 25–40 / jam).
   • RESETABLE (di bawah) = deret statistik kumulatif; ikut prestige (threshold × hardness) dan
     SEMUA harus tuntas untuk membuka prestige. FIXED = sekali seumur hidup, tidak menghalangi prestige.
   • Kolom `prog` = [nilai sekarang, target, satuan] → dipakai bar progres di Progress Hub. */
const ACH_MIN_HOURS=10;          // lantai waktu main untuk SEMUA achievement
const ACH_ACTIVE_DAY_MIN=150;    // jawaban benar / hari agar hari itu dihitung "hari aktif" (~47 menit)
const ACH_MIN_SESSION_CORRECT=20;// sesi baru dihitung "sesi sah" bila ≥ 20 jawaban benar (anti sesi 1 kata)

/* ── TIER DEFINITIONS (Tier 1: Basic, Tier 2: Intermediate, Tier 3: Master) ── */
const ACH_TIERS={
  1:{id:1,key:'basic',name:'Basic',nameJp:'ベーシック',desc:'Entry milestones and easy foundational goals',descJp:'基本的な習慣と基礎スキルの達成目標',color:'#14a8d8',badge:'TIER 1 · BASIC'},
  2:{id:2,key:'intermediate',name:'Intermediate',nameJp:'中級',desc:'Substantial milestones requiring steady grind and time',descJp:'中級レベルの習得と持続的な練習の達成目標',color:'#c060ff',badge:'TIER 2 · INTERMEDIATE'},
  3:{id:3,key:'master',name:'Master',nameJp:'マスター',desc:'Extreme endgame feats: N1, massive mastered vocab, 100% perfection',descJp:'最難関目標：N1習得・数千語マスター・完全制覇',color:'#e8a838',badge:'TIER 3 · MASTER'}
};

const ACH_TIERS_MAP={
  // Tier 1 - Basic (cenderung gampang di dapatkan)
  'r_correct1':1, 'r_lv1':1, 'r_sess1':1, 'r_mast1':1,
  'fx_n5_80':1, 'fx_play_50':1, 'fx_act_14':1, 'fx_day_3':1,
  'fx_combo_60':1, 'fx_perfect_10':1, 'fx_hc_5':1, 'fx_sort_50':1,
  'fx_long_200':1, 'fix_shop_alleffects':1,

  // Tier 2 - Intermediate (sedang, membutuhkan waktu)
  'r_correct2':2, 'r_lv2':2, 'r_sess2':2, 'r_mast2':2,
  'fx_n4_80':2, 'fx_n3_80':2, 'fx_n5_100':2, 'fx_n4_100':2,
  'fx_ft_100':2, 'fx_ft3_50':2,
  'fx_play_150':2, 'fx_play_300':2,
  'fx_act_30':2, 'fx_day_6':2, 'fx_week_15':2, 'fx_month_60':2,
  'fx_combo_120':2, 'fx_perfect_50':2, 'fx_hc_25':2, 'fx_sort_250':2,
  'fx_long_600':2,
  'fix_shop_allemblems':2, 'fix_shop_allweapons':2, 'fx_upg_8':2,

  // Tier 3 - Master (sangat susah: n1, ribuan kata dikuasai, 100% sempurna, dll)
  'r_correct3':3, 'r_lv3':3, 'r_sess3':3, 'r_mast3':3,
  'fx_n2_80':3, 'fx_n1_80':3, 'fx_all_80':3,
  'fx_n3_100':3, 'fx_n2_100':3, 'fx_n1_100':3, 'fx_all_100':3,
  'fx_ft_300':3, 'fx_ft3_200':3,
  'fx_play_500':3, 'fx_play_1000':3, 'fx_play_2000':3, 'fx_play_3000':3,
  'fx_act_100':3, 'fx_act_365':3,
  'fx_combo_250':3, 'fx_combo_500':3,
  'fx_perfect_200':3, 'fx_hc_100':3,
  'fx_correct_200k':3, 'fx_correct_500k':3, 'fx_mast_8000':3,
  'fx_lv150':3, 'fx_lv200':3,
  'fix_shop_everything':3, 'fx_crown_10':3, 'fx_crown_20':3
};

function getAchTier(a){
  let id=typeof a==='string'?a:(a&&a.id);
  return (a&&a.tier)||ACH_TIERS_MAP[id]||1;
}

// RESETABLE achievements — threshold dikali hardness prestige, harus diraih ulang setelah prestige
const ACH_BASE=[
  // ── jawaban benar (≈26 / 104 / 390 jam pada 192 benar/jam) ──
  {id:"r_correct1", icon:"💯", name:"Grinder",    baseDesc:"Answer {5000} correctly",   reward:25000,  coins:650,   type:"totalCorrect", base:5000, tier:1},
  {id:"r_correct2", icon:"🎖️", name:"Veteran",    baseDesc:"Answer {20000} correctly",  reward:100000, coins:2600,  type:"totalCorrect", base:20000, tier:2},
  {id:"r_correct3", icon:"🏆", name:"Legendary",  baseDesc:"Answer {75000} correctly",  reward:400000, coins:10000, type:"totalCorrect", base:75000, tier:3},
  // ── level pemain (XP kumulatif lv40 ≈ 0,82 jt · lv70 ≈ 2,9 jt · lv100 ≈ 6,4 jt) ──
  {id:"r_lv1",      icon:"⬡",  name:"Advanced Rank", baseDesc:"Reach level {40}",       reward:40000,  coins:1000,  type:"level",        base:40, tier:1},
  {id:"r_lv2",      icon:"⬡",  name:"Expert Rank",   baseDesc:"Reach level {70}",       reward:150000, coins:3500,  type:"level",        base:70, tier:2},
  {id:"r_lv3",      icon:"👑", name:"Master Rank",   baseDesc:"Reach level {100}",      reward:400000, coins:8000,  type:"level",        base:100, tier:3},
  // ── sesi sah (≥20 benar per sesi) ≈ 6 menit / sesi → ±20 / 60 / 150 jam ──
  {id:"r_sess1",    icon:"📋", name:"Dedicated",  baseDesc:"Complete {200} sessions (≥20 correct each)",  reward:25000,  coins:650,  type:"qualSessions", base:200, tier:1},
  {id:"r_sess2",    icon:"📋", name:"Relentless", baseDesc:"Complete {600} sessions (≥20 correct each)",  reward:80000,  coins:2000, type:"qualSessions", base:600, tier:2},
  {id:"r_sess3",    icon:"📋", name:"Unbreakable",baseDesc:"Complete {1500} sessions (≥20 correct each)", reward:200000, coins:6000, type:"qualSessions", base:1500, tier:3},
  // ── kata dikuasai di semua level (butuh ≥6 benar/kata: ≥16 / 63 / 156 jam, realistis 2×) ──
  {id:"r_mast1",    icon:"📖", name:"Scholar",    baseDesc:"Master {500} words (all levels)",   reward:30000,  coins:1000, type:"masteredWords", base:500, tier:1},
  {id:"r_mast2",    icon:"📚", name:"Sage",       baseDesc:"Master {2000} words (all levels)",  reward:120000, coins:4000, type:"masteredWords", base:2000, tier:2},
  {id:"r_mast3",    icon:"🧠", name:"Lexicon",    baseDesc:"Master {5000} words (all levels)",  reward:350000, coins:10000,type:"masteredWords", base:5000, tier:3},
];

/* ── WEAPON TIERS ── */
const WEAPON_TIERS={
  C:{name:"COMMON",    color:"#8aaa88", glow:"0 0 8px rgba(138,170,136,0.4)"},
  B:{name:"RARE",      color:"#4a9adf", glow:"0 0 12px rgba(74,154,223,0.5)"},
  A:{name:"EPIC",      color:"#c060ff", glow:"0 0 16px rgba(192,96,255,0.6)"},
  S:{name:"LEGENDARY", color:"#e30018", glow:"0 0 24px rgba(227,0,24,0.7)"},
  U:{name:"UNIQUE",    color:"#e0245e", glow:"0 0 28px rgba(224,36,94,0.85)"},
};

/* ── WEAPON ITEMS ──
   Prices recalculated from a benefit score per item (expected XP/coin value per
   answer or per session, weighted by trigger frequency) so that buying every
   purchasable item in the shop (weapons + effects + specials + emblems + themes)
   totals ≈1,000 hours of blended playtime. See economy notes near
   UPGRADES_DEF for the full methodology. */
/* ── BALANCE PASS (point F, 2026) — WEAPON TIER REPRICE ──
   C tier prices are untouched (still the accessible entry point). B/A/S
   were repriced so each tier is a clearly bigger jump than the last —
   previously the gaps were flat-ish (~3.1x C→B, ~2.1x B→A, ~2.1x A→S),
   which made "just play a bit" enough to blow through B into A. New
   average-price ratios: C→B ≈4.6x, B→A ≈2.6x, A→S ≈2.3x, so each tier
   crossing takes a visibly bigger, more deliberate grind than the one
   before it — done AFTER the coin-inflation bug fix above, so it isn't
   double-nerfing the same problem. Relative order/spacing *within* each
   tier is preserved (weakest-effect item in a tier stays cheapest). */
const WEAPON_ITEMS=[
  // C tier (+10%) — unchanged
  {id:"bonk",      tier:"C", icon:"🔨", name:"Bonk",      price:2750,  color:"#8aaa88", desc:"+1 coin per correct answer",              buff:"+1 🪙/answer"},
  {id:"keyboard",  tier:"C", icon:"⌨️",  name:"Keyboard",  price:3300,  color:"#8aaa88", desc:"+6% XP per correct answer",               buff:"+6% XP"},
  {id:"cutter",    tier:"C", icon:"✂️",  name:"Cutter",    price:2000,  color:"#8aaa88", desc:"+4% XP per correct answer",               buff:"+4% XP"},
  {id:"pistol",    tier:"C", icon:"🔫", name:"Pistol",    price:4200,  color:"#8aaa88", desc:"Every 3 combo: +5 coins",                  buff:"×3 combo → +5 🪙"},
  {id:"hammer",    tier:"C", icon:"🪚", name:"Hammer",    price:4800,  color:"#8aaa88", desc:"20% chance: +30% XP per answer",           buff:"20% → +30% XP"},
  // B tier (+18%) — repriced ~1.5x, avg ≈15,700 (was ≈10,400) — a real step up from C, not a side-grade
  {id:"punch",     tier:"B", icon:"👊", name:"Punch",     price:17800, color:"#4a9adf", desc:"+40% coin boost & +2 coins per answer",   buff:"+40% 🪙 · +2 🪙"},
  {id:"katana",    tier:"B", icon:"🗡️",  name:"Katana",    price:15600, color:"#4a9adf", desc:"30% chance: +15 coins per answer",         buff:"30% → +15 🪙"},
  {id:"ak47",      tier:"B", icon:"🔩", name:"AK-47",     price:13800, color:"#4a9adf", desc:"Every 5 combo: +25 coins",                 buff:"×5 combo → +25 🪙"},
  // A tier (+25%) — repriced ~1.87x, avg ≈41,000 (was ≈21,900)
  {id:"bomb",      tier:"A", icon:"💣", name:"Bomb",      price:43900, color:"#c060ff", desc:"22% chance/correct to collect a bomb — 4 bombs → session XP ×1.8 & Coins ×2 (scales w/ LV)",buff:"4 bombs → ×1.8 XP ×2 🪙 (↑LV)"},
  {id:"lightsaber",tier:"A", icon:"⚡", name:"Light Saber",price:46700, color:"#c060ff", desc:"65% chance/correct to charge (+8–12%) — full bar → ×2 XP & +60% Coins (scales w/ LV)",buff:"Full → ×2 XP +60% 🪙"},
  {id:"chainsaw",  tier:"A", icon:"⚙️", name:"Chainsaw",  price:40900, color:"#c060ff", desc:"+8% passive CRIT; 50% on CRIT: super-crit grants +50% XP, +30% bonus coins & +6% CRIT (max +40%)",buff:"+8% CRIT · Super-crit"},
  {id:"shotgun",   tier:"A", icon:"🎯", name:"Shotgun",   price:32300, color:"#c060ff", desc:"30% chance at session start: +30% XP bonus at end",buff:"30% → +30% end XP"},
  {id:"sword",     tier:"A", icon:"⚔️", name:"Sword",     price:38500, color:"#c060ff", desc:"25% chance at session start: +65% XP bonus at end",buff:"25% → +65% end XP"},
  // S tier (+35%) — repriced ~2.07x, avg ≈94,200 (was ≈45,500) — the true endgame grind wall
  {id:"dualsword", tier:"S", icon:"🗡️",  name:"Dual Sword",price:95800, color:"#e30018", desc:"30% chance at session start: +150% XP bonus at end",buff:"30% → +150% end XP"},
  {id:"laser",     tier:"S", icon:"🔆", name:"Laser",    price:66400, color:"#e30018", desc:"15% chance of a super-question worth ×2.5 XP & +45 coins in choice mode (scales w/ LV)",buff:"15% → ×2.5 XP +45 🪙"},
  {id:"rebellion", tier:"S", icon:"😈", name:"Rebellion", price:113200,color:"#e30018", desc:"Stylish rank system: combo chains grant stacking XP & coin bonuses",buff:"Stylish rank bonuses"},
  {id:"crystal",   tier:"S", icon:"💠", name:"Crystal",   price:122300,color:"#88eeff", desc:"Equip up to 3 weapons simultaneously via Crystal slots",buff:"×3 weapon slots"},
  // ── GACHA EXCLUSIVE WEAPONS ──
  {id:"gc_wpn_c1", gachaOnly:true, gachaTier:1, code:"GC-WPN-C1", tier:"C", icon:"🥬", name:"Bawang (Negi)",  price:3600,   color:"#8aaa88", desc:"[Hatsune Miku] Answering a mastered word grants +25% Coin Boost & +1 coin",                                                         buff:"Mastered → +25% 🪙"},
  {id:"gc_wpn_c2", gachaOnly:true, gachaTier:1, code:"GC-WPN-C2", tier:"C", icon:"🔫", name:"Handgun",        price:4200,   color:"#8aaa88", desc:"[Resident Evil 4] Each correct answer stores +1 Ammo (persists). At 100 Ammo: cash out 60 × total Coin Boost",                        buff:"100 Ammo → 60×🪙 Boost"},
  {id:"gc_wpn_b1", gachaOnly:true, gachaTier:2, code:"GC-WPN-B1", tier:"B", icon:"⚔️", name:"Excalibur",      price:16500,  color:"#4a9adf", desc:"[Fate] Gains energy every correct answer (scales w/ combo). At 100%: answer coins ×2.0 (scales up to ×3.0 at LV.3)",                  buff:"Full mana → ×2–3 🪙"},
  {id:"gc_wpn_b2", gachaOnly:true, gachaTier:2, code:"GC-WPN-B2", tier:"B", icon:"📼", name:"Cartridge",      price:16800,  color:"#4a9adf", desc:"[MiSide] Increases Coin Boost by +0.4% per hour of total playtime (base cap +40%, scales with LV)",                                   buff:"+0.4% 🪙/hr (↑cap w/ LV)"},
  {id:"gc_wpn_b3", gachaOnly:true, gachaTier:2, code:"GC-WPN-B3", tier:"B", icon:"📓", name:"Death Note",     price:17500,  color:"#4a9adf", desc:"[Death Note] 30% chance to cross out 1–2 wrong choices (darkened with NOT ANSWER mark)",                                               buff:"30% → erase 1–2 wrong"},
  {id:"gc_wpn_a1", gachaOnly:true, gachaTier:3, code:"GC-WPN-A1", tier:"A", icon:"🗡️", name:"Yamato",         price:44500,  color:"#c060ff", desc:"[Devil May Cry] Speed Stylish rank (resets if >5s without answering; faster answers climb rank faster). Cannot be paired with Rebellion",buff:"5s Speed Stylish"},
  {id:"gc_wpn_a2", gachaOnly:true, gachaTier:3, code:"GC-WPN-A2", tier:"A", icon:"🌀", name:"Portal Gun",     price:46000,  color:"#c060ff", desc:"[Rick and Morty] 30% chance on correct answer to drop interdimensional loot (Crystal Coins, Mega Seed XP, 100% CRIT, or Zonk)",        buff:"30% → Portal Loot"},
  {id:"gc_wpn_s1", gachaOnly:true, gachaTier:4, code:"GC-WPN-S1", tier:"S", icon:"🦾", name:"Capri",          price:115000, color:"#e30018", desc:"[Cyberpunk · Project Capricorn] Summons Capri AI construct across all screens (guides, hints, built-in option hack, temporary Overclock buffs & channels 2 owned weapon skills equalized to Tier S)", buff:"AI Construct · 2× Hijack · Overclock"},
  {id:"gc_wpn_u1", gachaOnly:true, gachaTier:5, tier:"U", icon:"🪞", name:"Akashic Mirror", price:165000, color:"#e0245e", desc:"Reads each word's Japanese structure (Kanji/Kana/Mastery) into 4 Elemental Seals. Completing 3 Seals unleashes Trinity Omni-Divination or Monolith 100% CRIT. Grants 1 Karma Reversal Aegis parry per session & boosts all Gacha Passive Slots +25%.", buff:"Kotodama Seals · Karma Parry · +25% Passives"},
];

/* ── EFFECT ITEMS ── */
const EFFECT_ITEMS=[
  // Normal effects (cosmetic — priced modestly, still a meaningful early-game goal)
  {id:"highlight", auto:true,  icon:"✨",  name:"Highlight",   color:"#3a9a5c", price:0,    desc:"Default green highlight on correct answers",    preview:["✓","■","✓"]},
  {id:"slash",     auto:false, icon:"⚔️",  name:"Slash",       color:"#e8a838", price:2000, desc:"Slash blade cut on correct answers",           preview:["／","＼","✕"]},
  {id:"beam",                  icon:"💫", name:"Beam",        color:"#60c8ff", price:3000, desc:"Energy beam burst on correct answers",         preview:["━","●","━"]},
  {id:"spark",                 icon:"⚡", name:"Spark",       color:"#ffe040", price:3200, desc:"Electric sparks scatter on correct answers",   preview:["✦","⚡","✦"]},
  {id:"sakura",                icon:"🌸", name:"Sakura",      color:"#ff80c0", price:3800, desc:"Sakura petals bloom on correct answers",       preview:["❀","🌸","❀"]},
  {id:"neon",                  icon:"🌈", name:"Neon",        color:"#00ffcc", price:3800, desc:"Neon glow pulse on correct answers",           preview:["◈","▶","◈"]},
  {id:"fire",                  icon:"🔥", name:"Fire",        color:"#ff6020", price:4400, desc:"Flame burst erupts on correct answers",        preview:["🔥","▲","🔥"]},
  {id:"void",                  icon:"🌑", name:"Void",        color:"#9040ff", price:5000, desc:"Dark void ripple on correct answers",         preview:["◉","·","◉"]},
  // Gacha-exclusive visual effects (Tier 3 & Tier 4)
  {id:"gc_fx_a1", gachaOnly:true, gachaTier:3, code:"GC-FX-A1", icon:"🌊", name:"Japanese Wave", color:"#1e5fa8", price:0, desc:"[GACHA TIER 3] Traditional Japanese Ukiyo-e ocean waves & seafoam splash on correct answers", preview:["🌊","〰","🌊"]},
  {id:"gc_fx_s1", gachaOnly:true, gachaTier:4, code:"GC-FX-S1", icon:"🪐", name:"Antariksa",     color:"#6b3fa0", price:0, desc:"[GACHA TIER 4] Cosmic galaxy orbit, ringed planet & shooting stars on correct answers",    preview:["✦","🪐","★"]},
  // Special effects (gameplay-impacting session mechanics)
  {id:"ascend",    special:true, icon:"🚀", name:"Ascend",    color:"#c060ff", price:13200, desc:"Fill the Ascend bar by answering correctly, then activate for +30% XP bonus",preview:["▲","🚀","▲"]},
  {id:"glitchmode",special:true, icon:"👾", name:"Glitch Mode",color:"#ff2060", price:8800,  desc:"Random glitch words inject surprise questions from other groups",            preview:["G","L","!"]},
  {id:"crit",      special:true, icon:"💥", name:"Critical",  color:"#ffcc00", price:19600, desc:"Chance-based critical hit: answer gives massive XP bonus",                  preview:["✦","💥","✦"]},
];

/* ── CLICK SFX ITEMS (1 Default + 6 Shop + 3 Gacha Exclusive = 9 varied click models) ── */
const SFX_ITEMS=[
  {id:"sfx_default", auto:true, icon:"🔊", name:"Classic Tick", color:"#4d5250", price:0,    model:"STANDARD", desc:"Default crisp industrial square tick",                                       preview:["▪","♪","▪"]},
  {id:"sfx_mech",               icon:"⌨️", name:"Mech Switch",  color:"#14a8d8", price:1500, model:"TACTILE",  desc:"Tactile mechanical blue-switch click with crisp bottom-out thock",           preview:["[","CLICK","]"]},
  {id:"sfx_wood",               icon:"🎋", name:"Bamboo Clack", color:"#5a8a5e", price:2200, model:"ACOUSTIC", desc:"Warm Japanese hollow bamboo shishi-odoshi wooden tap",                       preview:["竹","●","竹"]},
  {id:"sfx_bubble",             icon:"💧", name:"Water Pop",    color:"#2a9df4", price:2800, model:"LIQUID",   desc:"Clean bubbly upward liquid pop with smooth resonance",                       preview:["○","◉","○"]},
  {id:"sfx_retro",              icon:"🕹️", name:"8-Bit Blip",   color:"#e8a838", price:3500, model:"ARCADE",   desc:"Retro dual-note arcade menu blip (B5 → E6 chiptune)",                      preview:["▸","♪","▸"]},
  {id:"sfx_glass",              icon:"🔔", name:"Crystal Chime",color:"#88c8ff", price:4800, model:"HARMONIC", desc:"Clear harmonic crystal glass ping with subtle shimmer tail",                 preview:["✦","◇","✦"]},
  {id:"sfx_cyber",              icon:"⚡", name:"Cyber Relay",  color:"#c060ff", price:6500, model:"SCI-FI",   desc:"Industrial cyberpunk relay lock chirp with tight sub-click",                 preview:["◈","⚡","◈"]},
  // Gacha-exclusive click SFX (Tier 1, Tier 2, Tier 3)
  {id:"gc_sfx_t1", gachaOnly:true, gachaTier:1, code:"GC-SFX-T1", icon:"📠", name:"Typewriter Key", color:"#5a8a5e", price:0, model:"VINTAGE",  desc:"[GACHA TIER 1] Vintage metallic typewriter keystrike clack",            preview:["T","▪","K"]},
  {id:"gc_sfx_t2", gachaOnly:true, gachaTier:2, code:"GC-SFX-T2", icon:"⚔️", name:"Katana Tsuba",   color:"#2a62a8", price:0, model:"METALLIC", desc:"[GACHA TIER 2] Crisp steel-on-tsuba katana sheath lock ring",          preview:["／","⚔","＼"]},
  {id:"gc_sfx_t3", gachaOnly:true, gachaTier:3, code:"GC-SFX-T3", icon:"🌀", name:"Plasma Pulse",   color:"#7a3fb0", price:0, model:"HOLO",     desc:"[GACHA TIER 3] Futuristic holographic resonance pulse with sparkle",     preview:["◉","✦","◉"]},
];

/* ── DIAMOND UNLOCK PRICE ── */
const DIAMOND_UNLOCK_PRICE=43800;

/* ── CROWN SECTION ──
   Unlocks once every Diamond emblem is owned. Buying/upgrading the Crown
   Title costs coins + a spendable pool of correct answers (crownKotobaBank),
   both growing 20% per level, capped at 999,999 coins / 2000 kotoba so the
   grind doesn't spiral forever. */
const CROWN_BASE_COIN=10000;
const CROWN_BASE_KOTOBA=300;
const CROWN_GROWTH=1.2;
const CROWN_MAX_COIN=999999;
const CROWN_MAX_KOTOBA=2000;
function crownUpgradeCost(currentLevel){
  let coin=Math.round(CROWN_BASE_COIN*Math.pow(CROWN_GROWTH,currentLevel));
  let kotoba=Math.round(CROWN_BASE_KOTOBA*Math.pow(CROWN_GROWTH,currentLevel));
  return { coin: Math.min(coin,CROWN_MAX_COIN), kotoba: Math.min(kotoba,CROWN_MAX_KOTOBA) };
}
function isCrownSectionUnlocked(){
  return !!shopData.diamondUnlocked && EMBLEM_ITEMS.every(i=>(shopData.ownedEmblems||[]).includes(i.id));
}

/* ── EMBLEM ITEMS ── */
const EMBLEM_ITEMS=[
  {id:"emb_xp",    icon:"⭐", name:"XP Emblem",    tag:"XP",    color:"#e8c060", price:25000, desc:"Permanently increases XP gained per correct answer (+30%)",         buff:"+30% XP"},
  {id:"emb_coin",  icon:"🪙", name:"Coin Emblem",   tag:"COIN",  color:"#60c8e8", price:23800, desc:"Permanently increases coins gained per answer & Final Test (+50%)",  buff:"+50% 🪙"},
  {id:"emb_crit",  icon:"💥", name:"Crit Emblem",   tag:"CRIT",  color:"#ff4060", price:26200, desc:"Permanently increases critical hit chance (+10%)",                   buff:"+10% CRIT"},
  {id:"emb_adv",   icon:"🛡️",  name:"Advance Emblem",tag:"ADV",   color:"#60e88a", price:21800, desc:"Gain +1 extra life at the start of Hardcore sessions",               buff:"+1 Life"},
  {id:"emb_combo", icon:"🔥", name:"Combo Emblem",  tag:"COMBO", color:"#ff8c30", price:25000, desc:"Combo multiplier activates 2 steps earlier & +25 XP/coins every 10 combo", buff:"Combo -2 · +25🪙/10"},
];

/* ── KONTEKS ACHIEVEMENT ──
   Satu kali hitung (≈ 12 rb kata) lalu dipakai semua check()/prog(), supaya cek per-jawaban tetap murah.
   Isi: playH (jam main total), mastered (kata dikuasai semua profil), lvl[n5..n1]={pct,m,len},
        ftCleared/ft3 (jumlah grub 25 kata yang lulus / bintang 3), bestDayH, weekH, monthH. */
const ACH_LEVELS=['n5','n4','n3','n2','n1'];
function achContext(){
  let c={playH:(globalStats.totalPlayMs||0)/3600000,mastered:0,totalWords:0,lvl:{},ftCleared:0,ft3:0,bestDayH:0,weekH:0,monthH:0};
  let ftW=0,ft3W=0;
  Object.keys(profiles).forEach(n=>{
    let p=profiles[n]; if(!p||!Array.isArray(p.words)) return;
    let m=0; for(let i=0;i<p.words.length;i++){ if(isMasteredKotoba(p.words[i])) m++; }
    c.mastered+=m; c.totalWords+=p.words.length;
    if(p.builtin&&p.level) c.lvl[p.level]={pct:p.words.length>=100?m/p.words.length*100:0,m:m,len:p.words.length};
    // Final Test: hitung kata yang tercakup grub lulus (key "start-end"), bagi 25 → tahan terhadap tumpang-tindih 25/50
    let pg=p.finalTest&&p.finalTest.progress;
    if(pg){
      let cov=new Set(),cov3=new Set();
      Object.keys(pg).forEach(k=>{
        let pr=pg[k]||{}, ab=String(k).split('-'), a=+ab[0], b=+ab[1];
        if(!(b>a)||b-a>100||a<0) return;
        if(pr.cleared) for(let i=a;i<b;i++) cov.add(i);
        if((pr.bestTier||0)>=3) for(let i=a;i<b;i++) cov3.add(i);
      });
      ftW+=cov.size; ft3W+=cov3.size;
    }
  });
  c.ftCleared=Math.floor(ftW/25); c.ft3=Math.floor(ft3W/25);
  // waktu main harian dari dailyLog (disimpan 60 hari terakhir)
  let log=Array.isArray(globalStats.dailyLog)?globalStats.dailyLog:[];
  let wk=new Set(),mo=new Set();
  for(let i=0;i<30;i++){ let k=localDateKey(new Date(Date.now()-i*86400000)); mo.add(k); if(i<7) wk.add(k); }
  log.forEach(e=>{
    let h=(e.playMs||0)/3600000;
    if(h>c.bestDayH) c.bestDayH=h;
    if(wk.has(e.d)) c.weekH+=h;
    if(mo.has(e.d)) c.monthH+=h;
  });
  return c;
}
let _achCtx=null,_achCtxAt=0;
function getAchContext(fresh,ttl){
  let now=Date.now();
  if(fresh||!_achCtx||now-_achCtxAt>(ttl||2000)){ _achCtx=achContext(); _achCtxAt=now; }
  return _achCtx;
}
function achGateOk(a,c){ return c.playH>=(a.minHours||ACH_MIN_HOURS); }

/* ── pembuat achievement FIXED (ringkas, supaya angka mudah disetel di satu tempat) ── */
function _fxStat(id,icon,name,desc,stat,req,reward,coins,minHours,unit){
  return {id,icon,name,desc,reward,coins,minHours,unit:unit||'',
    prog:(g)=>[g[stat]||0,req], check:(g)=>(g[stat]||0)>=req};
}
function _fxCtx(id,icon,name,desc,key,req,reward,coins,unit,minHours){
  return {id,icon,name,desc,reward,coins,minHours,unit:unit||'',
    prog:(g,c)=>[Math.floor((c[key]||0)*10)/10,req], check:(g,c)=>(c[key]||0)>=req};
}
function _fxLvl(level,pct,name,icon,reward,coins){
  let N=level.toUpperCase();
  return {id:'fx_'+level+'_'+pct,icon,name,reward,coins,unit:'%',
    desc:pct>=100?`Master EVERY word in ${N} (100%)`:`Master ${pct}% of all words in ${N} (score ≥37)`,
    prog:(g,c)=>[Math.floor(((c.lvl[level]||{}).pct||0)*10)/10,pct],
    check:(g,c)=>{let l=c.lvl[level]; return !!l&&(pct>=100?l.m>=l.len:l.pct>=pct);}};
}
function _fxAllLvl(id,pct,name,icon,reward,coins){
  return {id,icon,name,reward,coins,unit:'%',
    desc:pct>=100?'Master EVERY word in N5, N4, N3, N2 and N1':`Master ${pct}% of the words in every level (N5–N1)`,
    prog:(g,c)=>[Math.floor(Math.min(...ACH_LEVELS.map(l=>(c.lvl[l]||{}).pct||0))*10)/10,pct],
    check:(g,c)=>ACH_LEVELS.every(l=>{let x=c.lvl[l]; return !!x&&(pct>=100?x.m>=x.len:x.pct>=pct);})};
}
function _fxShopUpg(){ return (getUpgradeLevel('xp')>=8&&getUpgradeLevel('coin')>=8); }
function _shopAllEffects(){ return EFFECT_ITEMS.filter(i=>!i.auto&&!i.gachaOnly).every(i=>(shopData.ownedEffects||[]).includes(i.id)||(shopData.ownedSpecialEffects||[]).includes(i.id)); }
function _shopAllEmblems(){ return !!shopData.diamondUnlocked&&EMBLEM_ITEMS.every(i=>(shopData.ownedEmblems||[]).includes(i.id)); }
function _shopAllWeapons(){ return WEAPON_ITEMS.filter(i=>!i.gachaOnly).every(i=>(shopData.ownedWeapons||[]).includes(i.id)); }

// FIXED achievements — tidak ikut reset prestige, diraih sekali seumur hidup, tidak menghalangi prestige
const FIXED_ACHIEVEMENTS=[
  // ══ PENGUASAAN LEVEL JLPT (kata dianggap dikuasai bila coreScore ≥ 37) ══
  // Isi bawaan (setelah buang duplikat): N5 823 · N4 1.241 · N3 1.506 · N2 2.489 · N1 2.962 kata (total 9.021).
  // 80% = 658 / 993 / 1.205 / 1.991 / 2.370 kata × ≥6 jawaban benar per kata → minimal ±21 / 31 / 38 / 62 / 74 jam (realistis 2×)
  _fxLvl('n5',80,'N5 Conqueror','🌱', 40000, 1000),
  _fxLvl('n4',80,'N4 Conqueror','🌿', 80000, 1800),
  _fxLvl('n3',80,'N3 Conqueror','🌳', 140000,3000),
  _fxLvl('n2',80,'N2 Conqueror','🏔️',250000,5000),
  _fxLvl('n1',80,'N1 Conqueror','🗻', 400000,7000),
  _fxAllLvl('fx_all_80',80,'Nihongo Sensei','🎓',1200000,30000),
  // 100%: tiap kata di level itu dikuasai tanpa sisa
  _fxLvl('n5',100,'N5 Perfect','⭐', 150000, 3000),
  _fxLvl('n4',100,'N4 Perfect','⭐', 300000, 6000),
  _fxLvl('n3',100,'N3 Perfect','🌟', 550000, 10000),
  _fxLvl('n2',100,'N2 Perfect','🌟', 900000, 16000),
  _fxLvl('n1',100,'N1 Perfect','💫',1400000, 24000),
  _fxAllLvl('fx_all_100',100,'Kotoba Perfectionist','🈴',4000000,100000),

  // ══ FINAL TEST (grub 25 kata; lulus ≥60%, bintang 3 = 100%) ══
  _fxCtx('fx_ft_100','📝','Examiner','Clear Final Tests on 100 grubs (25 words each)','ftCleared',100,60000,3000,''),
  _fxCtx('fx_ft_300','🎖️','Gauntlet Runner','Clear Final Tests on 300 grubs','ftCleared',300,200000,9000,'',25),
  _fxCtx('fx_ft3_50','⭐','Flawless Exam','Score 100% (★★★) on 50 grubs','ft3',50,100000,5000,'',25),
  _fxCtx('fx_ft3_200','💎','Perfect Record','Score 100% (★★★) on 200 grubs','ft3',200,500000,20000,'',100),

  // ══ WAKTU MAIN TOTAL (benar-benar jam yang dimainkan) ══
  _fxCtx('fx_play_50','⏳','Apprentice','Play 50 hours in total','playH',50,50000,1500,'h'),
  _fxCtx('fx_play_150','⌛','Journeyman','Play 150 hours in total','playH',150,150000,4500,'h'),
  _fxCtx('fx_play_300','🕰️','Artisan','Play 300 hours in total','playH',300,350000,9000,'h'),
  _fxCtx('fx_play_500','🕯️','Adept','Play 500 hours in total','playH',500,600000,15000,'h'),
  _fxCtx('fx_play_1000','🏯','Thousand-Hour Master','Play 1,000 hours in total','playH',1000,1500000,30000,'h'),
  _fxCtx('fx_play_2000','⛩️','Living Dictionary','Play 2,000 hours in total','playH',2000,3500000,60000,'h'),
  _fxCtx('fx_play_3000','🗾','Nihongo Immortal','Play 3,000 hours in total','playH',3000,6000000,90000,'h'),

  // ══ KONSISTENSI (hari aktif = ≥150 jawaban benar dalam sehari, berturut-turut) ══
  _fxStat('fx_act_14','📅','Fortnight Focus',`Play ${ACH_ACTIVE_DAY_MIN}+ correct answers a day, 14 days in a row`,'bestActiveStreak',14,30000,1500,0,'d'),
  _fxStat('fx_act_30','🔥','Monthly Legend',`${ACH_ACTIVE_DAY_MIN}+ correct a day, 30 days in a row`,'bestActiveStreak',30,80000,3000,0,'d'),
  _fxStat('fx_act_100','🌋','Hundred-Day Habit',`${ACH_ACTIVE_DAY_MIN}+ correct a day, 100 days in a row`,'bestActiveStreak',100,300000,10000,0,'d'),
  _fxStat('fx_act_365','☀️','A Year of Kotoba',`${ACH_ACTIVE_DAY_MIN}+ correct a day, 365 days in a row`,'bestActiveStreak',365,1500000,40000,0,'d'),
  _fxCtx('fx_day_3','⏱️','Iron Day','Play 3 hours in a single day','bestDayH',3,40000,1500,'h',10),
  _fxCtx('fx_day_6','🏃','Marathon Day','Play 6 hours in a single day','bestDayH',6,150000,5000,'h',25),
  _fxCtx('fx_week_15','🗓️','Grind Week','Play 15 hours within 7 days','weekH',15,80000,3000,'h',10),
  _fxCtx('fx_month_60','🏋️','Grind Month','Play 60 hours within 30 days','monthH',60,250000,8000,'h',60),

  // ══ SKILL: COMBO / SESI SEMPURNA / HARDCORE (butuh kosakata yang benar-benar hafal) ══
  _fxStat('fx_combo_60','💥','Unstoppable','Reach a 60 combo in one session','bestCombo',60,20000,800,10,'x'),
  _fxStat('fx_combo_120','⚡','Chain Reaction','Reach a 120 combo in one session','bestCombo',120,60000,2400,20,'x'),
  _fxStat('fx_combo_250','🌪️','Untouchable','Reach a 250 combo in one session','bestCombo',250,200000,8000,50,'x'),
  _fxStat('fx_combo_500','☄️','Absolute Zero','Reach a 500 combo in one session','bestCombo',500,800000,25000,100,'x'),
  _fxStat('fx_perfect_10','✨','Flawless','Finish 10 sessions of 30+ words with 0 mistakes','perfectSessions',10,30000,1200,10),
  _fxStat('fx_perfect_50','💠','Spotless','Finish 50 sessions of 30+ words with 0 mistakes','perfectSessions',50,150000,6000,30),
  _fxStat('fx_perfect_200','🔮','Immaculate','Finish 200 sessions of 30+ words with 0 mistakes','perfectSessions',200,600000,20000,100),
  _fxStat('fx_hc_5','⏱️','Speedster','Win 5 Hardcore sessions of 30+ words (answer every one right)','hardcoreWins',5,40000,1500,10),
  _fxStat('fx_hc_25','🗡️','Iron Will','Win 25 Hardcore sessions of 30+ words','hardcoreWins',25,150000,5000,40),
  _fxStat('fx_hc_100','☠️','Deathless','Win 100 Hardcore sessions of 30+ words','hardcoreWins',100,600000,18000,120),
  _fxStat('fx_sort_50','🔤','Sort Master','Complete 50 Word Sort sessions (20+ correct each)','sortWins',50,40000,1500,10),
  _fxStat('fx_sort_250','🧩','Sort Grandmaster','Complete 250 Word Sort sessions (20+ correct each)','sortWins',250,200000,7000,50),
  _fxStat('fx_long_200','📜','Long Haul','Answer 200 correctly in a single session','bestSessionCorrect',200,50000,2000,15),
  _fxStat('fx_long_600','🛤️','Endless Road','Answer 600 correctly in a single session','bestSessionCorrect',600,250000,8000,60),

  // ══ TOTAL JAWABAN, LEVEL & KOSAKATA (ekstrem) ══
  {id:'fx_correct_200k',icon:'🔢',name:'Two Hundred Thousand',desc:'Answer 200,000 correctly',reward:1200000,coins:40000,
    prog:(g)=>[g.totalCorrect||0,200000],check:(g)=>(g.totalCorrect||0)>=200000},
  {id:'fx_correct_500k',icon:'♾️',name:'Half a Million',desc:'Answer 500,000 correctly',reward:3500000,coins:100000,
    prog:(g)=>[g.totalCorrect||0,500000],check:(g)=>(g.totalCorrect||0)>=500000},
  {id:'fx_mast_8000',icon:'🧬',name:'Walking Lexicon',desc:'Master 8,000 words (all levels)',reward:1000000,coins:30000,
    prog:(g,c)=>[c.mastered,8000],check:(g,c)=>c.mastered>=8000},
  {id:'fx_lv150',icon:'🌠',name:'Grandmaster Rank',desc:'Reach level 150',reward:1500000,coins:25000,
    prog:(g)=>[g.level||0,150],check:(g)=>(g.level||0)>=150},
  {id:'fx_lv200',icon:'🌌',name:'Transcendent',desc:'Reach level 200',reward:4000000,coins:60000,
    prog:(g)=>[g.level||0,200],check:(g)=>(g.level||0)>=200},

  // ══ KOLEKSI SHOP (kondisi lama dipertahankan, hadiah dinaikkan) ══
  {id:"fix_shop_alleffects",  icon:"✨", name:"Effect Collector",   desc:"Buy all effects (including special) in the shop",reward:150000, coins:3000,  check:()=>_shopAllEffects()},
  {id:"fix_shop_allemblems",  icon:"💎", name:"Diamond Elite",      desc:"Buy all Diamond emblems in the shop",           reward:400000, coins:8000,  check:()=>_shopAllEmblems()},
  {id:"fix_shop_allweapons",  icon:"⚔️", name:"Full Arsenal",       desc:"Buy all weapons in the shop",                   reward:500000, coins:10000, check:()=>_shopAllWeapons()},
  {id:"fix_shop_everything",  icon:"👑", name:"Grand Completionist", desc:"Own everything in the shop — all effects, emblems & weapons", reward:3000000, coins:60000, minHours:250, check:()=>_shopAllEffects()&&_shopAllEmblems()&&_shopAllWeapons()},
  {id:'fx_upg_8',icon:'🔧',name:'Upgrade Adept',desc:'Raise both the XP and Coin upgrades to level 8',reward:400000,coins:10000,minHours:100,unit:'',
    prog:()=>[Math.min(getUpgradeLevel('xp'),getUpgradeLevel('coin')),8],check:()=>_fxShopUpg()},
  {id:'fx_crown_10',icon:'👑',name:'Crown Bearer',desc:'Raise the Crown Title to level 10',reward:800000,coins:20000,minHours:200,
    prog:()=>[shopData.crownLevel||0,10],check:()=>(shopData.crownLevel||0)>=10},
  {id:'fx_crown_20',icon:'🔱',name:'Crown Sovereign',desc:'Raise the Crown Title to level 20',reward:3000000,coins:60000,minHours:500,
    prog:()=>[shopData.crownLevel||0,20],check:()=>(shopData.crownLevel||0)>=20},
];
FIXED_ACHIEVEMENTS.forEach(a=>{ if(!a.tier) a.tier=getAchTier(a); });

// Build RESETABLE achievements dynamically — thresholds scale with prestige hardness
function buildAchievements(){
  let hm=getHardnessMult();
  let lang=T[appLang]||T.en;
  return ACH_BASE.map(a=>{
    let threshold=Math.ceil(a.base*hm);
    // jumlah kata terbatas: jangan sampai threshold > ±90% seluruh kosakata (tidak mungkin tercapai)
    if(a.type==='masteredWords'){
      let tw=getAchContext().totalWords||0;
      threshold=Math.min(threshold,Math.max(a.base,Math.floor(tw*0.9)));
    }
    let rawDesc=(lang.achDescs&&lang.achDescs[a.id])||a.baseDesc;
    let desc=rawDesc.replace(/\{(\d+)\}/,()=>threshold);
    let name=(lang.achNames&&lang.achNames[a.id])||a.name;
    let cur=(g,c)=>a.type==='masteredWords'?c.mastered:(g[a.type]||0);
    return {...a, name, threshold, desc, tier: a.tier || getAchTier(a),
      prog:(g,c)=>[cur(g,c),threshold],
      check:(g,c)=>cur(g,c)>=threshold
    };
  });
}
let _achBuiltKey=null,_achBuilt=null;
function getAchievements(){
  let k=getHardnessMult()+'|'+appLang;
  if(k!==_achBuiltKey||!_achBuilt){ _achBuilt=buildAchievements(); _achBuiltKey=k; }
  return _achBuilt;
}

function allNonResetUnlocked(){
  let achs=getAchievements();
  return achs.every(a=>achievements[a.id]);
}
// jumlah achievement terbuka yang masih ada di daftar (id lama dari save/backup lama tidak dihitung)
function achUnlockedCount(){
  return getAchievements().filter(a=>achievements[a.id]).length+FIXED_ACHIEVEMENTS.filter(a=>achievements[a.id]).length;
}

/* ── HARI AKTIF (streak konsisten) ──
   Satu hari dihitung aktif bila jawaban benar hari itu ≥ ACH_ACTIVE_DAY_MIN. Berbeda dengan streak login
   (grindDays) yang cukup membuka app — yang ini menuntut main sungguhan tiap hari. */
function _noteActiveDay(){
  if((dailyProgress.correct||0)<ACH_ACTIVE_DAY_MIN) return;
  let today=new Date().toDateString();
  if(globalStats.lastActiveDay===today) return;
  let y=new Date(Date.now()-86400000).toDateString();
  globalStats.activeStreak=(globalStats.lastActiveDay===y)?(globalStats.activeStreak||0)+1:1;
  globalStats.lastActiveDay=today;
  if(globalStats.activeStreak>(globalStats.bestActiveStreak||0)) globalStats.bestActiveStreak=globalStats.activeStreak;
}

function checkAchievements(extra={},opts){  // opts.live=true: dipanggil tiap jawaban di game → konteks (loop semua kata) memakai cache 20 dtk
  // rekor sesi disimpan permanen supaya progres bar & achievement "sekali capai" tetap tercatat
  if((extra._combo||0)>(globalStats.bestCombo||0)) globalStats.bestCombo=extra._combo;
  if((extra._sessCorrect||0)>(globalStats.bestSessionCorrect||0)) globalStats.bestSessionCorrect=extra._sessCorrect;
  let g={...globalStats,...extra};
  let c=(opts&&opts.live)?getAchContext(false,20000):getAchContext(Object.keys(extra).length>0);
  let unlocked=[];
  function tryUnlock(a){
    if(achievements[a.id]||!achGateOk(a,c)) return;
    if(!a.check(g,c)) return;
    achievements[a.id]={unlockedAt:Date.now()};
    globalStats.xp+=a.reward;
    if(a.coins) shopData.coins=(shopData.coins||0)+a.coins;
    globalStats.level=calcLevel(globalStats.xp);
    g.level=globalStats.level; g.xp=globalStats.xp;
    unlocked.push(a);
  }
  getAchievements().forEach(tryUnlock);
  FIXED_ACHIEVEMENTS.forEach(tryUnlock);
  if(unlocked.length)saveAll();
  return unlocked;
}
function showAchievementToast(a){
  let toast=document.createElement("div");
  toast.className="ach-toast";
  let coins=a.coins?` &nbsp;·&nbsp; +${fmtNum(a.coins)} 🪙`:'';
  toast.innerHTML=`<div class="ach-toast-title">${t('achUnlocked')}</div><div class="ach-toast-name">${a.icon} ${a.name}</div><div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--accent);margin-top:4px;">+${fmtNum(a.reward)} ${t('xpBonus')}${coins}</div>`;
  document.body.appendChild(toast);
  setTimeout(()=>{toast.style.transition="opacity 0.3s";toast.style.opacity="0";setTimeout(()=>toast.remove(),300);},3200);
}

/* ── DAILY MISSIONS ── */
const MISSION_POOL=[
  {id:"m_c20",  title:"Answer 20 correctly today",  reward:100,target:20, type:"correct"},
  {id:"m_c50",  title:"Answer 50 correctly today",  reward:250,target:50, type:"correct"},
  {id:"m_s2",   title:"Complete 2 sessions today",  reward:80, target:2,  type:"sessions"},
  {id:"m_cb8",  title:"Reach an 8-combo streak",    reward:120,target:8,  type:"combo"},
  {id:"m_ne10", title:"10 correct with no mistakes",reward:150,target:10, type:"noerror"},
  {id:"m_c100", title:"Answer 100 correctly today", reward:400,target:100,type:"correct"},
  {id:"m_s3",   title:"Complete 3 sessions today",  reward:180,target:3,  type:"sessions"},
  {id:"m_cb15", title:"Reach a 15-combo streak",    reward:300,target:15, type:"combo"},
];

function ensureDailyMissions(){
  let today=new Date().toDateString();
  if(dailyMissions.date!==today){
    dailyMissions={date:today,missions:shuffle([...MISSION_POOL]).slice(0,3),done:[],progress:{}};
    dailyProgress={correct:0,sessions:0,combo:0,noerror:0};
    saveAll();
  } else {
    dailyProgress=dailyMissions.progress||{correct:0,sessions:0,combo:0,noerror:0};
  }
}

function ensureDailyReviewMission(){
  let today=new Date().toDateString();
  if(dailyReviewMission.date!==today){
    // New day → drop yesterday's kotoba selection entirely so today's mission gets a fresh reshuffle.
    dailyReviewMission={date:today,done:false,size:0,words:[]};
    saveAll();
  }
}

// ── Mission reward scaling: grows with player level so late-game missions still feel
//    worth doing, but capped so it never spirals into an absurd payout. +1.5% per level,
//    capped at level 60 (+90% max) — noticeably progressive without going overboard.
function getMissionRewardMult(){
  let lvl=globalStats.level||0;
  return 1+Math.min(lvl,60)*0.015;
}

function updateDailyProgress(type,val){
  dailyProgress[type]=(dailyProgress[type]||0)+val;
  dailyMissions.progress=dailyProgress;
  if(type==='correct') _noteActiveDay();
  dailyMissions.missions.forEach(m=>{
    if(!dailyMissions.done.includes(m.id)&&(dailyProgress[m.type]||0)>=m.target){
      dailyMissions.done.push(m.id);
      let mult=getMissionRewardMult();
      let xpReward=Math.round(m.reward*mult);
      // Missions now also pay out coins — 20% of the (level-scaled) XP reward.
      let coinReward=Math.round(xpReward*0.2);
      globalStats.xp+=xpReward;
      globalStats.level=calcLevel(globalStats.xp);
      shopData.coins=(shopData.coins||0)+coinReward;
      showMissionToast(m,xpReward,coinReward);
    }
  });
  saveAll();
}

function showMissionToast(m,xpReward,coinReward){
  let lang=T[appLang]||T.en;
  let title=(lang.missionTitles&&lang.missionTitles[m.id])||m.title;
  let xp=(typeof xpReward==='number')?xpReward:m.reward;
  let coins=(typeof coinReward==='number')?coinReward:Math.round(xp*0.2);
  let toastEl=document.createElement("div");
  toastEl.className="ach-toast";
  toastEl.style.borderLeftColor="var(--blue)";
  toastEl.innerHTML=`<div class="ach-toast-title" style="color:var(--blue);">◈ ${appLang==='jp'?'セッション完了':'SESSION COMPLETE'}</div><div class="ach-toast-name">${title}</div><div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--accent);margin-top:4px;">+${xp} XP &nbsp;·&nbsp; +${coins} 🪙</div>`;
  document.body.appendChild(toastEl);
  setTimeout(()=>{toastEl.style.transition="opacity 0.3s";toastEl.style.opacity="0";setTimeout(()=>toastEl.remove(),300);},3500);
}

/* ── STREAK ── */
function updateDailyStreak(){
  let today=new Date().toDateString();
  let yesterday=new Date(Date.now()-86400000).toDateString();
  if(globalStats.lastDay===today)return;
  globalStats.grindDays=(globalStats.lastDay===yesterday)?(globalStats.grindDays||0)+1:1;
  globalStats.lastDay=today;
  saveAll();
}

/* ── LEVEL UP OVERLAY ── */
function showLevelUp(newLevel,cb){
  let rank=getRankTitle(newLevel), isJP=(typeof appLang!=="undefined"&&appLang==='jp');
  let ov=document.createElement("div");
  ov.className="levelup-overlay mm-root lu-ov"+(isJP?" mm-jp":"");
  let segs=""; for(let i=0;i<10;i++) segs+=`<i class="${i<(newLevel%10===0?10:newLevel%10)?'on':''}" style="--i:${i}"></i>`;
  ov.innerHTML=`<div class="lu-box" style="--tc:${rank.color};">
      <span class="lu-idx">AA–${String(newLevel).padStart(2,'0')} / LEVEL UP</span><span class="lu-bar"></span>
      <span class="lu-wm" aria-hidden="true">LV</span>
      <div class="lu-label">${isJP?'レベルアップ':'LEVEL UP'}</div>
      <div class="lu-num"><i>${Math.max(0,newLevel-1)}</i><b>${newLevel}</b></div>
      <div class="lu-rank"><span class="lu-chip">${rank.title}</span></div>
      <div class="lu-segs">${segs}</div>
      <div class="lu-tap">${isJP?'タップで続ける':'TAP TO CONTINUE'}</div>
    </div>`;
  document.body.appendChild(ov);
  // tebasan cyan melintasi kotak (engine efek senjata) — selaras dengan efek jawaban
  setTimeout(()=>{
    try{
      let b=ov.querySelector('.lu-box').getBoundingClientRect(), C=(typeof WFX_COL!=="undefined")?WFX_COL.cyan:null;
      if(C&&typeof WpnFX!=="undefined"){
        WpnFX.slash({from:{x:b.left-30,y:b.bottom-10},to:{x:b.right+30,y:b.top+10},ctrl:{x:(b.left+b.right)/2,y:(b.top+b.bottom)/2-30},col:C,width:16,head:150,tail:300});
        WpnFX.sparks({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,n:14,col:C,delay:80,speed:[90,220],size:[3,6],dur:560,kind:"shard"});
      }
    }catch(e){}
    ov.querySelector('.lu-num').classList.add('go');
  },260);
  let done=false;
  function proceed(){if(done)return;done=true;ov.classList.add('out');setTimeout(()=>{try{if(ov.parentNode)ov.remove();}catch(e){}if(cb)cb();},180);}
  // Only allow tap-to-dismiss after a brief moment (prevents instant accidental dismiss)
  setTimeout(()=>{ ov.addEventListener("click",proceed); }, 600);
  setTimeout(proceed,4000);
}

/* ── XP BAR WIDGET ── */
function renderXpBar(){
  let lvl=globalStats.level,rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp),need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  let crownBadge=(shopData.crownLevel>0)
    ? `<span title="Crown Title LV.${shopData.crownLevel}" style="font-family:'Share Tech Mono',monospace;font-size:9px;font-weight:700;color:#ffd700;margin-left:8px;letter-spacing:1px;background:rgba(255,215,0,0.1);border:1px solid rgba(255,215,0,0.4);padding:1px 7px;box-shadow:0 0 8px rgba(255,215,0,0.2);">👑 LV.${shopData.crownLevel}</span>`
    : '';
  return `<div class="xp-bar-wrap"><div class="xp-bar-header"><div><span class="xp-rank" style="color:${rank.color};">LV ${lvl}</span>${crownBadge}<span style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--text-dim);margin-left:8px;letter-spacing:1px;">${rank.title}</span></div><div class="xp-nums">${fmtNum(cur)} / ${fmtNum(need)} XP</div></div><div class="xp-bar-bg"><div class="xp-bar-fill" style="width:${pct}%;"></div><div class="xp-bar-shine"></div></div></div>`;
}
