/* ══════════════════════════════════════════════════════════════════════════════
   GACHA & PASSIVE SKILL SYSTEM (js/shop/gacha.js)
   ──────────────────────────────────────────────────────────────────────────────
   • 5 Tiers: Common (T1), Rare (T2), Epic (T3), Legendary (T4), UNIQUE (T5 · 1% ALL GATES)
   • 100 Original/Curated Characters (80 RPG fantasy + 20 UNIQUE), zero visible codes
   • 3 Passive Skill Slots (Slot 1 free, Slot 2 = 15,000, Slot 3 = 45,000 coins)
   • Dimensional Summon Gate + 5-tier weighted Character Summon Animation (no card flips)
   ══════════════════════════════════════════════════════════════════════════════ */

const GACHA_TIER_META={
  1:{id:1, tag:'COMMON',    short:'T1', en:'COMMON',    jp:'コモン',     indo:'BIASA',   col:'#4f8a52', glow:'#74d478', bg:'rgba(79,138,82,.12)',  wpnTier:'C'},
  2:{id:2, tag:'RARE',      short:'T2', en:'RARE',      jp:'レア',       indo:'LANGKA',  col:'#2a62a8', glow:'#5ec8ff', bg:'rgba(42,98,168,.12)',  wpnTier:'B'},
  3:{id:3, tag:'EPIC',      short:'T3', en:'EPIC',      jp:'エピック',   indo:'EPIK',    col:'#7a3fb0', glow:'#c98cff', bg:'rgba(122,63,176,.14)', wpnTier:'A'},
  4:{id:4, tag:'LEGENDARY', short:'T4', en:'LEGENDARY', jp:'レジェンド', indo:'LEGENDA', col:'#c93030', glow:'#ffbf3c', bg:'rgba(201,48,48,.14)',  wpnTier:'S'},
  5:{id:5, tag:'UNIQUE',    short:'U',  en:'UNIQUE',    jp:'ユニーク',   indo:'UNIQUE',  col:'#e0245e', glow:'#ff7aa2', bg:'rgba(224,36,94,.16)',  wpnTier:'U'}
};

const GACHA_PACKS=[
  {
    id:'pack_1', tierLabel:'EARLY GAME',
    en:'FRONTIER GATE', jp:'開拓の門', indo:'GERBANG PERINTIS',
    subEn:'Recruit Guild rookies · 1% base UNIQUE',
    subJp:'開拓ギルドの新人を召喚 · 基礎1% ユニーク',
    subId:'Rekrut petualang pemula · dasar 1% UNIQUE',
    price:1250, pts1:5, pts5:30, accent:'#4f8a52', accent2:'#82d987',
    silhouetteImg:'assets/shop/gacha/c01.webp',
    rates:{1:84, 2:13, 3:2, 4:0, 5:1}
  },
  {
    id:'pack_2', tierLabel:'MID GAME',
    en:'ADVENTURER GATE', jp:'冒険者の門', indo:'GERBANG PETUALANG',
    subEn:'Skilled vanguard · 1% Legendary & UNIQUE',
    subJp:'熟練の冒険者 · レジェンド1% · ユニーク1%',
    subId:'Petualang terlatih · 1% Legenda & UNIQUE',
    price:5000, pts1:22, pts5:120, accent:'#2a62a8', accent2:'#5ec8ff',
    silhouetteImg:'assets/shop/gacha/c11.webp',
    rates:{1:59, 2:30, 3:9, 4:1, 5:1}
  },
  {
    id:'pack_3', tierLabel:'MID–LATE',
    en:'ARCANE SANCTUARY', jp:'秘術の聖域', indo:'SANCTUARY ARKANA',
    subEn:'Arcane masters & relic FX · 1% base UNIQUE',
    subJp:'秘術の達人＆限定エフェクト · 基礎1% ユニーク',
    subId:'Ahli arkana & efek relik · dasar 1% UNIQUE',
    price:15000, pts1:70, pts5:365, accent:'#7a3fb0', accent2:'#d19cff',
    silhouetteImg:'assets/shop/gacha/c35.webp',
    rates:{1:29, 2:45, 3:18, 4:7, 5:1}
  },
  {
    id:'pack_4', tierLabel:'END GAME',
    en:'SOVEREIGN ALTAR', jp:'覇王の祭壇', indo:'ALTAR PENGUASA',
    subEn:'Best Legendary odds · 1% base UNIQUE & Mirror',
    subJp:'最高確率の覇王召喚 · 基礎1% ユニーク＆八咫鏡',
    subId:'Rate Legenda terbaik · dasar 1% UNIQUE & Mirror',
    price:42500, pts1:200, pts5:1100, accent:'#c93030', accent2:'#ffcf52',
    silhouetteImg:'assets/shop/gacha/c51.webp',
    rates:{1:14, 2:35, 3:38, 4:12, 5:1}
  }
];

const GACHA_TIER_DUP_CASHBACK={1:375, 2:1500, 3:4500, 4:12750, 5:25000};
const GACHA_T4_PITY_MAX=5;
const GACHA_UNIQUE_PT_STEP=1000;
const GACHA_UNIQUE_PT_RATE_BOOST=2;
const GACHA_PASSIVE_SLOT_COSTS=[0, 15000, 45000];
const GACHA_XP_PER_BADGE=0;
const GACHA_BADGES_PER_TIER=20;

/* Helper: (row 1..8, col 1..10) -> assets/shop/gacha/cXX.webp */
function _gcCellImg(r,c){
  return 'assets/shop/gacha/c'+String((r-1)*10+c).padStart(2,'0')+'.webp';
}

/* Helper: build clean passive skill metadata */
function _pk(name,type,p,descEn,descId,descJp){
  return Object.assign({name,type,descEn,descId:descId||descEn,descJp:descJp||descEn},p||{});
}

