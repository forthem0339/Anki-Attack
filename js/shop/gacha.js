/* ══════════════════════════════════════════════════════════════════════════════
   GACHA SYSTEM (js/shop/gacha.js)
   ──────────────────────────────────────────────────────────────────────────────
   PANDUAN EDIT PLACEHOLDER (mudah diubah nanti saat aset & nama final siap):
   1. GACHA_PACKS         → Atur nama kartu, kode, harga koin, & rate drop tiap tier.
   2. GACHA_BADGE_OVERRIDES → Isi nama, deskripsi, atau path gambar khusus per kode
      item (misal 'GC-T1-01': { name:'Chibi Neko', desc:'...', img:'...' }).
      Jika belum diisi di override, sistem otomatis memakai nama placeholder
      dengan kode yang rapi (GC-T1-01 .. GC-T4-20) dan mencoba memuat aset di:
      assets/shop/gacha/<id>.webp  (otomatis fallback ke ilustrasi vektor chibi
      jika file gambar belum ada).
   3. Weapon & Effect eksklusif gacha didefinisikan di:
      js/systems/items-achievements-missions.js (properti gachaOnly:true, code:'GC-WPN-...' / 'GC-FX-...').
   ══════════════════════════════════════════════════════════════════════════════ */

const GACHA_TIER_META={
  1:{id:1, tag:'T1', code:'TIER 1', en:'COMMON PLUSH',   jp:'ティア1 · ノーマル', indo:'TIER 1 · BIASA',   col:'#5a8a5e', bg:'rgba(90,138,94,.12)',  wpnTier:'C'},
  2:{id:2, tag:'T2', code:'TIER 2', en:'RARE CHIBI',     jp:'ティア2 · レア',     indo:'TIER 2 · LANGKA',  col:'#2a62a8', bg:'rgba(42,98,168,.12)',  wpnTier:'B'},
  3:{id:3, tag:'T3', code:'TIER 3', en:'EPIC FIGURINE',  jp:'ティア3 · エピック', indo:'TIER 3 · EPIK',    col:'#7a3fb0', bg:'rgba(122,63,176,.14)', wpnTier:'A'},
  4:{id:4, tag:'T4', code:'TIER 4', en:'LEGENDARY PRISM',jp:'ティア4 · レジェンド',indo:'TIER 4 · LEGENDA', col:'#d42b2b', bg:'rgba(212,43,43,.14)',  wpnTier:'S'}
};

const GACHA_PACKS=[
  {
    id:'pack_1', code:'GK-01', tierLabel:'EARLY TO MID',
    en:'STARTER PLUSH PACK', jp:'スターターパック', indo:'PAKET PEMULA',
    subEn:'Entry card pack · High Tier 1 rate', subJp:'入門カードパック · Tier 1 中心', subId:'Paket kartu pemula · Peluang Tier 1 tinggi',
    price:1250, accent:'#5a8a5e',
    rates:{1:85, 2:13, 3:2, 4:0}
  },
  {
    id:'pack_2', code:'GK-02', tierLabel:'MID GAME',
    en:'CHIBI COLLECTION PACK', jp:'ちびコレクション', indo:'PAKET KOLEKSI CHIBI',
    subEn:'Balanced mid-game pack · 1% Tier 4 chance', subJp:'中級カードパック · Tier 4 確率 1%', subId:'Paket menengah seimbang · 1% peluang Tier 4',
    price:5000, accent:'#2a62a8',
    rates:{1:60, 2:30, 3:9, 4:1}
  },
  {
    id:'pack_3', code:'GK-03', tierLabel:'MID TO LATE',
    en:'ARCANE FIGURINE PACK', jp:'アルカナパック', indo:'PAKET FIGURIN ARCANE',
    subEn:'High Tier 2/3 & Tier 3 Effect hunt', subJp:'上級カードパック · Tier 2/3 & 限定エフェクト', subId:'Peluang Tier 2/3 tinggi & buru Efek Tier 3',
    price:15000, accent:'#7a3fb0',
    rates:{1:30, 2:45, 3:18, 4:7}
  },
  {
    id:'pack_4', code:'GK-04', tierLabel:'END GAME',
    en:'APEX PRISM PACK', jp:'アペックスパック', indo:'PAKET PRISMA APEX',
    subEn:'Elite rates · Best odds for Tier 4 S-Weapon & FX', subJp:'最高峰パック · Tier 4 武器＆エフェクト狙い', subId:'Rate elit · Peluang terbaik Senjata S & Efek Tier 4',
    price:42500, accent:'#d42b2b',
    rates:{1:15, 2:35, 3:38, 4:12}
  }
];

/* Cashback koin untuk SEMUA item duplikat (Badge, Weapon, Effect) menyesuaikan Tier item yang didapat */
const GACHA_TIER_DUP_CASHBACK={1:375, 2:1500, 3:4500, 4:12750};
/* Pity khusus Tier 4: setiap kali dapat Tier 4 hingga ke-5 kalinya tanpa NEW, hit Tier 4 ke-5 pasti NEW (dan langsung reset jika dapat NEW lebih awal) */
const GACHA_T4_PITY_MAX=5;
/* Bonus XP badge dinonaktifkan */
const GACHA_XP_PER_BADGE=0;
const GACHA_BADGES_PER_TIER=20;

/* ── PLACEHOLDER OVERRIDES (isi nama/deskripsi/ikon custom per kode di sini nanti) ──
   Contoh:
   'GC-T1-01': { name:'Kitsune Plush', jp:'きつねぬいぐるみ', desc:'Boneka rubah chibi', col:'#d46a2b', img:'assets/shop/gacha/kitsune.webp' }
*/
const GACHA_BADGE_OVERRIDES={
  // Tambahkan custom data per kode di sini nanti
};

/* ── 80 KARAKTER GACHA (20 per tier, nomor 1–80 berurutan) ── */
const GACHA_CHARACTERS=[
  // Tier 1 (1–20)
  {no:1,  tier:1, name:'Mario',          series:'Super Mario',              kind:'custom'},
  {no:2,  tier:1, name:'Superman',       series:'DC Comics',                kind:'human', skin:'#f4c49e', hair:'#181c28', eye:'#1e74d4', collar:'#1c54b0', collar2:'#d42828', hs:'superman', es:'sharp', mo:'smile', cs:'superman'},
  {no:3,  tier:1, name:'Spider-Man',     series:'Marvel Comics',            kind:'custom'},
  {no:4,  tier:1, name:'SpongeBob',      series:'SpongeBob SquarePants',    kind:'custom'},
  {no:5,  tier:1, name:'Pikachu',        series:'Pokémon',                  kind:'custom'},
  {no:6,  tier:1, name:'Goku',           series:'Dragon Ball',              kind:'human', skin:'#f3bf96', hair:'#161820', eye:'#14161a', collar:'#ea6216', collar2:'#1b4298', hs:'goku', es:'sharp', mo:'grin', cs:'gi'},
  {no:7,  tier:1, name:'Mickey Mouse',   series:'Disney',                   kind:'custom'},
  {no:8,  tier:1, name:'Doraemon',       series:'Doraemon',                 kind:'custom'},
  {no:9,  tier:1, name:'Bugs Bunny',     series:'Looney Tunes',             kind:'custom'},
  {no:10, tier:1, name:'Sonic',          series:'Sonic the Hedgehog',       kind:'custom'},
  {no:11, tier:1, name:'Naruto',         series:'Naruto',                   kind:'human', skin:'#f6c59f', hair:'#f5cb38', eye:'#2590e8', collar:'#f06c22', collar2:'#1e222a', hs:'naruto', hat:'konoha', fm:'whiskers', es:'round', mo:'grin', cs:'zip'},
  {no:12, tier:1, name:'Darth Vader',    series:'Star Wars',                kind:'custom'},
  {no:13, tier:1, name:'Homer Simpson',  series:'The Simpsons',             kind:'custom'},
  {no:14, tier:1, name:'Luffy',          series:'One Piece',                kind:'human', skin:'#f2bf99', hair:'#171920', eye:'#171920', collar:'#d42828', collar2:'#f2bf99', hs:'luffy', hat:'straw', fm:'luffyScar', es:'round', mo:'bigGrin', cs:'vest'},
  {no:15, tier:1, name:'Buzz Lightyear', series:'Toy Story',                kind:'custom'},
  {no:16, tier:1, name:'Tom',            series:'Tom and Jerry',            kind:'custom'},
  {no:17, tier:1, name:'Shrek',          series:'Shrek',                    kind:'custom'},
  {no:18, tier:1, name:'Scooby-Doo',     series:'Scooby-Doo',               kind:'custom'},
  {no:19, tier:1, name:'Link',           series:'The Legend of Zelda',      kind:'human', skin:'#f7c9ac', hair:'#ecc444', eye:'#2694d8', collar:'#2b8a4b', collar2:'#ece8dc', hs:'link', hat:'link', fm:'elfEars', es:'sharp', mo:'smile', cs:'tunic'},
  {no:20, tier:1, name:'Rick',           series:'Rick and Morty',           kind:'human', skin:'#dbd3c4', hair:'#9dd5eb', eye:'#16181c', collar:'#f2f3f0', collar2:'#7fd4df', hs:'rick', fm:'rick', es:'rick', mo:'smirk', cs:'labcoat'},

  // Tier 2 (21–40)
  {no:21, tier:2, name:'Batman',         series:'DC Comics',                kind:'custom'},
  {no:22, tier:2, name:'Iron Man',       series:'Marvel Comics',            kind:'custom'},
  {no:23, tier:2, name:'Patrick Star',   series:'SpongeBob SquarePants',    kind:'custom'},
  {no:24, tier:2, name:'Yoda',           series:'Star Wars',                kind:'custom'},
  {no:25, tier:2, name:'Ash Ketchum',    series:'Pokémon',                  kind:'human', skin:'#f0be96', hair:'#181b22', eye:'#4a2c1c', collar:'#2262bd', collar2:'#f4f5f3', hs:'ash', hat:'ash', fm:'ashCheeks', es:'round', mo:'grin', cs:'zip'},
  {no:26, tier:2, name:'Morty',          series:'Rick and Morty',           kind:'human', skin:'#f6d2b4', hair:'#784c2c', eye:'#16181c', collar:'#f5d43b', collar2:'#f5d43b', hs:'morty', es:'wide', mo:'wobble', cs:'tee'},
  {no:27, tier:2, name:'Zoro',           series:'One Piece',                kind:'human', skin:'#ebbd98', hair:'#449e58', eye:'#28342e', collar:'#225233', collar2:'#1a1d20', hs:'zoro', fm:'zoroAll', es:'scarLeft', mo:'smirk', cs:'coat'},
  {no:28, tier:2, name:'Eren',           series:'Attack on Titan',          kind:'human', skin:'#f3c4a0', hair:'#4f3526', eye:'#28a47c', collar:'#366844', collar2:'#6c4a32', hs:'eren', es:'sharp', mo:'flat', cs:'scout'},
  {no:29, tier:2, name:'Light Yagami',   series:'Death Note',               kind:'human', skin:'#f7d0b4', hair:'#84502c', eye:'#a85020', collar:'#f4f5f3', collar2:'#c42828', hs:'light', es:'sharp', mo:'smirk', cs:'tie'},
  {no:30, tier:2, name:'Sasuke',         series:'Naruto',                   kind:'human', skin:'#f7d5be', hair:'#181c2e', eye:'#d42828', collar:'#26529c', collar2:'#f2f3f0', hs:'sasuke', es:'sharingan', mo:'flat', cs:'high'},
  {no:31, tier:2, name:'Saitama',        series:'One Punch Man',            kind:'human', skin:'#f7cfa8', hair:'#f7cfa8', eye:'#181a1c', collar:'#f0d22c', collar2:'#f4f5f3', hs:'bald', fm:'domeShine', es:'dot', mo:'flat', cs:'saitama'},
  {no:32, tier:2, name:'Edward Elric',   series:'Fullmetal Alchemist',      kind:'human', skin:'#f6cca8', hair:'#f0d242', eye:'#d99b18', collar:'#c42428', collar2:'#1b1e24', hs:'edward', es:'sharp', mo:'smirk', cs:'coat'},
  {no:33, tier:2, name:'Tanjiro',        series:'Demon Slayer',             kind:'human', skin:'#f4c5a2', hair:'#5e1f28', eye:'#9e242e', collar:'#2c7c4e', collar2:'#181b1e', hs:'tanjiro', fm:'tanjiro', es:'round', mo:'smile', cs:'tanjiro'},
  {no:34, tier:2, name:'Gojo Satoru',    series:'Jujutsu Kaisen',           kind:'human', skin:'#fae0ce', hair:'#eef3f8', eye:'#38b8ff', collar:'#1c2234', collar2:'#141824', hs:'gojo', hat:'gojo', es:'gojo', mo:'smirk', cs:'high'},
  {no:35, tier:2, name:'Kratos',         series:'God of War',               kind:'human', skin:'#e8e5df', hair:'#2a221f', eye:'#c48a1c', collar:'#5c3824', collar2:'#d4a432', hs:'bald', fm:'kratos', es:'sharp', mo:'frown', cs:'kratos'},
  {no:36, tier:2, name:'Geralt',         series:'The Witcher',              kind:'human', skin:'#e8cfc0', hair:'#e8ecf0', eye:'#e29e18', collar:'#242830', collar2:'#88909c', hs:'geralt', fm:'geralt', es:'mako', mo:'flat', cs:'armor'},
  {no:37, tier:2, name:'Finn',           series:'Adventure Time',           kind:'custom'},
  {no:38, tier:2, name:'Optimus Prime',  series:'Transformers',             kind:'custom'},
  {no:39, tier:2, name:'Lara Croft',     series:'Tomb Raider',              kind:'human', skin:'#f0be9a', hair:'#6e3622', eye:'#543222', collar:'#1e7e7e', collar2:'#543622', hs:'lara', fm:'lara', es:'glassesRed', mo:'smile', cs:'strap'},
  {no:40, tier:2, name:'Master Chief',   series:'Halo',                     kind:'custom'},

  // Tier 3 (41–60)
  {no:41, tier:3, name:'Levi',           series:'Attack on Titan',          kind:'human', skin:'#f6d8c4', hair:'#181c22', eye:'#5b6a7a', collar:'#366844', collar2:'#f4f5f3', hs:'levi', es:'half', mo:'flat', cs:'cravat'},
  {no:42, tier:3, name:'L',              series:'Death Note',               kind:'human', skin:'#faf1ea', hair:'#15171e', eye:'#15171e', collar:'#f4f5f3', collar2:'#d8dce0', hs:'l', fm:'lCircles', es:'wide', mo:'flat', cs:'tee'},
  {no:43, tier:3, name:'Nezuko',         series:'Demon Slayer',             kind:'human', skin:'#fae0ce', hair:'#1a181e', eye:'#f46898', collar:'#eb8ba8', collar2:'#8f2b4b', hs:'nezuko', hat:'nezukoClip', fm:'bamboo', es:'sparkle', mo:'none', cs:'kimono', hairTip:'#ec742c'},
  {no:44, tier:3, name:'Itadori Yuji',   series:'Jujutsu Kaisen',           kind:'human', skin:'#f5c5a2', hair:'#ee7e90', eye:'#a8622e', collar:'#1e2538', collar2:'#d02c36', hs:'itadori', fm:'sukuna', es:'round', mo:'grin', cs:'hoodie'},
  {no:45, tier:3, name:'Anya',           series:'Spy x Family',             kind:'human', skin:'#fce2d2', hair:'#f6a8c0', eye:'#28b06c', collar:'#1c1e26', collar2:'#e5b53a', hs:'anya', hat:'anya', fm:'blush', es:'starry', mo:'smile', cs:'eden'},
  {no:46, tier:3, name:'Denji',          series:'Chainsaw Man',             kind:'human', skin:'#f5cba6', hair:'#eed058', eye:'#a87e28', collar:'#f4f5f3', collar2:'#181b20', hs:'denji', es:'sharp', mo:'shark', cs:'denji'},
  {no:47, tier:3, name:'Killua',         series:'Hunter x Hunter',          kind:'human', skin:'#fae2d4', hair:'#e4eaf4', eye:'#247ce0', collar:'#1f2544', collar2:'#f4f5f3', hs:'killua', es:'cat', mo:'cat', cs:'turtleneck'},
  {no:48, tier:3, name:'Cloud Strife',   series:'Final Fantasy VII',        kind:'human', skin:'#f7d4bc', hair:'#f2d444', eye:'#28bef0', collar:'#222734', collar2:'#7c8490', hs:'cloud', es:'mako', mo:'flat', cs:'soldier'},
  {no:49, tier:3, name:'Joel',           series:'The Last of Us',           kind:'human', skin:'#e6b692', hair:'#4a3426', eye:'#543d2c', collar:'#526b44', collar2:'#342820', hs:'joel', fm:'joelBeard', es:'half', mo:'flat', cs:'flannel'},
  {no:50, tier:3, name:'Dante',          series:'Devil May Cry',            kind:'human', skin:'#f5d2be', hair:'#e6ecf2', eye:'#3c98d8', collar:'#b82028', collar2:'#22252c', hs:'dante', es:'sharp', mo:'smirk', cs:'coat'},
  {no:51, tier:3, name:'Mabel Pines',    series:'Gravity Falls',            kind:'human', skin:'#fae0c8', hair:'#6d4228', eye:'#181a1c', collar:'#e23b7c', collar2:'#f4d23c', hs:'mabel', hat:'mabel', fm:'blush', es:'sparkle', mo:'bigGrin', cs:'sweater'},
  {no:52, tier:3, name:'Sub-Zero',       series:'Mortal Kombat',            kind:'custom'},
  {no:53, tier:3, name:'2B',             series:'NieR: Automata',           kind:'human', skin:'#fcf1eb', hair:'#eef1f6', eye:'#181a1e', collar:'#181a1e', collar2:'#f2f3f0', hs:'b2', hat:'yorha', fm:'beautymark', es:'visor', mo:'flat', cs:'yorha'},
  {no:54, tier:3, name:'Jake',           series:'Adventure Time',           kind:'custom'},
  {no:55, tier:3, name:'Ezio',           series:'Assassin’s Creed',         kind:'custom'},
  {no:56, tier:3, name:'Arthur Morgan',  series:'Red Dead Redemption 2',    kind:'human', skin:'#eab690', hair:'#5c3c24', eye:'#387cb0', collar:'#8a6444', collar2:'#24588a', hs:'arthur', hat:'arthur', fm:'arthurBeard', es:'sharp', mo:'flat', cs:'kerchief'},
  {no:57, tier:3, name:'Ryu',            series:'Street Fighter',           kind:'human', skin:'#ecbd98', hair:'#382418', eye:'#2a1c14', collar:'#f4f5f3', collar2:'#d8dce0', hs:'ryu', hat:'ryu', es:'sharp', mo:'frown', cs:'gi'},
  {no:58, tier:3, name:'Kirito',         series:'Sword Art Online',         kind:'human', skin:'#fae0ce', hair:'#181b24', eye:'#3a404e', collar:'#1a1e28', collar2:'#b0b8c2', hs:'kirito', es:'sharp', mo:'flat', cs:'strap'},
  {no:59, tier:3, name:'Jinx',           series:'Arcane / League of Legends',kind:'human', skin:'#f2e2dc', hair:'#2888dc', eye:'#ea2a7e', collar:'#2a202e', collar2:'#d8a832', hs:'jinx', es:'sharp', mo:'smirk', cs:'halter'},
  {no:60, tier:3, name:'Spike Spiegel',  series:'Cowboy Bebop',             kind:'human', skin:'#f2c9ac', hair:'#20382b', eye:'#5c3824', collar:'#2858a2', collar2:'#e8c038', hs:'spike', es:'half', mo:'smirk', cs:'tie'},

  // Tier 4 (61–80)
  {no:61, tier:4, name:'Loid Forger',    series:'Spy x Family',             kind:'human', skin:'#f7d4bc', hair:'#edd468', eye:'#308cc0', collar:'#4b7254', collar2:'#a82a2a', hs:'loid', hat:'loid', es:'sharp', mo:'flat', cs:'tie'},
  {no:62, tier:4, name:'Power',          series:'Chainsaw Man',             kind:'human', skin:'#fae0ce', hair:'#f4b68e', eye:'#eaad18', collar:'#f4f5f3', collar2:'#c42828', hs:'power', hat:'horns', es:'power', mo:'fang', cs:'tie'},
  {no:63, tier:4, name:'Gon',            series:'Hunter x Hunter',          kind:'human', skin:'#f4c29a', hair:'#183026', eye:'#b2601e', collar:'#288c4e', collar2:'#d43838', hs:'gon', es:'sparkle', mo:'bigGrin', cs:'gon'},
  {no:64, tier:4, name:'Sephiroth',      series:'Final Fantasy VII',        kind:'human', skin:'#f8e8de', hair:'#dce2ec', eye:'#22b47c', collar:'#181a22', collar2:'#9aa2ae', hs:'sephiroth', es:'mako', mo:'flat', cs:'soldier'},
  {no:65, tier:4, name:'Ellie',          series:'The Last of Us',           kind:'human', skin:'#f4c6a6', hair:'#7a3e28', eye:'#3e8458', collar:'#8a3630', collar2:'#4a5248', hs:'ellie', fm:'ellieScar', es:'sharp', mo:'flat', cs:'tee'},
  {no:66, tier:4, name:'Vergil',         series:'Devil May Cry',            kind:'human', skin:'#f7ded2', hair:'#e2e8f2', eye:'#42a6e6', collar:'#204a90', collar2:'#e2c87a', hs:'vergil', es:'sharp', mo:'flat', cs:'cravat'},
  {no:67, tier:4, name:'Dipper Pines',   series:'Gravity Falls',            kind:'human', skin:'#fae0c8', hair:'#6d4228', eye:'#181a1c', collar:'#2a3c58', collar2:'#e66828', hs:'dipper', hat:'dipper', es:'round', mo:'smile', cs:'vest'},
  {no:68, tier:4, name:'Scorpion',       series:'Mortal Kombat',            kind:'custom'},
  {no:69, tier:4, name:'Megumin',        series:'KonoSuba',                 kind:'human', skin:'#fae0ce', hair:'#44281e', eye:'#dc2232', collar:'#9e222e', collar2:'#e0b034', hs:'megumin', hat:'megumin', fm:'blush', es:'sparkle', mo:'smirk', cs:'cape'},
  {no:70, tier:4, name:'Rem',            series:'Re:Zero',                  kind:'human', skin:'#fcf1eb', hair:'#68c2f4', eye:'#3088dc', collar:'#1e2028', collar2:'#f4f5f3', hs:'rem', hat:'rem', fm:'blush', es:'sparkle', mo:'smile', cs:'maid'},
  {no:71, tier:4, name:'Raiden',         series:'Metal Gear Rising',        kind:'custom'},
  {no:72, tier:4, name:'Kasumi',         series:'Dead or Alive',            kind:'human', skin:'#fae0ce', hair:'#ad4e24', eye:'#a45e20', collar:'#245eb8', collar2:'#f4f5f3', hs:'kasumi', hat:'kasumi', es:'sparkle', mo:'smile', cs:'tunic'},
  {no:73, tier:4, name:'Roxy',           series:'Mushoku Tensei',           kind:'human', skin:'#f7e4d8', hair:'#3a6cc6', eye:'#3868c0', collar:'#ebe6da', collar2:'#d8a832', hs:'roxy', hat:'roxy', es:'half', mo:'smile', cs:'cape'},
  {no:74, tier:4, name:'Rei Ayanami',    series:'Neon Genesis Evangelion',  kind:'human', skin:'#fcf2ee', hair:'#96caee', eye:'#d82838', collar:'#f4f5f3', collar2:'#24304a', hs:'rei', hat:'rei', es:'round', mo:'flat', cs:'plugsuit'},
  {no:75, tier:4, name:'Frieren',        series:'Frieren: Beyond Journey’s End',kind:'human', skin:'#fcf1eb', hair:'#edf0f6', eye:'#28947e', collar:'#f4f5f3', collar2:'#d8a832', hs:'frieren', fm:'frierenEars', es:'half', mo:'smile', cs:'mage'},
  {no:76, tier:4, name:'Sans',           series:'Undertale',                kind:'custom'},
  {no:77, tier:4, name:'Gilgamesh',      series:'Fate series',              kind:'human', skin:'#fae0cc', hair:'#f2ca38', eye:'#d82232', collar:'#d8a828', collar2:'#9a2228', hs:'gilgamesh', fm:'gilEar', es:'mako', mo:'smirk', cs:'armor'},
  {no:78, tier:4, name:'Lucy',           series:'Cyberpunk: Edgerunners',   kind:'human', skin:'#faf0ec', hair:'#eef0f6', eye:'#9e58dc', collar:'#1c1e26', collar2:'#e4e8ee', hs:'lucy', fm:'lucyEye', es:'half', mo:'flat', cs:'high', hairTip:'#f290bc', hairTip2:'#6ad8ee'},
  {no:79, tier:4, name:'9S',             series:'NieR: Automata',           kind:'human', skin:'#fcf1eb', hair:'#eef1f6', eye:'#181a1e', collar:'#1a1c22', collar2:'#f2f3f0', hs:'n9s', hat:'yorha', fm:'choker', es:'visor', mo:'smile', cs:'yorha'},
  {no:80, tier:4, name:'Mita',           series:'MiSide',                   kind:'human', skin:'#fce4de', hair:'#2b224e', eye:'#de2458', collar:'#264488', collar2:'#d42838', hs:'mita', hat:'mita', fm:'blush', es:'starry', mo:'smile', cs:'sailor'}
];

