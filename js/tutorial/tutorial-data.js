/* ══════════════════════════════════════════════════════════
   TUTORIAL DATA — 7 task padat (EN / JP / ID) + 1 alur lengkap (__all__).
   Engine: js/tutorial/tutorial-engine.js
   S(sel, judul[EN,JP,ID], isi[EN,JP,ID], layar?, opsi?)
   ══════════════════════════════════════════════════════════ */
(function(){
  const S=(sel,t,d,at,o)=>Object.assign({sel:sel||null,t:t,d:d,at:at||null},o||{});
  const MENU=['renderMenu'], GROUP=['renderGroup'], MODE=['renderMode'], PROFILE=['renderProfile'];
  const SHOP=k=>['renderShop',k], HUB=['renderProgressHub'], STUDY_PLAN=['renderStudyPlanProfiles'];
  const KOTOBA=['renderKotoba'], STATS=['renderStats'], ANALYST=['renderBenkyouAnalyst'];
  const HISTORY=['renderHistory'], SHARE=['renderShare'], HOWTO=['renderHowToPlay'];

  const needProfile=()=>{
    try{
      if(!currentProfile && typeof profiles==='object' && profiles){
        currentProfile=Object.keys(profiles)[0]||null;
      }
      if(currentProfile && profiles[currentProfile] && (!Array.isArray(words)||!words.length)){
        words=[...(profiles[currentProfile].words||[])];
      }
    }catch(e){}
  };

  const ensureSettingsTab=()=>{
    try{
      if(typeof window!=='undefined' && window._htTab!=='settings'){
        window._htTab='settings';
        if(typeof _htRender==='function') _htRender();
      }
    }catch(e){}
  };

  const openSetup=()=>{
    try{
      if(document.getElementById('md-pop-mods')&&typeof ttrClosePop==='function') ttrClosePop();
      let b=document.getElementById('md-blk-setup');
      if(b && !document.getElementById('md-pop-setup')) b.click();
    }catch(e){}
  };

  const openMods=()=>{
    try{
      if(document.getElementById('md-pop-setup')&&typeof ttrClosePop==='function') ttrClosePop();
      let b=document.getElementById('md-blk-mods');
      if(b && !document.getElementById('md-pop-mods')) b.click();
    }catch(e){}
  };

  const flow=(id,name,steps,prep)=>{
    TT_FLOWS[id]={name:name,steps:steps,prep:prep||null};
    TT_START[id]=()=>ttrStart(id);
  };

  /* ── 01: HOME, PROFILES & LEARNED POOL ── */
  flow('basics',['01 · HOME, PROFILES & LEARNED POOL','01 · ホーム＆プロフィール','01 · BERANDA & PROFIL'],[
    S('.mm-toolbar',
      ['Simple / Advanced & Language','シンプル・詳細切替＆言語','Mode Simple / Advanced & Bahasa'],
      ['Switch between SIMPLE (streamlined study) and ADVANCED (Shop, Gacha, Analyst, History), or tap Language to flip instantly across EN, JP, and ID.',
       'SIMPLE（学習特化）とADVANCED（ショップ・ガチャ・分析など全機能）を切替可能。言語ボタンでEN/JP/IDも即座に変更できます。',
       'Pilih SIMPLE untuk fokus belajar cepat atau ADVANCED untuk membuka Shop, Gacha, Analyst, dan History. Tombol bahasa langsung mengganti EN / JP / ID.'],
      MENU),

    S('#mm-hero-level',
      ['Player Rank HUD & Equipment','ランクHUD＆装備','HUD Level & Senjata Aktif'],
      ['Track your XP progress from Lv 1 Beginner up to Lv 500 Apex and preview your equipped Weapon. Tap this card anytime for full Stats.',
       'Lv 1 BeginnerからLv 500 ApexまでのXP進捗と装備武器を表示。タップすると詳細統計へ移動します。',
       'Pantau progres XP dari Lv 1 Beginner hingga Lv 500 Apex serta senjata aktifmu. Ketuk kartu ini kapan saja untuk statistik detail.'],
      MENU),

    S(['#btn-new-operator','.pf-custom'],
      ['Profiles, CSV Import & Free Mode','プロフィール作成＆フリーモード','Buat Profil, Impor CSV & Free Mode'],
      ['Pick built-in N5–N1 decks or create your own from CSV/Text files. Need unlimited custom groups? Create a Free Mode profile!',
       '組み込みのN5〜N1単語帳を使うか、CSV・テキストから自作プロフィールを作成。語数無制限の「フリーモード」も選べます！',
       'Pilih deck bawaan N5–N1 atau impor daftar kata dari file CSV/Teks. Butuh grup dengan ukuran bebas? Buat profil Free Mode!'],
      PROFILE),

    S('#btn-learned-pool',
      ['Smart Learned Pool (300+)','習得単語プール（300語〜）','Smart Learned Pool (300+ Kata)'],
      ['Once you learn 300+ words across any profile, Learned Pool unlocks automatically so you can drill learned words filtered by N1–N5.',
       '全プロフィール合計で300語以上学習すると自動解放。N1〜N5レベルで絞り込んで復習特訓できます。',
       'Begitu total 300+ kosakata dipelajari dari seluruh profil, Learned Pool otomatis terbuka dengan filter JLPT N1–N5.'],
      PROFILE)
  ],needProfile);

  /* ── 02: GROUPS, HOLD-KOTOBA & FINAL TEST ── */
  flow('groups',['02 · GROUPS, HOLD-KOTOBA & TEST','02 · グループ＆長押し＆試験','02 · GRUP, HOLD-KOTOBA & UJIAN'],[
    S('#gs-ctl',
      ['Views, Filter & Group Sizing','表示・フィルター・範囲選択','Tampilan, Filter & Ukuran Grup'],
      ['Switch between Tiles, List, and Simple layouts, filter by Mastery Status/Marks/JLPT, or change block size (25, 50, All, Custom, or Multi-Group Pick).',
       'タイル・リスト・シンプル表示の切替、習得状況/マーク/JLPTフィルター、出題単位（25/50/全/カスタム/複数選択）を調整できます。',
       'Ganti tampilan Tiles / List / Simple, saring grup berdasarkan Status/Mark/JLPT, atau ubah ukuran blok (25, 50, All, Custom, atau Multi-Group).'],
      GROUP),

    S(['.gs-vrow','#btn-gs-search'],
      ['View All & Instant Word Search','全単語＆高速単語検索','Lihat Semua & Cari Cepat'],
      ['Open VIEW ALL KOTOBA for this profile, tap the search icon to jump directly to any word briefing, or manage your own Custom Groups.',
       '「全単語を見る」や検索アイコンから目的の単語の解説へ一発ジャンプ。カスタムグループの編集・管理もここから行えます。',
       'Buka VIEW ALL KOTOBA profil ini, tekan ikon cari untuk lompat langsung ke kosakata tertentu, atau kelola grup buatan sendiri.'],
      GROUP),

    S('.gs-body',
      ['Hold-Click Group Kotoba Popup','ブロック長押しで単語一覧','Hold-Click Daftar Kosakata'],
      ['Tip: Press & hold (long-press) any group card! A popup opens showing every Kotoba inside that block with All, Mastered, and Learning filters.',
       '便利機能：グループカードを長押し（ホールド）すると、その中の全単語リスト（すべて／習得／学習中フィルター付き）が開きます！',
       'Tips penting: Tekan tahan (Hold-Click) pada blok grup mana saja untuk membuka popup daftar seluruh kosakata beserta filter All / Mastered / Learning!'],
      GROUP),

    S('.gs-body',
      ['70% Green Bar & Red Hanko Stamp','70%緑バー＆赤い修了スタンプ','Bar Hijau >=70% & Cap FINISH TEST'],
      ['Words advance Unseen → Learning → Mastered. Reaching >=70% turns the bar green; passing Final Test presses a transparent red Japanese FINISH TEST seal.',
       '単語は未見→学習→習得へ成長。進捗70%以上でバーが緑になり、ファイナルテストに合格すると透明背景の赤い「FINISH TEST」判子が押されます！',
       'Kata naik bertahap Unseen → Learning → Mastered. Skor >=70% membuat bar menjadi hijau; lulus Final Test memberi cap hanko merah FINISH TEST transparan!'],
      GROUP)
  ],needProfile);

  /* ── 03: COMBAT, MODES, SETUP & MODIFIERS ── */
  flow('combat',['03 · COMBAT, MODES & MODIFIERS','03 · 戦闘＆設定・MOD','03 · COMBAT, MODE & MODIFIER'],[
    S('.md-tabs',
      ['4 Modes, Directions & Final Test','4つの戦闘形式＆方向','4 Mode Tempur, Arah & Ujian'],
      ['Choose Multi-Choice, Manual Input, Word Sort, or Row, then tap a direction tile to deploy. You can also launch the block\'s Word List or Final Test Hub.',
       '四択・入力・並替・単語列の4形式から選び、出題方向のタイルを押して出撃。単語リスト確認やファイナルテスト画面もここから開けます。',
       'Pilih Multi-Choice, Input Manual, Word Sort, atau Row lalu ketuk arah soal untuk mulai. Word List dan Final Test Hub juga tersedia di bawahnya.'],
      MODE),

    S(null,
      ['Combo, CRIT, Skip Delay & Aids','コンボ・CRIT・時短と補助','Combo, CRIT, Lewati Jeda & Bantuan'],
      ['Chain answers for Combo Coin/XP multipliers and CRIT strikes. Tap anywhere after answering to skip delays, mark ★ tricky words, or tap DON\'T KNOW cleanly.',
       '連続正解でコンボ＆CRITボーナス！回答後は画面タップで待機演出をスキップ可能。★マークや「DON\'T KNOW」パスでSRS精度を保ちます。',
       'Rangkai jawaban benar untuk multiplier Combo & CRIT. Ketuk layar di mana saja untuk melewati jeda, tandai ★ kata sulit, atau pakai DON\'T KNOW agar SRS akurat.']),

    S('#limit-slider',
      ['Session Setup & Injection (+20%)','セッション設定＆外部混入','Session Setup & Injeksi (+20% XP)'],
      ['Set word limits (5–100 or ∞), 4–8 choices, answer delay, and External Vocab Injection to mix outside/N5–N1 words for +20% bonus XP.',
       '出題数（5〜100/∞）・選択肢数（4〜8）・待機時間を調整。外部単語の混入をONにすると他プロフィール等の単語が混ざり+20% XP！',
       'Atur batas soal (5–100 / ∞), jumlah pilihan (4–8), jeda, dan aktifkan External Vocab Injection agar kata luar tercampur dengan bonus +20% XP.'],
      MODE,{act:openSetup}),

    S('#lbl-hardcore',
      ['Modifiers, Free Roam & Custom','MOD・フリーローム・カスタム','Modifier, Free Roam & Custom'],
      ['Stack Hardcore (timer & 4 lives, −15 XP miss), Random Distractors (+30%), Bamboozle (+20%), Second Chance, Show Question First, Auto Show Meaning (reveals unseen Hiragana/Meaning after answering), plus Free Roam & Custom Kotoba.',
       'ハードコア（タイマー＆残機4）、ランダム選択肢（+30%）、偽択（+20%）、再出題、先読み表示、回答後の非表示項目自動表示（意味・ひらがな）に加え、フリーロームやカスタム単語も切替可能。',
       'Gabungkan Hardcore (timer & 4 nyawa), Random Distractors (+30%), Bamboozle (+20%), Second Chance, Show Question First, Auto Show Meaning (menampilkan Hiragana/Arti yang tersembunyi selesai menjawab), serta toggle Free Roam & Custom Kotoba.'],
      MODE,{act:openMods})
  ],needProfile);

  /* ── 04: SHOP, SFX, WEAPONS, UPGRADES & DIAMONDS ── */
  flow('shop',['04 · SHOP, SFX, WEAPONS & UPGRADES','04 · ショップ・効果音・武器・強化','04 · SHOP, SFX, SENJATA & UPGRADE'],[
    S('.sp-view-seg',
      ['List / Tiles & Effect Popups','表示切替・斬撃演出＆Capri AI','Tampilan List / Tiles & Efek Tebasan'],
      ['Toggle LIST or compact TILES view—tapping any tile opens an interactive Buy/Equip/Upgrade popup! Customize Slash FX & Ascend Specials with Capri AI.',
       'リスト／タイル表示を切替可能（タイル時はタップで専用ポップアップが開きます）。斬撃やアセンション演出を装備し、Capri AIの解説も楽しめます。',
       'Pindah tampilan LIST atau TILES—mengetuk tile membuka popup interaktif Beli/Equip/Upgrade. Pasang Slash VFX & Ascend Special bersama Capri AI!'],
      SHOP('effect')),

    S('.sp-tab[data-sp-tab="sfx"]',
      ['Click SFX Store (9 Sound Models)','クリック効果音ストア（全9種）','Toko Click SFX (9 Variasi Suara)'],
      ['Open the SFX tab to test (▶ TEST) and equip 9 varied UI click sound models: 6 purchasable in Shop plus 3 Gacha-exclusive tones!',
       '「SFX」タブで9種類のUIクリック効果音（ショップ購入6種＋ガチャ限定3種）を試聴（▶ TEST）＆装備できます！',
       'Buka tab SFX untuk mencoba (▶ TES) dan memasang 9 model suara klik tombol: 6 bisa dibeli langsung di Shop & 3 eksklusif dari Gacha!'],
      SHOP('sfx')),

    S('.sp-tab[data-sp-tab="diamond"]',
      ['Diamond Emblems','ダイヤ紋章（エンブレム）','Emblem Diamond'],
      ['Spend Diamonds earned from Daily Missions in the DIAMOND tab to unlock permanent Emblem perks.',
       'デイリーミッション等で集めたダイヤを「ダイヤ」タブで使い、永続効果を持つエンブレムを解放できます。',
       'Gunakan Diamond dari Misi Harian di tab DIAMOND untuk membuka berbagai Emblem berkekuatan pasif permanen.'],
      SHOP('diamond')),

    S('.sp-tab[data-sp-tab="weapon"]',
      ['Weapons, Evolution & FX Gear','武器強化・進化＆FX設定','Senjata, Evolusi & Pengaturan FX'],
      ['Browse collapsible Tier C–S accordions, upgrade weapons (LV.1–3), and Evolve them for combat animations, passive perks, & Capri lightning. Tune VFX via the gear icon.',
       'C〜Sティアの折り畳み武器庫から装備・強化(LV.1〜3)・進化！専用攻撃エフェクトやパッシブ効果が発動し、歯車ボタンから演出強度も調整できます。',
       'Buka akordeon Tier C–S untuk equip, upgrade (LV.1–3), dan evolusi senjata beserta skill pasif & kilat Capri. Atur ukuran/opasitas efek lewat ikon gear.'],
      SHOP('weapon')),

    S('.sp-tab[data-sp-tab="upgrade"]',
      ['Permanent Account Upgrades','恒久アカウント強化','Upgrade Akun Permanen'],
      ['Invest Coins in Coin Boost, XP Amplifier, CRIT Rate, and CRIT Damage—these multipliers apply across every profile permanently!',
       'コインブースト・XPアンプ・会心率・会心ダメージを強化すれば、全プロフィールの報酬倍率が永続で上昇します！',
       'Investasikan koin ke Coin Boost, XP Amplifier, Crit Rate, dan Crit Damage yang berlaku permanen di seluruh profil!'],
      SHOP('upgrade'))
  ]);

  /* ── 05: GACHA PACKS, CAPRI T4 & SHOWROOM ── */
  flow('gacha',['05 · GACHA, CAPRI T4 & SHOWROOM','05 · ガチャ・Capri T4・図鑑','05 · GACHA, CAPRI T4 & SHOWROOM'],[
    S('.gc-stage',
      ['4 Packs & Tap-for-Rates Modal','4種パック＆タップで排出率確認','4 Pack & Cek Drop Rate'],
      ['Switch packs GK-01 to GK-04 (250–15,000 Coins). Tap the pack card anytime to inspect exact Tier 1–4 drop rates and the full drop pool including Capri Tier 4!',
       'GK-01〜GK-04の4種パックを切替可能。パック自体をタップするとTier 1〜4排出率と限定武器Capriを含む全ドロップ一覧を確認できます！',
       'Geser pack GK-01 s/d GK-04 (250–15.000 Koin). Ketuk kartu pack kapan saja untuk melihat detail Drop Rate Tier 1–4 dan seluruh daftar drop termasuk Capri Tier 4!'],
      SHOP('gacha'),{act:()=>{ try{ if(typeof gachaSetView==='function') gachaSetView('packs'); }catch(e){} }}),

    S('.gc-stage',
      ['Pack-Rip Reveal, Pity & Cashback','開封演出・天井＆重複還元','Animasi Sobek Pack, Pity & Cashback'],
      ['Pull ×1 or ×5 to tear open the animated sleeve, then tap each revealed card to flip and inspect tier aura details. Duplicates refund 75–4,500 Coins, and every 5th T4 guarantees NEW!',
       '×1または×5でパックを開封（リップ演出）し、各カードをめくってオーラと詳細を確認！重複は75〜4,500コイン還元、Tier 4は5回目で新規確定です！',
       'Tarik ×1 atau ×5, sobek kemasan animasi, lalu ketuk kartu hasil untuk melihat aura & detailnya. Duplikat langsung cashback 75–4.500 Koin dan T4 ke-5 dijamin BARU!'],
      SHOP('gacha'),{act:()=>{ try{ if(typeof gachaSetView==='function') gachaSetView('packs'); }catch(e){} }}),

    S('.gc-grid',
      ['Showroom & 50-Pull History','図鑑＆最大50件履歴','Showroom & Riwayat Maks 50 Pull'],
      ['Switch to SHOWROOM to browse collected Chibi Badges plus exclusive Weapons/Effects, or HISTORY to inspect up to 50 recent pulls.',
       '「図鑑」では集めたちびバッジや限定武器・演出を一覧でき、「履歴」では最新50件までの排出ログを確認できます。',
       'Pindah ke SHOWROOM untuk melihat koleksi Badge Chibi + senjata/efek eksklusif, atau HISTORY untuk meninjau maksimal 50 pull terakhir.'],
      SHOP('gacha'),{act:()=>{ try{ if(typeof gachaSetView==='function') gachaSetView('showroom'); }catch(e){} }})
  ]);

  /* ── 06: STUDY PLAN, MISSIONS & ACHIEVEMENTS ── */
  flow('plan',['06 · STUDY PLAN, MISSIONS & PRESTIGE','06 · 学習プラン＆ミッション','06 · STUDY PLAN & MISI'],[
    S('#btn-spp-create',
      ['Study Plan Wizard & Calendar','学習プラン＆カレンダー','Wizard Study Plan & Kalender'],
      ['Create a multi-week curriculum with daily quotas for New Words, Weekly Review, Full Review, and Rest Days, capped with milestone Exams and Completion Trophies.',
       '対象単語と1日の目標を設定し、新規・週間復習・総復習・休息日を自動スケジュール。週間試験＆最終試験クリアで達成トロフィーを獲得！',
       'Susun jadwal multi-minggu berisi Kata Baru, Review Mingguan/Total, Hari Istirahat, Ujian Berkala, hingga Trofi Kelulusan permanen.'],
      STUDY_PLAN),

    S(['#btn-drm-open','.dr-card'],
      ['Daily Missions & SRS Review','デイリー＆優先SRS復習','Misi Harian & Review SRS'],
      ['Claim daily Coins and Diamonds in MISSIONS, and run Daily Review Priority to drill your due and weakest SRS vocabulary automatically.',
       '「ミッション」でコインとダイヤを毎日稼ぎ、忘却時期・苦手単語を自動抽出する「デイリー優先復習」で確実に記憶を定着させましょう。',
       'Selesaikan Misi Harian untuk Koin & Diamond, lalu jalankan Daily Review Priority untuk melatih kata SRS terlemah secara otomatis.'],
      HUB,{act:()=>{ try{ const b=document.getElementById('tab-missions'); if(b&&!b.classList.contains('on')) b.click(); }catch(e){} }}),

    S('#tab-achievements',
      ['Achievements & Prestige','実績解除＆プレステージ','Pencapaian & Prestige'],
      ['Track lifetime combat, mastery, and shop milestones in ACHIEVE. Clearing every Achievement unlocks Prestige for permanent reward multipliers!',
       '「実績」タブで長期マイルストーンを確認。全実績をコンプリートすると「プレステージ」が解放され永続報酬倍率がアップします！',
       'Pantau pencapaian jangka panjang di tab ACHIEVE. Menuntaskan seluruh Achievement membuka Prestige demi bonus pengali permanen!'],
      HUB,{act:()=>{ try{ const b=document.getElementById('tab-achievements'); if(b&&!b.classList.contains('on')) b.click(); }catch(e){} }})
  ],needProfile);

  /* ── 07: VOCAB DB, ANALYST, BACKUP & SETTINGS ── */
  flow('tools',['07 · VOCAB DB, ANALYST & SETTINGS','07 · DB・分析・保存・設定','07 · VOCAB DB, ANALYST & PENGATURAN'],[
    S('#kl-q',
      ['Vocab Database & Custom Kotoba','単語DB＆カスタムデッキ','Database Kosakata & Custom'],
      ['Search across profiles by Kanji, Hira, or Meaning, edit study notes, tag ★ Star / Medium / Hard / Similar marks, and organize Custom Kotoba decks.',
       '漢字・ひらがな・意味で即検索。解説メモ編集、★スター/中難/高難/類似語タグ付け、カスタム単語デッキの編成ができます。',
       'Cari kata lintas profil, edit catatan belajar, beri label ★/Medium/Hard/Similar, dan susun deck Custom Kotoba dari sini.'],
      KOTOBA),

    S('.ba-body',
      ['Stats & Benkyou Analyst','統計＆勉強アナリスト','Statistik & Benkyou Analyst'],
      ['Benkyou Analyst ranks your highest-error groups automatically. Tap any weak group report to jump straight into practicing those exact words!',
       '勉強アナリストがミス率の高いグループを自動ランキング。弱点グループをタップすればそのまま該当ブロックの特訓へ出撃できます！',
       'Benkyou Analyst mengurutkan grup dengan tingkat error tertinggi. Ketuk grup lemah mana saja untuk langsung berlatih blok tersebut!'],
      ANALYST),

    S(['#btn-share-drive','.bk-root'],
      ['History Log & Backup / Restore','履歴＆データ保存・復元','Riwayat & Backup / Restore'],
      ['Inspect past runs in Session History, and export/import .ktb or .json backups (or sync to device storage) so your progress is always safe.',
       '「履歴」で過去の対戦記録を振り返り、「バックアップ」から全データを .ktb / .json ファイルとして安全に保存・復元できます。',
       'Cek log sesi di Session History dan ekspor/impor file backup .ktb / .json kapan saja agar progres akun selalu aman.'],
      SHARE),

    S('#sfx-range',
      ['Audio, UI Scale & Guide Settings','音量・UI拡大率・設定','Pengaturan Audio & Skala UI'],
      ['Fine-tune SFX volume, UI Scale (80–140%), Font Size with live preview, Reset defaults, or switch to the GUIDE tab anytime.',
       '効果音音量、UIスケール（80〜140%）、フォントサイズ（プレビュー付き）を調整可能。ガイドタブからテキスト説明書も開けます。',
       'Atur volume SFX, UI Scale (80–140%), ukuran font dengan pratinjau langsung, Reset Default, atau buka tab Panduan kapan saja.'],
      HOWTO,{act:ensureSettingsTab}),

    S('#rollback-panel',
      ['Save Rollback & Undo Admin','セーブ復元＆Admin誤操作解除','Rollback Save & Batal Admin'],
      ['Restore an earlier snapshot (PRE-ADMIN checkpoints are saved automatically before Admin funds apply), create manual Save Points, or use Clean Shop / Undo Admin to keep 100% of your vocab progress while resetting accidental shop purchases.',
       '「03 / セーブ復元」から以前のスナップショット（Admin有効化直前の自動保存 PRE-ADMIN を含む）へ復元、手動セーブポイント作成、または学習進捗を保ったままショップ／Admin状態だけの初期化が可能です。',
       'Lewat panel 03 / ROLLBACK SAVE kamu bisa memulihkan snapshot lama (termasuk checkpoint otomatis PRE-ADMIN sebelum mengaktifkan kode Admin), membuat titik save manual, atau membersihkan item Shop & koin Admin tanpa menghapus progres belajarmu!'],
      HOWTO,{act:ensureSettingsTab})
  ],needProfile);

  /* ── 1 TUTORIAL TERPADU (__all__): menggabungkan seluruh 7 task menjadi 1 tur berurutan ── */
  const allSteps=[];
  ['basics','groups','combat','shop','gacha','plan','tools'].forEach(k=>{
    if(TT_FLOWS[k]&&Array.isArray(TT_FLOWS[k].steps)) allSteps.push(...TT_FLOWS[k].steps);
  });
  flow('__all__',['COMPLETE ANKI ATTACK TOUR','完全攻略チュートリアル','TUR LENGKAP ANKI ATTACK'],allSteps,needProfile);
})();