/* ── 80 FANTASY RPG CHARACTERS (Image 2, curated into Tiers 1–4, 20 per tier) ── */
const GACHA_CHARACTERS=[
  // ═══ TIER 1 · COMMON (20) ═══
  {id:'gc_t1_01', tier:1, name:'Toma',     job:'Squire',           region:'Ironvale Bastion',    img:_gcCellImg(6,9),
    passive:_pk('Steady Guard','xp_pct',{xpPct:5},'+5% XP on every correct answer.','+5% XP tiap jawaban benar.','正解ごとにXP +5%。')},
  {id:'gc_t1_02', tier:1, name:'Garrick',  job:'Watchman',         region:'Ironvale Bastion',    img:_gcCellImg(5,2),
    passive:_pk('Night Patrol','coin_pct',{coinPct:5},'+5% Coin Boost on every correct answer.','+5% Koin tiap jawaban benar.','正解ごとにコイン +5%。')},
  {id:'gc_t1_03', tier:1, name:'Pip',      job:'Cutpurse',         region:'Gloamwater Port',     img:_gcCellImg(1,8),
    passive:_pk('Loose Change','flat_coin',{coins:0.7},'+0.7 flat Coin per correct answer (accumulated).','+0.7 Koin tetap tiap jawaban benar (diakumulasi).','正解ごとに固定コイン +0.7。')},
  {id:'gc_t1_04', tier:1, name:'Bramli',   job:'Deep Miner',       region:'Khazad Delve',        img:_gcCellImg(5,5),
    passive:_pk('Copper Vein','coin_pct',{coinPct:6},'+6% Coin Boost on every correct answer.','+6% Koin tiap jawaban benar.','正解ごとにコイン +6%。')},
  {id:'gc_t1_05', tier:1, name:'Gusto',    job:'Field Chef',       region:'Ironvale Bastion',    img:_gcCellImg(6,7),
    passive:_pk('Warm Ration','warmup_combo',{combo:2},'Start every session at +2 Combo.','Mulai tiap sesi langsung +2 Combo.','セッション開始時コンボ +2。')},
  {id:'gc_t1_06', tier:1, name:'Torvald',  job:'Blacksmith',       region:'Khazad Delve',        img:_gcCellImg(6,2),
    passive:_pk('Iron Edge','crit_rate',{critPct:2},'+2% CRIT chance (works without CRIT module).','+2% peluang CRIT (aktif walau tanpa modul CRIT).','CRIT率 +2%。')},
  {id:'gc_t1_07', tier:1, name:'Snig',     job:'Goblin Scavenger', region:'Sylvanreach',         img:_gcCellImg(4,8),
    passive:_pk('Scrap Hoard','combo_bounty',{every:10,coins:8,xp:10},'Every 10 Combo: +8 Coins & +10 XP.','Tiap kelipatan 10 Combo: +8 Koin & +10 XP.','10コンボごとにコイン+8＆XP+10。')},
  {id:'gc_t1_08', tier:1, name:'Milo',     job:'Wayfarer',         region:'Sylvanreach',         img:_gcCellImg(2,10),
    passive:_pk('Trail Map','pioneer_bonus',{xpPct:10,coreGain:0},'+10% XP on unmastered words.','+10% XP pada kata yang belum dikuasai.','未習得単語のXP +10%。')},
  {id:'gc_t1_09', tier:1, name:'Cedric',   job:'Archive Scribe',   region:'Highspire Academy',   img:_gcCellImg(5,7),
    passive:_pk('Neat Notes','mastered_bonus',{xpPct:12,coins:1},'+12% XP & +1 Coin on mastered words.','+12% XP & +1 Koin pada kata mastered.','習得済み単語でXP+12%＆コイン+1。')},
  {id:'gc_t1_10', tier:1, name:'Fizz',     job:'Tinkerer',         region:'Cogwork Ward',        img:_gcCellImg(3,9),
    passive:_pk('Spring Gear','speed_blitz',{ms:2600,xpPct:10,coins:1,extraCombo:0},'Answer under 2.6s: +10% XP & +1 Coin.','Jawab di bawah 2.6 dtk: +10% XP & +1 Koin.','2.6秒以内の正解でXP+10%＆コイン+1。')},
  {id:'gc_t1_11', tier:1, name:'Oakhart',  job:'Hermit',           region:'Sylvanreach',         img:_gcCellImg(8,4),
    passive:_pk('Calm Pace','hc_chronos',{timerMs:400,lives:0},'Hardcore timer +0.4s per question.','Timer Hardcore +0.4 dtk per soal.','ハードコア制限時間 +0.4秒。')},
  {id:'gc_t1_12', tier:1, name:'Rowan',    job:'Yeoman Archer',    region:'Sylvanreach',         img:_gcCellImg(1,2),
    passive:_pk('Keen Aim','combo_jump',{every:8,bonusCombo:1},'Every 8 consecutive hits: +1 extra Combo.','Tiap 8 benar beruntun: +1 Combo ekstra.','8連続正解でコンボ+1追加。')},
  {id:'gc_t1_13', tier:1, name:'Barnaby',  job:'Deckhand',         region:'Gloamwater Port',     img:_gcCellImg(5,3),
    passive:_pk('Harbor Pay','hybrid_pct',{xpPct:3,coinPct:4},'+3% XP & +4% Coin Boost.','+3% XP & +4% Koin.','XP+3%＆コイン+4%。')},
  {id:'gc_t1_14', tier:1, name:'Vane',     job:'Smuggler',         region:'Gloamwater Port',     img:_gcCellImg(6,6),
    passive:_pk('Side Hustle','flat_coin',{coins:0.9},'+0.9 flat Coin per correct answer.','+0.9 Koin tetap tiap jawaban benar.','正解ごとに固定コイン +0.9。')},
  {id:'gc_t1_15', tier:1, name:'Jax',      job:'Pit Brawler',      region:'Cinder Colosseum',    img:_gcCellImg(8,2),
    passive:_pk('Scrapper Grit','second_wind',{requeuePct:12,requeueCoins:5},'+12% Second Chance & +5 Coins on re-queued hit.','+12% Second Chance & +5 Koin saat kata ulang benar.','再出題率+12%＆再挑戦正解でコイン+5。')},
  {id:'gc_t1_16', tier:1, name:'Knut',     job:'Frost Trapper',    region:'Rimefang Tundra',     img:_gcCellImg(7,8),
    passive:_pk('Cold Focus','leech_hunter',{xpPct:14,coinPct:10,penReduce:0},'+14% XP & +10% Coins on hard/marked/leech words.','+14% XP & +10% Koin pada kata sulit/leech/mark.','難語/マーク語でXP+14%＆コイン+10%。')},
  {id:'gc_t1_17', tier:1, name:'Pierrot',  job:'Street Mime',      region:'Crownspire Citadel',  img:_gcCellImg(7,5),
    passive:_pk('Silent Wink','option_insight',{chance:0.08,altXpPct:8},'8% chance to eliminate 1 wrong option (+8% XP outside Choice).','8% peluang hapus 1 opsi salah (+8% XP di luar Pilihan).','8%で誤答1つ消去（他モードはXP+8%）。')},
  {id:'gc_t1_18', tier:1, name:'Liora',    job:'Acolyte',          region:'Solace Cathedral',    img:_gcCellImg(1,5),
    passive:_pk('Small Grace','xp_pct',{xpPct:6},'+6% XP on every correct answer.','+6% XP tiap jawaban benar.','正解ごとにXP +6%。')},
  {id:'gc_t1_19', tier:1, name:'Sszar',    job:'Marsh Skirmisher', region:'Gloamwater Port',     img:_gcCellImg(6,4),
    passive:_pk('Swift Scale','finisher_grade',{minGrade:'A',xpPct:6,coinPct:6},'Grade A/S session: +6% bonus XP & Coins.','Selesai Grade A/S: bonus +6% XP & Koin.','ランクA/S終了時XP＆コイン+6%。')},
  {id:'gc_t1_20', tier:1, name:'Fenn',     job:'Pathfinder',       region:'Sylvanreach',         img:_gcCellImg(8,6),
    passive:_pk('First Step','hybrid_pct',{xpPct:4,coinPct:3},'+4% XP & +3% Coin Boost.','+4% XP & +3% Koin.','XP+4%＆コイン+3%。')},

  // ═══ TIER 2 · RARE (20) ═══
  {id:'gc_t2_01', tier:2, name:'Aldric',   job:'Vanguard Knight',  region:'Ironvale Bastion',    img:_gcCellImg(1,1),
    passive:_pk('Shield Wall','combo_shield',{charges:1,keepPct:50},'Once per session: keep 50% Combo after a wrong answer.','Sekali per sesi: tahan 50% Combo saat salah.','1回だけ誤答時コンボ50%維持。')},
  {id:'gc_t2_02', tier:2, name:'Kael',     job:'Shadow Rogue',     region:'Gloamwater Port',     img:_gcCellImg(1,4),
    passive:_pk('Quick Slash','speed_blitz',{ms:2500,xpPct:14,coins:2,extraCombo:0},'Answer under 2.5s: +14% XP & +2 Coins.','Jawab di bawah 2.5 dtk: +14% XP & +2 Koin.','2.5秒以内の正解でXP+14%＆コイン+2。')},
  {id:'gc_t2_03', tier:2, name:'Julian',   job:'Minstrel Bard',    region:'Crownspire Citadel',  img:_gcCellImg(1,10),
    passive:_pk('Tempo Hymn','combo_jump',{every:6,bonusCombo:1},'Every 6 consecutive hits: +1 extra Combo.','Tiap 6 benar beruntun: +1 Combo ekstra.','6連続正解でコンボ+1追加。')},
  {id:'gc_t2_04', tier:2, name:'Tenzin',   job:'Sunspire Monk',    region:'Cloudpeak Monastery', img:_gcCellImg(2,6),
    passive:_pk('Inner Peace','warmup_combo',{combo:4},'Start every session at +4 Combo.','Mulai tiap sesi langsung +4 Combo.','セッション開始時コンボ +4。')},
  {id:'gc_t2_05', tier:2, name:'Oswald',   job:'Alchemist',        region:'Highspire Academy',   img:_gcCellImg(2,7),
    passive:_pk('Gold Tonic','coin_pct',{coinPct:9},'+9% Coin Boost on every correct answer.','+9% Koin tiap jawaban benar.','正解ごとにコイン +9%。')},
  {id:'gc_t2_06', tier:2, name:'Mira',     job:'Hex Witch',        region:'Highspire Academy',   img:_gcCellImg(3,1),
    passive:_pk('Hex Sight','option_insight',{chance:0.12,altXpPct:11},'12% chance to erase 1 wrong choice (+11% XP outside Choice).','12% peluang hapus 1 opsi salah (+11% XP di luar Pilihan).','12%で誤答1つ消去（他モードはXP+11%）。')},
  {id:'gc_t2_07', tier:2, name:'Laurent',  job:'Rapier Duelist',   region:'Crownspire Citadel',  img:_gcCellImg(3,3),
    passive:_pk('Riposte','crit_rate',{critPct:3.5},'+3.5% CRIT chance on every answer.','+3.5% peluang CRIT tiap jawaban.','CRIT率 +3.5%。')},
  {id:'gc_t2_08', tier:2, name:'Yasmin',   job:'Mirage Dancer',    region:'Sunscorch Dunes',     img:_gcCellImg(3,10),
    passive:_pk('Silk Veil','hybrid_pct',{xpPct:6,coinPct:6},'+6% XP & +6% Coin Boost.','+6% XP & +6% Koin.','XP+6%＆コイン+6%。')},
  {id:'gc_t2_09', tier:2, name:'Cassius',  job:'Gladiator',        region:'Cinder Colosseum',    img:_gcCellImg(4,1),
    passive:_pk('Crowd Roar','combo_bounty',{every:10,coins:14,xp:18},'Every 10 Combo: +14 Coins & +18 XP.','Tiap 10 Combo: +14 Koin & +18 XP.','10コンボごとにコイン+14＆XP+18。')},
  {id:'gc_t2_10', tier:2, name:'Nyx',      job:'Felis Bladedancer',region:'Kurogane Isles',      img:_gcCellImg(4,4),
    passive:_pk('Twin Claws','crit_burst',{xpPctAdd:20,coins:4},'On CRIT hit: extra +20% XP & +4 Coins.','Saat CRIT: ekstra +20% XP & +4 Koin.','CRIT発生時XP+20%＆コイン+4。')},
  {id:'gc_t2_11', tier:2, name:'Jingles',  job:'Court Jester',     region:'Crownspire Citadel',  img:_gcCellImg(4,10),
    passive:_pk('Lucky Toss','flat_coin',{coins:1.6},'+1.6 flat Coins per correct answer.','+1.6 Koin tetap tiap jawaban benar.','正解ごとに固定コイン +1.6。')},
  {id:'gc_t2_12', tier:2, name:'Tariq',    job:'Dune Dervish',     region:'Sunscorch Dunes',     img:_gcCellImg(5,6),
    passive:_pk('Sand Sprint','xp_pct',{xpPct:9},'+9% XP on every correct answer.','+9% XP tiap jawaban benar.','正解ごとにXP +9%。')},
  {id:'gc_t2_13', tier:2, name:'Moros',    job:'Headsman',         region:'Grimwatch Keep',      img:_gcCellImg(6,3),
    passive:_pk('Grim Verdict','leech_hunter',{xpPct:20,coinPct:14,penReduce:1},'+20% XP/+14% Coin on hard/leech/marked words & -1 penalty.','+20% XP/+14% Koin pada kata sulit/leech/mark & penalti -1.','難語でXP+20%/コイン+14%・減点-1。')},
  {id:'gc_t2_14', tier:2, name:'Kenji',    job:'Dojo Striker',     region:'Kurogane Isles',      img:_gcCellImg(6,10),
    passive:_pk('Kata Chain','combo_jump',{every:6,bonusCombo:1},'Every 6 consecutive hits: +1 extra Combo.','Tiap 6 benar beruntun: +1 Combo ekstra.','6連続正解でコンボ+1追加。')},
  {id:'gc_t2_15', tier:2, name:'Hawke',    job:'Falconer',         region:'Sylvanreach',         img:_gcCellImg(7,1),
    passive:_pk('Sky Scout','pioneer_bonus',{xpPct:16,coreGain:0},'+16% XP on unmastered words.','+16% XP pada kata belum dikuasai.','未習得単語のXP +16%。')},
  {id:'gc_t2_16', tier:2, name:'Flint',    job:'Bounty Marksman',  region:'Cinder Colosseum',    img:_gcCellImg(7,4),
    passive:_pk('Deadeye','crit_burst',{xpPctAdd:24,coins:5},'On CRIT hit: extra +24% XP & +5 Coins.','Saat CRIT: ekstra +24% XP & +5 Koin.','CRIT発生時XP+24%＆コイン+5。')},
  {id:'gc_t2_17', tier:2, name:'Kara',     job:'Spearmaiden',      region:'Rimefang Tundra',     img:_gcCellImg(7,6),
    passive:_pk('Valkyr Poise','finisher_grade',{minGrade:'A',xpPct:10,coinPct:10},'Grade A/S session: +10% bonus XP & Coins.','Selesai Grade A/S: bonus +10% XP & Koin.','ランクA/S終了時XP＆コイン+10%。')},
  {id:'gc_t2_18', tier:2, name:'Sterling', job:'Relic Seeker',     region:'Sunscorch Dunes',     img:_gcCellImg(7,7),
    passive:_pk('Dig Site','mastered_bonus',{xpPct:20,coins:2},'+20% XP & +2 Coins on mastered words.','+20% XP & +2 Koin pada kata mastered.','習得済み単語でXP+20%＆コイン+2。')},
  {id:'gc_t2_19', tier:2, name:'Jin',      job:'Drifting Ronin',   region:'Kurogane Isles',      img:_gcCellImg(8,5),
    passive:_pk('Wandering Draw','hc_chronos',{timerMs:600,lives:0},'Hardcore timer +0.6s per question.','Timer Hardcore +0.6 dtk per soal.','ハードコア制限時間 +0.6秒。')},
  {id:'gc_t2_20', tier:2, name:'Ursok',    job:'Bearskin Mauler',  region:'Rimefang Tundra',     img:_gcCellImg(8,8),
    passive:_pk('Thick Hide','second_wind',{requeuePct:18,requeueCoins:9},'+18% Second Chance & +9 Coins on re-queued hit.','+18% Second Chance & +9 Koin saat kata ulang benar.','再出題率+18%＆再挑戦正解でコイン+9。')},

  // ═══ TIER 3 · EPIC (20) ═══
  {id:'gc_t3_01', tier:3, name:'Ignis',    job:'Pyromancer',       region:'Ashen Caldera',       img:_gcCellImg(1,3),
    passive:_pk('Ember Surge','xp_pct',{xpPct:14},'+14% XP on every correct answer.','+14% XP tiap jawaban benar.','正解ごとにXP +14%。')},
  {id:'gc_t3_02', tier:3, name:'Thrain',   job:'Runebreaker',      region:'Khazad Delve',        img:_gcCellImg(1,6),
    passive:_pk('Forge Bounty','coin_pct',{coinPct:14},'+14% Coin Boost on every correct answer.','+14% Koin tiap jawaban benar.','正解ごとにコイン +14%。')},
  {id:'gc_t3_03', tier:3, name:'Sylphie',  job:'Highwind Ranger',  region:'Sylvanreach',         img:_gcCellImg(1,7),
    passive:_pk('Gale Step','speed_blitz',{ms:2500,xpPct:18,coins:3,extraCombo:0},'Answer under 2.5s: +18% XP & +3 Coins.','Jawab di bawah 2.5 dtk: +18% XP & +3 Koin.','2.5秒以内の正解でXP+18%＆コイン+3。')},
  {id:'gc_t3_04', tier:3, name:'Bjorn',    job:'Stormjarl',        region:'Rimefang Tundra',     img:_gcCellImg(1,9),
    passive:_pk('Thunder Rally','combo_bounty',{every:8,coins:18,xp:24},'Every 8 Combo: +18 Coins & +24 XP.','Tiap 8 Combo: +18 Koin & +24 XP.','8コンボごとにコイン+18＆XP+24。')},
  {id:'gc_t3_05', tier:3, name:'Hayate',   job:'Shinobi',          region:'Kurogane Isles',      img:_gcCellImg(2,1),
    passive:_pk('Shadow Leap','combo_jump',{every:5,bonusCombo:2},'Every 5 consecutive hits: +2 extra Combo!','Tiap 5 benar beruntun: +2 Combo ekstra!','5連続正解でコンボ+2追加。')},
  {id:'gc_t3_06', tier:3, name:'Blackwake',job:'Corsair Captain',  region:'Gloamwater Port',     img:_gcCellImg(2,4),
    passive:_pk('Plunder','flat_coin',{coins:2.4},'+2.4 flat Coins per correct answer.','+2.4 Koin tetap tiap jawaban benar.','正解ごとに固定コイン +2.4。')},
  {id:'gc_t3_07', tier:3, name:'Fenrir',   job:'Lycan Stalker',    region:'Rimefang Tundra',     img:_gcCellImg(2,9),
    passive:_pk('Moon Frenzy','crit_rate',{critPct:5.5},'+5.5% CRIT chance on every answer.','+5.5% peluang CRIT tiap jawaban.','CRIT率 +5.5%。')},
  {id:'gc_t3_08', tier:3, name:'Ragnar',   job:'Titan Cleaver',    region:'Ashen Caldera',       img:_gcCellImg(3,2),
    passive:_pk('Heavy Cleave','crit_burst',{xpPctAdd:35,coins:8},'On CRIT hit: extra +35% XP & +8 Coins.','Saat CRIT: ekstra +35% XP & +8 Koin.','CRIT発生時XP+35%＆コイン+8。')},
  {id:'gc_t3_09', tier:3, name:'Zed',      job:'Nightclaw Assassin',region:'Grimwatch Keep',     img:_gcCellImg(3,6),
    passive:_pk('Opening Blow','warmup_combo',{combo:7},'Start every session at +7 Combo.','Mulai tiap sesi langsung +7 Combo.','セッション開始時コンボ +7。')},
  {id:'gc_t3_10', tier:3, name:'Cernun',   job:'Elder Druid',      region:'Sylvanreach',         img:_gcCellImg(3,8),
    passive:_pk('Root Ward','combo_shield',{charges:1,keepPct:75},'Once per session: keep 75% Combo after a miss.','Sekali per sesi: tahan 75% Combo saat salah.','1回だけ誤答時コンボ75%維持。')},
  {id:'gc_t3_11', tier:3, name:'Corvus',   job:'Plague Physician', region:'Grimwatch Keep',      img:_gcCellImg(4,5),
    passive:_pk('Remedy','leech_hunter',{xpPct:28,coinPct:20,penReduce:2},'+28% XP/+20% Coin on hard/leech/marked & -2 penalty.','+28% XP/+20% Koin di kata sulit/leech/mark & penalti -2.','難語でXP+28%/コイン+20%・減点-2。')},
  {id:'gc_t3_12', tier:3, name:'Zuljin',   job:'Spirit Shaman',    region:'Sunscorch Dunes',     img:_gcCellImg(4,7),
    passive:_pk('Hex Rhythm','hybrid_pct',{xpPct:9,coinPct:9},'+9% XP & +9% Coin Boost.','+9% XP & +9% Koin.','XP+9%＆コイン+9%。')},
  {id:'gc_t3_13', tier:3, name:'Celeste',  job:'Astral Weaver',    region:'Highspire Academy',   img:_gcCellImg(5,1),
    passive:_pk('Star Chart','option_insight',{chance:0.16,altXpPct:14},'16% chance to erase 1 wrong choice (+14% XP outside Choice).','16% peluang hapus 1 opsi salah (+14% XP di luar Pilihan).','16%で誤答1つ消去（他モードはXP+14%）。')},
  {id:'gc_t3_14', tier:3, name:'Vesper',   job:'Demon Hunter',     region:'Grimwatch Keep',      img:_gcCellImg(5,4),
    passive:_pk('Silver Bolt','pioneer_bonus',{xpPct:22,coreGain:1},'+22% XP & +1 Core Score on unmastered words.','+22% XP & +1 Core Score pada kata belum dikuasai.','未習得単語でXP+22%＆コア+1。')},
  {id:'gc_t3_15', tier:3, name:'Elowen',   job:'Briar Sage',       region:'Sylvanreach',         img:_gcCellImg(5,10),
    passive:_pk('Memory Bloom','mastered_bonus',{xpPct:28,coins:3},'+28% XP & +3 Coins on mastered words.','+28% XP & +3 Koin pada kata mastered.','習得済み単語でXP+28%＆コイン+3。')},
  {id:'gc_t3_16', tier:3, name:'Zephyr',   job:'Tempest Invoker',  region:'Cloudpeak Monastery', img:_gcCellImg(6,5),
    passive:_pk('Tailwind','hc_chronos',{timerMs:800,lives:0},'Hardcore timer +0.8s per question.','Timer Hardcore +0.8 dtk per soal.','ハードコア制限時間 +0.8秒。')},
  {id:'gc_t3_17', tier:3, name:'Seraphina',job:'Oracle Seer',      region:'Solace Cathedral',    img:_gcCellImg(6,8),
    passive:_pk('Prophecy','second_wind',{requeuePct:25,requeueCoins:14},'+25% Second Chance & +14 Coins on re-queued hit.','+25% Second Chance & +14 Koin saat kata ulang benar.','再出題率+25%＆再挑戦正解でコイン+14。')},
  {id:'gc_t3_18', tier:3, name:'Vaelora',  job:'Duskbolt Stalker', region:'Necropolis Reach',    img:_gcCellImg(7,9),
    passive:_pk('Quiet Precision','finisher_grade',{minGrade:'A',xpPct:15,coinPct:15},'Grade A/S session: +15% bonus XP & Coins.','Selesai Grade A/S: bonus +15% XP & Koin.','ランクA/S終了時XP＆コイン+15%。')},
  {id:'gc_t3_19', tier:3, name:'Talos',    job:'Clockwork Sentinel',region:'Cogwork Ward',       img:_gcCellImg(7,10),
    passive:_pk('Metronome','combo_jump',{every:5,bonusCombo:2},'Every 5 consecutive hits: +2 extra Combo!','Tiap 5 benar beruntun: +2 Combo ekstra!','5連続正解でコンボ+2追加。')},
  {id:'gc_t3_20', tier:3, name:'Lumia',    job:'Starlight Sylph',  region:'Astral Sanctum',      img:_gcCellImg(8,3),
    passive:_pk('Fairy Dust','xp_pct',{xpPct:15},'+15% XP on every correct answer.','+15% XP tiap jawaban benar.','正解ごとにXP +15%。')},

  // ═══ TIER 4 · LEGENDARY (20) ═══
  {id:'gc_t4_01', tier:4, name:'Musashi',  job:'Shogun Blade',     region:'Kurogane Isles',      img:_gcCellImg(2,2),
    passive:_pk('Two Heavens','combo_jump',{every:4,bonusCombo:2},'Every 4 consecutive hits: +2 extra Combo!','Tiap 4 benar beruntun: +2 Combo ekstra!','4連続正解でコンボ+2追加。')},
  {id:'gc_t4_02', tier:4, name:'Galahad',  job:'Aegis Paladin',    region:'Solace Cathedral',    img:_gcCellImg(2,3),
    passive:_pk('Holy Aegis','combo_shield',{charges:1,keepPct:100},'Once per session: preserve 100% Combo after a wrong answer.','Sekali per sesi: tahan 100% Combo saat salah.','1回だけ誤答時コンボ100%維持。')},
  {id:'gc_t4_03', tier:4, name:'Malakor',  job:'Lich Archmage',    region:'Necropolis Reach',    img:_gcCellImg(2,5),
    passive:_pk('Soul Ledger','xp_pct',{xpPct:20},'+20% XP on every correct answer.','+20% XP tiap jawaban benar.','正解ごとにXP +20%。')},
  {id:'gc_t4_04', tier:4, name:'Brynhild', job:'Skyward Valkyrie', region:'Cloudpeak Monastery', img:_gcCellImg(2,8),
    passive:_pk('Valkyrie Charge','warmup_combo',{combo:10},'Start every session at +10 Combo!','Mulai tiap sesi langsung +10 Combo!','セッション開始時コンボ +10。')},
  {id:'gc_t4_05', tier:4, name:'Aurelius', job:'Praetorian Guard', region:'Crownspire Citadel',  img:_gcCellImg(3,4),
    passive:_pk('Imperial Guard','hc_chronos',{timerMs:1000,lives:1},'Hardcore timer +1.0s & +1 starting Life.','Timer Hardcore +1.0 dtk & +1 Nyawa awal.','ハードコア時間+1.0秒＆ライフ+1。')},
  {id:'gc_t4_06', tier:4, name:'Isolde',   job:'Royal Princess',   region:'Crownspire Citadel',  img:_gcCellImg(3,5),
    passive:_pk('Royal Stipend','coin_pct',{coinPct:19},'+19% Coin Boost on every correct answer.','+19% Koin tiap jawaban benar.','正解ごとにコイン +19%。')},
  {id:'gc_t4_07', tier:4, name:'Valerius', job:'Wyrmblood Dragoon',region:'Ashen Caldera',       img:_gcCellImg(3,7),
    passive:_pk('Dragon Fang','crit_burst',{xpPctAdd:45,coins:12},'On CRIT hit: extra +45% XP & +12 Coins!','Saat CRIT: ekstra +45% XP & +12 Koin!','CRIT発生時XP+45%＆コイン+12。')},
  {id:'gc_t4_08', tier:4, name:'Malphas',  job:'Dreadplate Knight',region:'Grimwatch Keep',      img:_gcCellImg(4,2),
    passive:_pk('Dark Precision','crit_rate',{critPct:7.5},'+7.5% CRIT chance on every answer.','+7.5% peluang CRIT tiap jawaban.','CRIT率 +7.5%。')},
  {id:'gc_t4_09', tier:4, name:'Glaciera', job:'Frostveil Empress',region:'Rimefang Tundra',     img:_gcCellImg(4,3),
    passive:_pk('Cryo Clarity','option_insight',{chance:0.20,altXpPct:18},'20% chance to erase 1 wrong choice (+18% XP outside Choice).','20% peluang hapus 1 opsi salah (+18% XP di luar Pilihan).','20%で誤答1つ消去（他モードはXP+18%）。')},
  {id:'gc_t4_10', tier:4, name:'Roland',   job:'Grand Templar',    region:'Solace Cathedral',    img:_gcCellImg(4,6),
    passive:_pk('Oathkeeper','second_wind',{requeuePct:30,requeueCoins:18},'+30% Second Chance & +18 Coins on re-queued hit.','+30% Second Chance & +18 Koin saat kata ulang benar.','再出題率+30%＆再挑戦正解でコイン+18。')},
  {id:'gc_t4_11', tier:4, name:'Alaric',   job:'Runeblade Sovereign',region:'Astral Sanctum',    img:_gcCellImg(4,9),
    passive:_pk('Runic Surge','hybrid_pct',{xpPct:12,coinPct:12},'+12% XP & +12% Coin Boost.','+12% XP & +12% Koin.','XP+12%＆コイン+12%。')},
  {id:'gc_t4_12', tier:4, name:'Aurelia',  job:'Luminary Saint',   region:'Solace Cathedral',    img:_gcCellImg(5,8),
    passive:_pk('Radiant Canon','mastered_bonus',{xpPct:35,coins:4},'+35% XP & +4 Coins on mastered words.','+35% XP & +4 Koin pada kata mastered.','習得済み単語でXP+35%＆コイン+4。')},
  {id:'gc_t4_13', tier:4, name:'Aegisolith',job:'Runic Colossus',  region:'Khazad Delve',        img:_gcCellImg(5,9),
    passive:_pk('Titan Vault','flat_coin',{coins:3.5},'+3.5 flat Coins per correct answer.','+3.5 Koin tetap tiap jawaban benar.','正解ごとに固定コイン +3.5。')},
  {id:'gc_t4_14', tier:4, name:'Leoric',   job:'High King',        region:'Crownspire Citadel',  img:_gcCellImg(6,1),
    passive:_pk('Sovereign Decree','finisher_grade',{minGrade:'A',xpPct:20,coinPct:20},'Grade A/S session: +20% bonus XP & Coins.','Selesai Grade A/S: bonus +20% XP & Koin.','ランクA/S終了時XP＆コイン+20%。')},
  {id:'gc_t4_15', tier:4, name:'Draven',   job:'Crimson Count',    region:'Necropolis Reach',    img:_gcCellImg(7,2),
    passive:_pk('Blood Tax','combo_bounty',{every:8,coins:24,xp:30},'Every 8 Combo: +24 Coins & +30 XP.','Tiap 8 Combo: +24 Koin & +30 XP.','8コンボごとにコイン+24＆XP+30。')},
  {id:'gc_t4_16', tier:4, name:'Khepri',   job:'Sun-King Pharaoh', region:'Sunscorch Dunes',     img:_gcCellImg(7,3),
    passive:_pk('Golden Scarab','coin_pct',{coinPct:20},'+20% Coin Boost on every correct answer.','+20% Koin tiap jawaban benar.','正解ごとにコイン +20%。')},
  {id:'gc_t4_17', tier:4, name:'Kain',     job:'Silverhorn Dragoon',region:'Cloudpeak Monastery',img:_gcCellImg(8,1),
    passive:_pk('Sky Dive','speed_blitz',{ms:2500,xpPct:22,coins:4,extraCombo:0},'Answer under 2.5s: +22% XP & +4 Coins.','Jawab di bawah 2.5 dtk: +22% XP & +4 Koin.','2.5秒以内の正解でXP+22%＆コイン+4。')},
  {id:'gc_t4_18', tier:4, name:'Nereus',   job:'Tidebreaker Triton',region:'Abyssal Trench',     img:_gcCellImg(8,7),
    passive:_pk('Tidal Surge','pioneer_bonus',{xpPct:28,coreGain:1},'+28% XP & +1 Core Score on unmastered words.','+28% XP & +1 Core Score pada kata belum dikuasai.','未習得単語でXP+28%＆コア+1。')},
  {id:'gc_t4_19', tier:4, name:'Solomon',  job:'Grand Inquisitor', region:'Grimwatch Keep',      img:_gcCellImg(8,9),
    passive:_pk('Purge Leech','leech_hunter',{xpPct:35,coinPct:24,penReduce:2},'+35% XP/+24% Coin on hard/leech/marked & -2 penalty.','+35% XP/+24% Koin di kata sulit/leech/mark & penalti -2.','難語でXP+35%/コイン+24%・減点-2。')},
  {id:'gc_t4_20', tier:4, name:'Wraithgar',job:'Phantom Commander',region:'Necropolis Reach',    img:_gcCellImg(8,10),
    passive:_pk('Spectral Chain','combo_jump',{every:4,bonusCombo:2},'Every 4 consecutive hits: +2 extra Combo!','Tiap 4 benar beruntun: +2 Combo ekstra!','4連続正解でコンボ+2追加。')},

  // ═══ TIER 5 · UNIQUE (20 characters, 1% drop rate in ALL gates!) ═══
  {id:'gc_u_01', tier:5, name:'Nidhogg',         job:'Void Wyrm Sovereign',   region:'Eclipse Abyss',       img:'assets/shop/gacha/u01.webp',
    passive:_pk('Abyssal Roar','crit_burst',{xpPctAdd:55,coins:16,critPct:4},'+4% CRIT & on CRIT: +55% XP +16 Coins.','+4% CRIT & saat CRIT: +55% XP +16 Koin.','CRIT率+4%＆発生時XP+55%・コイン+16。')},
  {id:'gc_u_02', tier:5, name:'Velkhana',        job:'Glacial Wyrm Monarch',  region:'Zero-Crown Peak',     img:'assets/shop/gacha/u02.webp',
    passive:_pk('Permafrost Ward','combo_shield',{charges:2,keepPct:100},'Twice per session: preserve 100% Combo on wrong answers.','2× per sesi: tahan 100% Combo saat jawaban salah.','2回まで誤答時コンボ100%維持。')},
  {id:'gc_u_03', tier:5, name:'Ignis Rex',       job:'Infernal Wyrm Titan',   region:'Magma Throne',        img:'assets/shop/gacha/u03.webp',
    passive:_pk('Dragonfire Rush','combo_jump',{every:4,bonusCombo:3},'Every 4 consecutive hits: +3 extra Combo!','Tiap 4 benar beruntun: +3 Combo ekstra!','4連続正解でコンボ+3追加。')},
  {id:'gc_u_04', tier:5, name:'Mita',            job:'Cartridge Host',        region:'Virtual Room',        img:'assets/shop/gacha/u04.webp',
    passive:_pk('Save Point','second_wind',{requeuePct:35,requeueCoins:20},'+35% Second Chance & +20 Coins on re-queued hit.','+35% Second Chance & +20 Koin saat kata ulang benar.','再出題率+35%＆再挑戦正解でコイン+20。')},
  {id:'gc_u_05', tier:5, name:'Aegis Vanguard',  job:'Orbital Mobile Frame',  region:'Stratosphere Hangar', img:'assets/shop/gacha/u05.webp',
    passive:_pk('Target Lock','option_insight',{chance:0.24,altXpPct:22},'24% chance to erase 1 wrong option (+22% XP outside Choice).','24% peluang hapus 1 opsi salah (+22% XP di luar Pilihan).','24%で誤答1つ消去（他モードはXP+22%）。')},
  {id:'gc_u_06', tier:5, name:'Thanatos',        job:'Soul Harvester',        region:'Nether Crossing',     img:'assets/shop/gacha/u06.webp',
    passive:_pk('Reap the Weak','leech_hunter',{xpPct:42,coinPct:30,penReduce:2},'+42% XP/+30% Coin on hard/leech/marked & -2 penalty.','+42% XP/+30% Koin di kata sulit/leech/mark & penalti -2.','難語でXP+42%/コイン+30%・減点-2。')},
  {id:'gc_u_07', tier:5, name:'Arthur Pendragon',job:'Winged High Paladin',   region:'Avalon Sanctum',      img:'assets/shop/gacha/u07.webp',
    passive:_pk('Sacred Crown','hybrid_pct',{xpPct:14,coinPct:14},'+14% XP & +14% Coin Boost permanently.','+14% XP & +14% Koin secara permanen.','XP+14%＆コイン+14%。')},
  {id:'gc_u_08', tier:5, name:'Helios Flash',    job:'Solar Speedster',       region:'Metropolis Prime',    img:'assets/shop/gacha/u08.webp',
    passive:_pk('Lightstep','speed_blitz',{ms:2400,xpPct:24,coins:4,extraCombo:1},'Under 2.4s: +24% XP, +4 Coins & +1 extra Combo!','Di bawah 2.4 dtk: +24% XP, +4 Koin & +1 Combo!','2.4秒以内でXP+24%/コイン+4/コンボ+1。')},
  {id:'gc_u_09', tier:5, name:'Viper Zero',      job:'Venom Cyber-Shinobi',   region:'Neo-Kurogane',        img:'assets/shop/gacha/u09.webp',
    passive:_pk('Neural Reflex','speed_blitz',{ms:2100,xpPct:28,coins:5,extraCombo:1},'Under 2.1s: +28% XP, +5 Coins & +1 extra Combo!','Di bawah 2.1 dtk: +28% XP, +5 Koin & +1 Combo!','2.1秒以内でXP+28%/コイン+5/コンボ+1。')},
  {id:'gc_u_10', tier:5, name:'Pulse Nova',      job:'Plasma Core Hero',      region:'Metropolis Prime',    img:'assets/shop/gacha/u10.webp',
    passive:_pk('Core Overload','crit_rate',{critPct:10},'+10% CRIT chance on every correct answer.','+10% peluang CRIT tiap jawaban benar.','CRIT率 +10%。')},
  {id:'gc_u_11', tier:5, name:'Leviathan Hydra', job:'Tri-Headed Tempest',    region:'Maelstrom Trench',    img:'assets/shop/gacha/u11.webp',
    passive:_pk('Three Heads','combo_jump',{every:5,bonusCombo:3},'Every 5 consecutive hits: +3 extra Combo!','Tiap 5 benar beruntun: +3 Combo ekstra!','5連続正解でコンボ+3追加。')},
  {id:'gc_u_12', tier:5, name:'Ainz',            job:'Supreme Overlord',      region:'Nazarick Tomb',       img:'assets/shop/gacha/u12.webp',
    passive:_pk('Grasp Memory','mastered_bonus',{xpPct:42,coins:5},'+42% XP & +5 Coins on mastered words.','+42% XP & +5 Koin pada kata mastered.','習得済み単語でXP+42%＆コイン+5。')},
  {id:'gc_u_13', tier:5, name:'Dante',           job:'Legendary Devil Hunter',region:'Redgrave Agency',     img:'assets/shop/gacha/u13.webp',
    passive:_pk('Jackpot!','combo_bounty',{every:8,coins:32,xp:36},'Every 8 Combo: +32 Coins & +36 XP.','Tiap 8 Combo: +32 Koin & +36 XP.','8コンボごとにコイン+32＆XP+36。')},
  {id:'gc_u_14', tier:5, name:'Chrono Jumper',   job:'Rift Time-Leaper',      region:'Paradox Nexus',       img:'assets/shop/gacha/u14.webp',
    passive:_pk('Time Dilation','hc_chronos',{timerMs:1200,lives:1},'Hardcore timer +1.2s & +1 starting Life.','Timer Hardcore +1.2 dtk & +1 Nyawa awal.','ハードコア時間+1.2秒＆ライフ+1。')},
  {id:'gc_u_15', tier:5, name:'Bjorn Ironhide',  job:'Undying Survivor',      region:'Catacombs of Ash',    img:'assets/shop/gacha/u15.webp',
    passive:_pk('Last Stand','pioneer_bonus',{xpPct:32,coreGain:1},'+32% XP & +1 Core Score on unmastered words.','+32% XP & +1 Core Score pada kata belum dikuasai.','未習得単語でXP+32%＆コア+1。')},
  {id:'gc_u_16', tier:5, name:'Seraphiel',       job:'Six-Winged Archon',     region:'Empyrean Spire',      img:'assets/shop/gacha/u16.webp',
    passive:_pk('Divine Grace','xp_pct',{xpPct:25},'+25% XP on every correct answer.','+25% XP tiap jawaban benar.','正解ごとにXP +25%。')},
  {id:'gc_u_17', tier:5, name:'Aurelion Rex',    job:'Golden God-Emperor',    region:'Solaris Imperium',    img:'assets/shop/gacha/u17.webp',
    passive:_pk('Imperial Mint','coin_pct',{coinPct:22},'+22% Coin Boost on every correct answer.','+22% Koin tiap jawaban benar.','正解ごとにコイン +22%。')},
  {id:'gc_u_18', tier:5, name:'Mordred Abyss',   job:'Dreadflame Usurper',    region:'Obsidian Throne',     img:'assets/shop/gacha/u18.webp',
    passive:_pk('Ruin Finisher','finisher_grade',{minGrade:'A',xpPct:24,coinPct:24},'Grade A/S session: +24% bonus XP & Coins.','Selesai Grade A/S: bonus +24% XP & Koin.','ランクA/S終了時XP＆コイン+24%。')},
  {id:'gc_u_19', tier:5, name:'Vergil',          job:'Alpha & Omega Blade',   region:'Yamato Rift',         img:'assets/shop/gacha/u19.webp',
    passive:_pk('Motivated','warmup_combo',{combo:12},'Start every session at +12 Combo!','Mulai tiap sesi langsung +12 Combo!','セッション開始時コンボ +12。')},
  {id:'gc_u_20', tier:5, name:'Capri Glitch',    job:'Blackwall Phantom AI',  region:'Cyberspace Sector',   img:'assets/shop/gacha/u20.webp',
    passive:_pk('Glitch Dividend','flat_coin',{coins:4.5},'+4.5 flat Coins per correct answer.','+4.5 Koin tetap tiap jawaban benar.','正解ごとに固定コイン +4.5。')}
];