function _gcBuildBadgeCatalog(){
  let list=[];
  for(let i=0;i<GACHA_CHARACTERS.length;i++){
    let ch=GACHA_CHARACTERS[i];
    let tier=ch.tier;
    let tierIdx=((ch.no-1)%GACHA_BADGES_PER_TIER)+1;
    let tierNum=String(tierIdx).padStart(2,'0');
    let numStr=String(ch.no).padStart(2,'0');
    let tm=GACHA_TIER_META[tier]||GACHA_TIER_META[1];
    let code=`GC-T${tier}-${tierNum}`;
    let id=`gc_t${tier}_${tierNum}`;
    let ov=GACHA_BADGE_OVERRIDES[code]||{};
    list.push({
      id:id,
      code:code,
      no:ch.no,
      numStr:numStr,
      kind:'badge',
      tier:tier,
      name:ov.name||ch.name,
      jp:ov.jp||ch.name,
      series:ov.series||ch.series,
      charSpec:ch,
      desc:ov.desc||ch.series,
      col:ov.col||tm.col,
      img:ov.img||''
    });
  }
  return list;
}

const GACHA_BADGES=_gcBuildBadgeCatalog();

/* Gabungkan 80 Badge + 8 Weapon Gacha + 2 Effect Gacha menjadi 1 katalog terurut */
function getGachaCatalog(){
  let items=[...GACHA_BADGES];
  if(typeof WEAPON_ITEMS!=='undefined'){
    WEAPON_ITEMS.filter(w=>w.gachaOnly).forEach(w=>{
      items.push({
        id:w.id,
        code:w.code||('GC-WPN-'+w.id.toUpperCase()),
        kind:'weapon',
        tier:w.gachaTier||(w.tier==='S'?4:w.tier==='A'?3:w.tier==='B'?2:1),
        name:w.name,
        jp:w.name,
        desc:w.desc,
        buff:w.buff,
        icon:w.icon,
        col:GACHA_TIER_META[w.gachaTier||1].col,
        img:`assets/shop/weapon/${w.id}.webp`,
        ref:w
      });
    });
  }
  if(typeof EFFECT_ITEMS!=='undefined'){
    EFFECT_ITEMS.filter(e=>e.gachaOnly).forEach(e=>{
      items.push({
        id:e.id,
        code:e.code||('GC-FX-'+e.id.toUpperCase()),
        kind:'effect',
        tier:e.gachaTier||3,
        name:e.name,
        jp:e.name,
        desc:e.desc,
        buff:(e.preview||[]).join(' '),
        icon:e.icon,
        col:GACHA_TIER_META[e.gachaTier||3].col,
        img:`assets/shop/effect/${e.id}.webp`,
        ref:e
      });
    });
  }
  if(typeof SFX_ITEMS!=='undefined'){
    SFX_ITEMS.filter(s=>s.gachaOnly).forEach(s=>{
      items.push({
        id:s.id,
        code:s.code||('GC-SFX-'+s.id.toUpperCase()),
        kind:'sfx',
        tier:s.gachaTier||1,
        name:s.name,
        jp:s.name,
        desc:s.desc,
        buff:(s.model||'SFX')+' CLICK SFX',
        icon:s.icon,
        col:GACHA_TIER_META[s.gachaTier||1].col,
        img:'',
        ref:s
      });
    });
  }
  return items;
}

/* ── Helper Bonus XP dari Badge Gacha ── */
function _gcIsOwned(item){
  if(!item) return false;
  if(item.kind==='weapon') return !!(shopData.ownedWeapons&&shopData.ownedWeapons.includes(item.id))||!!(shopData.gachaOwned&&shopData.gachaOwned[item.id]);
  if(item.kind==='effect') return !!(shopData.ownedEffects&&shopData.ownedEffects.includes(item.id))||!!(shopData.gachaOwned&&shopData.gachaOwned[item.id]);
  if(item.kind==='sfx') return !!(shopData.ownedSfx&&shopData.ownedSfx.includes(item.id))||!!(shopData.gachaOwned&&shopData.gachaOwned[item.id]);
  return !!(shopData.gachaOwned&&shopData.gachaOwned[item.id]>0);
}
function _gcOwnedCount(item){
  if(!item) return 0;
  let c=(shopData.gachaOwned&&shopData.gachaOwned[item.id])||0;
  if(c===0&&_gcIsOwned(item)) return 1;
  return c;
}
function getGachaUniqueBadgeCount(){
  let owned=shopData.gachaOwned||{};
  let n=0;
  for(let i=0;i<GACHA_BADGES.length;i++){
    if((owned[GACHA_BADGES[i].id]||0)>0) n++;
  }
  return n;
}
function getGachaBadgeXpBonusPct(){
  return 0;
}
function getGachaBadgeXpMult(){
  return 1;
}

/* ── 2D Semi-3D (2.5D) Chibi Head SVG Shader & Bespoke 80-Character Sculpts ── */
let _gcSvgUid=0;
function _gcMixHex(a,b,t){
  const p=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const c1=p(a), c2=p(b);
  return '#'+[0,1,2].map(i=>Math.max(0,Math.min(255,Math.round(c1[i]+(c2[i]-c1[i])*t))).toString(16).padStart(2,'0')).join('');
}
function _gcRad(id,c0,c1,c2,cx='36%',cy='28%',r='68%'){
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0%" stop-color="${c0}"/><stop offset="56%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></radialGradient>`;
}
function _gcLin(id,c0,c1,c2,x1='0%',y1='0%',x2='18%',y2='100%'){
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0%" stop-color="${c0}"/><stop offset="52%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient>`;
}