/* ── Build Unified Catalog (100 Characters + Gacha Weapons + Gacha Effects + Gacha SFX) ── */
function _buildGachaCatalog(){
  let items=[];
  GACHA_CHARACTERS.forEach(ch=>{
    let tm=GACHA_TIER_META[ch.tier]||GACHA_TIER_META[1];
    items.push({
      id:ch.id,
      kind:'char',
      tier:ch.tier,
      name:ch.name,
      job:ch.job,
      region:ch.region,
      col:tm.col,
      img:ch.img,
      passive:ch.passive
    });
  });

  if(typeof WEAPON_ITEMS!=='undefined'){
    WEAPON_ITEMS.filter(w=>w.gachaOnly).forEach(w=>{
      let tier=w.gachaTier||(w.tier==='U'?5:w.tier==='S'?4:w.tier==='A'?3:w.tier==='B'?2:1);
      let tm=GACHA_TIER_META[tier]||GACHA_TIER_META[1];
      items.push({
        id:w.id, kind:'weapon', tier,
        name:w.name, job:'Weapon Relic', region:tier===5?'UNIQUE ARSENAL':'GACHA ARSENAL',
        desc:w.desc, buff:w.buff, col:w.color||tm.col, img:'assets/shop/weapon/'+w.id+'.webp', refId:w.id
      });
    });
  }
  if(typeof EFFECT_ITEMS!=='undefined'){
    EFFECT_ITEMS.filter(e=>e.gachaOnly).forEach(e=>{
      let tier=e.gachaTier||3;
      let tm=GACHA_TIER_META[tier]||GACHA_TIER_META[3];
      items.push({
        id:e.id, kind:'effect', tier,
        name:e.name, job:'Visual Effect', region:'GACHA EFFECT',
        desc:e.desc, col:e.color||tm.col, img:'assets/shop/effect/'+e.id+'.webp', refId:e.id
      });
    });
  }
  if(typeof SFX_ITEMS!=='undefined'){
    SFX_ITEMS.filter(s=>s.gachaOnly).forEach(s=>{
      let tier=s.gachaTier||1;
      let tm=GACHA_TIER_META[tier]||GACHA_TIER_META[1];
      items.push({
        id:s.id, kind:'sfx', tier,
        name:s.name, job:'Click SFX', region:'GACHA AUDIO',
        desc:s.desc, col:s.color||tm.col, img:'', refId:s.id
      });
    });
  }
  return items;
}

const GACHA_ITEMS=_buildGachaCatalog();
const GACHA_ITEM_MAP=Object.create(null);
GACHA_ITEMS.forEach(it=>{ GACHA_ITEM_MAP[it.id]=it; });

/* ── Passive Slot State Helpers ── */
function _gcEnsureState(){
  if(typeof shopData!=='object'||!shopData) return;
  if(!shopData.gachaOwned||typeof shopData.gachaOwned!=='object') shopData.gachaOwned={};
  if(!Array.isArray(shopData.gachaHistory)) shopData.gachaHistory=[];
  if(typeof shopData.gachaTotalPulls!=='number') shopData.gachaTotalPulls=0;
  if(typeof shopData.gachaT4Pity!=='number') shopData.gachaT4Pity=0;
  if(typeof shopData.gachaUniquePoints!=='number'||shopData.gachaUniquePoints<0) shopData.gachaUniquePoints=0;
  if(typeof shopData.gachaPassiveUnlocked!=='number'||shopData.gachaPassiveUnlocked<1) shopData.gachaPassiveUnlocked=1;
  shopData.gachaPassiveUnlocked=Math.min(3,Math.max(1,Math.floor(shopData.gachaPassiveUnlocked)));
  if(!Array.isArray(shopData.gachaPassiveSlots)) shopData.gachaPassiveSlots=[null,null,null];
  while(shopData.gachaPassiveSlots.length<3) shopData.gachaPassiveSlots.push(null);
  if(shopData.gachaPassiveSlots.length>3) shopData.gachaPassiveSlots=shopData.gachaPassiveSlots.slice(0,3);
}

function getGachaPassiveUnlocked(){ _gcEnsureState(); return shopData.gachaPassiveUnlocked; }
function getGachaPassiveSlots(){ _gcEnsureState(); return shopData.gachaPassiveSlots; }
function getGachaPassiveSlotIdx(charId){
  if(!charId) return -1;
  return getGachaPassiveSlots().indexOf(charId);
}
function getEquippedGachaPassives(){
  _gcEnsureState();
  let lim=shopData.gachaPassiveUnlocked;
  let out=[];
  for(let i=0;i<lim;i++){
    let id=shopData.gachaPassiveSlots[i];
    if(!id||!(shopData.gachaOwned[id]>0)) continue;
    let it=GACHA_ITEM_MAP[id];
    if(it&&it.kind==='char'&&it.passive) out.push(it);
  }
  return out;
}
function _gcPassiveDesc(p){
  if(!p) return '';
  if(typeof appLang!=='undefined'){
    if(appLang==='jp') return p.descJp||p.descEn;
    if(appLang==='id') return p.descId||p.descEn;
  }
  return p.descEn;
}
function _gcPassiveAmp(){
  // Akashic Mirror amplifies all equipped Gacha Passive Slot magnitudes!
  if(typeof hasWeapon==='function'&&hasWeapon('gc_wpn_u1')){
    return (typeof wpnEvolved==='function'&&wpnEvolved('gc_wpn_u1'))?1.40:1.25;
  }
  return 1.0;
}

function unlockGachaPassiveSlot(slotIdx){
  _gcEnsureState();
  if(slotIdx!==shopData.gachaPassiveUnlocked||slotIdx>2){
    if(slotIdx<shopData.gachaPassiveUnlocked) return;
    if(typeof showShopToast==='function') showShopToast('⚠ '+L3('UNLOCK PREVIOUS SLOT FIRST','前のスロットを先に解放','BUKA SLOT SEBELUMNYA DULU'),'#cc4444');
    return;
  }
  let cost=GACHA_PASSIVE_SLOT_COSTS[slotIdx]||0;
  if((shopData.coins||0)<cost){
    if(typeof showShopToast==='function') showShopToast('⚠ '+L3('NOT ENOUGH COINS','コイン不足','KOIN KURANG'),'#cc4444');
    return;
  }
  shopData.coins-=cost;
  shopData.gachaPassiveUnlocked=slotIdx+1;
  if(typeof saveAll==='function') saveAll();
  if(typeof _SFX!=='undefined'&&_SFX.gachaLand) _SFX.gachaLand(slotIdx===2?4:3);
  if(typeof showShopToast==='function') showShopToast('✦ '+L3(`PASSIVE SLOT ${slotIdx+1} UNLOCKED!`,`パッシブ枠${slotIdx+1}解放！`,`SLOT PASIF ${slotIdx+1} TERBUKA!`),'#14a8d8');
  if(typeof renderShop==='function') renderShop('gacha');
}

function equipGachaPassive(slotIdx,charId){
  _gcEnsureState();
  if(slotIdx<0||slotIdx>=shopData.gachaPassiveUnlocked) return false;
  if(charId){
    let it=GACHA_ITEM_MAP[charId];
    if(!it||it.kind!=='char'||!(shopData.gachaOwned[charId]>0)) return false;
    // Prevent duplicate character across slots (move if already equipped elsewhere)
    for(let i=0;i<3;i++){
      if(i!==slotIdx&&shopData.gachaPassiveSlots[i]===charId) shopData.gachaPassiveSlots[i]=null;
    }
    shopData.gachaPassiveSlots[slotIdx]=charId;
    if(typeof showShopToast==='function') showShopToast(`◈ ${it.name} · ${it.passive.name}`,(GACHA_TIER_META[it.tier]||GACHA_TIER_META[1]).col);
  } else {
    shopData.gachaPassiveSlots[slotIdx]=null;
    if(typeof showShopToast==='function') showShopToast('◈ '+L3('PASSIVE UNEQUIPPED','パッシブ解除','PASIF DILEPAS'),'#6e7a8a');
  }
  if(typeof saveAll==='function') saveAll();
  if(typeof renderShop==='function'&&window._spTab==='gacha') renderShop('gacha');
  return true;
}

function quickEquipGachaPassive(charId){
  _gcEnsureState();
  let cur=getGachaPassiveSlotIdx(charId);
  if(cur>=0){ equipGachaPassive(cur,null); return; }
  // Prefer first empty unlocked slot, otherwise replace slot 0
  let lim=shopData.gachaPassiveUnlocked;
  for(let i=0;i<lim;i++){
    if(!shopData.gachaPassiveSlots[i]){ equipGachaPassive(i,charId); return; }
  }
  equipGachaPassive(0,charId);
}

/* ── Passive Gameplay Aggregator (called by game-core, game-screen, answer-flow, summary) ── */
let _gcPSess={shieldsLeft:0, correctStreak:0, coinFrac:0};

function resetGachaPassiveSession(){
  _gcPSess={shieldsLeft:0, correctStreak:0, coinFrac:0};
  let list=getEquippedGachaPassives();
  list.forEach(it=>{
    if(it.passive.type==='combo_shield') _gcPSess.shieldsLeft+=(it.passive.charges||1);
  });
}

function applyGachaPassiveSessionStart(){
  let list=getEquippedGachaPassives();
  let amp=_gcPassiveAmp();
  let startCombo=0, extraLives=0;
  list.forEach(it=>{
    let p=it.passive;
    if(p.type==='warmup_combo') startCombo+=Math.round((p.combo||0)*amp);
    if(p.type==='hc_chronos'&&p.lives) extraLives+=p.lives;
  });
  if(typeof uiMode==='undefined'||uiMode!=='simple'){
    if(startCombo>0&&typeof combo!=='undefined'){
      combo+=startCombo;
      if(typeof sessionComboMax!=='undefined'&&combo>sessionComboMax) sessionComboMax=combo;
    }
    if(extraLives>0&&typeof hardcoreMode!=='undefined'&&hardcoreMode&&typeof lives!=='undefined'){
      lives+=extraLives;
    }
  }
  return {startCombo, extraLives};
}

function getEffectiveHardcoreTimerMs(){
  let base=(typeof hardcoreTimer==='number'&&hardcoreTimer>0)?hardcoreTimer:2000;
  if(typeof uiMode!=='undefined'&&uiMode==='simple') return base;
  let bonus=0, amp=_gcPassiveAmp();
  getEquippedGachaPassives().forEach(it=>{
    if(it.passive.type==='hc_chronos') bonus+=Math.round((it.passive.timerMs||0)*amp);
  });
  return base+bonus;
}

function rollGachaPassiveDecoyCuts(options,correctAns,alreadySet){
  let out=new Set();
  if((typeof uiMode!=='undefined'&&uiMode==='simple')||!Array.isArray(options)||options.length<3) return out;
  let maxKill=Math.max(0,options.length-2);
  let used=alreadySet?alreadySet.size:0;
  if(used>=maxKill) return out;
  let totalChance=0;
  getEquippedGachaPassives().forEach(it=>{
    if(it.passive.type==='option_insight') totalChance+=(it.passive.chance||0);
  });
  if(totalChance<=0) return out;
  totalChance=Math.min(0.45,totalChance*_gcPassiveAmp());
  if(Math.random()>=totalChance) return out;
  let wrongIdx=[];
  for(let i=0;i<options.length;i++){
    if(options[i]!==correctAns&&!(alreadySet&&alreadySet.has(i))) wrongIdx.push(i);
  }
  if(!wrongIdx.length) return out;
  out.add(wrongIdx[Math.floor(Math.random()*wrongIdx.length)]);
  return out;
}