const _GC_CUSTOM_HEADS={
  1:(p)=>`<defs>
      ${_gcRad(p+'s','#ffe0c4','#f7c196','#c8845c')}
      ${_gcRad(p+'r','#ff5b54','#d92525','#8c1014','38%','24%','72%')}
      ${_gcLin(p+'b','#2d72e0','#1b52ad','#102f68')}
      ${_gcLin(p+'m','#6e3c1b','#48250e','#281205')}
    </defs>
    <path d="M18 54 C20 45 44 45 46 54 Q32 58 18 54 Z" fill="#d92525"/>
    <path d="M21 54 L22 45 L42 45 L43 54 Q32 57 21 54 Z" fill="url(#${p}b)"/>
    <circle cx="24" cy="49" r="1.4" fill="#f7cf3a" stroke="none"/><circle cx="40" cy="49" r="1.4" fill="#f7cf3a" stroke="none"/>
    <path d="M25 45 Q32 50 39 45 L36 49 Q32 51 28 49 Z" fill="rgba(16,10,20,0.42)" stroke="none"/>
    <circle cx="16.5" cy="36" r="3.6" fill="url(#${p}s)"/><circle cx="47.5" cy="36" r="3.6" fill="url(#${p}s)"/>
    <path d="M16 35.5 Q17.5 34.5 17.5 37.5 M48 35.5 Q46.5 34.5 46.5 37.5" stroke="#a66848" stroke-width="1.1"/>
    <path d="M17.5 29 C17.5 18 46.5 18 46.5 29 C47 39 43 46.5 32 47.5 C21 46.5 17 39 17.5 29 Z" fill="url(#${p}s)"/>
    <path d="M18.5 31 L18.5 38 Q21 38.5 22 33 Z M45.5 31 L45.5 38 Q43 38.5 42 33 Z" fill="url(#${p}m)"/>
    <ellipse cx="26.5" cy="32.5" rx="2.3" ry="3.3" fill="#fff" stroke="#1a1522" stroke-width="1.1"/>
    <ellipse cx="37.5" cy="32.5" rx="2.3" ry="3.3" fill="#fff" stroke="#1a1522" stroke-width="1.1"/>
    <ellipse cx="26.8" cy="32.8" rx="1.4" ry="2" fill="#237ae0" stroke="none"/><ellipse cx="37.2" cy="32.8" rx="1.4" ry="2" fill="#237ae0" stroke="none"/>
    <circle cx="26.8" cy="33" r="0.8" fill="#12141a" stroke="none"/><circle cx="37.2" cy="33" r="0.8" fill="#12141a" stroke="none"/>
    <circle cx="25.9" cy="31.5" r="0.7" fill="#fff" stroke="none"/><circle cx="36.3" cy="31.5" r="0.7" fill="#fff" stroke="none"/>
    <path d="M23 28.5 Q26.5 27 29 28.5 M41 28.5 Q37.5 27 35 28.5" stroke="#48250e" stroke-width="1.6"/>
    <path d="M21 40.5 Q24.5 37.5 28 39.5 Q32 37.5 36 39.5 Q39.5 37.5 43 40.5 Q42 44.5 37 43.8 Q34.5 45 32 43.8 Q29.5 45 27 43.8 Q22 44.5 21 40.5 Z" fill="url(#${p}m)"/>
    <ellipse cx="32" cy="37.8" rx="4.4" ry="3.5" fill="url(#${p}s)"/>
    <ellipse cx="30.8" cy="36.6" rx="1.6" ry="0.9" fill="rgba(255,255,255,0.45)" stroke="none"/>
    <path d="M17 29.5 Q32 26 47 29.5 L47 31 Q32 27.5 17 31 Z" fill="rgba(20,8,16,0.28)" stroke="none"/>
    <path d="M15.5 28.5 C15.5 11.5 48.5 11.5 48.5 28.5 Z" fill="url(#${p}r)"/>
    <path d="M14.5 28.5 Q32 23 49.5 28.5 Q47.5 31.5 32 28.5 Q16.5 31.5 14.5 28.5 Z" fill="#a81316"/>
    <path d="M22 15 Q32 12 42 15" stroke="rgba(255,255,255,0.35)" stroke-width="1.6" fill="none"/>
    <circle cx="32" cy="20" r="5.6" fill="#fff" stroke="#9e1418" stroke-width="1.1"/>
    <path d="M29.4 22.3 L29.4 17.8 L32 20.8 L34.6 17.8 L34.6 22.3" stroke="#d92525" stroke-width="1.7" fill="none"/>`,

  3:(p)=>`<defs>
      ${_gcRad(p+'r','#ff5252','#d82224','#7a0d14','35%','28%','70%')}
      ${_gcLin(p+'b','#2e6ed8','#1d4da2','#0e285a')}
    </defs>
    <path d="M19 54 L23 45 L41 45 L45 54 Q32 57 19 54 Z" fill="url(#${p}b)"/>
    <path d="M26 45 L32 55 L38 45 Z" fill="url(#${p}r)"/>
    <path d="M24 45 Q32 50 40 45 L37 49 Q32 51 27 49 Z" fill="rgba(12,8,18,0.45)" stroke="none"/>
    <ellipse cx="32" cy="31.5" rx="15" ry="16" fill="url(#${p}r)"/>
    <ellipse cx="26" cy="21" rx="6" ry="2.8" transform="rotate(-18 26 21)" fill="rgba(255,255,255,0.22)" stroke="none"/>
    <g stroke="#1a1218" stroke-width="1.05" opacity="0.68" fill="none">
      <path d="M32 15.5 L32 47.5 M17 31.5 L47 31.5 M20.5 20.5 L43.5 42.5 M43.5 20.5 L20.5 42.5"/>
      <ellipse cx="32" cy="31.5" rx="5.2" ry="5.6"/><ellipse cx="32" cy="31.5" rx="10.5" ry="11.2"/>
    </g>
    <path d="M18.5 27.5 Q26 26.5 30 33.8 Q24 38 19.2 33.5 Z" fill="#18181c" stroke-width="1.5"/>
    <path d="M20.2 28.8 Q25.4 28.2 28.4 33.3 Q24 36.2 20.6 32.8 Z" fill="#f7fafc" stroke="none"/>
    <path d="M45.5 27.5 Q38 26.5 34 33.8 Q40 38 44.8 33.5 Z" fill="#18181c" stroke-width="1.5"/>
    <path d="M43.8 28.8 Q38.6 28.2 35.6 33.3 Q40 36.2 43.4 32.8 Z" fill="#f7fafc" stroke="none"/>
    <path d="M21.5 29.8 L25 30.5 M42.5 29.8 L39 30.5" stroke="#c8dcf0" stroke-width="1" opacity="0.8"/>`,

  4:(p)=>`<defs>
      ${_gcRad(p+'y','#fff475','#f5dc28','#bfa010','34%','26%','72%')}
      ${_gcLin(p+'t','#f03838','#d42424','#8a1014')}
    </defs>
    <path d="M19 46 L45 46 L47 54 L17 54 Z" fill="#f7f8f6"/>
    <path d="M19 46 L45 46 L45 48.5 Q32 49.5 19 48.5 Z" fill="rgba(16,12,20,0.22)" stroke="none"/>
    <path d="M29.5 46 L34.5 46 L33.5 54 L30.5 54 Z" fill="url(#${p}t)"/>
    <path d="M17 16 Q22 13 27 15.5 Q32 13.5 37 15.5 Q42 13 47 16 Q49.5 23 47.5 31 Q49.5 39 46 46 Q32 48.5 18 46 Q14.5 39 16.5 31 Q14.5 23 17 16 Z" fill="url(#${p}y)"/>
    <path d="M45.5 16.5 Q48.5 24 46.5 31 Q48.5 39 45.5 45.5" stroke="rgba(130,104,6,0.45)" stroke-width="2.2" fill="none"/>
    <circle cx="20" cy="21" r="1.9" fill="#c2aa12" stroke="none"/><circle cx="43.5" cy="22" r="1.6" fill="#c2aa12" stroke="none"/><circle cx="42.5" cy="40" r="2.1" fill="#c2aa12" stroke="none"/>
    <path d="M23 23.5 L22 20.5 M26.5 22.8 L26.5 19.5 M29.5 23.5 L30.5 20.5 M34.5 23.5 L33.5 20.5 M37.5 22.8 L37.5 19.5 M41 23.5 L42 20.5" stroke-width="1.3"/>
    <circle cx="26.5" cy="29.2" r="5" fill="#fff"/><circle cx="37.5" cy="29.2" r="5" fill="#fff"/>
    <circle cx="27.2" cy="29.2" r="2.3" fill="#2eaee8" stroke="#18548a" stroke-width="0.6"/><circle cx="36.8" cy="29.2" r="2.3" fill="#2eaee8" stroke="#18548a" stroke-width="0.6"/>
    <circle cx="27.2" cy="29.2" r="1.1" fill="#121416" stroke="none"/><circle cx="36.8" cy="29.2" r="1.1" fill="#121416" stroke="none"/>
    <circle cx="26.2" cy="28" r="0.9" fill="#fff" stroke="none"/><circle cx="35.8" cy="28" r="0.9" fill="#fff" stroke="none"/>
    <ellipse cx="21" cy="36" rx="2.4" ry="1.8" fill="#f07e70" stroke="none" opacity="0.65"/>
    <ellipse cx="43" cy="36" rx="2.4" ry="1.8" fill="#f07e70" stroke="none" opacity="0.65"/>
    <path d="M31 33 Q34 30.5 34.5 33.8 Q33.5 35.5 31 34.8" fill="#f5dc28"/>
    <path d="M22.5 37.5 Q32 43.5 41.5 37.5" fill="none"/>
    <rect x="28" y="39.5" width="3.3" height="3.4" rx="0.5" fill="#fff" stroke-width="1.2"/>
    <rect x="32.7" y="39.5" width="3.3" height="3.4" rx="0.5" fill="#fff" stroke-width="1.2"/>`,

  5:(p)=>`<defs>
      ${_gcRad(p+'y','#ffeb6b','#fbd228','#c88c0a','35%','28%','70%')}
      ${_gcRad(p+'c','#ff685c','#e5342f','#a61515','40%','35%','65%')}
    </defs>
    <path d="M21 25 L12.5 8.5 Q18.5 9.5 26.5 21.5 Z" fill="url(#${p}y)"/>
    <path d="M12.5 8.5 L19 11.2 L16.8 16 Z" fill="#181a1c" stroke="none"/>
    <path d="M43 25 L51.5 8.5 Q45.5 9.5 37.5 21.5 Z" fill="url(#${p}y)"/>
    <path d="M51.5 8.5 L45 11.2 L47.2 16 Z" fill="#181a1c" stroke="none"/>
    <path d="M16.5 36.5 C16 21 48 21 47.5 36.5 C48 48.5 41 51.5 32 51.5 C23 51.5 16 48.5 16.5 36.5 Z" fill="url(#${p}y)"/>
    <ellipse cx="26" cy="26" rx="6" ry="2.2" transform="rotate(-14 26 26)" fill="rgba(255,255,255,0.42)" stroke="none"/>
    <circle cx="24.2" cy="34.5" r="3" fill="#18141a" stroke="none"/><circle cx="39.8" cy="34.5" r="3" fill="#18141a" stroke="none"/>
    <circle cx="23.4" cy="33.3" r="1.15" fill="#fff" stroke="none"/><circle cx="39" cy="33.3" r="1.15" fill="#fff" stroke="none"/>
    <circle cx="25.2" cy="35.7" r="0.5" fill="#fff" stroke="none"/><circle cx="40.8" cy="35.7" r="0.5" fill="#fff" stroke="none"/>
    <circle cx="20.2" cy="40.5" r="3.6" fill="url(#${p}c)" stroke="none"/>
    <circle cx="43.8" cy="40.5" r="3.6" fill="url(#${p}c)" stroke="none"/>
    <polygon points="31,37 33,37 32,38.4" fill="#18141a" stroke="none"/>
    <path d="M29 41.5 Q32 45 35 41.5 Q32 42.2 29 41.5 Z" fill="#f0727a"/>
    <path d="M27.2 40.8 Q29.6 42.8 32 40.3 Q34.4 42.8 36.8 40.8" fill="none" stroke-width="1.5"/>`,

  7:(p)=>`<defs>
      ${_gcRad(p+'k','#3a3d46','#1b1d22','#0c0d10','34%','26%','72%')}
      ${_gcRad(p+'s','#ffe9d4','#fad9b8','#cfa07a','40%','35%','68%')}
    </defs>
    <path d="M19 54 L23 46 L41 46 L45 54 Q32 57 19 54 Z" fill="#d42b2b"/>
    <circle cx="17.5" cy="18.5" r="9.5" fill="url(#${p}k)"/>
    <circle cx="46.5" cy="18.5" r="9.5" fill="url(#${p}k)"/>
    <ellipse cx="14.5" cy="14" rx="3" ry="1.4" transform="rotate(-30 14.5 14)" fill="rgba(255,255,255,0.22)" stroke="none"/>
    <ellipse cx="43.5" cy="14" rx="3" ry="1.4" transform="rotate(-30 43.5 14)" fill="rgba(255,255,255,0.22)" stroke="none"/>
    <circle cx="32" cy="35" r="14.5" fill="url(#${p}k)"/>
    <path d="M20.5 34.5 Q20.5 24.5 27.5 24.5 Q30.5 24.5 32 28.2 Q33.5 24.5 36.5 24.5 Q43.5 24.5 43.5 34.5 Q43.5 47 32 47 Q20.5 47 20.5 34.5 Z" fill="url(#${p}s)"/>
    <ellipse cx="28.5" cy="32.5" rx="1.9" ry="3.4" fill="#fff" stroke="#181a1c" stroke-width="1"/>
    <ellipse cx="35.5" cy="32.5" rx="1.9" ry="3.4" fill="#fff" stroke="#181a1c" stroke-width="1"/>
    <ellipse cx="28.7" cy="33" rx="1.2" ry="2.2" fill="#181a1c" stroke="none"/><ellipse cx="35.3" cy="33" rx="1.2" ry="2.2" fill="#181a1c" stroke="none"/>
    <circle cx="28.1" cy="31.5" r="0.6" fill="#fff" stroke="none"/><circle cx="34.7" cy="31.5" r="0.6" fill="#fff" stroke="none"/>
    <ellipse cx="32" cy="37.8" rx="3.4" ry="2.2" fill="#181a1c" stroke="none"/>
    <ellipse cx="31" cy="37" rx="1.2" ry="0.6" fill="rgba(255,255,255,0.45)" stroke="none"/>
    <path d="M26 41.2 Q32 45.8 38 41.2" fill="none" stroke-width="1.6"/>`,

  8:(p)=>`<defs>
      ${_gcRad(p+'b','#4ec8f5','#189ad6','#0c5a8a','34%','24%','72%')}
      ${_gcRad(p+'w','#ffffff','#f4f6f7','#d4dbe0','42%','34%','70%')}
      ${_gcRad(p+'g','#ffe46b','#f2c230','#a8780a','35%','30%','68%')}
    </defs>
    <circle cx="32" cy="33" r="17.5" fill="url(#${p}b)"/>
    <ellipse cx="24" cy="20" rx="5.5" ry="2" transform="rotate(-24 24 20)" fill="rgba(255,255,255,0.34)" stroke="none"/>
    <path d="M17.5 36 Q17.5 23 32 23 Q46.5 23 46.5 36 Q46.5 48.2 32 48.2 Q17.5 48.2 17.5 36 Z" fill="url(#${p}w)"/>
    <ellipse cx="28" cy="24.5" rx="3.6" ry="4.4" fill="#fff"/><ellipse cx="36" cy="24.5" rx="3.6" ry="4.4" fill="#fff"/>
    <circle cx="29" cy="25" r="1.4" fill="#121416" stroke="none"/><circle cx="35" cy="25" r="1.4" fill="#121416" stroke="none"/>
    <circle cx="28.6" cy="24.2" r="0.5" fill="#fff" stroke="none"/><circle cx="34.6" cy="24.2" r="0.5" fill="#fff" stroke="none"/>
    <circle cx="32" cy="30" r="3.1" fill="#e02525"/>
    <circle cx="31" cy="29" r="0.9" fill="rgba(255,255,255,0.75)" stroke="none"/>
    <line x1="32" y1="33.1" x2="32" y2="40"/>
    <path d="M23 39 Q32 44.8 41 39" fill="none" stroke-width="1.5"/>
    <path d="M16 32 L25 33.5 M15 36 L25 36 M16 40 L25 38.5 M48 32 L39 33.5 M49 36 L39 36 M48 40 L39 38.5" stroke-width="1.3"/>
    <rect x="20" y="47.5" width="24" height="4" rx="2" fill="#d92525"/>
    <circle cx="32" cy="51.5" r="3.4" fill="url(#${p}g)"/>
    <line x1="29" y1="51.2" x2="35" y2="51.2" stroke-width="1.2"/>`,

  9:(p)=>`<defs>
      ${_gcRad(p+'g','#c2c8ce','#9aa1a8','#5d636a','35%','28%','72%')}
      ${_gcRad(p+'w','#ffffff','#f4f5f4','#cfd4d8','40%','35%','70%')}
    </defs>
    <path d="M24 23 Q19 9 23 8 Q27 9 29 22 Z" fill="url(#${p}g)"/>
    <path d="M24.5 21 Q22 12 24 11 Q26 12 27 21 Z" fill="#f092a6" stroke="none"/>
    <path d="M35 22 Q39 8 43 9 Q46 11 39 24 Z" fill="url(#${p}g)"/>
    <path d="M36 21 Q39 12 41.5 12 Q42.5 13 38.5 22 Z" fill="#f092a6" stroke="none"/>
    <path d="M17 37 Q19 22 32 22 Q45 22 47 37 Q49 41 44 43 Q41 49 32 49 Q23 49 20 43 Q15 41 17 37 Z" fill="url(#${p}g)"/>
    <path d="M19 39 Q22 35 27 36 Q32 33 37 36 Q42 35 45 39 Q44 48 32 48 Q20 48 19 39 Z" fill="url(#${p}w)"/>
    <ellipse cx="28" cy="31" rx="2.3" ry="3.3" fill="#fff"/><ellipse cx="36" cy="31" rx="2.3" ry="3.3" fill="#fff"/>
    <circle cx="28.5" cy="31.5" r="1.2" fill="#121416" stroke="none"/><circle cx="35.5" cy="31.5" r="1.2" fill="#121416" stroke="none"/>
    <circle cx="28" cy="30.4" r="0.5" fill="#fff" stroke="none"/><circle cx="35" cy="30.4" r="0.5" fill="#fff" stroke="none"/>
    <polygon points="30,36 34,36 32,38.6" fill="#f0728c"/>
    <path d="M25 40.5 Q32 44.5 39 40.5" fill="none" stroke-width="1.5"/>
    <rect x="29.5" y="42" width="2.4" height="3.2" fill="#fff" stroke-width="1.1"/><rect x="32.1" y="42" width="2.4" height="3.2" fill="#fff" stroke-width="1.1"/>
    <path d="M14 38 L22 39 M14 41 L22 41 M50 38 L42 39 M50 41 L42 41" stroke-width="1.2"/>`,

  10:(p)=>`<defs>
      ${_gcRad(p+'b','#4294ff','#1c64d4','#0c327c','35%','28%','70%')}
      ${_gcRad(p+'s','#ffe2c2','#f4c596','#c48c58','40%','35%','68%')}
    </defs>
    <path d="M19 24 L9 21 L18 32 L8.5 34 L19 40 Z" fill="url(#${p}b)"/>
    <path d="M45 24 L55 21 L46 32 L55.5 34 L45 40 Z" fill="url(#${p}b)"/>
    <path d="M19 24 L17 13 L27 20 Z" fill="url(#${p}b)"/><path d="M20.5 22 L19.5 16 L24.5 20.5 Z" fill="url(#${p}s)" stroke="none"/>
    <path d="M45 24 L47 13 L37 20 Z" fill="url(#${p}b)"/><path d="M43.5 22 L44.5 16 L39.5 20.5 Z" fill="url(#${p}s)" stroke="none"/>
    <circle cx="32" cy="34" r="15" fill="url(#${p}b)"/>
    <ellipse cx="26" cy="23" rx="5" ry="2" transform="rotate(-15 26 23)" fill="rgba(255,255,255,0.28)" stroke="none"/>
    <path d="M21.5 29 Q27 23 32 28 Q37 23 42.5 29 Q42.5 37.5 32 37.5 Q21.5 37.5 21.5 29 Z" fill="#fff"/>
    <ellipse cx="28.5" cy="31.5" rx="1.9" ry="2.9" fill="#26a84c" stroke="none"/><ellipse cx="35.5" cy="31.5" rx="1.9" ry="2.9" fill="#26a84c" stroke="none"/>
    <circle cx="28.5" cy="31.5" r="1" fill="#121416" stroke="none"/><circle cx="35.5" cy="31.5" r="1" fill="#121416" stroke="none"/>
    <circle cx="27.8" cy="30.2" r="0.6" fill="#fff" stroke="none"/><circle cx="34.8" cy="30.2" r="0.6" fill="#fff" stroke="none"/>
    <ellipse cx="32" cy="42" rx="11.2" ry="6.5" fill="url(#${p}s)"/>
    <ellipse cx="32" cy="37.4" rx="2.5" ry="1.6" fill="#121416" stroke="none"/>
    <ellipse cx="31.2" cy="36.8" rx="0.8" ry="0.4" fill="rgba(255,255,255,0.55)" stroke="none"/>
    <path d="M28 43 Q34 45 38.5 41.5" fill="none" stroke-width="1.6"/>`,

  12:(p)=>`<defs>
      ${_gcRad(p+'k','#464b56','#20232a','#0b0c0f','32%','22%','74%')}
      ${_gcLin(p+'m','#a8b0bc','#666d78','#2a2e35')}
    </defs>
    <path d="M17 24 C17 10 47 10 47 24 L53.5 45.5 L43 52.5 L21 52.5 L10.5 45.5 Z" fill="url(#${p}k)"/>
    <path d="M23 15 Q30 12 37 15" stroke="rgba(255,255,255,0.28)" stroke-width="2.2" fill="none"/>
    <path d="M16 42 L20 26 Q32 20 44 26 L48 42" fill="none" stroke="#5c626e" stroke-width="1.5"/>
    <path d="M21 29 L30 31.5 L28 36 L20 35 Z" fill="#0d0e11"/><path d="M43 29 L34 31.5 L36 36 L44 35 Z" fill="#0d0e11"/>
    <path d="M22 30.8 L27.5 32.2 M42 30.8 L36.5 32.2" stroke="rgba(255,255,255,0.45)" stroke-width="1.1"/>
    <polygon points="32,36.5 39.5,48.5 24.5,48.5" fill="url(#${p}m)" stroke="#121416" stroke-width="1.4"/>
    <path d="M28 47 L28 43 M32 47 L32 40 M36 47 L36 43" stroke="#181a1f" stroke-width="1.6"/>`,

  13:(p)=>`<defs>
      ${_gcRad(p+'y','#ffe66a','#f7d228','#c49a0c','36%','26%','72%')}
      ${_gcRad(p+'m','#ecc492','#d4a874','#9e7242','38%','32%','70%')}
    </defs>
    <path d="M21 53 L24 46 L40 46 L43 53 Z" fill="#f4f5f3"/>
    <path d="M20 28 C20 12 44 12 44 28 L44 43 C44 50 20 50 20 43 Z" fill="url(#${p}y)"/>
    <ellipse cx="26" cy="18" rx="4" ry="1.8" transform="rotate(-18 26 18)" fill="rgba(255,255,255,0.35)" stroke="none"/>
    <path d="M26 14 Q29 9 32 13 Q35 9 38 14" fill="none" stroke-width="1.5"/>
    <path d="M19 32 L21 29 L23 33 L24 30" fill="none" stroke-width="1.4"/>
    <circle cx="27.5" cy="30" r="4.8" fill="#fff"/><circle cx="36.5" cy="30" r="4.8" fill="#fff"/>
    <circle cx="27.5" cy="30" r="1.2" fill="#121416" stroke="none"/><circle cx="36.5" cy="30" r="1.2" fill="#121416" stroke="none"/>
    <ellipse cx="32" cy="42.5" rx="10" ry="7.2" fill="url(#${p}m)"/>
    <path d="M31 34 Q35.2 34 35.2 36.5 Q35.2 38.5 31 38.5" fill="#f7d228"/>
    <path d="M26 42.5 Q32 46 38 42.5" fill="none" stroke-width="1.6"/>`,

  15:(p)=>`<defs>
      ${_gcRad(p+'s','#ffe2c6','#f5c6a0','#c48b60','38%','30%','70%')}
      ${_gcRad(p+'p','#9b64d2','#703ea2','#421c6a','35%','28%','72%')}
    </defs>
    <path d="M17 54 L21 44 L43 44 L47 54 Q32 57 17 54 Z" fill="#f4f5f2"/>
    <path d="M20 46 L44 46" stroke="#7ec438" stroke-width="4.2"/>
    <circle cx="27" cy="51" r="1.2" fill="#e5342f" stroke="none"/><circle cx="32" cy="51" r="1.2" fill="#2589d8" stroke="none"/>
    <path d="M16 32 C16 14 48 14 48 32 L45 48 Q32 51 19 48 Z" fill="url(#${p}p)"/>
    <ellipse cx="32" cy="34" rx="11.5" ry="12" fill="url(#${p}s)"/>
    <path d="M23 27 L29.5 28.5 M41 27 L34.5 28.5" stroke-width="2"/>
    <circle cx="26.5" cy="31.5" r="1.8" fill="#1d4f9c" stroke="none"/><circle cx="37.5" cy="31.5" r="1.8" fill="#1d4f9c" stroke="none"/>
    <circle cx="25.9" cy="30.8" r="0.6" fill="#fff" stroke="none"/><circle cx="36.9" cy="30.8" r="0.6" fill="#fff" stroke="none"/>
    <path d="M27 38 Q32 41 37 38" fill="none" stroke-width="1.6"/>
    <path d="M31 42.5 Q33.5 42.5 33 44 Q31.5 44.5 31.5 43.2" fill="none" stroke-width="1.2"/>`,

  16:(p)=>`<defs>
      ${_gcRad(p+'c','#8ca4be','#687e94','#3e4e60','35%','28%','72%')}
      ${_gcRad(p+'w','#ffffff','#f2f4f5','#cfd6dc','40%','35%','70%')}
    </defs>
    <path d="M18 25 L15 9 L27 19 Z" fill="url(#${p}c)"/><path d="M18.5 22 L17 13 L24 19 Z" fill="#eab2be" stroke="none"/>
    <path d="M46 25 L49 9 L37 19 Z" fill="url(#${p}c)"/><path d="M45.5 22 L47 13 L40 19 Z" fill="#eab2be" stroke="none"/>
    <ellipse cx="32" cy="34" rx="15" ry="14" fill="url(#${p}c)"/>
    <path d="M28 19 L30 14 L32 19 L34 15 L36 20" fill="url(#${p}c)"/>
    <path d="M19 37 Q24 33 32 36 Q40 33 45 37 Q44 48 32 48 Q20 48 19 37 Z" fill="url(#${p}w)"/>
    <ellipse cx="26.5" cy="30" rx="3" ry="3.8" fill="#e6eb70"/><ellipse cx="37.5" cy="30" rx="3" ry="3.8" fill="#e6eb70"/>
    <ellipse cx="26.8" cy="30" rx="1.1" ry="2.4" fill="#121416" stroke="none"/><ellipse cx="37.2" cy="30" rx="1.1" ry="2.4" fill="#121416" stroke="none"/>
    <circle cx="26.1" cy="28.6" r="0.6" fill="#fff" stroke="none"/><circle cx="36.5" cy="28.6" r="0.6" fill="#fff" stroke="none"/>
    <polygon points="30,36 34,36 32,38.8" fill="#eb8a9e"/>
    <path d="M27 42 Q32 45 37 42" fill="none" stroke-width="1.6"/>
    <path d="M14 38 L22 39 M14 42 L22 41 M50 38 L42 39 M50 42 L42 41" stroke-width="1.2"/>`,

  17:(p)=>`<defs>
      ${_gcRad(p+'g','#b2dc62','#85ae40','#4f6e1c','36%','28%','72%')}
    </defs>
    <path d="M20 54 L23 46 L41 46 L44 54 Z" fill="#e8e2d0"/>
    <path d="M20 46 L26 46 L25 54 L19 54 Z M44 46 L38 46 L39 54 L45 54 Z" fill="#5e432b"/>
    <path d="M18 28 Q10.5 23 10.5 18.5 Q15 18.5 20 25 Z" fill="url(#${p}g)"/>
    <path d="M46 28 Q53.5 23 53.5 18.5 Q49 18.5 44 25 Z" fill="url(#${p}g)"/>
    <ellipse cx="32" cy="32" rx="15" ry="16" fill="url(#${p}g)"/>
    <path d="M23 26 Q27 24 29.5 26.5 M41 26 Q37 24 34.5 26.5" fill="none" stroke-width="2"/>
    <circle cx="26.5" cy="30" r="2.6" fill="#fff"/><circle cx="37.5" cy="30" r="2.6" fill="#fff"/>
    <circle cx="26.5" cy="30" r="1.4" fill="#5c3d22" stroke="none"/><circle cx="37.5" cy="30" r="1.4" fill="#5c3d22" stroke="none"/>
    <circle cx="26" cy="29.3" r="0.5" fill="#fff" stroke="none"/><circle cx="37" cy="29.3" r="0.5" fill="#fff" stroke="none"/>
    <ellipse cx="32" cy="35" rx="3.6" ry="2.5" fill="#769c38"/>
    <path d="M23 40 Q32 46.5 41 40 Q32 41.5 23 40 Z" fill="#fff"/>`,

  18:(p)=>`<defs>
      ${_gcRad(p+'b','#c6824b','#985f30','#5a3414','36%','28%','72%')}
      ${_gcRad(p+'g','#ffe46b','#f5cd2f','#a8800c','35%','30%','68%')}
    </defs>
    <path d="M19 26 Q13 28 13 38 Q16 40 20 33 Z" fill="#543318"/>
    <path d="M45 26 Q51 28 51 38 Q48 40 44 33 Z" fill="#543318"/>
    <ellipse cx="32" cy="32" rx="14" ry="15" fill="url(#${p}b)"/>
    <ellipse cx="32" cy="38.5" rx="10" ry="6.5" fill="#b87844"/>
    <circle cx="26.5" cy="28" r="2.8" fill="#fff"/><circle cx="37.5" cy="28" r="2.8" fill="#fff"/>
    <circle cx="26.8" cy="28" r="1.3" fill="#121416" stroke="none"/><circle cx="37.2" cy="28" r="1.3" fill="#121416" stroke="none"/>
    <ellipse cx="32" cy="35.5" rx="3.6" ry="2.4" fill="#181a1c" stroke="none"/>
    <ellipse cx="31" cy="34.8" rx="1" ry="0.5" fill="rgba(255,255,255,0.45)" stroke="none"/>
    <path d="M26 41 Q32 45 38 41" fill="none" stroke-width="1.6"/>
    <path d="M30 43.2 Q32 46.8 34 43.2" fill="#f0728a"/>
    <rect x="21" y="46.5" width="22" height="4.5" rx="2" fill="#22a6b3"/>
    <polygon points="32,48 35.8,52.2 32,56.5 28.2,52.2" fill="url(#${p}g)"/>`,

  21:(p)=>`<defs>
      ${_gcRad(p+'k','#404552','#20232a','#0b0c10','34%','24%','72%')}
      ${_gcRad(p+'s','#ffe0c4','#f2c39d','#bf865c','40%','35%','68%')}
    </defs>
    <path d="M16 54 L21 45 L43 45 L48 54 Q32 57 16 54 Z" fill="#181a20"/>
    <path d="M18 32 L16.5 10.5 L25 22 Q32 19 39 22 L47.5 10.5 L46 32 Q46 47 32 47 Q18 47 18 32 Z" fill="url(#${p}k)"/>
    <path d="M22 36 Q32 38 42 36 Q42 46 32 46.5 Q22 46 22 36 Z" fill="url(#${p}s)"/>
    <polygon points="22,28 29,30.5 23,32" fill="#fff" stroke="none"/>
    <polygon points="42,28 35,30.5 41,32" fill="#fff" stroke="none"/>
    <line x1="28.5" y1="41.5" x2="35.5" y2="41.5" stroke-width="1.8"/>`,

  22:(p)=>`<defs>
      ${_gcRad(p+'r','#f54242','#c42020','#6b0b0e','34%','24%','74%')}
      ${_gcLin(p+'g','#ffe875','#f0ba2e','#a8740a')}
    </defs>
    <path d="M20 54 L23 45 L41 45 L44 54 Z" fill="url(#${p}r)"/>
    <circle cx="32" cy="50" r="3" fill="#6ee7ff" stroke="#185480" stroke-width="1"/>
    <path d="M18 30 C18 14 46 14 46 30 L43 44 Q32 48 21 44 Z" fill="url(#${p}r)"/>
    <path d="M22 25 L26 20 L28 25 L36 25 L38 20 L42 25 L41 40 L36 44 L28 44 L23 40 Z" fill="url(#${p}g)"/>
    <rect x="24" y="29" width="5.6" height="2.7" fill="#82f2ff" stroke="#121416" stroke-width="1.1"/>
    <rect x="34.4" y="29" width="5.6" height="2.7" fill="#82f2ff" stroke="#121416" stroke-width="1.1"/>
    <line x1="28" y1="39.5" x2="36" y2="39.5" stroke-width="1.4"/>`,

  23:(p)=>`<defs>
      ${_gcRad(p+'p','#ffc2c8','#f2969f','#b8545e','36%','28%','72%')}
    </defs>
    <path d="M21 54 L23 48 L41 48 L43 54 Z" fill="#8bc34a"/>
    <path d="M24 49 L27 52.5 M36 49 L39 52.5" stroke="#7a3fb0" stroke-width="2.2"/>
    <path d="M17 44 Q18 27 27 12.5 Q32 8.5 37 12.5 Q46 27 47 44 Q47 49 32 49 Q17 49 17 44 Z" fill="url(#${p}p)"/>
    <path d="M23 25 L28 24 L25 27 M41 25 L36 24 L39 27" fill="none" stroke-width="1.8"/>
    <ellipse cx="28" cy="31" rx="2.8" ry="3.6" fill="#fff"/><ellipse cx="36" cy="31" rx="2.8" ry="3.6" fill="#fff"/>
    <circle cx="28" cy="31" r="1.2" fill="#121416" stroke="none"/><circle cx="36" cy="31" r="1.2" fill="#121416" stroke="none"/>
    <path d="M25 39 Q32 45 39 39 Z" fill="#a83242"/>
    <circle cx="22" cy="36" r="0.9" fill="#b85a62" stroke="none"/><circle cx="42" cy="36" r="0.9" fill="#b85a62" stroke="none"/>`,

  24:(p)=>`<defs>
      ${_gcRad(p+'g','#a8cf88','#7aa65c','#486a32','36%','28%','72%')}
    </defs>
    <path d="M20 54 L23 45 L41 45 L44 54 Z" fill="#cbb799"/>
    <path d="M25 45 L32 52 L39 45" fill="#7a5e42"/>
    <path d="M20 29 L4.5 24 Q7.5 32 19 35 Z" fill="url(#${p}g)"/>
    <path d="M44 29 L59.5 24 Q56.5 32 45 35 Z" fill="url(#${p}g)"/>
    <ellipse cx="32" cy="33" rx="14" ry="13" fill="url(#${p}g)"/>
    <path d="M25 24 Q32 22 39 24" fill="none" stroke="#4f703a" stroke-width="1.3"/>
    <path d="M19 25 Q16 21 19 19 M45 25 Q48 21 45 19" fill="none" stroke="#f0f2ef" stroke-width="2.1"/>
    <ellipse cx="26.5" cy="32" rx="2.8" ry="2.2" fill="#fff"/><ellipse cx="37.5" cy="32" rx="2.8" ry="2.2" fill="#fff"/>
    <circle cx="26.5" cy="32" r="1.4" fill="#4f351e" stroke="none"/><circle cx="37.5" cy="32" r="1.4" fill="#4f351e" stroke="none"/>
    <circle cx="25.9" cy="31.3" r="0.5" fill="#fff" stroke="none"/><circle cx="36.9" cy="31.3" r="0.5" fill="#fff" stroke="none"/>
    <path d="M28 39.5 Q32 41 36 39.5" fill="none" stroke-width="1.6"/>`,

  37:(p)=>`<defs>
      ${_gcRad(p+'w','#ffffff','#f4f6f3','#ccd2ce','36%','26%','72%')}
      ${_gcRad(p+'s','#ffe4cc','#f7caa8','#c6926a','40%','35%','68%')}
    </defs>
    <path d="M20 54 L23 46 L41 46 L44 54 Z" fill="#2589d8"/>
    <circle cx="21" cy="17" r="4.5" fill="url(#${p}w)"/><circle cx="43" cy="17" r="4.5" fill="url(#${p}w)"/>
    <ellipse cx="32" cy="32" rx="16" ry="15" fill="url(#${p}w)"/>
    <ellipse cx="32" cy="33.5" rx="11.5" ry="9.5" fill="url(#${p}s)"/>
    <circle cx="27" cy="32" r="1.8" fill="#121416" stroke="none"/><circle cx="37" cy="32" r="1.8" fill="#121416" stroke="none"/>
    <circle cx="26.4" cy="31.2" r="0.5" fill="#fff" stroke="none"/><circle cx="36.4" cy="31.2" r="0.5" fill="#fff" stroke="none"/>
    <path d="M28 37 Q32 40.5 36 37 Z" fill="#d95866"/>`,

  38:(p)=>`<defs>
      ${_gcLin(p+'b','#3a82f0','#1f5ec4','#0f3478')}
      ${_gcLin(p+'m','#eef2f6','#c8cfd6','#7e8794')}
    </defs>
    <path d="M19 54 L22 45 L42 45 L45 54 Z" fill="#d42b2b"/>
    <path d="M16 32 L14 19 L19 21 L22 15 L42 15 L45 21 L50 19 L48 32 L44 45 L20 45 Z" fill="url(#${p}b)"/>
    <rect x="29.5" y="10" width="5" height="14" fill="#3a82f0"/>
    <path d="M22 33 L32 31 L42 33 L41 44 L32 47 L23 44 Z" fill="url(#${p}m)"/>
    <line x1="32" y1="31" x2="32" y2="47" stroke-width="1.4"/>
    <rect x="23.5" y="27" width="6" height="3" fill="#4fe2ff" stroke="#104068" stroke-width="0.9"/>
    <rect x="34.5" y="27" width="6" height="3" fill="#4fe2ff" stroke="#104068" stroke-width="0.9"/>`,

  40:(p)=>`<defs>
      ${_gcRad(p+'g','#6e8652','#4f633a','#2c3820','34%','24%','74%')}
      ${_gcLin(p+'v','#ffdf6b','#e09f24','#8c5808')}
    </defs>
    <path d="M19 54 L22 45 L42 45 L45 54 Z" fill="url(#${p}g)"/>
    <path d="M17 31 C17 14 47 14 47 31 L44 45 Q32 48 20 45 Z" fill="url(#${p}g)"/>
    <path d="M17 23 L24 19 L40 19 L47 23 L45 25 L19 25 Z" fill="#324024"/>
    <path d="M20 25 L44 25 L42 36 L36 38 L28 38 L22 36 Z" fill="url(#${p}v)"/>
    <path d="M22 27.5 L32 27.5" stroke="#fff7d6" stroke-width="1.8"/>
    <path d="M25 40 L39 40 L37 46 L27 46 Z" fill="#2a3026"/>`,

  52:(p)=>`<defs>
      ${_gcRad(p+'s','#ffe0c4','#f3c8a5','#bf865c','40%','35%','68%')}
      ${_gcLin(p+'b','#3a8ae8','#246bc2','#123b78')}
    </defs>
    <path d="M18 54 L21 44 L43 44 L46 54 Z" fill="#1d4982"/>
    <path d="M16 32 C16 13 48 13 48 32 L45 46 L19 46 Z" fill="#1c1f26"/>
    <rect x="21" y="24" width="22" height="10" rx="3" fill="url(#${p}s)"/>
    <path d="M20 34 L32 32 L44 34 L43 46 L32 48 L21 46 Z" fill="url(#${p}b)"/>
    <path d="M25 27 L29.5 28.5 M39 27 L34.5 28.5" stroke-width="1.8"/>
    <circle cx="27" cy="29.5" r="1.8" fill="#82f2ff" stroke="#18548a" stroke-width="0.6"/>
    <circle cx="37" cy="29.5" r="1.8" fill="#82f2ff" stroke="#18548a" stroke-width="0.6"/>`,

  54:(p)=>`<defs>
      ${_gcRad(p+'o','#ffd04a','#f2a922','#b86c08','35%','28%','72%')}
    </defs>
    <ellipse cx="18" cy="29" rx="3.2" ry="6" fill="#e69a18"/>
    <ellipse cx="46" cy="29" rx="3.2" ry="6" fill="#e69a18"/>
    <ellipse cx="32" cy="34" rx="15" ry="14.5" fill="url(#${p}o)"/>
    <circle cx="25" cy="30" r="4.2" fill="#121416"/><circle cx="39" cy="30" r="4.2" fill="#121416"/>
    <path d="M23.5 28.5 A2.5 2.5 0 0 1 27 28.5" fill="none" stroke="#fff" stroke-width="1.8"/>
    <path d="M37.5 28.5 A2.5 2.5 0 0 1 41 28.5" fill="none" stroke="#fff" stroke-width="1.8"/>
    <path d="M22 38 Q22 33 32 33 Q42 33 42 38 Q42 43 37 42 Q34 39 32 39 Q30 39 27 42 Q22 43 22 38 Z" fill="url(#${p}o)"/>
    <ellipse cx="32" cy="35" rx="2.4" ry="1.6" fill="#121416" stroke="none"/>
    <path d="M29 41 Q32 43.5 35 41" fill="none" stroke-width="1.6"/>`,

  55:(p)=>`<defs>
      ${_gcRad(p+'w','#ffffff','#f2f3f0','#bfc4c8','36%','24%','74%')}
      ${_gcRad(p+'s','#ffe0c4','#f2c4a2','#b8825e','40%','35%','68%')}
    </defs>
    <path d="M18 54 L21 45 L43 45 L46 54 Z" fill="#a82424"/>
    <path d="M15 36 Q16 18 32 12 Q48 18 49 36 L44 48 L20 48 Z" fill="url(#${p}w)"/>
    <path d="M22 25 L32 30 L42 25 L41 44 Q32 48 23 44 Z" fill="url(#${p}s)"/>
    <path d="M22 25 L32 30 L42 25 L42 33 L22 33 Z" fill="#1e2026" opacity="0.82" stroke="none"/>
    <path d="M21 23 L32 28 L43 23" fill="none" stroke="#a82424" stroke-width="2"/>
    <line x1="28.5" y1="40.5" x2="35.5" y2="40.5" stroke-width="1.6"/>`,

  68:(p)=>`<defs>
      ${_gcRad(p+'s','#ffe0c4','#e8b898','#b47e5c','40%','35%','68%')}
      ${_gcLin(p+'g','#ffd84d','#e5a922','#966408')}
    </defs>
    <path d="M18 54 L21 44 L43 44 L46 54 Z" fill="#d99e1e"/>
    <path d="M16 32 C16 13 48 13 48 32 L45 46 L19 46 Z" fill="#1a1c20"/>
    <rect x="21" y="24" width="22" height="10" rx="3" fill="url(#${p}s)"/>
    <path d="M20 34 L32 32 L44 34 L43 46 L32 48 L21 46 Z" fill="url(#${p}g)"/>
    <path d="M24 38 L40 38 M25 42 L39 42" stroke-width="1.3"/>
    <path d="M25 27 L29.5 28.5 M39 27 L34.5 28.5" stroke-width="1.8"/>
    <circle cx="27" cy="29.5" r="1.8" fill="#fff" stroke="none"/><circle cx="37" cy="29.5" r="1.8" fill="#fff" stroke="none"/>`,

  71:(p)=>`<defs>
      ${_gcRad(p+'s','#fff6f0','#f2ddd4','#bfa69c','40%','35%','68%')}
      ${_gcLin(p+'h','#ffffff','#e2e6ee','#9ea6b8')}
      ${_gcLin(p+'j','#565e6b','#3a404a','#1c2026')}
    </defs>
    <path d="M20 54 L23 45 L41 45 L44 54 Z" fill="#22252b"/>
    <ellipse cx="32" cy="34" rx="14" ry="14" fill="url(#${p}s)"/>
    <path d="M22 40 L32 42 L42 40 L40 47 Q32 49 24 47 Z" fill="url(#${p}j)"/>
    <path d="M21 26 L36 33 L21 36 Z" fill="#181a1f"/>
    <circle cx="26.5" cy="31.5" r="1.4" fill="#ff3b35" stroke="none"/>
    <circle cx="37.5" cy="32.5" r="1.9" fill="#38b6ff" stroke="none"/>
    <circle cx="37" cy="31.9" r="0.6" fill="#fff" stroke="none"/>
    <path d="M16 29 L18 17 L24 21 L29 11 L34 19 L40 12 L44 20 L49 17 L46 29 L40 24 L35 28 L31 23 L25 27 Z" fill="url(#${p}h)"/>`,

  76:(p)=>`<defs>
      ${_gcRad(p+'w','#ffffff','#f4f5f6','#c6ccd2','36%','28%','72%')}
      ${_gcLin(p+'b','#4698f0','#2b7cd3','#14427a')}
    </defs>
    <path d="M17 54 L21 45 L43 45 L47 54 Z" fill="url(#${p}b)"/>
    <path d="M23 45 Q32 50 41 45 L39 51 Q32 53 25 51 Z" fill="#f3f4f3"/>
    <path d="M18 30 C18 15 46 15 46 30 Q47 36 43 39 L41 46 Q32 48 23 46 L21 39 Q17 36 18 30 Z" fill="url(#${p}w)"/>
    <circle cx="26" cy="29" r="4" fill="#121416"/><circle cx="38" cy="29" r="4" fill="#121416"/>
    <circle cx="38" cy="29" r="1.9" fill="#38d8ff" stroke="#14a8d8" stroke-width="0.6"/>
    <polygon points="32,33.5 33.8,36.5 30.2,36.5" fill="#121416" stroke="none"/>
    <path d="M24 40.5 Q32 44.5 40 40.5" fill="none" stroke-width="1.6"/>
    <path d="M27 39.5 L27 43 M30.5 40.5 L30.5 44 M33.5 40.5 L33.5 44 M37 39.5 L37 43" stroke-width="1.3"/>`
};

/* ── 2.5D Human/Anime Chibi Head Renderer ── */
function _gc25dCollar(p,ch){
  let c1=ch.collar||'#3b4252', c2=ch.collar2||'#f2f3f0', cs=ch.cs||'';
  let neck=`<path d="M28.5 44 L35.5 44 L36.5 51 L27.5 51 Z" fill="url(#${p}s)"/>
    <path d="M27.5 44.5 Q32 48.5 36.5 44.5 L36 47.8 Q32 50.2 28 47.8 Z" fill="rgba(22,12,24,0.44)" stroke="none"/>`;
  let base=`<path d="M18.5 54 C20 46 44 46 45.5 54 Q32 57.5 18.5 54 Z" fill="url(#${p}c)"/>`;
  if(cs==='gi') return `${neck}${base}<path d="M26 46.5 L32 54.5 L38 46.5" fill="${c2}"/><path d="M25 46.5 L32 55 L39 46.5" fill="none" stroke-width="1.3"/>`;
  if(cs==='tie'||cs==='eden') return `${neck}${base}<path d="M27 46 L37 46 L35 54 L29 54 Z" fill="#f6f7f5"/><polygon points="30.5,48 33.5,48 33,54 31,54" fill="${c2}"/>`;
  if(cs==='tanjiro') return `${neck}${base}<rect x="20" y="48.5" width="4" height="5" fill="#181b1e" stroke="none"/><rect x="40" y="48.5" width="4" height="5" fill="#181b1e" stroke="none"/><path d="M27 46 L37 46 L35 53.5 L29 53.5 Z" fill="#181b1e"/><line x1="32" y1="47" x2="32" y2="54" stroke="#f2f3f0" stroke-width="1.1"/>`;
  if(cs==='sailor') return `${neck}${base}<path d="M22 47 L32 54 L42 47 L39 46 L32 51 L25 46 Z" fill="#f4f5f6"/><polygon points="28.5,51 35.5,51 32,54.8" fill="${c2}"/>`;
  if(cs==='superman') return `<path d="M16 54 L21 47 L43 47 L48 54 Z" fill="#c42020"/>${neck}${base}<polygon points="28,48.5 36,48.5 37.5,50.8 32,54.5 26.5,50.8" fill="${c2}" stroke="#f0c428" stroke-width="0.9"/>`;
  if(cs==='saitama') return `<path d="M16 54 L21 47 L43 47 L48 54 Z" fill="#f4f5f3"/>${neck}${base}<circle cx="23.5" cy="49.5" r="1.8" fill="#f0c828"/><circle cx="40.5" cy="49.5" r="1.8" fill="#f0c828"/>`;
  if(cs==='denji') return `${neck}${base}<polygon points="30.5,47 33.5,47 33,54 31,54" fill="#181b20"/><circle cx="32" cy="52" r="2" fill="none" stroke="#f0c832" stroke-width="1.4"/>`;
  if(cs==='high') return `${base}<path d="M24 44 L40 44 L41 51 L23 51 Z" fill="url(#${p}c)"/><circle cx="32" cy="48.5" r="1.1" fill="#d8a832" stroke="none"/>`;
  if(cs==='cravat') return `${neck}${base}<path d="M28 46.5 L36 46.5 L34.5 54 L29.5 54 Z" fill="${c2}"/><line x1="32" y1="47.5" x2="32" y2="53.5" stroke="rgba(18,20,24,0.28)" stroke-width="0.9"/>`;
  if(cs==='soldier') return `${neck}${base}<rect x="19" y="47" width="6" height="5" rx="1" fill="#707884"/><rect x="39" y="47" width="6" height="5" rx="1" fill="#707884"/>`;
  if(cs==='scout') return `${neck}${base}<path d="M24 46.5 L32 52.5 L40 46.5" fill="none" stroke="#5c422c" stroke-width="2.2"/>`;
  if(cs==='hoodie') return `${neck}${base}<path d="M23 46 Q32 52 41 46 L39 51 Q32 54 25 51 Z" fill="${c2}"/>`;
  if(cs==='yorha') return `${neck}${base}<path d="M27 46.5 L32 52.5 L37 46.5" fill="#f2f3f0"/>`;
  return `${neck}${base}<path d="M27 46.5 L32 52.5 L37 46.5" fill="${c2}"/>`;
}

function _gc25dHairBack(p,ch){
  let hs=ch.hs||'short', hFill=`url(#${p}h)`, tip=ch.hairTip, tip2=ch.hairTip2||tip;
  if(hs==='bald') return '';
  if(hs==='goku'){
    return `<path d="M17 24 L6.5 16.5 L15 27.5 L5.5 31 L15.5 36.5 L10 41 L21 40 Z M47 24 L57.5 16 L48.5 27 L58 30.5 L47.5 36.5 L52.5 41.5 L43 40 Z M20.5 19 L25 7.5 L31.5 15.5 L38.5 8.5 L43 19 Z" fill="${hFill}"/>`;
  }
  if(hs==='cloud'){
    return `<path d="M15 28 L5.5 15.5 L17 19 L14 7.5 L26 15.5 L33 6 L40.5 14.5 L51 9 L46.5 21 L57 18 L48 30 Z" fill="${hFill}"/>`;
  }
  if(hs==='gon'){
    return `<path d="M18 28 L15.5 9 L23.5 14.5 L27.5 3.5 L32 12.5 L36.5 3.5 L40.5 14.5 L48.5 9 L46 28 Z" fill="${hFill}"/>
      <path d="M23.5 13 L27.5 5 L31 12.5 M33 12.5 L36.5 5 L40.5 13" fill="none" stroke="#2ecc71" stroke-width="1.3"/>`;
  }
  if(hs==='rick'){
    return `<path d="M15 29 L8 21 L16 20.5 L12 11 L21 15.5 L22 6 L29 13.5 L34 5 L38.5 13.5 L45.5 7 L45.5 16.5 L54 13.5 L49 23 L56 24 L48 31 Z" fill="${hFill}"/>`;
  }
  if(hs==='sasuke'){
    return `<path d="M17 25 L8 18 L16.5 30 L10 36 L20 39 Z M47 25 L56 18 L47.5 30 L54 36 L44 39 Z" fill="${hFill}"/>`;
  }
  if(hs==='naruto'||hs==='ash'||hs==='gojo'||hs==='killua'||hs==='ryu'||hs==='gilgamesh'){
    return `<path d="M14.5 30 L11 19 L18.5 21.5 L19.5 11 L26.5 16 L32 8 L37.5 16 L44.5 11 L45.5 21.5 L53 19 L49.5 30 Z" fill="${hFill}"/>`;
  }
  if(hs==='zoro'){
    return `<path d="M16 29 L13.5 21.5 L18.5 21 L18 14.5 L25 17 L29.5 12 L34.5 16.5 L40 12 L44.5 17 L48.5 14.5 L47.5 21 L50.5 22 L48 29 Z" fill="${hFill}"/>`;
  }
  if(hs==='vergil'){
    return `<path d="M16 28 L14.5 19 L20.5 19 L24 12.5 L32 16 L40 12.5 L43.5 19 L49.5 19 L48 28 Z" fill="${hFill}"/>`;
  }
  if(hs==='geralt'){
    return `<path d="M16 27 Q13 36 16.5 44 L21 43 L21 31 L43 31 L43 43 L47.5 44 Q51 36 48 27 Z" fill="${hFill}"/>`;
  }
  if(hs==='l'){
    return `<path d="M14 35 L9 25 L16 23 L13 14 L22 17 L24 8 L32 14 L39 8 L42 17 L50 13 L48 23 L54 25 L48 35 Z" fill="${hFill}"/>`;
  }
  if(hs==='denji'){
    return `<path d="M15 32 L12.5 23 L18.5 21 L19.5 13 L26.5 16 L32 11 L37.5 16 L44.5 13 L45.5 21 L51.5 23 L49 32 Z" fill="${hFill}"/>`;
  }
  if(hs==='tanjiro'){
    return `<path d="M15 32 L11.5 24 L17 21 L16.5 14 L24 16.5 L28 11 L34 15.5 L40 11.5 L43.5 17 L49 15.5 L48 22.5 L52 25.5 L48 32 Z" fill="${hFill}"/>`;
  }
  if(hs==='spike'){
    return `<path d="M13 33 Q8.5 23 14 17 Q14 9 23 12 Q29 6 36 11 Q44 8 47 16 Q54 17 50 25 Q54 30 49 34 Z" fill="${hFill}"/>`;
  }
  if(hs==='itadori'){
    return `<path d="M16.5 37 L15.5 26 Q17.5 14 32 14 Q46.5 14 48.5 26 L47.5 37 Z" fill="#281d20"/>
      <path d="M14.5 27 L12 20 L19 20 L22 12 L29 16 L33 10 L38 16 L45 12 L46 20 L52 20 L48.5 27 Q42 20 32 20 Q22 20 14.5 27 Z" fill="${hFill}"/>`;
  }
  if(hs==='nezuko'){
    return `<path d="M16 28 L12.5 48 Q16.5 53 20.5 49 L21.5 43 L42.5 43 L43.5 49 Q47.5 53 51.5 48 L48 28 Z" fill="${hFill}"/>
      <path d="M13.6 42.5 L21 42.5 L20.5 49 Q16.5 53 12.5 48 Z" fill="${tip}" stroke="none"/>
      <path d="M43 42.5 L50.4 42.5 L51.5 48 Q47.5 53 43.5 49 Z" fill="${tip}" stroke="none"/>
      <path d="M12.5 48 Q16.5 53 20.5 49 M43.5 49 Q47.5 53 51.5 48" fill="none" stroke-width="1.4"/>`;
  }
  if(hs==='lucy'){
    return `<path d="M16 28 Q13.5 39 16 45.5 Q19.5 47.5 21.5 42.5 L42.5 42.5 Q44.5 47.5 48 45.5 Q50.5 39 48 28 Z" fill="${hFill}"/>
      <path d="M14.8 39 L21.5 40.5 L21.5 42.5 Q19.5 47.5 16 45.5 Q14.5 43 14.8 39 Z" fill="${tip}" stroke="none"/>
      <path d="M49.2 39 L42.5 40.5 L42.5 42.5 Q44.5 47.5 48 45.5 Q49.5 43 49.2 39 Z" fill="${tip2}" stroke="none"/>
      <path d="M16 45.5 Q19.5 47.5 21.5 42.5 M42.5 42.5 Q44.5 47.5 48 45.5" fill="none" stroke-width="1.4"/>`;
  }
  if(hs==='sephiroth'||hs==='power'||hs==='kasumi'||hs==='mabel'){
    return `<path d="M16 28 L12.5 51.5 L21 52.5 L21 43 L43 43 L43 52.5 L51.5 51.5 L48 28 Z" fill="${hFill}"/>`;
  }
  if(hs==='frieren'||hs==='mita'){
    let tieCol=hs==='mita'?'#d82838':'#d8a832';
    return `<path d="M16 26 Q9 34 10.5 49.5 L18.5 48.5 L20 34 Z M48 26 Q55 34 53.5 49.5 L45.5 48.5 L44 34 Z" fill="${hFill}"/>
      <circle cx="17" cy="26" r="2.5" fill="${tieCol}"/><circle cx="47" cy="26" r="2.5" fill="${tieCol}"/>`;
  }
  if(hs==='jinx'){
    return `<path d="M17 31 Q13.5 36 16.5 41 Q13.5 45 16.5 52 L20.5 51.5 L21 34 Z M47 31 Q50.5 36 47.5 41 Q50.5 45 47.5 52 L43.5 51.5 L43 34 Z" fill="${hFill}"/>
      <circle cx="16.8" cy="44.5" r="1.8" fill="#e5b836"/><circle cx="47.2" cy="44.5" r="1.8" fill="#e5b836"/>`;
  }
  if(hs==='roxy'){
    return `<path d="M16.5 32 L13 51.5 L19 51.5 L21 36 Z M47.5 32 L51 51.5 L45 51.5 L43 36 Z" fill="${hFill}"/>`;
  }
  if(hs==='edward'||hs==='lara'){
    return `<path d="M28 45 L26 55 L34 55 L33 45 Z" fill="${hFill}"/>`;
  }
  if(hs==='anya'||hs==='b2'||hs==='megumin'||hs==='rem'||hs==='rei'){
    return `<path d="M16 28 Q14.5 39 16 45.5 L48 45.5 Q49.5 39 48 28 Z" fill="${hFill}"/>`;
  }
  if(hs==='eren'){
    return `<path d="M16 28 Q15 39 17 44 L47 44 Q49 39 48 28 Z" fill="${hFill}"/>`;
  }
  if(hs==='levi'){
    return `<path d="M17 36 L16.5 27 L47.5 27 L47 36 Z" fill="#3a3d45"/>`;
  }
  return '';
}