function evalGachaPassiveOnCorrect(ctx){
  let res={xpMult:1, coinPctAdd:0, extraCombo:0, flatCoins:0, flatXp:0, extraCoreGain:0, critChanceAdd:0, critXpMultAdd:0, critFlatCoins:0, labels:[]};
  if(typeof uiMode!=='undefined'&&uiMode==='simple') return res;
  let list=getEquippedGachaPassives();
  if(!list.length) return res;
  let amp=_gcPassiveAmp();
  _gcPSess.correctStreak=(_gcPSess.correctStreak||0)+1;
  let isMast=!!(ctx&&ctx.isMastered);
  let isHard=!!(ctx&&ctx.isHardOrLeech);
  let isRequeued=!!(ctx&&ctx.isRequeued);
  let ms=(ctx&&ctx.responseMs)||99999;
  let mode=(ctx&&ctx.gameMode)||'choice';
  let curCombo=(ctx&&ctx.combo)||0;

  list.forEach(it=>{
    let p=it.passive;
    switch(p.type){
      case 'xp_pct':
        res.xpMult+=((p.xpPct||0)*amp)/100;
        break;
      case 'coin_pct':
        res.coinPctAdd+=((p.coinPct||0)*amp)/100;
        break;
      case 'hybrid_pct':
        res.xpMult+=((p.xpPct||0)*amp)/100;
        res.coinPctAdd+=((p.coinPct||0)*amp)/100;
        break;
      case 'flat_coin':{
        _gcPSess.coinFrac+=(p.coins||0)*amp;
        let whole=Math.floor(_gcPSess.coinFrac+1e-9);
        if(whole>0){ _gcPSess.coinFrac-=whole; res.flatCoins+=whole; }
        break;
      }
      case 'combo_jump':
        if(p.every>0&&_gcPSess.correctStreak>0&&_gcPSess.correctStreak%p.every===0){
          let gain=Math.max(1,Math.round((p.bonusCombo||1)*amp));
          res.extraCombo+=gain;
          res.labels.push(`⚡ ${it.name}: +${gain} COMBO`);
        }
        break;
      case 'combo_bounty':
        if(p.every>0&&curCombo>0&&curCombo%p.every===0){
          let bc=Math.round((p.coins||0)*amp), bx=Math.round((p.xp||0)*amp);
          res.flatCoins+=bc; res.flatXp+=bx;
          res.labels.push(`🎁 ${it.name}: +${bc}🪙 +${bx}XP`);
        }
        break;
      case 'speed_blitz':
        if(ms>0&&ms<=(p.ms||2500)){
          res.xpMult+=((p.xpPct||0)*amp)/100;
          res.flatCoins+=Math.round((p.coins||0)*amp);
          if(p.extraCombo) res.extraCombo+=p.extraCombo;
          res.labels.push(`⏱ ${it.name}`);
        }
        break;
      case 'crit_rate':
        res.critChanceAdd+=((p.critPct||0)*amp)/100;
        break;
      case 'crit_burst':
        if(p.critPct) res.critChanceAdd+=((p.critPct||0)*amp)/100;
        res.critXpMultAdd+=((p.xpPctAdd||0)*amp)/100;
        res.critFlatCoins+=Math.round((p.coins||0)*amp);
        break;
      case 'mastered_bonus':
        if(isMast){
          res.xpMult+=((p.xpPct||0)*amp)/100;
          res.flatCoins+=Math.round((p.coins||0)*amp);
        }
        break;
      case 'pioneer_bonus':
        if(!isMast){
          res.xpMult+=((p.xpPct||0)*amp)/100;
          if(p.coreGain) res.extraCoreGain+=p.coreGain;
        }
        break;
      case 'leech_hunter':
        if(isHard){
          res.xpMult+=((p.xpPct||0)*amp)/100;
          res.coinPctAdd+=((p.coinPct||0)*amp)/100;
        }
        break;
      case 'second_wind':
        if(isRequeued){
          res.flatCoins+=Math.round((p.requeueCoins||0)*amp);
        }
        break;
      case 'option_insight':
        if(mode!=='choice'){
          res.xpMult+=((p.altXpPct||0)*amp)/100;
        }
        break;
    }
  });
  return res;
}

function evalGachaPassiveOnWrong(ctx){
  let out={preserveCombo:false, nextCombo:0, corePenaltyReduce:0, extraSecondChancePct:0, shieldName:''};
  _gcPSess.correctStreak=0;
  if(typeof uiMode!=='undefined'&&uiMode==='simple') return out;
  let amp=_gcPassiveAmp();
  let comboBefore=(ctx&&ctx.comboBefore)||0;
  let isHard=!!(ctx&&ctx.isHardOrLeech);

  let bestKeep=0, shieldIt=null;
  getEquippedGachaPassives().forEach(it=>{
    let p=it.passive;
    if(p.type==='leech_hunter'&&isHard&&p.penReduce) out.corePenaltyReduce+=p.penReduce;
    if(p.type==='second_wind'&&p.requeuePct) out.extraSecondChancePct+=Math.round(p.requeuePct*amp);
    if(p.type==='combo_shield'&&(p.keepPct||0)>bestKeep){ bestKeep=p.keepPct||0; shieldIt=it; }
  });

  if(_gcPSess.shieldsLeft>0&&comboBefore>0&&bestKeep>0){
    _gcPSess.shieldsLeft--;
    out.preserveCombo=true;
    out.nextCombo=Math.max(1,Math.floor(comboBefore*(bestKeep/100)));
    out.shieldName=shieldIt?shieldIt.name:'Shield';
  }
  return out;
}

function evalGachaPassiveEndSession(grade,sessionXpGain,sessionCoinsBase){
  let xpBonus=0, coinBonus=0;
  if(typeof uiMode!=='undefined'&&uiMode==='simple') return {xpBonus,coinBonus};
  let isAS=(grade==='A'||grade==='S');
  if(!isAS) return {xpBonus,coinBonus};
  let amp=_gcPassiveAmp();
  getEquippedGachaPassives().forEach(it=>{
    let p=it.passive;
    if(p.type==='finisher_grade'){
      xpBonus+=Math.round((sessionXpGain||0)*((p.xpPct||0)*amp)/100);
      coinBonus+=Math.round((sessionCoinsBase||0)*((p.coinPct||0)*amp)/100);
    }
  });
  return {xpBonus,coinBonus};
}

function getGachaBadgeXpMult(){ return 1.0; }

function _gachaPassiveSummaryHtml(){
  let list=getEquippedGachaPassives();
  if(!list.length) return '';
  let amp=_gcPassiveAmp();
  let lines=list.map(it=>`<b class="sm-wn">${ipEsc(it.name)}</b> (${ipEsc(it.passive.name)}) — ${ipEsc(_gcPassiveDesc(it.passive))}`).join('<br>');
  if(amp>1) lines+=`<br><span class="sm-ex">🪞 Akashic Mirror Resonance: ×${amp.toFixed(2)} Passive Power</span>`;
  return (typeof _smNote==='function')?_smNote('cy',L3('ACTIVE PASSIVES','パッシブスキル','PASIF AKTIF'),lines):'';
}

/* ── Ownership & Drop Helpers ── */
function _gcIsOwned(item){
  _gcEnsureState();
  if(item.kind==='weapon') return (shopData.ownedWeapons||[]).includes(item.refId);
  if(item.kind==='effect') return (shopData.ownedEffects||[]).includes(item.refId);
  if(item.kind==='sfx') return Array.isArray(shopData.ownedSfx)&&shopData.ownedSfx.includes(item.refId);
  return (shopData.gachaOwned[item.id]||0)>0;
}

/* ── Unique Resonance Point Helpers ── */
function getGachaUniquePoints(){
  _gcEnsureState();
  return Math.max(0,Math.floor(shopData.gachaUniquePoints||0));
}
function getEffectiveUniqueRate(){
  let pts=getGachaUniquePoints();
  return Math.min(100, 1 + Math.floor(pts/GACHA_UNIQUE_PT_STEP)*GACHA_UNIQUE_PT_RATE_BOOST);
}
function getEffectivePackRates(pack){
  let uRate=getEffectiveUniqueRate();
  let baseNonU=(pack.rates[1]||0)+(pack.rates[2]||0)+(pack.rates[3]||0)+(pack.rates[4]||0);
  if(baseNonU<=0) return {1:0,2:0,3:0,4:0,5:100};
  let rem=Math.max(0,100-uRate);
  return {
    1:Math.round(((pack.rates[1]||0)*rem/baseNonU)*10)/10,
    2:Math.round(((pack.rates[2]||0)*rem/baseNonU)*10)/10,
    3:Math.round(((pack.rates[3]||0)*rem/baseNonU)*10)/10,
    4:Math.round(((pack.rates[4]||0)*rem/baseNonU)*10)/10,
    5:uRate
  };
}

function _gcRollTier(pack){
  let rates=getEffectivePackRates(pack);
  let r=Math.random()*100, acc=0;
  for(let t=1;t<=5;t++){
    acc+=rates[t]||0;
    if(r<acc) return t;
  }
  return 1;
}

function _gcGrantItem(item){
  _gcEnsureState();
  let already=_gcIsOwned(item);
  let dupCoins=GACHA_TIER_DUP_CASHBACK[item.tier]||100;

  if(item.kind==='weapon'){
    if(!Array.isArray(shopData.ownedWeapons)) shopData.ownedWeapons=[];
    if(already){ shopData.coins=(shopData.coins||0)+dupCoins; return {isNew:false, dupCoins, isExclusive:true}; }
    shopData.ownedWeapons.push(item.refId);
    shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    return {isNew:true, dupCoins:0, isExclusive:true};
  }
  if(item.kind==='effect'){
    if(!Array.isArray(shopData.ownedEffects)) shopData.ownedEffects=['highlight'];
    if(already){ shopData.coins=(shopData.coins||0)+dupCoins; return {isNew:false, dupCoins, isExclusive:true}; }
    shopData.ownedEffects.push(item.refId);
    shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    return {isNew:true, dupCoins:0, isExclusive:true};
  }
  if(item.kind==='sfx'){
    if(!Array.isArray(shopData.ownedSfx)) shopData.ownedSfx=['sfx_default'];
    if(already){ shopData.coins=(shopData.coins||0)+dupCoins; return {isNew:false, dupCoins, isExclusive:true}; }
    shopData.ownedSfx.push(item.refId);
    shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    return {isNew:true, dupCoins:0, isExclusive:true};
  }
  if(already){
    shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    shopData.coins=(shopData.coins||0)+dupCoins;
    return {isNew:false, dupCoins, isExclusive:false};
  }
  shopData.gachaOwned[item.id]=1;
  return {isNew:true, dupCoins:0, isExclusive:false};
}

function _gcRollOne(pack, ptsPerNonUnique){
  _gcEnsureState();
  let tier=_gcRollTier(pack);
  let pool=GACHA_ITEMS.filter(it=>it.tier===tier);
  if(!pool.length) pool=GACHA_ITEMS.filter(it=>it.tier===1);
  let pityHit=false;
  let ptsDelta=0, ptsReset=false;
  if(tier===4){
    let unowned=pool.filter(it=>!_gcIsOwned(it));
    if(shopData.gachaT4Pity>=GACHA_T4_PITY_MAX-1&&unowned.length){
      pool=unowned; pityHit=true;
    }
  } else if(tier===5){
    // STRICT NO-DUPLICATES for UNIQUE while any Unique item remains unowned!
    let unowned=pool.filter(it=>!_gcIsOwned(it));
    if(unowned.length){
      pool=unowned;
      pityHit=getEffectiveUniqueRate()>1;
    }
  }
  let picked=pool[Math.floor(Math.random()*pool.length)];
  let grant=_gcGrantItem(picked);
  if(tier===4){
    shopData.gachaT4Pity=grant.isNew?0:Math.min(GACHA_T4_PITY_MAX-1,(shopData.gachaT4Pity||0)+1);
  }
  if(tier===5){
    // Reset Unique Resonance Points immediately upon obtaining ANY Unique!
    shopData.gachaUniquePoints=0;
    ptsReset=true;
  } else {
    let add=Number(ptsPerNonUnique);
    if(!(add>=0)) add=pack.pts1||0;
    shopData.gachaUniquePoints=Math.max(0,Math.floor((shopData.gachaUniquePoints||0)+add));
    ptsDelta=add;
  }
  shopData.gachaTotalPulls=(shopData.gachaTotalPulls||0)+1;
  shopData.gachaHistory.unshift({
    ts:Date.now(),
    id:picked.id,
    name:picked.name,
    job:picked.job||'',
    region:picked.region||'',
    tier:picked.tier,
    kind:picked.kind,
    packId:pack.id,
    isNew:grant.isNew,
    dupCoins:grant.dupCoins,
    pityHit
  });
  if(shopData.gachaHistory.length>60) shopData.gachaHistory.length=60;
  return Object.assign({item:picked, pityHit, ptsDelta, ptsReset},grant);
}

/* ── UI State ── */
window._gcTab='summon';
window._gcPackIdx=0;
window._gcFilter='1';
window._gcRosterId=null;
window._gcSlideDir='';

function _gcNormalizeRosterTier(flt){
  let s=String(flt==null?'1':flt);
  return ['1','2','3','4','u'].includes(s)?s:'1';
}
function _gcRosterTierChars(flt){
  let t=flt==='u'?5:Number(flt);
  return GACHA_CHARACTERS.filter(c=>c.tier===t).map(c=>GACHA_ITEM_MAP[c.id]||c);
}

function setGachaTab(tab){
  window._gcTab=(['summon','passive','showroom','history'].includes(tab))?tab:'summon';
  if(typeof renderShop==='function') renderShop('gacha');
}
function shiftGachaPack(dir){
  let len=GACHA_PACKS.length;
  window._gcPackIdx=((window._gcPackIdx||0)+dir+len)%len;
  window._gcSlideDir=dir<0?'l':'r';
  if(typeof renderShop==='function') renderShop('gacha');
}
function setGachaPackIdx(idx){
  let prev=window._gcPackIdx||0;
  window._gcPackIdx=Math.max(0,Math.min(GACHA_PACKS.length-1,Number(idx)||0));
  window._gcSlideDir=window._gcPackIdx<prev?'l':(window._gcPackIdx>prev?'r':'');
  if(typeof renderShop==='function') renderShop('gacha');
}
function setGachaFilter(flt){
  window._gcFilter=_gcNormalizeRosterTier(flt);
  window._gcRosterId=null;
  if(typeof renderShop==='function') renderShop('gacha');
}

/* ── Art & Gate Renderers (No Card Packs, No Codes!) ── */
function _gcSpriteUrl(url){
  if(!url) return '';
  if(url.indexOf('assets/shop/gacha/')===0&&url.indexOf('?v=')<0) return url+'?v=3';
  return url;
}
function _gcItemArtHtml(item, extraCls){
  let tm=GACHA_TIER_META[item.tier]||GACHA_TIER_META[1];
  let fallback=item.kind==='weapon'?'🪞':item.kind==='effect'?'✦':item.kind==='sfx'?'♪':'★';
  let src=_gcSpriteUrl(item.img);
  let imgHtml=src
    ?`<img class="gc-img" src="${src}" alt="${ipEsc(item.name)}" loading="lazy" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="gc-art-fb" style="display:none;color:${tm.col}">${fallback}</span>`
    :`<span class="gc-art-fb" style="color:${tm.col}">${fallback}</span>`;
  return `<div class="gc-art ${extraCls||''}">${imgHtml}</div>`;
}

function _gcSummonGateHtml(pack){
  let acc=pack.accent||'#4f8a52', acc2=pack.accent2||acc;
  let glyph=pack.id==='pack_1'?'門':pack.id==='pack_2'?'剣':pack.id==='pack_3'?'陣':'覇';
  let sil=_gcSpriteUrl(pack.silhouetteImg);
  return `<div class="gc-gate" style="--pk:${acc};--pk2:${acc2};">
    <div class="gc-gate-beam"></div>
    <div class="gc-gate-ring r1"></div>
    <div class="gc-gate-ring r2"></div>
    <div class="gc-gate-ring r3"></div>
    <div class="gc-gate-core">
      <span class="gc-gate-glyph">${glyph}</span>
      ${sil?`<img class="gc-gate-sil" src="${sil}" alt="" decoding="async">`:''}
    </div>
    <div class="gc-gate-floor"></div>
    <span class="gc-gate-anomaly">✦ ${getEffectiveUniqueRate()}% UNIQUE</span>
    <span class="gc-gate-tap">${L3('TAP GATE · RATES','ゲート詳細・確率','KETUK · PROBABILITAS')}</span>
  </div>`;
}