function _gc25dEyes(p,ch){
  let es=ch.es||'round', eye=ch.eye||'#181a1c';
  if(es==='visor'||es==='gojo'){
    let glow=es==='gojo'?`<ellipse cx="26.5" cy="31.5" rx="2.8" ry="1.4" fill="#4ee2ff" opacity="0.55" stroke="none"/><ellipse cx="37.5" cy="31.5" rx="2.8" ry="1.4" fill="#4ee2ff" opacity="0.55" stroke="none"/>`:'';
    return `<rect x="17" y="28" width="30" height="7" rx="1.2" fill="#161820"/>
      <path d="M19 30 L28 30 M36 30 L45 30" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>${glow}`;
  }
  if(es==='glassesRed'){
    return `<circle cx="26" cy="33" r="4.3" fill="#c92836" stroke="#d4a832" stroke-width="1.4"/>
      <circle cx="38" cy="33" r="4.3" fill="#c92836" stroke="#d4a832" stroke-width="1.4"/>
      <line x1="30.3" y1="33" x2="33.7" y2="33" stroke="#d4a832" stroke-width="1.4"/>
      <path d="M23.5 31 L26.5 34.5 M35.5 31 L38.5 34.5" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>`;
  }
  if(es==='dot'){
    return `<ellipse cx="26.5" cy="33.5" rx="1.6" ry="1.9" fill="#181620" stroke="none"/><ellipse cx="37.5" cy="33.5" rx="1.6" ry="1.9" fill="#181620" stroke="none"/>
      <path d="M24 29.5 L28.5 29.5 M40 29.5 L35.5 29.5" stroke-width="1.2"/>`;
  }
  if(es==='scarLeft'){
    return `<path d="M23 33 L29 33" stroke-width="1.8"/><line x1="26" y1="26.5" x2="26" y2="39.5" stroke="#8a2828" stroke-width="1.5"/>
      <ellipse cx="37.5" cy="33" rx="2.6" ry="2.8" fill="#fff"/>
      <circle cx="37.5" cy="33.2" r="1.7" fill="url(#${p}e)" stroke="none"/>
      <circle cx="36.8" cy="32" r="0.6" fill="#fff" stroke="none"/>`;
  }
  if(es==='rick'){
    return `<path d="M23.2 36.8 Q26.5 38.2 29.5 36.8 M34.5 36.8 Q37.5 38.2 40.8 36.8" fill="none" stroke="#8f897d" stroke-width="1"/>
      <circle cx="26.5" cy="33" r="3.4" fill="#fff"/><circle cx="37.5" cy="33" r="3.4" fill="#fff"/>
      <path d="M26.5 31.8 L26.5 34.2 M25.3 33 L27.7 33 M25.7 32.2 L27.3 33.8 M27.3 32.2 L25.7 33.8" stroke="#16181c" stroke-width="0.9"/>
      <path d="M37.5 31.8 L37.5 34.2 M36.3 33 L38.7 33 M36.7 32.2 L38.3 33.8 M38.3 32.2 L36.7 33.8" stroke="#16181c" stroke-width="0.9"/>`;
  }
  if(es==='wide'){
    return `<circle cx="26" cy="33" r="3.4" fill="#fff"/><circle cx="38" cy="33" r="3.4" fill="#fff"/>
      <circle cx="26" cy="33" r="1.3" fill="#16181c" stroke="none"/><circle cx="38" cy="33" r="1.3" fill="#16181c" stroke="none"/>
      <circle cx="25.2" cy="31.8" r="0.6" fill="#fff" stroke="none"/><circle cx="37.2" cy="31.8" r="0.6" fill="#fff" stroke="none"/>`;
  }
  if(es==='half'){
    return `<path d="M22.5 31.5 L29 31.5 L28.5 35 L23 35 Z" fill="#fff"/><path d="M35 31.5 L41.5 31.5 L41 35 L35.5 35 Z" fill="#fff"/>
      <circle cx="26" cy="33.2" r="1.5" fill="url(#${p}e)" stroke="none"/><circle cx="38" cy="33.2" r="1.5" fill="url(#${p}e)" stroke="none"/>
      <circle cx="25.4" cy="32.4" r="0.5" fill="#fff" stroke="none"/><circle cx="37.4" cy="32.4" r="0.5" fill="#fff" stroke="none"/>
      <line x1="22" y1="31" x2="29.5" y2="31.8" stroke-width="1.6"/><line x1="42" y1="31" x2="34.5" y2="31.8" stroke-width="1.6"/>`;
  }
  let ry=es==='starry'||es==='sparkle'?3.5:es==='sharp'?2.5:2.9;
  let rx=es==='starry'||es==='sparkle'?3.1:2.7;
  let pupil=es==='mako'||es==='cat'
    ?`<ellipse cx="26.2" cy="33.2" rx="0.7" ry="2.1" fill="#12141a" stroke="none"/><ellipse cx="37.8" cy="33.2" rx="0.7" ry="2.1" fill="#12141a" stroke="none"/>`
    :es==='power'
    ?`<circle cx="26.2" cy="33.2" r="1.1" fill="#d42828" stroke="none"/><circle cx="37.8" cy="33.2" r="1.1" fill="#d42828" stroke="none"/><path d="M25.2 33.2 L27.2 33.2 M26.2 32.2 L26.2 34.2 M36.8 33.2 L38.8 33.2 M37.8 32.2 L37.8 34.2" stroke="#181214" stroke-width="0.7"/>`
    :es==='sharingan'
    ?`<circle cx="26.2" cy="33.2" r="0.9" fill="#12141a" stroke="none"/><circle cx="37.8" cy="33.2" r="0.9" fill="#12141a" stroke="none"/><circle cx="26.2" cy="33.2" r="1.7" fill="none" stroke="#121416" stroke-width="0.6" stroke-dasharray="1.1 1.1"/><circle cx="37.8" cy="33.2" r="1.7" fill="none" stroke="#121416" stroke-width="0.6" stroke-dasharray="1.1 1.1"/>`
    :`<circle cx="26.2" cy="33.3" r="1" fill="#12141a" stroke="none"/><circle cx="37.8" cy="33.3" r="1" fill="#12141a" stroke="none"/>`;
  let extraShine=es==='starry'
    ?`<circle cx="26.6" cy="34.5" r="0.6" fill="#fff" stroke="none"/><circle cx="38.2" cy="34.5" r="0.6" fill="#fff" stroke="none"/>`:'';
  let brow=es==='sharp'
    ?`<path d="M22.5 29.8 L29 31.2 M41.5 29.8 L35 31.2" stroke-width="1.6"/>`
    :`<path d="M23 29.5 Q26 28.5 29 29.5 M41 29.5 Q38 28.5 35 29.5" fill="none" stroke-width="1.3"/>`;
  return `<ellipse cx="26.2" cy="33.2" rx="${rx}" ry="${ry}" fill="#fff" stroke="#1a1522" stroke-width="1.1"/>
    <ellipse cx="37.8" cy="33.2" rx="${rx}" ry="${ry}" fill="#fff" stroke="#1a1522" stroke-width="1.1"/>
    <ellipse cx="26.2" cy="33.2" rx="2.1" ry="${ry-0.4}" fill="url(#${p}e)" stroke="none"/>
    <ellipse cx="37.8" cy="33.2" rx="2.1" ry="${ry-0.4}" fill="url(#${p}e)" stroke="none"/>
    <path d="M23.5 31 Q26.2 30 28.8 31 M35.2 31 Q37.8 30 40.5 31" stroke="#1a1522" stroke-width="1.6" fill="none"/>
    ${pupil}
    <circle cx="25.3" cy="31.8" r="0.85" fill="#fff" stroke="none"/><circle cx="36.9" cy="31.8" r="0.85" fill="#fff" stroke="none"/>
    ${extraShine}${brow}`;
}

function _gc25dHairFront(p,ch){
  let hs=ch.hs||'short', hFill=`url(#${p}h)`;
  if(hs==='bald') return '';
  let spikyBase=['goku','cloud','gon','rick','naruto','zoro','ash','gojo','killua','ryu','gilgamesh','l','denji','tanjiro','spike','itadori','vergil'].includes(hs);
  let crownTop=spikyBase?'C16.5 13.5 47.5 13.5 47.5':'C16.5 11.5 47.5 11.5 47.5';
  let body='', line='';
  let hi=`<ellipse cx="26.5" cy="19.2" rx="4.2" ry="1.2" transform="rotate(-10 26.5 19.2)" fill="rgba(255,255,255,0.22)" stroke="none"/>`;

  if(hs==='superman'){
    body=`M16.5 30 ${crownTop} 30 Q40 23 33 24.5 Q30 29 33.5 30 Q30 32.5 28 28 Q22 24 16.5 30 Z`;
    line=`M16.5 30 Q22 24 28 28 Q30 32.5 33.5 30 Q30 29 33 24.5 Q40 23 47.5 30`;
  } else if(hs==='morty'){
    body=`M17 28.5 ${crownTop} 28.5 Q38 24.5 32 24.5 Q26 24.5 17 28.5 Z`;
    line=`M17 28.5 Q26 24.5 32 24.5 Q38 24.5 47 28.5`;
  } else if(hs==='light'||hs==='eren'||hs==='kirito'){
    body=`M16.5 31.5 ${crownTop} 31.5 L43.5 26.5 L40 31.5 L36 25.5 L32 32.5 L28 25.5 L24 31.5 L20.5 26.5 Z`;
    line=`M16.5 31.5 L20.5 26.5 L24 31.5 L28 25.5 L32 32.5 L36 25.5 L40 31.5 L43.5 26.5 L47.5 31.5`;
  } else if(hs==='n9s'){
    body=`M16.5 29.5 ${crownTop} 29.5 L43.5 26 L40 29.5 L36 25.5 L32 29.5 L28 25.5 L24 29.5 L20.5 26 Z`;
    line=`M16.5 29.5 L20.5 26 L24 29.5 L28 25.5 L32 29.5 L36 25.5 L40 29.5 L43.5 26 L47.5 29.5`;
  } else if(hs==='anya'||hs==='b2'||hs==='kasumi'||hs==='rei'||hs==='mita'){
    body=`M16.5 29.5 ${crownTop} 29.5 L43.5 29 L40.5 26 L36.5 29 L32 25.5 L27.5 29 L23.5 26 L20.5 29 Z`;
    line=`M16.5 29.5 L20.5 29 L23.5 26 L27.5 29 L32 25.5 L36.5 29 L40.5 26 L43.5 29 L47.5 29.5`;
  } else if(hs==='sasuke'){
    body=`M16.5 36 ${crownTop} 36 L44.5 37.5 L42.5 26.5 L37.5 31 L32 24.5 L26.5 31 L21.5 26.5 L19.5 37.5 Z`;
    line=`M16.5 36 L19.5 37.5 L21.5 26.5 L26.5 31 L32 24.5 L37.5 31 L42.5 26.5 L44.5 37.5 L47.5 36`;
  } else if(hs==='sephiroth'||hs==='frieren'||hs==='dante'||hs==='levi'){
    body=`M16.5 34 ${crownTop} 34 L43 26.5 L34.5 24 L32 33 L29.5 24 L21 26.5 Z`;
    line=`M16.5 34 L21 26.5 L29.5 24 L32 33 L34.5 24 L43 26.5 L47.5 34`;
  } else if(hs==='rem'){
    body=`M16.5 31.5 ${crownTop} 31.5 Q41 25 32 24 L27 37 L22 28 Z`;
    line=`M16.5 31.5 L22 28 L27 37 L32 24 Q41 25 47.5 31.5`;
  } else if(hs==='jinx'||hs==='ellie'||hs==='lucy'){
    body=`M16.5 30.5 ${crownTop} 30.5 Q37 24 20 34 Z`;
    line=`M16.5 30.5 L20 34 Q37 24 47.5 30.5`;
  } else if(hs==='vergil'||hs==='geralt'||hs==='gilgamesh'){
    body=`M16.5 28.5 ${crownTop} 28.5 Q39 22 32 23 Q25 22 16.5 28.5 Z`;
    line=`M16.5 28.5 Q25 22 32 23 Q39 22 47.5 28.5 M32 23 L30 30`;
  } else if(hs==='edward'){
    body=`M16.5 31 ${crownTop} 31 L43 37 L42 26 L34 25 L32 30 L30 25 L22 26 L21 37 Z`;
    line=`M16.5 31 L21 37 L22 26 L30 25 L32 30 L34 25 L42 26 L43 37 L47.5 31`;
    return `<path d="M16.5 31 C16.5 11.5 47.5 11.5 47.5 31" fill="none" stroke-width="1.5"/>
      <path d="${body}" fill="${hFill}" stroke="none"/><path d="${line}" fill="none" stroke-width="1.4"/>${hi}
      <path d="M32 14.5 Q29 6.5 37.5 9" fill="none" stroke="${ch.hair}" stroke-width="2.2"/>`;
  } else if(hs==='cloud'){
    body=`M16.5 30 ${crownTop} 30 L42 24 L37.5 30 L32 22 L28 33 L22 24 Z`;
    line=`M16.5 30 L22 24 L28 33 L32 22 L37.5 30 L42 24 L47.5 30`;
  } else if(hs==='denji'){
    body=`M16.5 30 ${crownTop} 30 L43 26 L39.5 33 L35 25 L31 34 L27 25 L23 32 L19.5 25 Z`;
    line=`M16.5 30 L19.5 25 L23 32 L27 25 L31 34 L35 25 L39.5 33 L43 26 L47.5 30`;
  } else if(hs==='tanjiro'){
    body=`M16.5 30 ${crownTop} 30 L42 25 L37.5 29.5 L33 24 L27.5 30 L23 24.5 Z`;
    line=`M16.5 30 L23 24.5 L27.5 30 L33 24 L37.5 29.5 L42 25 L47.5 30`;
  } else if(hs==='goku'||hs==='naruto'||hs==='gon'||hs==='gojo'||hs==='killua'||hs==='itadori'||hs==='zoro'){
    body=`M16.5 29.5 ${crownTop} 29.5 L42 24 L37.5 31 L32 22.5 L26.5 31 L22 24 Z`;
    line=`M16.5 29.5 L22 24 L26.5 31 L32 22.5 L37.5 31 L42 24 L47.5 29.5`;
  } else {
    body=`M16.5 29.5 ${crownTop} 29.5 Q39 24 32 26 Q25 24 16.5 29.5 Z`;
    line=`M16.5 29.5 Q25 24 32 26 Q39 24 47.5 29.5`;
  }
  let outerStroke=spikyBase?'':`<path d="M16.5 30 C16.5 11.5 47.5 11.5 47.5 30" fill="none" stroke-width="1.5"/>`;
  return `<path d="${body}" fill="${hFill}" stroke="none"/>${outerStroke}<path d="${line}" fill="none" stroke-width="1.4"/>${hi}`;
}

function _gc25dHat(p,ch){
  let h=ch.hat||'';
  if(!h) return '';
  if(h==='konoha') return `<rect x="17" y="21" width="30" height="5.5" fill="#1e4ba8"/><rect x="25.5" y="21.5" width="13" height="4.5" fill="#dce0e6"/>
    <path d="M29.5 24 Q32 22 34.5 23.8 Q32.5 25.4 30.8 24" fill="none" stroke="#1a1522" stroke-width="0.9"/>`;
  if(h==='straw') return `<path d="M18 24 Q20 10.5 32 10.5 Q44 10.5 46 24 Z" fill="#f0c846"/>
    <path d="M18 21 L46 21" stroke="#d42b2b" stroke-width="3.2"/><ellipse cx="32" cy="24" rx="22" ry="4" fill="#f0c846"/>`;
  if(h==='link') return `<path d="M17 24 Q22 9.5 47.5 13 L44 24 Z" fill="#2b8a4b"/>`;
  if(h==='ash') return `<path d="M18 24 Q19 11.5 32 11.5 Q45 11.5 46 24 Z" fill="#d92525"/>
    <path d="M25 24 Q26 13.5 32 13.5 Q38 13.5 39 24 Z" fill="#fff"/>
    <path d="M28 20 Q32 16 36 20" fill="none" stroke="#2e8b4e" stroke-width="2"/>
    <path d="M16 24 L48 24 Q46 27 32 26 Q18 27 16 24 Z" fill="#b81a1a"/>`;
  if(h==='arthur') return `<path d="M20 22 L23 11 L41 11 L44 22 Z" fill="#4f3522"/><ellipse cx="32" cy="22" rx="20" ry="3.5" fill="#3d2718"/>`;
  if(h==='loid') return `<path d="M20 22 L23 12 L41 12 L44 22 Z" fill="#3a454d"/><line x1="21" y1="20" x2="43" y2="20" stroke="#181c20" stroke-width="2.4"/><ellipse cx="32" cy="22" rx="19" ry="3" fill="#3a454d"/>`;
  if(h==='dipper') return `<path d="M18 23 Q19 12 32 12 Q45 12 46 23 Z" fill="#2574c4"/>
    <path d="M24 23 Q26 13 32 13 Q38 13 40 23 Z" fill="#fff"/>
    <polygon points="32,15 35,20 29,20" fill="#2574c4" stroke="none"/>
    <path d="M17 23 L47 23 Q32 25 17 23 Z" fill="#1e5fa0"/>`;
  if(h==='megumin') return `<path d="M18 24 L34 5.5 L46 24 Z" fill="#6b4428"/><path d="M21 20 L43 20" stroke="#c42525" stroke-width="2.5"/><circle cx="33" cy="20" r="2" fill="#f2c428" stroke="#1a1522" stroke-width="0.9"/><ellipse cx="32" cy="24" rx="22" ry="4" fill="#59361e"/>`;
  if(h==='roxy') return `<path d="M18 24 L35 5.5 L46 24 Z" fill="#344a8c"/><path d="M21 20 L43 20" stroke="#d8cdb8" stroke-width="2.5"/><ellipse cx="32" cy="24" rx="22" ry="4" fill="#2a3c74"/>`;
  if(h==='ryu') return `<rect x="17" y="21" width="30" height="4.5" fill="#d42b2b"/><path d="M47 23 L54.5 19 L52 25 Z" fill="#d42b2b"/>`;
  if(h==='kasumi') return `<rect x="17" y="21" width="30" height="4.5" fill="#f2f3f0"/><circle cx="32" cy="23.2" r="1.8" fill="#d42b2b" stroke="none"/>`;
  if(h==='mabel') return `<path d="M17 24 Q32 15 47 24" fill="none" stroke="#e03a78" stroke-width="3.6"/>`;
  if(h==='rem') return `<path d="M17 23.5 Q32 14.5 47 23.5" fill="none" stroke="#fff" stroke-width="4"/><path d="M17 21.5 Q32 13 47 21.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="2.5 2"/><path d="M21 27.5 L25 27.5" stroke="#f078a8" stroke-width="2.2"/>`;
  if(h==='anya') return `<polygon points="18,22 22,11.5 26,20" fill="#1c1e24" stroke="#e5b53a" stroke-width="1.4"/><polygon points="46,22 42,11.5 38,20" fill="#1c1e24" stroke="#e5b53a" stroke-width="1.4"/>`;
  if(h==='horns') return `<polygon points="21,21 19,10 26,18" fill="#d42b2b"/><polygon points="43,21 45,10 38,18" fill="#d42b2b"/>`;
  if(h==='rei') return `<rect x="18" y="21" width="4" height="4" rx="1" fill="#fff"/><rect x="42" y="21" width="4" height="4" rx="1" fill="#fff"/>`;
  if(h==='yorha') return ch.no===53?`<path d="M18.2 22.5 Q32 16.5 45.8 22.5" fill="none" stroke="#181a1e" stroke-width="2.2"/>`:'';
  if(h==='nezukoClip') return `<rect x="19" y="21" width="4.5" height="2.6" rx="1" fill="#f47ea8"/>`;
  if(h==='mita') return `<path d="M13 23 L17 25.5 L13 28 Z M51 23 L47 25.5 L51 28 Z" fill="#d82838"/>`;
  return '';
}

function _gcChibiHumanSvg(ch,p){
  let skin=ch.skin||'#f5cbb0', hair=ch.hair||'#23262b', eye=ch.eye||'#181a1c', col1=ch.collar||'#3b4252';
  let defs=`<defs>
    ${_gcRad(p+'s',_gcMixHex(skin,'#ffffff',0.32),skin,_gcMixHex(skin,'#2a1828',0.28))}
    ${_gcLin(p+'h',_gcMixHex(hair,'#ffffff',0.22),hair,_gcMixHex(hair,'#140f1e',0.34))}
    ${_gcLin(p+'c',_gcMixHex(col1,'#ffffff',0.16),col1,_gcMixHex(col1,'#140f1e',0.35))}
    ${_gcLin(p+'e',_gcMixHex(eye,'#120e1c',0.35),eye,_gcMixHex(eye,'#ffffff',0.38),'0%','0%','0%','100%')}
  </defs>`;
  let collar=_gc25dCollar(p,ch);
  let back=_gc25dHairBack(p,ch);
  let fm=ch.fm||'';
  let ears=(fm==='elfEars'||fm==='frierenEars')
    ?`<path d="M18 31 L6.5 28 L18 37 Z" fill="url(#${p}s)"/><path d="M46 31 L57.5 28 L46 37 Z" fill="url(#${p}s)"/>`
    :`<circle cx="17" cy="35" r="3.1" fill="url(#${p}s)"/><circle cx="47" cy="35" r="3.1" fill="url(#${p}s)"/>`;
  let headTop=ch.hs==='bald'?16:21;
  let head=ch.cs==='superman'
    ?`<path d="M17.5 29 C17.5 ${headTop} 46.5 ${headTop} 46.5 29 L44.5 41 L37.5 46.5 L26.5 46.5 L19.5 41 Z" fill="url(#${p}s)"/>`
    :`<path d="M17 29 C17 ${headTop} 47 ${headTop} 47 29 C47.5 39.5 43 46 32 47 C21 46 16.5 39.5 17 29 Z" fill="url(#${p}s)"/>`;
  let nose=`<path d="M31.2 35.8 Q32 36.7 32.8 35.8" fill="none" stroke="rgba(120,70,56,0.45)" stroke-width="1.2"/>`;
  let bangShadow=ch.hs==='bald'?'':`<path d="M17.5 29.5 Q32 25 46.5 29.5 L46.5 31.5 Q32 27.5 17.5 31.5 Z" fill="rgba(20,10,24,0.2)" stroke="none"/>`;
  let eyes=_gc25dEyes(p,ch);
  let marks='';
  if(fm==='whiskers') marks=`<path d="M20 37 L24 37.5 M20 39.5 L24 39.5 M20 42 L24 41.5 M44 37 L40 37.5 M44 39.5 L40 39.5 M44 42 L40 41.5" stroke-width="1.1"/>`;
  else if(fm==='luffyScar') marks=`<path d="M36 37 L40 40 M37 39 L39 37" stroke="#9e2424" stroke-width="1.3"/>`;
  else if(fm==='rick') marks=`<path d="M22 28 Q32 26 42 28" stroke="#9dd5eb" stroke-width="2.8" fill="none"/><path d="M34 41 Q35 45 33 46" stroke="#76c442" stroke-width="1.8" fill="none"/>`;
  else if(fm==='ashCheeks') marks=`<path d="M20 37 L23 38 L21 40 L24 41 M44 37 L41 38 L43 40 L40 41" fill="none" stroke="#c42828" stroke-width="1.2"/>`;
  else if(fm==='zoroAll') marks=`<line x1="16.5" y1="38" x2="16.5" y2="42" stroke="#d4a828" stroke-width="1.8"/>`;
  else if(fm==='domeShine') marks=`<ellipse cx="26" cy="21" rx="4.2" ry="1.8" transform="rotate(-24 26 21)" fill="rgba(255,255,255,0.65)" stroke="none"/>`;
  else if(fm==='tanjiro') marks=`<path d="M22 25 L26 23 L25 27 L28 26" fill="#8c1d24" stroke="none"/><rect x="14.5" y="38" width="3" height="5.5" fill="#fff" stroke="#1a1522" stroke-width="1"/><circle cx="16" cy="40" r="1" fill="#d42828" stroke="none"/><rect x="46.5" y="38" width="3" height="5.5" fill="#fff" stroke="#1a1522" stroke-width="1"/><circle cx="48" cy="40" r="1" fill="#d42828" stroke="none"/>`;
  else if(fm==='kratos') marks=`<path d="M24 20 L27 20 L26 39 L23 39 Z" fill="#c42323" stroke="none"/><path d="M20 39 Q24 49 32 49 Q40 49 44 39 L41 44 Q32 47 23 44 Z" fill="#2a2320"/>`;
  else if(fm==='geralt') marks=`<line x1="25.5" y1="27" x2="27" y2="40" stroke="#9e2424" stroke-width="1.4"/>`;
  else if(fm==='lCircles') marks=`<path d="M23 36.5 Q26 38 29 36.5 M35 36.5 Q38 38 41 36.5" fill="none" stroke="#454a54" stroke-width="1.4"/>`;
  else if(fm==='bamboo') marks=`<rect x="24" y="38" width="16" height="5" rx="2" fill="#4aa64e"/><path d="M19 39 L24 40 M45 39 L40 40" stroke="#d42b2b" stroke-width="1.5"/>`;
  else if(fm==='sukuna') marks=`<path d="M25 37 L27 37 M37 37 L39 37" stroke="#121416" stroke-width="1.5"/>`;
  else if(fm==='joelBeard'||fm==='arthurBeard') marks=`<path d="M20 38 Q22 48 32 48 Q42 48 44 38 L40 42 Q32 45 24 42 Z" fill="url(#${p}h)"/>`;
  else if(fm==='blush') marks=`<ellipse cx="22" cy="37" rx="2.5" ry="1.4" fill="#f0788c" stroke="none" opacity="0.55"/><ellipse cx="42" cy="37" rx="2.5" ry="1.4" fill="#f0788c" stroke="none" opacity="0.55"/>`;
  else if(fm==='beautymark') marks=`<circle cx="27" cy="41.5" r="0.9" fill="#121416" stroke="none"/>`;
  else if(fm==='ellieScar') marks=`<line x1="39" y1="27" x2="38" y2="31.5" stroke="#9e3832" stroke-width="1.4"/><circle cx="24" cy="37.5" r="0.6" fill="#9c5a3c" stroke="none"/><circle cx="40" cy="37.5" r="0.6" fill="#9c5a3c" stroke="none"/>`;
  else if(fm==='gilEar'||fm==='frierenEars') marks=`<circle cx="17" cy="39" r="1.6" fill="#f0c838"/><circle cx="47" cy="39" r="1.6" fill="#f0c838"/>`;
  else if(fm==='lucyEye') marks=`<path d="M22 33 L25 32 M42 33 L39 32" stroke="#d42438" stroke-width="1.8"/>`;
  else if(fm==='choker') marks=`<rect x="26" y="45" width="12" height="2.4" fill="#14161a"/>`;

  let mo=ch.mo||'smile', mouth='';
  if(mo==='none') mouth='';
  else if(mo==='grin'||mo==='bigGrin') mouth=`<path d="M27 39.5 Q32 44.5 37 39.5 Z" fill="#fff"/>`;
  else if(mo==='shark') mouth=`<path d="M26 39 L38 39 L36 44 L28 44 Z" fill="#fff"/><path d="M28 39 L30 42 L32 39 L34 42 L36 39" fill="none" stroke-width="1.2"/>`;
  else if(mo==='fang') mouth=`<path d="M28 40 Q32 43 36 40" fill="none"/><polygon points="33.5,40.8 35,40.8 34.3,42.8" fill="#fff" stroke-width="1"/>`;
  else if(mo==='cat') mouth=`<path d="M29 40.5 Q30.5 42 32 40.2 Q33.5 42 35 40.5" fill="none" stroke-width="1.5"/>`;
  else if(mo==='smirk') mouth=`<path d="M28.5 41 Q33 41.5 36.5 39" fill="none" stroke-width="1.6"/>`;
  else if(mo==='wobble') mouth=`<path d="M29.5 41 Q30.8 40 32 41.5 Q33.2 40 34.5 41" fill="none" stroke-width="1.5"/>`;
  else if(mo==='flat') mouth=`<line x1="29" y1="40.5" x2="35" y2="40.5" stroke-width="1.6"/>`;
  else if(mo==='frown') mouth=`<path d="M29 41.5 Q32 39.5 35 41.5" fill="none" stroke-width="1.6"/>`;
  else mouth=`<path d="M28.5 39.8 Q32 43 35.5 39.8" fill="none" stroke-width="1.6"/>`;

  let front=_gc25dHairFront(p,ch);
  let hat=_gc25dHat(p,ch);
  return `${defs}${collar}${back}${ears}${head}${bangShadow}${nose}${marks}${eyes}${mouth}${front}${hat}`;
}

function _gcChibiSvg(item){
  let ch=item.charSpec;
  if(!ch) return '';
  let p=`g${ch.no}_${(++_gcSvgUid)%100000}_`;
  let customFn=_GC_CUSTOM_HEADS[ch.no];
  let body=customFn?customFn(p):_gcChibiHumanSvg(ch,p);
  return `<svg class="gc-svg gc-chibi" viewBox="0 0 64 64" fill="none" stroke="#1a1522" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function _gcWeaponSvg(item, col, bg){
  return `<svg class="gc-svg" viewBox="0 0 64 64" fill="none" stroke="#1a1522" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="32,5 55,17.5 55,46.5 32,59 9,46.5 9,17.5" stroke="${col}" stroke-width="2.2" fill="${bg}"/>
  </svg>`;
}

function _gcEffectSvg(item, col, bg){
  return `<svg class="gc-svg" viewBox="0 0 64 64" fill="none" stroke="#1a1522" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="32" cy="32" r="22" stroke="${col}" stroke-width="2.2" fill="${bg}"/>
  </svg>`;
}

function _gcSfxSvg(item, col, bg){
  return `<svg class="gc-svg" viewBox="0 0 64 64" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="7" y="7" width="50" height="50" rx="8" fill="${bg}" stroke="${col}" stroke-width="1.8"/>
    <path d="M16 26h8l11-9v30l-11-9h-8z" fill="${col}" fill-opacity="0.22"/>
    <path d="M41 24a10 10 0 0 1 0 16"/>
    <path d="M46 18a18 18 0 0 1 0 28"/>
  </svg>`;
}

function _gcItemArtHtml(item, extraCls){
  let tm=GACHA_TIER_META[item.tier]||GACHA_TIER_META[1];
  let col=item.col||tm.col;
  let svg='';
  if(item.kind==='weapon'){
    svg=_gcWeaponSvg(item,col,tm.bg);
  } else if(item.kind==='effect'){
    svg=_gcEffectSvg(item,col,tm.bg);
  } else if(item.kind==='sfx'){
    svg=_gcSfxSvg(item,col,tm.bg);
  } else {
    svg=_gcChibiSvg(item);
  }
  let imgHtml=item.img?`<img class="gc-img" src="${item.img}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:'';
  return `<div class="gc-art ${extraCls||''}">${svg}${imgHtml}</div>`;
}