function _gcPassiveSlotsBarHtml(coins, compact){
  _gcEnsureState();
  let unlocked=shopData.gachaPassiveUnlocked;
  let slots=shopData.gachaPassiveSlots;
  let amp=_gcPassiveAmp();
  let rows=[0,1,2].map(i=>{
    let isOpen=i<unlocked;
    let cost=GACHA_PASSIVE_SLOT_COSTS[i]||0;
    if(!isOpen){
      let canBuy=i===unlocked&&coins>=cost;
      return `<div class="gc-pslot locked">
        <div class="gc-ps-idx">S${i+1}</div>
        <div class="gc-ps-body">
          <b>${L3('LOCKED SLOT','未解放スロット','SLOT TERKUNCI')}</b>
          <span>${i===unlocked?L3('Unlock to equip another character passive','解放してパッシブ枠を増やす','Buka untuk pasang 1 pasif tambahan'):L3('Unlock Slot 2 first','先にスロット2を解放','Buka Slot 2 lebih dulu')}</span>
        </div>
        ${i===unlocked
          ?`<button type="button" class="gc-ps-btn${canBuy?' buy':' short'}" data-action="unlockGachaPassiveSlot:${i}">${ipIcon('coin')} ${spN(cost)}</button>`
          :`<span class="gc-ps-locktag">LOCKED</span>`}
      </div>`;
    }
    let cid=slots[i];
    let it=(cid&&shopData.gachaOwned[cid]>0)?GACHA_ITEM_MAP[cid]:null;
    if(!it){
      return `<button type="button" class="gc-pslot empty" data-action="openGachaPassivePicker:${i}">
        <div class="gc-ps-idx">S${i+1}</div>
        <div class="gc-ps-plus">+</div>
        <div class="gc-ps-body">
          <b>${L3('EMPTY SLOT','空きスロット','SLOT KOSONG')}</b>
          <span>${L3('Tap to equip an owned character passive','タップしてキャラのパッシブを装備','Ketuk untuk pasang skill pasif karakter')}</span>
        </div>
      </button>`;
    }
    let tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
    return `<div class="gc-pslot filled${it.tier===5?' tier-u':''}" style="--tc:${tm.col};--tg:${tm.glow};">
      <div class="gc-ps-idx">S${i+1}</div>
      <div class="gc-ps-art" data-action="openGachaItemModal:${it.id}">${_gcItemArtHtml(it,'xs')}</div>
      <div class="gc-ps-body" data-action="openGachaPassivePicker:${i}">
        <b>${ipEsc(it.name)} <em>${ipEsc(it.passive.name)}</em></b>
        <span>${ipEsc(_gcPassiveDesc(it.passive))}</span>
      </div>
      <button type="button" class="gc-ps-swap" data-action="openGachaPassivePicker:${i}" aria-label="Change passive">⇄</button>
    </div>`;
  }).join('');
  return `<div class="gc-pbox${compact?' compact':''}">
    <div class="gc-pbox-h">
      <span>${L3('PASSIVE SKILL SLOTS','パッシブ枠','SLOT SKILL PASIF')} <b>${unlocked}/3</b></span>
      ${amp>1?`<em class="gc-pamp">🪞 ×${amp.toFixed(2)}</em>`:`<em>${L3('SLOT 1 FREE','枠1無料','SLOT 1 GRATIS')}</em>`}
    </div>
    <div class="gc-pslots">${rows}</div>
  </div>`;
}

/* ── Roster Showcase Stage Builder ── */
function _gcRosterStageHtml(it, idx, total, dirCls){
  let own=_gcIsOwned(it);
  let cnt=shopData.gachaOwned[it.id]||0;
  let tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
  let slotIdx=getGachaPassiveSlotIdx(it.id);
  let tierLbl=tm.short==='U'?'✦ UNIQUE':(tm.short+' · '+tm.en);
  let statusTxt=slotIdx>=0
    ?`ACTIVE · S${slotIdx+1}`
    :(own?`OWNED ×${Math.max(1,cnt)}`:L3('LOCKED','未所持','TERKUNCI'));
  let glyph=it.tier===5?'異':it.tier===4?'王':it.tier===3?'陣':it.tier===2?'霊':'兵';
  let heroSrc=_gcSpriteUrl(it.img);
  let heroImg=heroSrc
    ?`<img class="gc-img" src="${heroSrc}" alt="${ipEsc(own?it.name:'Locked character')}" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="gc-art-fb" style="display:none;color:${tm.col}">★</span>`
    :`<span class="gc-art-fb" style="color:${tm.col}">★</span>`;
  let passiveHtml=it.passive
    ?`<div class="gc-sc-pass${slotIdx>=0?' active':''}">
        <b>✦ ${ipEsc(it.passive.name)}</b>
        <span>${ipEsc(_gcPassiveDesc(it.passive))}</span>
      </div>`
    :'';
  let actHtml=own
    ?`<button type="button" class="gc-sc-act${slotIdx>=0?' on':''}" data-gc-eq="${it.id}">${slotIdx>=0?L3('UNEQUIP · S'+(slotIdx+1),'解除 · S'+(slotIdx+1),'LEPAS · S'+(slotIdx+1)):L3('EQUIP PASSIVE','パッシブ装備','PASANG PASIF')}</button>`
    :`<button type="button" class="gc-sc-act go-sum" data-action="setGachaTab:summon">${L3('SUMMON','召喚へ','SUMMON')}</button>`;
  return `<div id="gc-sc-stage" class="gc-sc-stage tier-${it.tier}${own?' own':' lock'}${dirCls?' '+dirCls:''}" style="--tc:${tm.col};--tg:${tm.glow};" data-char-id="${it.id}">
    <div class="gc-sc-flash"></div>
    <div class="gc-sc-hud">
      <div class="gc-sc-hl">
        <span class="gc-sc-tier">${tierLbl}</span>
        <span class="gc-sc-idx">${String(idx+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}</span>
      </div>
      <span class="gc-sc-st${slotIdx>=0?' eq':(own?' own':'')}">${statusTxt}</span>
    </div>
    <div class="gc-sc-arena">
      <button type="button" class="gc-sc-nav prev" data-gc-shift="-1" aria-label="Previous character">◄</button>
      <div class="gc-sc-visual">
        <div class="gc-sc-beam"></div>
        <div class="gc-sc-halo" aria-hidden="true">
          <span class="gc-sc-ring r1"></span>
          <span class="gc-sc-ring r2"></span>
          <span class="gc-sc-ring r3"></span>
          <span class="gc-sc-emblem">${glyph}</span>
        </div>
        <div class="gc-sc-floor"></div>
        <button type="button" class="gc-sc-hero" data-action="openGachaItemModal:${it.id}" aria-label="${ipEsc(own?it.name:'Character details')}">
          <div class="gc-art showcase">${heroImg}</div>
        </button>
      </div>
      <button type="button" class="gc-sc-nav next" data-gc-shift="1" aria-label="Next character">►</button>
    </div>
    <div class="gc-sc-info">
      <div class="gc-sc-id">
        <h3>${own?ipEsc(it.name):'???'}</h3>
        <span>${own?(ipEsc(it.job||'')+(it.region?' · '+ipEsc(it.region):'')):(ipEsc(it.region||'')+' · '+L3('UNCOLLECTED','未獲得','BELUM DIMILIKI'))}</span>
      </div>
      <div class="gc-sc-pass-row">
        ${passiveHtml}
        ${actHtml}
      </div>
    </div>
  </div>`;
}

function selectGachaRoster(charId, dir){
  let flt=_gcNormalizeRosterTier(window._gcFilter);
  let list=_gcRosterTierChars(flt);
  if(!list.length) return;
  let prevIdx=list.findIndex(c=>c.id===window._gcRosterId);
  let nextIdx=list.findIndex(c=>c.id===charId);
  if(nextIdx<0) return;
  let nextItem=list[nextIdx];
  let d=dir;
  if(d==null) d=(prevIdx>=0&&nextIdx!==prevIdx)?(nextIdx>prevIdx?1:-1):0;
  let dirCls=d<0?'enter-l':(d>0?'enter-r':'enter-c');
  window._gcRosterId=nextItem.id;
  let host=document.getElementById('gc-sc-host');
  if(host){
    host.innerHTML=_gcRosterStageHtml(nextItem, nextIdx, list.length, dirCls);
  }
  let rail=document.getElementById('gc-sc-rail');
  if(rail){
    let activeCard=null;
    rail.querySelectorAll('.gc-sc-card').forEach(card=>{
      let on=card.getAttribute('data-gc-pick-id')===nextItem.id;
      card.classList.toggle('active',on);
      card.setAttribute('aria-selected',on?'true':'false');
      if(on) activeCard=card;
    });
    if(activeCard){
      let targetLeft=activeCard.offsetLeft-(rail.clientWidth-activeCard.offsetWidth)/2;
      rail.scrollTo({left:Math.max(0,targetLeft),behavior:'smooth'});
    }
  }
  if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
}

function _wireGachaRoster(){
  if(typeof window._gcRosterKeyCleanup==='function'){
    window._gcRosterKeyCleanup();
    window._gcRosterKeyCleanup=null;
  }
  let root=document.getElementById('gc-roster-root');
  if(!root) return;
  let rail=document.getElementById('gc-sc-rail');
  let host=document.getElementById('gc-sc-host');
  if(rail){
    let activeCard=rail.querySelector('.gc-sc-card.active');
    if(activeCard){
      let left=activeCard.offsetLeft-(rail.clientWidth-activeCard.offsetWidth)/2;
      rail.scrollLeft=Math.max(0,left);
    }
  }

  let dragSuppressUntil=0;
  root.addEventListener('click',function(e){
    let eqBtn=e.target.closest('[data-gc-eq]');
    if(eqBtn){
      e.stopPropagation();
      quickEquipGachaPassive(eqBtn.getAttribute('data-gc-eq'));
      return;
    }
    let shiftBtn=e.target.closest('[data-gc-shift]');
    if(shiftBtn){
      e.stopPropagation();
      let list=_gcRosterTierChars(_gcNormalizeRosterTier(window._gcFilter));
      if(!list.length) return;
      let delta=parseInt(shiftBtn.getAttribute('data-gc-shift'),10)||1;
      let curIdx=Math.max(0,list.findIndex(c=>c.id===window._gcRosterId));
      let nextIdx=(curIdx+delta+list.length)%list.length;
      selectGachaRoster(list[nextIdx].id, delta);
      return;
    }
    let card=e.target.closest('[data-gc-pick-id]');
    if(card){
      if(Date.now()<dragSuppressUntil){ e.preventDefault(); e.stopPropagation(); return; }
      e.stopPropagation();
      let id=card.getAttribute('data-gc-pick-id');
      if(id&&id!==window._gcRosterId) selectGachaRoster(id);
    }
  });

  if(rail){
    let dragging=false, dragged=false, startX=0, startScroll=0, pid=null;
    rail.addEventListener('pointerdown',function(e){
      if(e.pointerType!=='mouse'||e.button!==0) return;
      dragging=true; dragged=false; pid=e.pointerId;
      startX=e.clientX; startScroll=rail.scrollLeft;
    });
    rail.addEventListener('pointermove',function(e){
      if(!dragging||e.pointerId!==pid) return;
      let dx=e.clientX-startX;
      if(!dragged&&Math.abs(dx)>6){
        dragged=true;
        rail.classList.add('dragging');
      }
      if(dragged){
        rail.scrollLeft=startScroll-dx;
      }
    });
    const endDrag=()=>{
      if(!dragging) return;
      dragging=false; pid=null;
      rail.classList.remove('dragging');
      if(dragged) dragSuppressUntil=Date.now()+140;
      dragged=false;
    };
    rail.addEventListener('pointerup',endDrag);
    rail.addEventListener('pointercancel',endDrag);
    rail.addEventListener('pointerleave',endDrag);
    rail.addEventListener('wheel',function(e){
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&rail.scrollWidth>rail.clientWidth){
        e.preventDefault();
        rail.scrollLeft+=e.deltaY;
      }
    },{passive:false});
  }

  if(host){
    let sx=0, sy=0, tracking=false;
    host.addEventListener('pointerdown',function(e){
      if(e.isPrimary===false) return;
      if(e.target.closest('button')) return;
      tracking=true; sx=e.clientX; sy=e.clientY;
    },{passive:true});
    host.addEventListener('pointerup',function(e){
      if(!tracking) return;
      tracking=false;
      let dx=e.clientX-sx, dy=e.clientY-sy;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){
        let list=_gcRosterTierChars(_gcNormalizeRosterTier(window._gcFilter));
        if(!list.length) return;
        let delta=dx<0?1:-1;
        let curIdx=Math.max(0,list.findIndex(c=>c.id===window._gcRosterId));
        let nextIdx=(curIdx+delta+list.length)%list.length;
        selectGachaRoster(list[nextIdx].id, delta);
      }
    },{passive:true});
    host.addEventListener('pointercancel',function(){ tracking=false; },{passive:true});
  }

  const onKey=function(e){
    if(!document.getElementById('gc-roster-root')){
      if(typeof window._gcRosterKeyCleanup==='function'){ window._gcRosterKeyCleanup(); window._gcRosterKeyCleanup=null; }
      return;
    }
    if(window._kotobaModalOpen) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      let list=_gcRosterTierChars(_gcNormalizeRosterTier(window._gcFilter));
      if(!list.length) return;
      let delta=e.key==='ArrowRight'?1:-1;
      let curIdx=Math.max(0,list.findIndex(c=>c.id===window._gcRosterId));
      let nextIdx=(curIdx+delta+list.length)%list.length;
      selectGachaRoster(list[nextIdx].id, delta);
    }
  };
  document.addEventListener('keydown',onKey);
  window._gcRosterKeyCleanup=function(){ document.removeEventListener('keydown',onKey); };
}