function _gcPackArtHtml(pack, opts){
  opts=opts||{};
  let p=`pk_${pack.id}_${(++_gcSvgUid)%100000}_`;
  let acc=pack.accent||'#5a8a5e';
  let themes={
    pack_1:{
      tag:'SERIES 01 · STD',
      bg0:'#28362c', bg1:'#1a241d', bg2:'#0e1410',
      crimp0:'#809684', crimp1:'#425447', crimp2:'#212b24',
      trim:'#7bc47f', trim2:'#d6e8d7', sheen:'rgba(150,235,165,0.16)'
    },
    pack_2:{
      tag:'SERIES 02 · COL',
      bg0:'#1d3d72', bg1:'#112447', bg2:'#091326',
      crimp0:'#78a8e8', crimp1:'#2a528f', crimp2:'#14284a',
      trim:'#5ec8ff', trim2:'#e4f2ff', sheen:'rgba(110,205,255,0.20)'
    },
    pack_3:{
      tag:'SERIES 03 · ARC',
      bg0:'#3c1e63', bg1:'#22103b', bg2:'#110720',
      crimp0:'#c492f5', crimp1:'#5c2e8f', crimp2:'#2b1347',
      trim:'#e0a844', trim2:'#d69eff', sheen:'rgba(210,145,255,0.20)'
    },
    pack_4:{
      tag:'SERIES 04 · APEX',
      bg0:'#5e1419', bg1:'#2d0a0f', bg2:'#120407',
      crimp0:'#f7ca54', crimp1:'#b87c18', crimp2:'#5e3a08',
      trim:'#ff544a', trim2:'#ffd452', sheen:'rgba(255,195,90,0.22)'
    }
  };
  let t=themes[pack.id]||themes.pack_1;

  // Crimp grooves (realistic foil heat-seal ridges at top & bottom)
  let crimpLines='';
  for(let x=20; x<=160; x+=5){
    crimpLines+=`<line x1="${x}" y1="9" x2="${x}" y2="22"/><line x1="${x}" y1="214" x2="${x}" y2="227"/>`;
  }

  // Unique 2.5D centerpiece per pack
  let art='';
  if(pack.id==='pack_1'){
    // PACK 1: 2.5D Field Capsule Pod & Tactical Star Core
    art=`
      <g opacity="0.18" stroke="${t.trim}" stroke-width="1">
        <line x1="20" y1="74" x2="160" y2="74"/><line x1="20" y1="158" x2="160" y2="158"/>
        <path d="M24 58 L40 58 M140 58 L156 58 M24 174 L40 174 M140 174 L156 174"/>
      </g>
      <!-- Side shock clamps -->
      <rect x="29" y="106" width="14" height="20" rx="2" fill="url(#${p}metal)" stroke="#0d120e" stroke-width="1.4"/>
      <rect x="137" y="106" width="14" height="20" rx="2" fill="url(#${p}metal)" stroke="#0d120e" stroke-width="1.4"/>
      <line x1="33" y1="110" x2="33" y2="122" stroke="#18201a" stroke-width="1.6"/>
      <line x1="147" y1="110" x2="147" y2="122" stroke="#18201a" stroke-width="1.6"/>
      <!-- Outer heavy pod bezel -->
      <circle cx="90" cy="116" r="46" fill="rgba(8,14,10,0.55)"/>
      <circle cx="90" cy="116" r="43" fill="url(#${p}metal)" stroke="#111612" stroke-width="1.8"/>
      <circle cx="90" cy="116" r="35" fill="url(#${p}coreBg)" stroke="${t.trim}" stroke-width="1.5"/>
      <!-- Glowing inner target ring + ticks -->
      <circle cx="90" cy="116" r="28" fill="none" stroke="${t.trim}" stroke-width="1" stroke-dasharray="6 4" opacity="0.75"/>
      <!-- 2.5D Shield Star Emblem -->
      <polygon points="90,82 99,104 123,106 105,121 110,145 90,132 70,145 75,121 57,106 81,104" fill="url(#${p}emblem)" stroke="#101a12" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="90,82 99,104 90,116" fill="rgba(255,255,255,0.42)"/>
      <polygon points="90,82 81,104 90,116" fill="rgba(255,255,255,0.18)"/>
      <polygon points="90,116 123,106 105,121" fill="rgba(0,0,0,0.22)"/>
      <polygon points="90,116 110,145 90,132" fill="rgba(0,0,0,0.34)"/>
      <circle cx="90" cy="115" r="7" fill="url(#${p}gem)" stroke="#101a12" stroke-width="1.2"/>
      <!-- Glass reflection arc -->
      <path d="M62 96 A34 34 0 0 1 114 91" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Corner bolts -->
      <circle cx="28" cy="50" r="2.2" fill="url(#${p}metal)"/><circle cx="152" cy="50" r="2.2" fill="url(#${p}metal)"/>
      <circle cx="28" cy="174" r="2.2" fill="url(#${p}metal)"/><circle cx="152" cy="174" r="2.2" fill="url(#${p}metal)"/>
    `;
  } else if(pack.id==='pack_2'){
    // PACK 2: 2.5D Collector Vault Medallion & Cyber Wings
    art=`
      <!-- Holographic speed lines -->
      <g opacity="0.22" stroke="${t.trim}" stroke-width="1.2">
        <line x1="22" y1="145" x2="158" y2="75"/><line x1="22" y1="158" x2="158" y2="88"/>
      </g>
      <!-- Dual 2.5D Swept Collector Wings -->
      <path d="M56 114 L22 92 L28 106 L18 112 L34 120 L26 128 L56 124 Z" fill="url(#${p}metal)" stroke="#09152a" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M124 114 L158 92 L152 106 L162 112 L146 120 L154 128 L124 124 Z" fill="url(#${p}metal)" stroke="#09152a" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M54 115 L29 99 L34 109" fill="none" stroke="${t.trim}" stroke-width="1.3"/>
      <path d="M126 115 L151 99 L146 109" fill="none" stroke="${t.trim}" stroke-width="1.3"/>
      <!-- Octagonal Vault Medallion -->
      <polygon points="73,74 107,74 131,98 131,134 107,158 73,158 49,134 49,98" fill="rgba(5,12,26,0.65)"/>
      <polygon points="74,76 106,76 129,99 129,133 106,156 74,156 51,133 51,99" fill="url(#${p}metal)" stroke="#0c1933" stroke-width="1.8"/>
      <polygon points="77,82 103,82 123,102 123,130 103,150 77,150 57,130 57,102" fill="url(#${p}coreBg)" stroke="${t.trim}" stroke-width="1.4"/>
      <!-- 3D Multi-Faceted Sapphire Gem Core -->
      <polygon points="90,85 117,116 90,147 63,116" fill="url(#${p}emblem)" stroke="#0a1630" stroke-width="1.5"/>
      <polygon points="90,85 90,116 63,116" fill="rgba(255,255,255,0.45)"/>
      <polygon points="90,85 117,116 90,116" fill="rgba(160,232,255,0.26)"/>
      <polygon points="90,147 117,116 90,116" fill="rgba(6,18,46,0.42)"/>
      <polygon points="90,99 104,116 90,133 76,116" fill="url(#${p}gem)" stroke="rgba(255,255,255,0.6)" stroke-width="1"/>
      <circle cx="85" cy="106" r="2.2" fill="#fff" opacity="0.85"/>
    `;
  } else if(pack.id==='pack_3'){
    // PACK 3: 2.5D Arcane Astrolabe & Levitating Runic Crystal
    art=`
      <!-- Antique gold mystic inner frame -->
      <polygon points="27,61 143,61 153,71 153,178 27,178" fill="none" stroke="url(#${p}gold)" stroke-width="1.3" opacity="0.72"/>
      <!-- Crossed Arcane Blades behind ring -->
      <path d="M52 78 L128 154 M128 78 L52 154" stroke="url(#${p}gold)" stroke-width="4" stroke-linecap="round"/>
      <path d="M52 78 L128 154 M128 78 L52 154" stroke="#1b0c30" stroke-width="1.2" stroke-linecap="round"/>
      <!-- Outer Concentric Astrolabe Rings -->
      <circle cx="90" cy="116" r="42" fill="rgba(12,5,24,0.55)" stroke="url(#${p}gold)" stroke-width="2.4"/>
      <circle cx="90" cy="116" r="35" fill="url(#${p}coreBg)" stroke="#c882ff" stroke-width="1.2" stroke-dasharray="4 3"/>
      <circle cx="90" cy="116" r="26" fill="none" stroke="url(#${p}gold)" stroke-width="1" opacity="0.8"/>
      <!-- Cardinal Diamond Markers -->
      <polygon points="90,69 94,74 90,79 86,74" fill="url(#${p}gold)"/>
      <polygon points="90,153 94,158 90,163 86,158" fill="url(#${p}gold)"/>
      <polygon points="43,116 48,112 53,116 48,120" fill="url(#${p}gold)"/>
      <polygon points="127,116 132,112 137,116 132,120" fill="url(#${p}gold)"/>
      <!-- 2.5D Levitating Amethyst Crystal Monolith -->
      <ellipse cx="90" cy="148" rx="14" ry="3.5" fill="rgba(10,4,20,0.65)"/>
      <polygon points="90,74 108,104 103,142 90,154 77,142 72,104" fill="url(#${p}emblem)" stroke="#1b0933" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="90,74 90,115 72,104" fill="rgba(255,255,255,0.42)"/>
      <polygon points="90,74 108,104 90,115" fill="rgba(235,190,255,0.24)"/>
      <polygon points="90,115 108,104 103,142 90,154" fill="rgba(24,6,48,0.45)"/>
      <polygon points="90,94 98,114 90,136 82,114" fill="url(#${p}gem)" stroke="rgba(255,240,200,0.65)" stroke-width="0.9"/>
      <circle cx="85" cy="96" r="2" fill="#fff"/>
    `;
  } else {
    // PACK 4: 2.5D Apex Sovereign Crown & S-Rank Prism Core
    art=`
      <!-- Armored Crimson/Gold Side Flanks -->
      <path d="M18 70 L32 82 L32 152 L18 164 Z" fill="url(#${p}gold)" stroke="#26080b" stroke-width="1.2"/>
      <path d="M162 70 L148 82 L148 152 L162 164 Z" fill="url(#${p}gold)" stroke="#26080b" stroke-width="1.2"/>
      <!-- Radiating Prism Light Rays -->
      <polygon points="90,118 32,74 44,64" fill="rgba(255,212,82,0.16)"/>
      <polygon points="90,118 148,74 136,64" fill="rgba(255,212,82,0.16)"/>
      <polygon points="90,118 28,148 36,158" fill="rgba(255,84,74,0.16)"/>
      <polygon points="90,118 152,148 144,158" fill="rgba(255,84,74,0.16)"/>
      <!-- Spread Armored Valkyrie Wings -->
      <path d="M62 118 L24 90 L34 107 L22 114 L40 123 L28 133 L62 132 Z" fill="url(#${p}gold)" stroke="#24080b" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M118 118 L156 90 L146 107 L158 114 L140 123 L152 133 L118 132 Z" fill="url(#${p}gold)" stroke="#24080b" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M58 122 L33 108 L44 120" fill="none" stroke="#ff544a" stroke-width="1.5"/>
      <path d="M122 122 L147 108 L136 120" fill="none" stroke="#ff544a" stroke-width="1.5"/>
      <!-- 2.5D Sovereign Golden Crown -->
      <polygon points="71,79 67,62 80,71 90,56 100,71 113,62 109,79" fill="url(#${p}gold)" stroke="#280c08" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="90" cy="72" r="2.6" fill="#ff3b35" stroke="#280c08" stroke-width="0.8"/>
      <!-- S-Rank Multi-Faceted Prism Diamond Core -->
      <polygon points="90,82 122,120 90,162 58,120" fill="rgba(16,4,8,0.6)"/>
      <polygon points="90,84 119,120 90,160 61,120" fill="url(#${p}emblem)" stroke="url(#${p}gold)" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="90,84 90,120 61,120" fill="#ff9478" opacity="0.72"/>
      <polygon points="90,84 119,120 90,120" fill="#ffd966" opacity="0.58"/>
      <polygon points="90,120 119,120 90,160" fill="#3a0a14" opacity="0.55"/>
      <polygon points="90,99 106,120 90,141 74,120" fill="url(#${p}gem)" stroke="#fff7d6" stroke-width="1.2"/>
      <polygon points="90,99 90,120 74,120" fill="rgba(255,255,255,0.65)"/>
      <circle cx="84" cy="109" r="2.2" fill="#fff"/>
    `;
  }

  let stageAttr=opts.stage?` data-action="gachaPackInfo:${opts.idx||0}" role="button" tabindex="0" aria-label="${ipEsc((pack.en||'PACK')+' — '+L3('Rates & Drops','確率・収録一覧','Rate & Drop Item'))}"`:'';
  let tapHint=opts.stage?`<span class="gc-pack-tap-hint">${L3('TAP CARD · RATES & DROPS','タップで確率・収録一覧','KETUK · RATE & DROP')}</span>`:'';
  return `<div class="gc-pack-art${opts.stage?' clickable':''}" style="--pk:${acc};"${stageAttr}>
    <svg class="gc-pack-svg" viewBox="0 0 180 236" fill="none" aria-hidden="true">
      <defs>
        <clipPath id="${p}clip">
          <path d="M14,8 L166,8 L166,22 L159,26 L166,30 L166,228 L14,228 L14,30 L21,26 L14,22 Z"/>
        </clipPath>
        <linearGradient id="${p}foil" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${t.bg2}"/>
          <stop offset="16%" stop-color="${t.bg1}"/>
          <stop offset="32%" stop-color="${t.bg0}"/>
          <stop offset="56%" stop-color="${t.bg1}"/>
          <stop offset="82%" stop-color="${t.bg0}"/>
          <stop offset="100%" stop-color="${t.bg2}"/>
        </linearGradient>
        <linearGradient id="${p}crimp" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${t.crimp2}"/>
          <stop offset="28%" stop-color="${t.crimp0}"/>
          <stop offset="54%" stop-color="${t.crimp1}"/>
          <stop offset="80%" stop-color="${t.crimp0}"/>
          <stop offset="100%" stop-color="${t.crimp2}"/>
        </linearGradient>
        <linearGradient id="${p}metal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f2f6fa"/>
          <stop offset="45%" stop-color="#9aa6b4"/>
          <stop offset="100%" stop-color="#3e4652"/>
        </linearGradient>
        <linearGradient id="${p}gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff2a6"/>
          <stop offset="45%" stop-color="#eab338"/>
          <stop offset="100%" stop-color="#7c4e0a"/>
        </linearGradient>
        <radialGradient id="${p}coreBg" cx="40%" cy="35%" r="68%">
          <stop offset="0%" stop-color="${t.bg0}"/>
          <stop offset="100%" stop-color="#07080c"/>
        </radialGradient>
        <linearGradient id="${p}emblem" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stop-color="${t.trim2}"/>
          <stop offset="50%" stop-color="${acc}"/>
          <stop offset="100%" stop-color="${t.bg2}"/>
        </linearGradient>
        <radialGradient id="${p}gem" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="45%" stop-color="${t.trim}"/>
          <stop offset="100%" stop-color="${acc}"/>
        </radialGradient>
      </defs>

      <!-- Pack Foil Body + Clipped Diagonal Specular Sheen -->
      <g clip-path="url(#${p}clip)">
        <rect x="14" y="8" width="152" height="220" fill="url(#${p}foil)"/>
        <polygon points="-10,160 190,-10 190,26 -10,196" fill="${t.sheen}"/>
        <polygon points="-10,192 190,22 190,34 -10,204" fill="rgba(255,255,255,0.12)"/>
        <!-- Top & Bottom Heat-Sealed Foil Crimps -->
        <rect x="14" y="8" width="152" height="15" fill="url(#${p}crimp)"/>
        <rect x="14" y="213" width="152" height="15" fill="url(#${p}crimp)"/>
        <g stroke="rgba(10,12,16,0.34)" stroke-width="1.2">${crimpLines}</g>
        <line x1="14" y1="23" x2="166" y2="23" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>
        <line x1="14" y1="213" x2="166" y2="213" stroke="rgba(0,0,0,0.45)" stroke-width="1.2"/>
        <!-- Inner Chamfered Frame -->
        <polygon points="24,33 144,33 156,45 156,209 24,209" fill="none" stroke="${t.trim}" stroke-width="1.2" stroke-opacity="0.45"/>
        <!-- Top Series Header Strip -->
        <rect x="34" y="39" width="112" height="16" rx="2" fill="rgba(8,10,14,0.68)" stroke="${t.trim}" stroke-width="1" stroke-opacity="0.65"/>
        <text x="90" y="50" text-anchor="middle" font-family="Share Tech Mono, monospace" font-size="8.5" font-weight="700" letter-spacing="1.4" fill="${t.trim2}">${t.tag}</text>
        <!-- Unique 2.5D Pack Centerpiece -->
        ${art}
        <!-- Bottom Recessed Nameplate for Pack Code -->
        <polygon points="34,185 140,185 146,191 146,204 34,204" fill="#0d1014" stroke="${t.trim}" stroke-width="1.4"/>
        <line x1="36" y1="186.5" x2="139" y2="186.5" stroke="rgba(255,255,255,0.24)" stroke-width="1"/>
      </g>

      <!-- Crisp Outer Silhouette Border -->
      <path d="M14,8 L166,8 L166,22 L159,26 L166,30 L166,228 L14,228 L14,30 L21,26 L14,22 Z" fill="none" stroke="#101216" stroke-width="2"/>
      <!-- 3D Left Edge Highlight Rim -->
      <line x1="16" y1="31" x2="16" y2="212" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>
    </svg>
    ${pack.img?`<img class="gc-pack-img" src="${pack.img}" alt="" decoding="async" onerror="this.remove()">`:''}
    <span class="gc-pack-code">${pack.code}</span>
    ${tapHint}
  </div>`;
}

/* ── Logika Roll Gacha ── */
function _gcRollTier(rates){
  let r=Math.random()*100, acc=0;
  for(let t=1;t<=4;t++){
    acc+=(rates[t]||0);
    if(r<acc) return t;
  }
  return 1;
}
function _gcRollItemInTier(tier){
  let catalog=getGachaCatalog();
  let pool=catalog.filter(x=>x.tier===tier);
  if(!pool.length) pool=catalog;
  if(tier===4 && (shopData.gachaT4Pity||0)>=GACHA_T4_PITY_MAX-1){
    let unowned=pool.filter(x=>!_gcIsOwned(x));
    if(unowned.length>0) return unowned[Math.floor(Math.random()*unowned.length)];
  }
  return pool[Math.floor(Math.random()*pool.length)];
}

function pullGachaPack(packIdx, count){
  let idx=(typeof packIdx==='number')?packIdx:(window._gcPackIdx||0);
  let pack=GACHA_PACKS[idx]||GACHA_PACKS[0];
  let n=Math.max(1,parseInt(count,10)||1);
  let totalCost=pack.price*n;
  if((shopData.coins||0)<totalCost){
    showShopToast("⚠ NOT ENOUGH COINS","#cc4444");
    return;
  }
  shopData.coins-=totalCost;
  if(!shopData.gachaOwned) shopData.gachaOwned={};
  if(!Array.isArray(shopData.gachaHistory)) shopData.gachaHistory=[];
  shopData.gachaTotalPulls=(shopData.gachaTotalPulls||0)+n;
  if(typeof shopData.gachaT4Pity!=='number') shopData.gachaT4Pity=0;

  let results=[];
  let totalRefund=0;
  for(let i=0;i<n;i++){
    let tier=_gcRollTier(pack.rates);
    let item=_gcRollItemInTier(tier);
    let isNew=false;
    let refund=0;

    if(item.kind==='weapon'){
      if(!shopData.ownedWeapons) shopData.ownedWeapons=[];
      if(!shopData.ownedWeapons.includes(item.id)){
        shopData.ownedWeapons.push(item.id);
        isNew=true;
      }
      shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    } else if(item.kind==='effect'){
      if(!shopData.ownedEffects) shopData.ownedEffects=['highlight'];
      if(!shopData.ownedEffects.includes(item.id)){
        shopData.ownedEffects.push(item.id);
        isNew=true;
      }
      shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    } else if(item.kind==='sfx'){
      if(!Array.isArray(shopData.ownedSfx)) shopData.ownedSfx=['sfx_default'];
      if(!shopData.ownedSfx.includes(item.id)){
        shopData.ownedSfx.push(item.id);
        isNew=true;
      }
      shopData.gachaOwned[item.id]=(shopData.gachaOwned[item.id]||0)+1;
    } else {
      let prev=shopData.gachaOwned[item.id]||0;
      isNew=(prev===0);
      shopData.gachaOwned[item.id]=prev+1;
    }

    if(!isNew){
      refund=GACHA_TIER_DUP_CASHBACK[item.tier]||375;
    }

    if(tier===4){
      let hasUnownedT4=getGachaCatalog().some(x=>x.tier===4&&!_gcIsOwned(x));
      if(isNew||!hasUnownedT4){
        shopData.gachaT4Pity=0; // langsung reset bila mendapat item Tier 4 NEW (meski pity baru 1/2/3/4)
      } else {
        shopData.gachaT4Pity=Math.min(GACHA_T4_PITY_MAX-1,(shopData.gachaT4Pity||0)+1);
      }
    }

    if(refund>0){
      shopData.coins+=refund;
      totalRefund+=refund;
    }

    let entry={
      id:item.id, code:item.code, name:item.name, kind:item.kind, tier:item.tier,
      packId:pack.id, packCode:pack.code, isNew:isNew, refund:refund, ts:Date.now()
    };
    shopData.gachaHistory.unshift(entry);
    results.push({item:item, isNew:isNew, refund:refund, count:shopData.gachaOwned[item.id]||1});
  }
  if(shopData.gachaHistory.length>50) shopData.gachaHistory=shopData.gachaHistory.slice(0,50);
  saveAll();
  renderShop('gacha');
  _gcShowRevealModal(results, pack, totalRefund);
}

/* ── Helper Shared Drop Rate Bars & Pity ── */
function _gcPackRatesHtml(pack){
  const L=L3;
  let catalog=getGachaCatalog();
  let rateBars=[1,2,3,4].map(t=>{
    let pct=pack.rates[t]||0, tm=GACHA_TIER_META[t];
    return `<div class="gc-rate" style="--tc:${tm.col};">
      <span>${tm.tag}</span>
      <div class="gc-rbar"><i style="width:${pct}%"></i></div>
      <b>${pct}%</b>
    </div>`;
  }).join('');
  let t4Pity=Math.min(GACHA_T4_PITY_MAX-1,shopData.gachaT4Pity||0);
  let hasUnownedT4=catalog.some(x=>x.tier===4&&!_gcIsOwned(x));
  let pityTxt=!hasUnownedT4
    ?L('T4 Complete','T4 コンプ','T4 Lengkap')
    :(t4Pity>=GACHA_T4_PITY_MAX-1
      ?`<em class="gc-pity-hot"><i class="gc-pity-dot" aria-hidden="true"></i>${L('Next T4 = New','次のT4は新規確定','T4 Berikutnya = Baru')}</em>`
      :`${L('T4 New Pity','T4 新規天井','Pity T4 Baru')}: ${t4Pity}/${GACHA_T4_PITY_MAX}`);
  return `<div class="gc-rates-box">
    <div class="gc-rates-h"><span>${L('Drop rates','排出率','Peluang Drop')}</span><span>${pityTxt}</span></div>
    <div class="gc-rates">${rateBars}</div>
  </div>`;
}