/* ── Main Gacha View Renderer ── */
function spGachaHtml(coins,isJP){
  _gcEnsureState();
  let tab=window._gcTab||'summon';
  let pack=GACHA_PACKS[window._gcPackIdx||0]||GACHA_PACKS[0];
  let slideCls=window._gcSlideDir==='l'?' slide-l':(window._gcSlideDir==='r'?' slide-r':'');
  window._gcSlideDir='';

  let ownedChars=GACHA_CHARACTERS.filter(c=>shopData.gachaOwned[c.id]>0).length;
  let uniqueChars=GACHA_CHARACTERS.filter(c=>c.tier===5&&shopData.gachaOwned[c.id]>0).length;

  let nav=`<div class="gc-top">
    <div class="gc-pills mm-pills">
      <button class="mm-pill${tab==='summon'?' on':''}" data-action="setGachaTab:summon">${L3('SUMMON','召喚','SUMMON')}</button>
      <button class="mm-pill${tab==='passive'?' on':''}" data-action="setGachaTab:passive">${L3('PASSIVE','パッシブ','PASIF')} (${shopData.gachaPassiveUnlocked}/3)</button>
      <button class="mm-pill${tab==='showroom'?' on':''}" data-action="setGachaTab:showroom">${L3('ROSTER','図鑑','KOLEKSI')} (${ownedChars}/100)</button>
      <button class="mm-pill${tab==='history'?' on':''}" data-action="setGachaTab:history">${L3('LOG','履歴','LOG')}</button>
    </div>
  </div>`;

  if(tab==='passive'){
    return nav
      +`<div class="gc-view-enter">`
      +_gcPassiveSlotsBarHtml(coins,false)
      +`<div class="mm-note2" style="margin-top:10px;">${L3('Every character carries a unique passive skill scaled by tier (Common → UNIQUE). Equip up to 3 different characters simultaneously! Tip: Equipping Akashic Mirror amplifies all active passives by +25% (+40% Evolved).','各キャラクターはティアに応じた固有パッシブを所持。異なるキャラを最大3体まで同時装備可能！八咫鏡装備中は効果+25%（進化時+40%）。','Setiap karakter punya skill pasif unik sesuai tier (Common → UNIQUE). Pasang hingga 3 karakter berbeda sekaligus! Tips: Memakai Akashic Mirror memperkuat semua pasif +25% (+40% saat Evolve).')}</div>`
      +`</div>`;
  }

  if(tab==='showroom'){
    let flt=_gcNormalizeRosterTier(window._gcFilter);
    window._gcFilter=flt;
    let list=_gcRosterTierChars(flt);
    let curIdx=list.findIndex(c=>c.id===window._gcRosterId);
    if(curIdx<0){
      let firstOwned=list.findIndex(c=>_gcIsOwned(c));
      curIdx=firstOwned>=0?firstOwned:0;
    }
    let cur=list[curIdx]||list[0];
    window._gcRosterId=cur?cur.id:null;
    let curTid=flt==='u'?5:Number(flt);
    let curTm=GACHA_TIER_META[curTid]||GACHA_TIER_META[1];
    let tierOwned=list.filter(c=>_gcIsOwned(c)).length;

    let pills=[
      ['1','T1',1], ['2','T2',2], ['3','T3',3], ['4','T4',4], ['u','UNIQUE',5]
    ].map(([k,lbl,tid])=>{
      let tm=GACHA_TIER_META[tid];
      let tOwned=GACHA_CHARACTERS.filter(c=>c.tier===tid&&shopData.gachaOwned[c.id]>0).length;
      return `<button type="button" class="mm-pill gc-tpill${flt===k?' on':''}${tid===5?' tier-u':''}" style="--tc:${tm.col};--tg:${tm.glow};" data-action="setGachaFilter:${k}"><span>${lbl}</span><em>${tOwned}/20</em></button>`;
    }).join('');

    let cards=list.map(it=>{
      let own=_gcIsOwned(it), tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
      let cnt=shopData.gachaOwned[it.id]||0;
      let eqSlot=getGachaPassiveSlotIdx(it.id);
      let isEq=eqSlot>=0;
      let isActive=cur&&it.id===cur.id;
      let topTag=isEq
        ?`<span class="gc-sc-eqdot">S${eqSlot+1}</span>`
        :(own?`<span class="gc-sc-cnt">×${Math.max(1,cnt)}</span>`:`<span class="gc-sc-locki">LOCK</span>`);
      return `<button type="button" role="option" aria-selected="${isActive?'true':'false'}" class="gc-sc-card${own?' own':' lock'}${isActive?' active':''}${it.tier===5?' tier-u':''}" style="--tc:${tm.col};--tg:${tm.glow};" data-gc-pick-id="${it.id}">
        <span class="gc-sc-ctop">${topTag}</span>
        ${_gcItemArtHtml(it,'rail')}
        <span class="gc-sc-cname">${own?ipEsc(it.name):'???'}</span>
      </button>`;
    }).join('');

    return nav+`<div class="gc-view-enter gc-roster-root" id="gc-roster-root">
      <div class="gc-flt gc-flt-tiers mm-pills">${pills}</div>
      <div class="gc-roster-sum"><span>${curTm.en} <b>${tierOwned}/${list.length}</b></span><span>${L3('TOTAL','合計','TOTAL')} <b>${ownedChars}/100</b> · UNIQUE <b>${uniqueChars}/20</b></span></div>
      <div id="gc-sc-host">${cur?_gcRosterStageHtml(cur,curIdx,list.length,''):''}</div>
      <div class="gc-sc-rail-wrap">
        <div class="gc-sc-rail" id="gc-sc-rail" role="listbox" aria-label="${L3('Character roster strip','キャラクター一覧','Daftar karakter')}">${cards}</div>
      </div>
    </div>`;
  }

  if(tab==='history'){
    let hist=shopData.gachaHistory||[];
    if(!hist.length){
      return nav+`<div class="gc-view-enter"><div class="mm-panel" style="text-align:center;padding:24px;color:var(--mm-dim);font-family:'Share Tech Mono',monospace;font-size:11px;">${L3('NO SUMMON RECORDS YET','召喚履歴がありません','BELUM ADA RIWAYAT SUMMON')}</div></div>`;
    }
    let rows=hist.map(h=>{
      let tm=GACHA_TIER_META[h.tier]||GACHA_TIER_META[1];
      let dt=new Date(h.ts);
      let timeStr=dt.toLocaleDateString()+' '+dt.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
      return `<div class="gc-hrow${h.tier===5?' tier-u':''}" style="--tc:${tm.col};" data-action="openGachaItemModal:${h.id}">
        <span class="gc-ht">${tm.short}</span>
        <div class="gc-hm">
          <b>${ipEsc(h.name)}</b>
          <i>${ipEsc(h.job||'')}${h.region?' · '+ipEsc(h.region):''} · ${timeStr}</i>
        </div>
        <span class="gc-hb ${h.isNew?'new':'dup'}">${h.isNew?'NEW':'+'+spN(h.dupCoins)}</span>
      </div>`;
    }).join('');
    return nav+`<div class="gc-view-enter"><div class="gc-hlist">${rows}</div></div>`;
  }

  // ── SUMMON TAB ──
  let effRates=getEffectivePackRates(pack);
  let uPts=getGachaUniquePoints();
  let uRate=effRates[5];
  let uBoost=uRate-1;
  let uSteps=Math.floor(uPts/GACHA_UNIQUE_PT_STEP);
  let uProg=uPts%GACHA_UNIQUE_PT_STEP;
  let uPctBar=Math.min(100,Math.round(uProg/GACHA_UNIQUE_PT_STEP*100));

  let dots=GACHA_PACKS.map((p,i)=>`<button type="button" class="gc-dot${i===(window._gcPackIdx||0)?' on':''}" data-action="setGachaPackIdx:${i}">${ipEsc(L3(p.en.split(' ')[0],p.jp,p.indo.replace('GERBANG ','').replace('SANCTUARY ','').replace('ALTAR ','')))}</button>`).join('');
  let rateRows=[1,2,3,4,5].map(t=>{
    let tm=GACHA_TIER_META[t], pct=effRates[t]||0;
    let pctTxt=Number.isInteger(pct)?pct+'%':pct.toFixed(1)+'%';
    return `<div class="gc-rate${t===5?' u':''}" style="--tc:${tm.col};">
      <span>${tm.short}</span>
      <div class="gc-rbar"><i style="width:${Math.min(100,Math.max(pct>0?3:0,pct))}%"></i></div>
      <b>${pctTxt}</b>
    </div>`;
  }).join('');

  let p1=pack.price, p5=pack.price*5;
  let t4Pity=shopData.gachaT4Pity||0;

  return nav+`<div class="gc-view-enter">
    ${_gcPassiveSlotsBarHtml(coins,true)}
    <div class="gc-stage${slideCls}" style="--pk:${pack.accent};--pk2:${pack.accent2};">
      <div class="gc-carousel">
        <button type="button" class="gc-nav" data-action="shiftGachaPack:-1" aria-label="Previous gate">◄</button>
        <div class="gc-center">
          <div class="gc-ptitle">${L3(pack.en,pack.jp,pack.indo)}</div>
          <div class="gc-psub">${L3(pack.subEn,pack.subJp,pack.subId)}</div>
          <div class="gc-gate-btn" role="button" tabindex="0" data-action="openGachaPackInfo:${pack.id}">
            ${_gcSummonGateHtml(pack)}
          </div>
          <div class="gc-pprice">${ipIcon('coin')} ${spN(p1)} <em>/ ×1 · +${pack.pts1} PT</em></div>
        </div>
        <button type="button" class="gc-nav" data-action="shiftGachaPack:1" aria-label="Next gate">►</button>
      </div>
      <div class="gc-dots">${dots}</div>
      <div class="gc-rates-box">
        <div class="gc-rates-h">
          <span>${L3('SUMMON RATES','召喚確率','PROBABILITAS')}</span>
          <em class="gc-pity-hot"><i class="gc-pity-dot"></i>T4 PITY ${t4Pity}/${GACHA_T4_PITY_MAX} · UNIQUE ${uRate}%</em>
        </div>
        <div class="gc-rates">${rateRows}</div>
        <div class="gc-upoints">
          <div class="gc-up-h">
            <span>✦ ${L3('UNIQUE RESONANCE','ユニーク共鳴','RESONANSI UNIQUE')} <b>${spN(uPts)}</b> PT${uBoost>0?` <em>(+${uBoost}% RATE)</em>`:''}</span>
            <i>${spN(uProg)}/${spN(GACHA_UNIQUE_PT_STEP)} → +${GACHA_UNIQUE_PT_RATE_BOOST}%</i>
          </div>
          <div class="gc-up-bar"><i style="width:${uRate>=100?100:uPctBar}%"></i></div>
          <div class="gc-up-sub">${L3(`Every 1,000 PT adds +${GACHA_UNIQUE_PT_RATE_BOOST}% UNIQUE rate. Always NEW · resets on UNIQUE hit.`,`1,000PTごとにユニーク率+${GACHA_UNIQUE_PT_RATE_BOOST}%・被りなし・排出時リセット。`,`Tiap 1.000 PT menambah +${GACHA_UNIQUE_PT_RATE_BOOST}% rate UNIQUE. Pasti BARU & reset saat dapat UNIQUE.`)}${uSteps>0?` · <b>${uSteps}× BOOST</b>`:''}</div>
        </div>
      </div>
      <div class="gc-pull-acts">
        <button type="button" class="gc-cta x1${coins>=p1?'':' short'}" data-action="openGachaPull:${pack.id}:1">
          <span class="gc-cta-top"><b>${L3('SUMMON ×1','1回召喚','SUMMON ×1')}</b><i>+${pack.pts1} PT</i></span>
          <span class="gc-cta-cost">${ipIcon('coin')} ${spN(p1)}</span>
        </button>
        <button type="button" class="gc-cta x5${coins>=p5?'':' short'}" data-action="openGachaPull:${pack.id}:5">
          <span class="gc-cta-top"><b>${L3('SUMMON ×5','5連召喚','SUMMON ×5')}</b><i>+${pack.pts5} PT</i></span>
          <span class="gc-cta-cost">${ipIcon('coin')} ${spN(p5)}</span>
        </button>
      </div>
    </div>
  </div>`;
}

/* ── Passive Slot Picker Modal ── */
function openGachaPassivePicker(slotIdx){
  _gcEnsureState();
  if(slotIdx<0||slotIdx>=shopData.gachaPassiveUnlocked) return;
  let old=document.getElementById('gc-pick-ov'); if(old) old.remove();
  let curId=shopData.gachaPassiveSlots[slotIdx]||null;
  let owned=GACHA_CHARACTERS.filter(c=>shopData.gachaOwned[c.id]>0).sort((a,b)=>b.tier-a.tier||a.name.localeCompare(b.name));
  let isJP=appLang==='jp';

  let listHtml=owned.length?owned.map(ch=>{
    let tm=GACHA_TIER_META[ch.tier]||GACHA_TIER_META[1];
    let inSlot=getGachaPassiveSlotIdx(ch.id);
    let isCur=ch.id===curId;
    return `<button type="button" class="gc-pick-row${isCur?' cur':''}${ch.tier===5?' tier-u':''}" style="--tc:${tm.col};" data-gc-pick="${ch.id}">
      <div class="gc-pick-art">${_gcItemArtHtml(ch,'xs')}</div>
      <div class="gc-pick-meta">
        <b>${ipEsc(ch.name)} <span class="gc-pick-tier">${tm.tag}</span></b>
        <i>${ipEsc(ch.passive.name)} — ${ipEsc(_gcPassiveDesc(ch.passive))}</i>
      </div>
      <span class="gc-pick-st">${isCur?'EQUIPPED':(inSlot>=0?'SLOT '+(inSlot+1):L3('EQUIP','装備','PASANG'))}</span>
    </button>`;
  }).join(''):`<div class="gc-pick-empty">${L3('Summon characters first to unlock passives!','まずキャラを召喚してパッシブを手に入れよう！','Summon karakter dulu untuk memakai skill pasif!')}</div>`;

  let ov=document.createElement('div');
  ov.id='gc-pick-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gc-pick-box" role="dialog" aria-modal="true">
    <div class="kl-box-h">
      <span class="kl-box-t">${L3(`PASSIVE SLOT ${slotIdx+1}`,`パッシブ枠 ${slotIdx+1}`,`SLOT PASIF ${slotIdx+1}`)}</span>
      <span class="kl-box-s">${owned.length} ${L3('OWNED','所持','DIMILIKI')}</span>
    </div>
    <div class="gc-pick-list">${listHtml}</div>
    <div class="kl-acts">
      ${curId?`<button type="button" class="mm-btn ghost" id="gc-pick-clr">✕ ${L3('UNEQUIP','解除','LEPAS')}</button>`:''}
      <button type="button" class="mm-btn dark" id="gc-pick-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gcpick'):(()=>ov.remove());
  ov.querySelectorAll('[data-gc-pick]').forEach(btn=>{
    btn.addEventListener('click',()=>{ close(); equipGachaPassive(slotIdx,btn.getAttribute('data-gc-pick')); });
  });
  let clr=ov.querySelector('#gc-pick-clr');
  if(clr) clr.addEventListener('click',()=>{ close(); equipGachaPassive(slotIdx,null); });
  ov.querySelector('#gc-pick-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Gate Info / Drop Pool Modal ── */
function openGachaPackInfo(packId){
  let pack=GACHA_PACKS.find(p=>p.id===packId)||GACHA_PACKS[0];
  let effRates=getEffectivePackRates(pack);
  let old=document.getElementById('gc-packinfo-ov'); if(old) old.remove();
  let isJP=appLang==='jp';
  let poolHtml=[5,4,3,2,1].map(t=>{
    let tm=GACHA_TIER_META[t], pct=effRates[t]||0;
    if(pct<=0) return '';
    let pctTxt=Number.isInteger(pct)?pct+'%':pct.toFixed(1)+'%';
    let list=GACHA_ITEMS.filter(it=>it.tier===t);
    return `<div class="gc-pi-head" style="color:${tm.col};"><span>${tm.en} · ${pctTxt}</span><em>${list.length} ${L3('ENTRIES','体','ITEM')}</em></div>
      <div class="gc-grid gc-drop-pool-grid">${list.map(it=>{
        let own=_gcIsOwned(it);
        return `<button type="button" class="gc-sitem${own?' own':' lock'}${t===5?' tier-u':''}" style="--tc:${tm.col};" data-action="openGachaItemModal:${it.id}">
          ${_gcItemArtHtml(it)}
          <span class="gc-sn">${own?ipEsc(it.name):'???'}</span>
          <span class="gc-st">${ipEsc(it.kind==='weapon'?'RELIC':it.kind==='effect'?'FX':it.kind==='sfx'?'SFX':(own?it.job:it.region))}</span>
        </button>`;
      }).join('')}</div>`;
  }).join('');

  let ov=document.createElement('div');
  ov.id='gc-packinfo-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gc-pibox" role="dialog" aria-modal="true" style="--pk:${pack.accent};">
    <div class="kl-box-h">
      <span class="kl-box-t">${L3(pack.en,pack.jp,pack.indo)}</span>
      <span class="kl-box-s">${spN(pack.price)} / ×1</span>
    </div>
    <p class="gc-pi-sub">${L3(`UNIQUE starts at 1% in every gate (+${GACHA_UNIQUE_PT_RATE_BOOST}% per 1,000 PT). Current: ${effRates[5]}%. Always NEW — no duplicates!`,`全ゲート基礎1%（1,000PTごとに+${GACHA_UNIQUE_PT_RATE_BOOST}%・現在${effRates[5]}%）。被りなし！`,`UNIQUE mulai 1% di semua gerbang (+${GACHA_UNIQUE_PT_RATE_BOOST}% tiap 1.000 PT). Saat ini: ${effRates[5]}%. Pasti BARU tanpa duplikat!`)}</p>
    <div class="gc-pi-scroll">${poolHtml}</div>
    <div class="kl-acts"><button type="button" class="mm-btn dark" id="gc-pi-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gcpi'):(()=>ov.remove());
  ov.querySelector('#gc-pi-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Character / Relic Dossier Modal ── */
function openGachaItemModal(itemId){
  let it=GACHA_ITEM_MAP[itemId];
  if(!it) return;
  let old=document.getElementById('gc-det-ov'); if(old) old.remove();
  let tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
  let own=_gcIsOwned(it), cnt=shopData.gachaOwned[it.id]||0;
  let isJP=appLang==='jp';
  let slotIdx=it.kind==='char'?getGachaPassiveSlotIdx(it.id):-1;
  let pHtml='';
  if(it.kind==='char'&&it.passive){
    pHtml=`<div class="gc-dpassive${slotIdx>=0?' on':''}" style="--tc:${tm.col};">
      <div class="gc-dp-h"><b>✦ ${ipEsc(it.passive.name)}</b><span>${slotIdx>=0?`ACTIVE · SLOT ${slotIdx+1}`:L3('PASSIVE SKILL','パッシブスキル','SKILL PASIF')}</span></div>
      <p>${ipEsc(_gcPassiveDesc(it.passive))}</p>
    </div>`;
  } else if(it.desc){
    pHtml=`<div class="gc-dpassive" style="--tc:${tm.col};"><p>${ipEsc(it.desc)}</p></div>`;
  }

  let acts='';
  if(own&&it.kind==='char'){
    acts+=`<button type="button" class="mm-btn ${slotIdx>=0?'ghost':'dark'}" id="gc-det-equip">${slotIdx>=0?L3('UNEQUIP PASSIVE','パッシブ解除','LEPAS PASIF'):L3('EQUIP PASSIVE','パッシブ装備','PASANG PASIF')}</button>`;
  }
  acts+=`<button type="button" class="mm-btn dark" id="gc-det-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button>`;

  let ov=document.createElement('div');
  ov.id='gc-det-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gc-dbox${it.tier===5?' tier-u':''}" role="dialog" aria-modal="true" style="--tc:${tm.col};--tg:${tm.glow};">
    <div class="kl-box-h">
      <span class="kl-box-t">${tm.en}</span>
      <span class="kl-box-s">${own?`OWNED ×${Math.max(1,cnt)}`:L3('LOCKED','未所持','BELUM DIMILIKI')}</span>
    </div>
    <div class="gc-dbody">
      <div class="gc-dstage">${_gcItemArtHtml(it,'detail')}</div>
      <div class="gc-dinfo">
        <h3>${ipEsc(it.name)}</h3>
        <div class="gc-dseries">
          <span class="gc-dseries-k">${L3('JOB','職業','JOB')}</span>
          <b>${ipEsc(it.job||'—')}</b>
        </div>
        <div class="gc-dseries">
          <span class="gc-dseries-k">${L3('REGION','地域','REGION')}</span>
          <b>${ipEsc(it.region||'—')}</b>
        </div>
      </div>
    </div>
    ${pHtml}
    <div class="kl-acts">${acts}</div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gcdet'):(()=>ov.remove());
  let eqBtn=ov.querySelector('#gc-det-equip');
  if(eqBtn) eqBtn.addEventListener('click',()=>{ quickEquipGachaPassive(it.id); close(); });
  ov.querySelector('#gc-det-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Cinematic Frosted-Blur Transparent Character Summon Sequence ── */
function openGachaPull(packId,count){
  _gcEnsureState();
  let pack=GACHA_PACKS.find(p=>p.id===packId)||GACHA_PACKS[0];
  let n=(Number(count)===5)?5:1;
  let totalCost=pack.price*n;
  if((shopData.coins||0)<totalCost){
    if(typeof showShopToast==='function') showShopToast('⚠ '+L3('NOT ENOUGH COINS','コイン不足','KOIN KURANG'),'#cc4444');
    return;
  }
  shopData.coins-=totalCost;
  let ptsPerRoll=(n===5)?(pack.pts5/5):(pack.pts1);
  let results=[];
  for(let i=0;i<n;i++) results.push(_gcRollOne(pack,ptsPerRoll));
  let gainedPts=results.reduce((s,r)=>s+(r.ptsDelta||0),0);
  let hitUnique=results.some(r=>r.ptsReset);
  let curPts=getGachaUniquePoints();
  let curURate=getEffectiveUniqueRate();
  if(typeof saveAllNow==='function') saveAllNow();
  if(typeof renderShop==='function') renderShop('gacha');

  let old=document.getElementById('gc-reveal-ov'); if(old) old.remove();
  let maxTier=Math.max(...results.map(r=>r.item.tier));
  let maxMeta=GACHA_TIER_META[maxTier]||GACHA_TIER_META[1];
  let isJP=appLang==='jp';
  let omenDur=maxTier===5?1450:maxTier===4?1080:maxTier===3?800:maxTier===2?580:430;
  let p1=pack.price, p5=pack.price*5;
  let balNow=shopData.coins||0;

  let ptsBadgeTxt=hitUnique
    ?`✦ UNIQUE HIT · ${L3('PT RESET','PTリセット','PT RESET')} (0)`
    :`+${gainedPts} PT · ${spN(curPts)} PT (${curURate}% U)`;

  let pedestalsHtml=results.map((r,idx)=>{
    let it=r.item, tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
    let canEquip=it.kind==='char'&&it.passive;
    let isEq=canEquip&&getGachaPassiveSlotIdx(it.id)>=0;
    return `<div class="gc-ped tier-${it.tier}" data-idx="${idx}" style="--tc:${tm.col};--tg:${tm.glow};">
      <div class="gc-ped-beam"></div>
      <div class="gc-ped-ring"></div>
      <div class="gc-ped-sprite" data-action="openGachaItemModal:${it.id}">${_gcItemArtHtml(it,n===1?'hero':'mini')}</div>
      <div class="gc-ped-base"></div>
      <div class="gc-ped-meta">
        <span class="gc-ped-tier">${tm.en}${r.pityHit?' · BOOST':''}</span>
        <b class="gc-ped-name">${ipEsc(it.name)}</b>
        <i class="gc-ped-sub">${ipEsc(it.job||'')}${n===1&&it.region?' · '+ipEsc(it.region):''}</i>
        ${n===1&&it.passive?`<div class="gc-ped-pass"><b>✦ ${ipEsc(it.passive.name)}</b><span>${ipEsc(_gcPassiveDesc(it.passive))}</span></div>`:''}
        <div class="gc-ped-foot">
          <span class="gc-res-tag ${r.isNew?'new':'dup'}">${r.isNew?'NEW':'+'+spN(r.dupCoins)}</span>
          ${n===1&&canEquip?`<button type="button" class="gc-ped-eq" data-ped-eq="${it.id}">${isEq?L3('EQUIPPED','装備中','TERPASANG'):L3('EQUIP PASSIVE','パッシブ装備','PASANG PASIF')}</button>`:''}
        </div>
      </div>
    </div>`;
  }).join('');

  let ov=document.createElement('div');
  ov.id='gc-reveal-ov';
  ov.className=`mm-root kl-ov gc-sum-ov t-${maxTier}`+(isJP?' mm-jp':'');
  ov.style.setProperty('--tc',maxMeta.col);
  ov.style.setProperty('--tg',maxMeta.glow);
  ov.innerHTML=`<div class="gc-sum-shell${n===5?' is-multi':''}" role="dialog" aria-modal="true">
    <div class="gc-sum-flash"></div>
    <header class="gc-sum-head">
      <div class="gc-sh-l">
        <b>${L3(pack.en,pack.jp,pack.indo)}</b>
        <span>${n===1?'×1 SUMMON':'×5 SUMMON'}</span>
      </div>
      <em class="gc-sh-pts${hitUnique?' reset':''}">${ptsBadgeTxt}</em>
    </header>

    <main class="gc-sum-arena">
      <div class="gc-omen-stage" id="gc-omen-stage">
        <div class="gc-omen-core" id="gc-omen-trigger" role="button" tabindex="0">
          <div class="gc-omen-ring a"></div>
          <div class="gc-omen-ring b"></div>
          <div class="gc-omen-ring c"></div>
          <div class="gc-omen-pillar"></div>
          <div class="gc-omen-sigil">${maxTier===5?'異':maxTier===4?'王':maxTier===3?'陣':maxTier===2?'霊':'召喚'}</div>
        </div>
        <div class="gc-omen-banner" id="gc-omen-banner">${maxTier===5?'// DIMENSIONAL ANOMALY : UNIQUE //':L3('TAP CORE TO SUMMON','コアをタップして召喚','KETUK INTI UNTUK SUMMON')}</div>
      </div>

      <div class="gc-ped-stage ${n===1?'single':'multi'}" id="gc-ped-stage" hidden>
        ${pedestalsHtml}
      </div>
    </main>

    <footer class="gc-sum-dock" id="gc-sum-dock">
      <button type="button" class="gc-dock-btn unleash" id="gc-sum-unleash"><b>✦ ${L3('SUMMON','召喚','SUMMON')}</b><span>${L3('UNLEASH CORE','コア解放','LEPASKAN INTI')}</span></button>
      <button type="button" class="gc-dock-btn skip" id="gc-sum-skip" hidden>${L3('SKIP ANIMATION ▸▸','スキップ ▸▸','LEWATI ▸▸')}</button>
      <div class="gc-dock-bar" id="gc-dock-bar" hidden>
        <button type="button" class="gc-dock-btn x1${balNow>=p1?'':' short'}" id="gc-sum-again1">
          <b>${L3('SUMMON ×1','1回召喚','SUMMON ×1')}</b>
          <span>${ipIcon('coin')} ${spN(p1)} · +${pack.pts1} PT</span>
        </button>
        <button type="button" class="gc-dock-btn x5${balNow>=p5?'':' short'}" id="gc-sum-again5">
          <b>${L3('SUMMON ×5','5連召喚','SUMMON ×5')}</b>
          <span>${ipIcon('coin')} ${spN(p5)} · +${pack.pts5} PT</span>
        </button>
        <button type="button" class="gc-dock-btn done" id="gc-sum-close"><b>✓ ${L3('DONE','完了','SELESAI')}</b></button>
      </div>
    </footer>
  </div>`;

  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gcrev'):(()=>ov.remove());
  let omenStage=ov.querySelector('#gc-omen-stage');
  let omenBtn=ov.querySelector('#gc-omen-trigger');
  let omenBanner=ov.querySelector('#gc-omen-banner');
  let pedStage=ov.querySelector('#gc-ped-stage');
  let unleashBtn=ov.querySelector('#gc-sum-unleash');
  let skipBtn=ov.querySelector('#gc-sum-skip');
  let dockBar=ov.querySelector('#gc-dock-bar');
  let again1=ov.querySelector('#gc-sum-again1');
  let again5=ov.querySelector('#gc-sum-again5');
  let closeBtn=ov.querySelector('#gc-sum-close');
  let started=false, timers=[], finished=false;

  const clearTimers=()=>{ timers.forEach(clearTimeout); timers=[]; };
  const finishAll=()=>{
    if(finished) return;
    finished=true;
    clearTimers();
    omenStage.hidden=true;
    pedStage.hidden=false;
    ov.querySelectorAll('.gc-ped').forEach(el=>el.classList.add('landed','revealed'));
    unleashBtn.hidden=true;
    skipBtn.hidden=true;
    dockBar.hidden=false;
  };

  const unleash=()=>{
    if(started) return;
    started=true;
    unleashBtn.hidden=true;
    skipBtn.hidden=false;
    omenStage.classList.add('charging');
    if(typeof _SFX!=='undefined'&&_SFX.gachaOmen) _SFX.gachaOmen(maxTier);
    if(maxTier>=3){
      timers.push(setTimeout(()=>omenStage.classList.add('escalate'),Math.round(omenDur*0.36)));
    }
    if(maxTier===5){
      omenBanner.textContent='// DIMENSIONAL ANOMALY : UNIQUE //';
      timers.push(setTimeout(()=>omenStage.classList.add('glitch'),Math.round(omenDur*0.48)));
    } else if(maxTier===4){
      omenBanner.textContent='// LEGENDARY RESONANCE //';
    } else {
      omenBanner.textContent=L3('CONVERGING...','収束中…','MEMANGGIL...');
    }
    timers.push(setTimeout(()=>{
      ov.classList.add('flash-hit');
      omenStage.hidden=true;
      pedStage.hidden=false;
      let peds=Array.from(ov.querySelectorAll('.gc-ped'));
      peds.forEach((ped,i)=>{
        let delay=i*(n===1?0:240);
        timers.push(setTimeout(()=>{
          let tier=results[i].item.tier;
          ped.classList.add('landed');
          if(typeof _SFX!=='undefined'&&_SFX.gachaLand) _SFX.gachaLand(tier);
          timers.push(setTimeout(()=>{
            ped.classList.add('revealed');
            if(i===peds.length-1) finishAll();
          },tier>=5?420:tier>=4?300:180));
        },delay));
      });
    },omenDur));
  };

  omenBtn.addEventListener('click',unleash);
  omenBtn.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); unleash(); } });
  unleashBtn.addEventListener('click',unleash);
  skipBtn.addEventListener('click',finishAll);
  again1.addEventListener('click',()=>{ clearTimers(); close(); openGachaPull(pack.id,1); });
  again5.addEventListener('click',()=>{ clearTimers(); close(); openGachaPull(pack.id,5); });
  closeBtn.addEventListener('click',()=>{ clearTimers(); close(); });
  ov.querySelectorAll('[data-ped-eq]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      let cid=btn.getAttribute('data-ped-eq');
      quickEquipGachaPassive(cid);
      btn.textContent=getGachaPassiveSlotIdx(cid)>=0?L3('EQUIPPED','装備中','TERPASANG'):L3('EQUIP PASSIVE','パッシブ装備','PASANG PASIF');
    });
  });
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape'){ clearTimers(); close(); } });
}

/* Safe wrapper so shop.js / boot calls stay seamless */
function _gcPreloadTopSprites(){
  try{
    GACHA_PACKS.forEach(p=>{ if(p.silhouetteImg){ let im=new Image(); im.src=_gcSpriteUrl(p.silhouetteImg); } });
  }catch(e){}
}

/* Delegate data-action clicks inside body-mounted Gacha modals (e.g. Gate Info pool & Summon pedestals) */
if(typeof document!=='undefined'&&!window._gcBodyActionWired){
  window._gcBodyActionWired=true;
  document.addEventListener('click',function(e){
    let ov=e.target&&e.target.closest?e.target.closest('#gc-reveal-ov,#gc-packinfo-ov,#gc-det-ov,#gc-pick-ov'):null;
    if(!ov) return;
    let btn=e.target.closest('[data-action]');
    if(!btn) return;
    let parts=btn.getAttribute('data-action').split(':');
    let act=parts[0], a1=parts[1];
    if(act==='openGachaItemModal'){
      e.stopPropagation();
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      openGachaItemModal(a1);
    }
  });
}