/* ── Modal Info Paket: Drop Rate + Daftar Item Drop ── */
function openGachaPackInfoModal(packIdx){
  let idx=((packIdx||0)%GACHA_PACKS.length+GACHA_PACKS.length)%GACHA_PACKS.length;
  let pack=GACHA_PACKS[idx]||GACHA_PACKS[0];
  let old=document.getElementById('gc-packinfo-ov'); if(old) old.remove();
  let isJP=appLang==='jp', L=L3;
  let catalog=getGachaCatalog();
  let activeTiers=[1,2,3,4].filter(t=>(pack.rates[t]||0)>0);
  const kindRank=k=>(k==='weapon'?0:k==='effect'?1:k==='sfx'?2:3);
  let packPool=catalog.filter(it=>activeTiers.includes(it.tier)).sort((a,b)=>{
    if(b.tier!==a.tier) return b.tier-a.tier;
    if(kindRank(a.kind)!==kindRank(b.kind)) return kindRank(a.kind)-kindRank(b.kind);
    return (a.no||999)-(b.no||999);
  });
  let ownedCount=packPool.filter(_gcIsOwned).length;
  let cbTxt=[1,2,3,4].filter(t=>(pack.rates[t]||0)>0).map(t=>`T${t}: ${spN(GACHA_TIER_DUP_CASHBACK[t])}`).join(' · ');

  let flt='all';
  let fltOpts=[['all',L('ALL','すべて','SEMUA')]];
  if(packPool.some(it=>it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx')) fltOpts.push(['exclusive',L('EXCLUSIVE','限定装備','EKSKLUSIF')]);
  activeTiers.slice().reverse().forEach(t=>fltOpts.push([String(t),'T'+t]));

  let ov=document.createElement('div');
  ov.id='gc-packinfo-ov';
  ov.className='mm-root kl-ov gc-ov gc-packinfo-ov'+(isJP?' mm-jp':'');

  const renderPoolGrid=()=>{
    let list=packPool.filter(it=>{
      if(flt==='all') return true;
      if(flt==='exclusive') return it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx';
      return String(it.tier)===flt;
    });
    let cells=list.map(it=>{
      let cnt=_gcOwnedCount(it), own=cnt>0;
      let tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
      let isBadge=it.kind==='badge';
      let badgeRight=(it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx')
        ?`<span class="gc-sk">${it.kind==='weapon'?'WPN':it.kind==='effect'?'FX':'SFX'}</span>`
        :`<span class="gc-stier">${tm.tag}<i class="gc-tdot" aria-hidden="true"></i></span>`;
      let cellLabel=isBadge?(isJP?it.jp:it.name):(isJP?it.jp:it.name);
      return `<button class="gc-sitem${own?' own':' lock'}" data-drop-id="${it.id}" style="--tc:${tm.col};" aria-label="${ipEsc(it.name)}">
        <div class="gc-stop"><span class="gc-sc">${it.code}</span>${badgeRight}</div>
        ${_gcItemArtHtml(it,'grid')}
        <span class="gc-sn">${ipEsc(cellLabel)}</span>
        <span class="gc-st">${own?('✓ ×'+cnt):tm.code}</span>
      </button>`;
    }).join('');
    let gridEl=ov.querySelector('.gc-drop-pool-grid');
    if(gridEl) gridEl.innerHTML=cells;
    ov.querySelectorAll('[data-pi-flt]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-pi-flt')===flt));
  };

  ov.innerHTML=`<div class="kl-box gc-pibox" role="dialog" aria-modal="true" style="--pk:${pack.accent};">
    <div class="kl-box-h">
      <span class="kl-box-t">${ipEsc(L(pack.en,pack.jp,pack.indo))}</span>
      <span class="kl-box-s">${pack.code} · ${ownedCount}/${packPool.length} ${L('OWNED','所持','DIMILIKI')}</span>
    </div>
    <p class="gc-pi-sub">${ipEsc(L(pack.subEn,pack.subJp,pack.subId))}</p>
    ${_gcPackRatesHtml(pack)}
    <div class="mm-note2" style="margin:0 0 8px;">${L('Duplicate cashback','重複還元コイン','Cashback duplikat')}: ${cbTxt}</div>
    <div class="gc-pi-head">
      <span>${L('DROP POOL','収録アイテム','DAFTAR DROP ITEM')} (${packPool.length})</span>
      <em>${L('Tap item for details','タップで詳細','Ketuk item untuk detail')}</em>
    </div>
    <div class="mm-pills gc-flt">${fltOpts.map(f=>`<button class="mm-pill${flt===f[0]?' on':''}" data-pi-flt="${f[0]}">${f[1]}</button>`).join('')}</div>
    <div class="gc-drop-pool-grid gc-grid"></div>
    <div class="kl-acts"><button class="mm-btn dark" id="gc-pi-close">${ipIcon('check')} ${L('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;

  let close=_ktModalAttach(ov,'gachapack');
  renderPoolGrid();
  ov.addEventListener('click',e=>{
    let fb=e.target.closest('[data-pi-flt]');
    if(fb){ flt=fb.getAttribute('data-pi-flt')||'all'; renderPoolGrid(); return; }
    let db=e.target.closest('[data-drop-id]');
    if(db){ openGachaItemDetail(db.getAttribute('data-drop-id')); return; }
  });
  ov.querySelector('#gc-pi-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Modal Animasi Pembukaan Kartu Gacha (Pack Rip + Per-Tier Aura + Tap Info) ── */
function _gcShowRevealModal(results, pack, totalRefund){
  let old=document.getElementById('gc-reveal-ov'); if(old) old.remove();
  let isJP=appLang==='jp', L=L3;
  let multi=results.length>1;
  let maxTier=results.reduce((m,r)=>Math.max(m,r.item.tier||1),1);
  let maxTm=GACHA_TIER_META[maxTier]||GACHA_TIER_META[1];

  let cardsHtml=results.map((r,idx)=>{
    let tm=GACHA_TIER_META[r.item.tier]||GACHA_TIER_META[1];
    let kindLbl=r.item.kind==='weapon'?'WPN':r.item.kind==='effect'?'FX':r.item.kind==='sfx'?'SFX':'BDG';
    let headLeft=r.item.kind==='badge'?`NO. ${r.item.numStr}`:r.item.code;
    let seriesHtml=r.item.kind==='badge'?`<div class="gc-rfront-s">${ipEsc(r.item.series)}</div>`:'';
    let statusHtml=r.isNew
      ?(r.item.kind==='badge'?`<span class="gc-res-tag new">NEW</span>`:`<span class="gc-res-tag exc">NEW · EXCLUSIVE</span>`)
      :`<span class="gc-res-tag dup">DUP ×${r.count}${r.refund>0?' · +'+spN(r.refund)+ipIcon('coin'):''}</span>`;
    return `<div class="gc-rcard tier-${r.item.tier}${r.item.tier>=3?' high':''}" data-idx="${idx}" data-item-id="${r.item.id}" style="--tc:${tm.col};" tabindex="0" role="button" aria-label="${ipEsc(r.item.name)}">
      <div class="gc-rcard-aura" aria-hidden="true"></div>
      <div class="gc-rcard-in">
        <div class="gc-rface back">
          <span class="gc-rback-c">${pack.code} · ${tm.code}</span>
          <span class="gc-rback-q">?</span>
          <span class="gc-rback-t">${L('Tap to flip','タップで開く','Ketuk untuk buka')}</span>
        </div>
        <div class="gc-rface front">
          <div class="gc-rfront-h"><span>${headLeft}</span><em>${tm.tag} · ${kindLbl}</em></div>
          ${_gcItemArtHtml(r.item,'mini')}
          <div class="gc-rfront-meta">
            <div class="gc-rfront-n">${ipEsc(isJP?r.item.jp:r.item.name)}</div>
            ${seriesHtml}
          </div>
          <div class="gc-rfront-foot">${statusHtml}<span class="gc-rcard-infohint">ⓘ ${L('INFO','詳細','INFO')}</span></div>
        </div>
      </div>
    </div>`;
  }).join('');

  let packIdx=GACHA_PACKS.findIndex(p=>p.id===pack.id);
  let canAgain=(shopData.coins||0)>=(pack.price*results.length);
  let ov=document.createElement('div');
  ov.id='gc-reveal-ov';
  ov.className='mm-root kl-ov gc-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gc-rbox${multi?' multi':''}" role="dialog" aria-modal="true" aria-label="GACHA REVEAL">
    <div class="kl-box-h">
      <span class="kl-box-t">${ipEsc(L(pack.en,pack.jp,pack.indo))}</span>
      <span class="kl-box-s">${pack.code} · ×${results.length}${totalRefund>0?' · +'+spN(totalRefund)+' COIN':''}</span>
    </div>
    <div class="gc-rip-stage tier-${maxTier}" style="--tc:${maxTm.col};--pk:${pack.accent};">
      <div class="gc-rip-pack" role="button" tabindex="0" aria-label="${L('Tap to rip pack open','タップしてパックを開封','Ketuk untuk merobek pack')}">
        <div class="gc-rip-aura" aria-hidden="true"></div>
        ${_gcPackArtHtml(pack)}
        <div class="gc-rip-top" aria-hidden="true"></div>
        <div class="gc-rip-line" aria-hidden="true"><span>▸ CUT</span></div>
        <div class="gc-rip-slash" aria-hidden="true"></div>
        <div class="gc-rip-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="gc-rip-prompt">${L('TAP OR SWIPE TO RIP PACK','タップ / スワイプで開封','KETUK / GESER UNTUK MEROBEK PACK')} · <b style="color:${maxTm.col};">${maxTm.tag} SIGNAL</b></div>
    </div>
    <div class="gc-rgrid hidden-pre-rip${multi?' multi':' single'}">${cardsHtml}</div>
    <div class="gc-rev-tip" hidden>${L('Tap any revealed card for full info','開いたカードをタップして詳細表示','Ketuk kartu yang terbuka untuk detail info')}</div>
    <div class="kl-acts">
      <button class="mm-btn ghost" id="gc-rev-flip">${L('Rip & Flip all','一括開封','Buka Semua')}</button>
      <button class="mm-btn ${canAgain?'dark':'ghost'}" id="gc-rev-again" hidden${canAgain?'':' disabled'}>${L('Open again','もう一度','Buka lagi')} (${spN(pack.price*results.length)})</button>
      <button class="mm-btn dark" id="gc-rev-close" hidden>${ipIcon('check')} ${L('Done','完了','Selesai')}</button>
    </div>
  </div>`;

  let cards=[...ov.querySelectorAll('.gc-rcard')];
  let ripStage=ov.querySelector('.gc-rip-stage');
  let ripPack=ov.querySelector('.gc-rip-pack');
  let rgrid=ov.querySelector('.gc-rgrid');
  let revTip=ov.querySelector('.gc-rev-tip');
  let flipBtn=ov.querySelector('#gc-rev-flip');
  let againBtn=ov.querySelector('#gc-rev-again');
  let closeBtn=ov.querySelector('#gc-rev-close');
  let ripped=false, ripStartX=null;

  const allCardsOpen=()=>ripped && cards.every(c=>c.classList.contains('open'));
  const syncFlipBtn=()=>{
    if(allCardsOpen()){
      if(flipBtn) flipBtn.hidden=true;
      if(revTip) revTip.hidden=false;
      if(againBtn){ againBtn.hidden=false; againBtn.classList.add('gc-act-in'); }
      if(closeBtn){ closeBtn.hidden=false; closeBtn.classList.add('gc-act-in'); }
    }
  };
  const flipCard=el=>{
    if(!el||el.classList.contains('open')) return;
    el.classList.add('open');
    syncFlipBtn();
    if(typeof _SFX!=='undefined'&&_SFX.click) try{_SFX.click();}catch(e){}
  };

  const ripPackOpen=(flipAllImmediately)=>{
    if(ripped) return;
    ripped=true;
    if(typeof _SFX!=='undefined'){
      try{
        if(maxTier>=3 && _SFX.crit) _SFX.crit();
        else if(_SFX.click) _SFX.click();
      }catch(e){}
    }
    let rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(ripStage) ripStage.classList.add('ripping');
    const finishRip=()=>{
      if(!ov.isConnected) return;
      if(ripStage) ripStage.hidden=true;
      if(rgrid){ rgrid.classList.remove('hidden-pre-rip'); rgrid.classList.add('ejected'); }
      if(revTip) revTip.hidden=false;
      if(flipBtn) flipBtn.textContent=L('Flip all','すべて開く','Buka semua');
      if(flipAllImmediately){
        cards.forEach(flipCard);
      } else {
        cards.forEach((c,i)=>setTimeout(()=>{ if(ov.isConnected) flipCard(c); },180+i*140));
      }
      syncFlipBtn();
    };
    if(rm){ finishRip(); return; }
    setTimeout(finishRip,420);
  };

  /* Register backdrop guard BEFORE _ktModalAttach so tapping backdrop first rips/flips unrevealed cards */
  ov.addEventListener('click',e=>{
    if(e.target===ov && !allCardsOpen()){
      e.stopImmediatePropagation();
      if(!ripped) ripPackOpen(true);
      else cards.forEach(flipCard);
    }
  });
  let close=_ktModalAttach(ov,'gacharev');

  if(ripPack){
    ripPack.addEventListener('click',()=>ripPackOpen(false));
    ripPack.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); ripPackOpen(false); } });
    ripPack.addEventListener('pointerdown',e=>{ ripStartX=e.clientX; });
    ripPack.addEventListener('pointermove',e=>{
      if(ripStartX!==null && Math.abs(e.clientX-ripStartX)>24){ ripStartX=null; ripPackOpen(false); }
    });
    ripPack.addEventListener('pointerup',()=>{ ripStartX=null; });
  }

  cards.forEach(c=>{
    const onCardActivate=()=>{
      if(!ripped) return;
      if(!c.classList.contains('open')){ flipCard(c); return; }
      let idx=parseInt(c.getAttribute('data-idx'),10);
      let r=results[idx];
      if(r&&r.item) openGachaItemDetail(r.item.id);
    };
    c.addEventListener('click',onCardActivate);
    c.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); onCardActivate(); } });
  });

  flipBtn.addEventListener('click',()=>{
    if(!ripped) ripPackOpen(true);
    else cards.forEach(flipCard);
  });
  closeBtn.addEventListener('click',close);
  againBtn.addEventListener('click',()=>{
    close();
    pullGachaPack(packIdx>=0?packIdx:0, results.length);
  });
  ov.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!allCardsOpen()){
        e.preventDefault();
        if(!ripped) ripPackOpen(true);
        else cards.forEach(flipCard);
      } else {
        close();
      }
    }
  });
}

/* ── Modal Detail Item Showroom ── */
function openGachaItemDetail(itemId){
  let catalog=getGachaCatalog();
  let item=catalog.find(x=>x.id===itemId); if(!item) return;
  let old=document.getElementById('gc-det-ov'); if(old) old.remove();
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let tm=GACHA_TIER_META[item.tier]||GACHA_TIER_META[1];
  let cnt=_gcOwnedCount(item), owned=cnt>0;
  let isBadge=item.kind==='badge';
  let kindTxt=item.kind==='weapon'?L('EXCLUSIVE WEAPON','限定武器'):item.kind==='effect'?L('EXCLUSIVE EFFECT','限定エフェクト'):item.kind==='sfx'?L('EXCLUSIVE SFX','限定効果音'):L3('CHARACTER DOSSIER','キャラ図鑑','DOSSIER KARAKTER');
  let titleLeft=isBadge?`NO. ${item.numStr} · ${item.code}`:item.code;
  let bonusTxt=isBadge
    ?L3('Collectible Character Badge · Stored in Showroom.','コレクションバッジ · 図鑑に記録されます。','Lencana Karakter Koleksi · Tersimpan di Koleksi.')
    :(item.buff||item.desc||'');
  let infoBody=isBadge
    ?`<div class="gc-dno">NO. ${item.numStr} / ${GACHA_BADGES.length}</div>
      <h3>${ipEsc(isJP?item.jp:item.name)}</h3>
      <div class="gc-dseries"><span class="gc-dseries-k">${L3('FROM','出典','DARI')}</span><b>${ipEsc(item.series)}</b></div>
      <div class="gc-dmeta">
        <span class="mm-chip" style="color:${tm.col};border-color:${tm.col};">${tm.tag}</span>
        <span class="mm-chip">${owned?`OWNED ×${cnt}`:L3('LOCKED','未所持','TERKUNCI')}</span>
      </div>
      <div class="mm-note2" style="margin:8px 0 0;">${ipEsc(bonusTxt)}</div>`
    :`<h3>${ipEsc(isJP?item.jp:item.name)}</h3>
      <p>${ipEsc(item.desc)}</p>
      <div class="gc-dmeta">
        <span class="mm-chip" style="color:${tm.col};border-color:${tm.col};">${tm.tag}</span>
        <span class="mm-chip">${owned?`OWNED ×${cnt}`:L3('LOCKED','未所持','TERKUNCI')}</span>
      </div>
      <div class="mm-note2" style="margin:8px 0 0;">${ipEsc(bonusTxt)}</div>`;

  let ov=document.createElement('div');
  ov.id='gc-det-ov';
  ov.className='mm-root kl-ov gc-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gc-dbox" role="dialog" aria-modal="true" style="--tc:${tm.col};">
    <div class="kl-box-h"><span class="kl-box-t">${ipEsc(titleLeft)}</span><span class="kl-box-s">${tm.code} · ${kindTxt}</span></div>
    <div class="gc-dbody">
      ${_gcItemArtHtml(item,'detail')}
      <div class="gc-dinfo">${infoBody}</div>
    </div>
    <div class="kl-acts">${item.kind==='sfx'?`<button type="button" class="mm-btn ghost" id="gc-det-test">${ipIcon('sound')} ${L3('TEST SFX','試聴','TES SFX')}</button>`:''}<button class="mm-btn dark" id="gc-det-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  let close=_ktModalAttach(ov,'gachadet');
  let tst=ov.querySelector('#gc-det-test');
  if(tst) tst.addEventListener('click',()=>{ if(typeof previewSfx==='function') previewSfx(item.id); });
  ov.querySelector('#gc-det-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Navigasi Tab Internal Gacha (Packs / Showroom / History) ── */
function gachaSetPack(idx, dir){
  let n=GACHA_PACKS.length;
  window._gcPackIdx=((idx%n)+n)%n;
  window._gcSlideDir=dir||'';
  renderShop('gacha');
  window._gcSlideDir='';
}
function gachaSetView(view){
  window._gcView=view||'packs';
  window._gcViewAnim=true;
  renderShop('gacha');
  window._gcViewAnim=false;
}
function gachaSetFilter(flt){
  window._gcFilter=flt||'all';
  renderShop('gacha');
}

/* ══════════ RENDER TAB GACHA DI SHOP ══════════ */
function spGachaHtml(coins, isJP){
  const L=L3;
  let view=window._gcView||'packs';
  let viewCls=window._gcViewAnim?' gc-view-enter':'';
  let catalog=getGachaCatalog();
  let ownedTotal=catalog.filter(_gcIsOwned).length;

  let topBar=`<div class="gc-top">
    <div class="gc-pills" role="tablist">
      <button class="mm-pill${view==='packs'?' on':''}" data-action="gachaView:packs">${L('CARDS','カード','KARTU')}</button>
      <button class="mm-pill${view==='showroom'?' on':''}" data-action="gachaView:showroom">${L('SHOWROOM','図鑑','KOLEKSI')} (${ownedTotal}/${catalog.length})</button>
      <button class="mm-pill${view==='history'?' on':''}" data-action="gachaView:history">${L('HISTORY','履歴','RIWAYAT')}</button>
    </div>
  </div>`;

  if(view==='showroom'){
    let flt=window._gcFilter||'all';
    let filtered=catalog.filter(it=>{
      if(flt==='all') return true;
      if(flt==='exclusive') return it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx';
      return String(it.tier)===flt;
    });
    let fltPills=[
      ['all',L('ALL','すべて','SEMUA')],
      ['1','T1'],['2','T2'],['3','T3'],['4','T4'],
      ['exclusive',L('EXCLUSIVE','限定装備','EKSKLUSIF')]
    ].map(f=>`<button class="mm-pill${flt===f[0]?' on':''}" data-action="gachaFilter:${f[0]}">${f[1]}</button>`).join('');

    let cells=filtered.map(it=>{
      let cnt=_gcOwnedCount(it), own=cnt>0;
      let tm=GACHA_TIER_META[it.tier]||GACHA_TIER_META[1];
      let isBadge=it.kind==='badge';
      let badgeRight=(it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx')
        ?`<span class="gc-sk">${it.kind==='weapon'?'WPN':it.kind==='effect'?'FX':'SFX'}</span>`
        :`<span class="gc-stier">${tm.tag}<i class="gc-tdot" aria-hidden="true"></i></span>`;
      let cellLabel=isBadge?`NO. ${it.numStr}`:(isJP?it.jp:it.name);
      let ariaLbl=isBadge?`NO. ${it.numStr} · ${tm.tag}`:`${it.code} ${it.name}`;
      return `<button class="gc-sitem${own?' own':' lock'}" data-action="gachaInspect:${it.id}" style="--tc:${tm.col};" aria-label="${ipEsc(ariaLbl)}">
        <div class="gc-stop"><span class="gc-sc">${it.code}</span>${badgeRight}</div>
        ${_gcItemArtHtml(it,'grid')}
        <span class="gc-sn${isBadge?' num':''}">${ipEsc(cellLabel)}</span>
        <span class="gc-st">${own?('×'+cnt):'—'}</span>
      </button>`;
    }).join('');

    return topBar
      +`<div class="${viewCls}">`
      +ipSec('01',L('GACHA SHOWROOM','ガチャ図鑑','KOLEKSI GACHA'),`${filtered.length} ${L('ITEMS','アイテム','ITEM')}`)
      +`<div class="mm-pills gc-flt">${fltPills}</div>`
      +`<div class="gc-grid">${cells}</div></div>`;
  }

  if(view==='history'){
    let hist=(Array.isArray(shopData.gachaHistory)?shopData.gachaHistory:[]).slice(0,50);
    let rows=hist.length?hist.map(h=>{
      let tm=GACHA_TIER_META[h.tier]||GACHA_TIER_META[1];
      let cat=catalog.find(x=>x.id===h.id);
      let dispName=cat?(isJP?cat.jp:cat.name):h.name;
      let subMeta=cat&&cat.kind==='badge'
        ?`NO. ${cat.numStr} · ${cat.series} · ${h.packCode||'GK'}`
        :`${h.code} · ${h.packCode||'GK'}`;
      let dt=h.ts?new Date(h.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
      return `<div class="gc-hrow" style="--tc:${tm.col};">
        <span class="gc-ht">${tm.tag}</span>
        <div class="gc-hm"><b>${ipEsc(dispName)}</b><i>${ipEsc(subMeta)} ${dt?'· '+dt:''}</i></div>
        <span class="gc-hb ${h.isNew?'new':'dup'}">${h.isNew?'NEW':(h.refund>0?'+'+spN(h.refund)+ipIcon('coin'):'DUP')}</span>
      </div>`;
    }).join(''):`<div class="mm-empty">${L('NO GACHA HISTORY YET','ガチャ履歴はまだありません','BELUM ADA RIWAYAT GACHA')}</div>`;

    return topBar
      +`<div class="${viewCls}">`
      +ipSec('01',L('PULL HISTORY','ガチャ履歴','RIWAYAT TARIKAN'),`${hist.length}/50 · ${shopData.gachaTotalPulls||0} ${L('PULLS','回','KALI')}`)
      +`<div class="gc-hlist">${rows}</div></div>`;
  }

  // Default view: 'packs' — Kartu di tengah + ketuk kartu untuk melihat rate & drop item
  let idx=((window._gcPackIdx||0)%GACHA_PACKS.length+GACHA_PACKS.length)%GACHA_PACKS.length;
  let pack=GACHA_PACKS[idx];
  let slideCls=window._gcSlideDir==='l'?' slide-l':window._gcSlideDir==='r'?' slide-r':'';
  let can1=coins>=pack.price, can5=coins>=(pack.price*5);

  let activeTiers=[1,2,3,4].filter(t=>(pack.rates[t]||0)>0);
  let packPool=catalog.filter(it=>activeTiers.includes(it.tier));
  let packOwned=packPool.filter(_gcIsOwned).length;
  let packExc=packPool.filter(it=>it.kind==='weapon'||it.kind==='effect'||it.kind==='sfx').length;
  let dots=GACHA_PACKS.map((p,i)=>`<button class="gc-dot${i===idx?' on':''}" data-action="gachaSelectPack:${i}" aria-label="${p.code}">${spPad(i+1)}</button>`).join('');

  let cbTxt=[1,2,3,4].map(t=>`T${t} ${spN(GACHA_TIER_DUP_CASHBACK[t])}`).join(' / ');
  return topBar
    +`<div class="${viewCls}">`
    +ipSec('01',L('SELECT CARD PACK','カードパック選択','PILIH PAKET KARTU'),`${pack.code} · ${pack.tierLabel}`)
    +`<div class="mm-panel gc-stage${slideCls}" style="--pk:${pack.accent};">
      <div class="gc-carousel">
        <button class="gc-nav prev" data-action="gachaPrevPack" aria-label="${L('Previous card','前のカード','Kartu sebelumnya')}">◄</button>
        <div class="gc-center">
          <div class="gc-ptitle">${ipEsc(L(pack.en,pack.jp,pack.indo))}</div>
          <div class="gc-psub">${ipEsc(L(pack.subEn,pack.subJp,pack.subId))}</div>
          ${_gcPackArtHtml(pack,{stage:true,idx:idx})}
          <div class="gc-pprice">${ipIcon('coin')}<span>${spN(pack.price)}</span><em>/ ${L('Card','1回','Kartu')}</em></div>
          <button type="button" class="gc-pool-meta gc-pool-btn" data-action="gachaPackInfo:${idx}">${L('Pool','収録','Isi')}: ${packOwned}/${packPool.length} ${L('owned','所持','dimiliki')}${packExc>0?` · ${packExc} ${L('exclusive','限定','eksklusif')}`:''} · <b>${L('RATES & DROPS ▸','確率・収録一覧 ▸','RATE & DROP ▸')}</b></button>
        </div>
        <button class="gc-nav next" data-action="gachaNextPack" aria-label="${L('Next card','次のカード','Kartu berikutnya')}">►</button>
      </div>
      <div class="gc-dots">${dots}</div>
      <div class="gc-pull-acts">
        <button class="mm-btn ${can1?'dark':'ghost'} gc-pull" data-action="gachaPull:${idx}:1"${can1?'':' aria-disabled="true"'}>
          <span>${L('Open ×1','1回引く','Buka ×1')}</span><em>${spN(pack.price)}${ipIcon('coin')}</em>
        </button>
        <button class="mm-btn ${can5?'dark':'ghost'} gc-pull x5" data-action="gachaPull:${idx}:5"${can5?'':' aria-disabled="true"'}>
          <span>${L('Open ×5','5回引く','Buka ×5')}</span><em>${spN(pack.price*5)}${ipIcon('coin')}</em>
        </button>
      </div>
    </div>`
    +`<div class="mm-note2">${L(`Tap the pack card to view drop rates & pool items. Duplicate cashback: ${cbTxt} coins. Every 5th Tier 4 guarantees a new item.`,`カードパックをタップして排出率と収録一覧を表示。重複還元: ${cbTxt} コイン。Tier 4は最大5回目で新規確定。`,`Ketuk kartu pack untuk melihat drop rate & daftar item. Cashback duplikat: ${cbTxt} koin. Setiap Tier 4 ke-5 dijamin item baru.`)}</div>`
    +`</div>`;
}
