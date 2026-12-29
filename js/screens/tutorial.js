/* ══════════════════════════════════════════════════════════
   TUTORIAL — daftar topik tutorial (katalog + progres selesai; walkthrough interaktif: js/tutorial/)
   Gaya "Industrial Instrument Panel" (.mm-root, ip-parts.js), pola sama dengan Settings & Guide.
   Dibuka dari tombol TUTORIAL di halaman Settings (howto.js) dan Daily Mission (progress-hub.js).
   State halaman (render ulang lewat _ttRender(), tidak menambah back-stack):
     window._ttCat   'all' | id kategori
     window._ttOpen  '' | id topik yang sedang dibuka
   Tambah topik baru: cukup tambah satu objek di TT_TOPICS (id unik, cat, en/jp).
   Tombol START memanggil TT_START[id] (diisi tutorial-data.js).
   ══════════════════════════════════════════════════════════ */

const TT_START={};   // diisi js/tutorial/tutorial-data.js (engine: js/tutorial/tutorial-engine.js)

/* Tutorial yang sudah diselesaikan (localStorage, kunci sendiri) */
function ttDoneGet(){ try{ const a=JSON.parse(localStorage.getItem('kotobaTutDone')||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function ttDoneAdd(id){ try{ const a=ttDoneGet(); if(a.indexOf(id)<0){ a.push(id); localStorage.setItem('kotobaTutDone',JSON.stringify(a)); } }catch(e){} }

/* 7 task padat dalam 1 Tutorial terpadu (masing-masing task merangkum 1 alur utuh app). */
const TT_TOPICS=[
  {id:'basics',wm:'play',
    en:{t:'HOME, PROFILES & LEARNED POOL',where:'MAIN MENU ▸ PROFILE SELECT',
      d:'Switch UI density and language, read your rank HUD, create CSV/Text/Free profiles, and unlock the cross-profile Learned Pool.',
      pts:['Simple vs Advanced Menu & instant EN / JP / ID language toggle','Hero Level HUD (Lv 1–500 Apex), XP bar & equipped weapon showcase','Profile Select: Built-in N5–N1, CSV/Text import & Free Mode unlimited groups','Learned Pool: Unlocks at 300+ learned words across all profiles with N1–N5 filter']},
    jp:{t:'ホーム・プロフィール・習得プール',where:'メインメニュー ▸ プロフィール選択',
      d:'表示モードと言語の切替、ランクHUD、CSV/テキスト/フリーモードの作成、全プロフィール横断の習得単語プールを学びます。',
      pts:['シンプル／アドバンス切替と 3言語（EN / JP / ID）トグル','ランクHUD（Lv 1〜500 Apex）、XPバー、装備武器プレビュー','プロフィール：組み込みN5〜N1、CSV/テキスト取込、フリーモード','習得単語プール：累計300語学習で解放され、N1〜N5絞り込みで特訓可能']},
    indo:{t:'BERANDA, PROFIL & LEARNED POOL',where:'MENU UTAMA ▸ PILIH PROFIL',
      d:'Ubah mode tampilan dan bahasa, pahami HUD level, buat profil CSV/Teks/Free Mode, serta buka Smart Learned Pool lintas profil.',
      pts:['Toggle SIMPLE vs ADVANCED & ganti bahasa EN / JP / ID seketika','Kartu Hero HUD (Lv 1–500 Apex), bar XP & pratinjau senjata aktif','Pilih Profil: Bawaan N5–N1, impor CSV/Teks & Free Mode grup bebas','Learned Pool: Terbuka otomatis saat 300+ kata dipelajari dengan filter N1–N5']}},

  {id:'groups',wm:'grid',
    en:{t:'GROUPS, HOLD-KOTOBA & FINAL TEST',where:'GROUP SELECT ▸ BLOCKS & EXAM',
      d:'Switch group layouts, preview any block\'s words via hold-click, track >=70% green progress bars, and earn the red Japanese Final Test stamp.',
      pts:['Controls bar: Tiles / List / Simple view, Status/Mark/JLPT Filter & Size/Multi-Pick','Quick Word Search icon, VIEW ALL KOTOBA & Manage Custom Groups/Kotoba','Hold-Click (Long Press) any group block to open its Kotoba list popup','70%+ turns the progress bar green; passing Final Test stamps a red FINISH TEST seal']},
    jp:{t:'グループ・長押し単語確認・試験',where:'グループ選択 ▸ ブロック＆試験',
      d:'表示切替、ブロック長押しでの単語リスト確認、70%以上緑バー、合格時の赤いファイナルテスト判子まで一括で把握します。',
      pts:['表示切替（タイル／リスト／シンプル）、条件フィルター、出題数／複数選択','単語クイック検索、全単語表示、カスタムグループ管理','長押し（ホールド）でそのグループ内の全単語一覧ポップアップを表示','進捗70%以上でバーが緑色に変化、ファイナルテスト合格で赤い「FINISH TEST」判子を押印']},
    indo:{t:'GRUP, HOLD-KOTOBA & FINAL TEST',where:'PILIH GRUP ▸ BLOK & UJIAN',
      d:'Atur tampilan blok, tahan klik kartu grup untuk melihat daftar kosakata, capai bar hijau >=70%, dan raih stempel merah Final Test.',
      pts:['Kontrol view (Tiles / List / Simple), Filter Status/Mark/JLPT & pilih ukuran/multi-grup','Ikon Cari Cepat kosakata, VIEW ALL KOTOBA & kelola grup/kosakata kustom','Hold Click (tekan tahan) pada blok grup untuk membuka popup daftar kosakatanya','Skor >= 70% mengubah bar menjadi hijau; lulus Final Test memberi cap hanko FINISH TEST merah']}},

  {id:'combat',wm:'sword',
    en:{t:'COMBAT, MODES, SETUP & MODIFIERS',where:'MODE SELECT ▸ BATTLE SCREEN',
      d:'Master all 4 combat modes, combo & CRIT flow, session limits with +20% XP injection, and high-stakes battle modifiers.',
      pts:['4 Combat Modes (Choice, Input, Sort, Row), 4 directions, Word List & Final Test hub','Battle flow: Combo streaks, CRIT hits, tap anywhere to skip wait, Hints, ★ Star & DON\'T KNOW','Session Setup: 5–100 / ∞ word limit, 4–8 choices, response delay & External Injection (+20% XP)','Modifiers: Hardcore (timer & 4 lives), Random (+30%), Bamboozle (+20%), Second Chance, Auto Show Meaning, Free Roam & Custom Kotoba']},
    jp:{t:'戦闘モード・セッション・MOD',where:'モード選択 ▸ 戦闘画面',
      d:'4種の戦闘形式、コンボ＆会心バトル、外部単語混入、ハードコア等のモディファイアをまとめて解説します。',
      pts:['4つの戦闘モード（四択・入力・並替・単語列）、出題方向、単語確認＆試験','戦闘のコツ：コンボ＆CRIT、タップで待機スキップ、ヒント／★マーク／DON\'T KNOWパス','セッション設定：単語数・選択肢数(4〜8)・回答待機時間・外部単語混入(+20% XP)','MOD：ハードコア(時間＆残機4)、ランダム(+30%)、偽択(+20%)、再出題、回答後意味自動表示、フリーローム＆カスタム']},
    indo:{t:'COMBAT, MODE, SETUP & MODIFIER',where:'PILIH MODE ▸ LAYAR PERTARUNGAN',
      d:'Kuasai 4 mode pertarungan, alur combo & CRIT, pengaturan sesi dengan injeksi kata luar (+20% XP), dan semua modifier tempur.',
      pts:['4 Mode (Multi-Choice, Input, Word Sort, Row), 4 arah soal, Word List & Final Test','Alur tempur: Combo, CRIT/Lucky, ketuk layar untuk lewati jeda, Hint, ★ Star & DON\'T KNOW','Session Setup: Batas 5–100/∞ kata, 4–8 opsi, jeda & Injeksi Kosakata Luar (+20% XP)','Modifier: Hardcore (timer & 4 nyawa), Random (+30%), Bamboozle (+20%), Second Chance, Auto Show Meaning, Free Roam & Custom Kotoba']}},

  {id:'shop',wm:'gem',
    en:{t:'SHOP, SFX, WEAPONS & DIAMONDS',where:'SHOP ▸ EFFECT · SFX · DIAMOND · WEAPON · UPGRADE',
      d:'Use the Shop List/Tiles popups to buy and upgrade Slash FX, 9 Click SFX models, Ascend specials, Diamond Emblems, Weapons, and permanent Coin/XP multipliers.',
      pts:['LIST vs TILES view switcher: Tap compact tiles for clean interactive Buy/Equip/Upgrade popups','Slash VFX, Ascend Special FX & 9 Click SFX models (6 in Shop + 3 in Gacha, with ▶ TEST preview)','Diamond Emblems & Upgrades: Unlock passive buffs & permanent Coin, XP, and CRIT multipliers','Weapons (Tier C–S accordions): Equip, upgrade (LV.1–3) & evolve weapons for combat FX & passives']},
    jp:{t:'ショップ・効果音・武器・恒久強化',where:'ショップ ▸ 演出・効果音・ダイヤ・武器・強化',
      d:'リスト／タイル表示とポップアップ操作、斬撃・アセンション演出、9種のクリック効果音、ダイヤ紋章、武器強化・進化、恒久ブーストを網羅します。',
      pts:['リスト／タイル切替：タイル表示ではタップで専用ポップアップから購入・装備・強化','斬撃エフェクト＆クリック効果音（ショップ6種＋ガチャ限定3種 · 試聴ボタン付き）','ダイヤ紋章＆恒久強化：エンブレム解放とXP／コイン／会心率の永続アップ','武器庫（Tier C〜S）：装備・強化(LV.1〜3)・進化で戦闘演出とパッシブ効果が発動']},
    indo:{t:'SHOP, SFX, SENJATA & DIAMOND',where:'SHOP ▸ EFFECT · SFX · DIAMOND · WEAPON · UPGRADE',
      d:'Gunakan mode List/Tiles & popup interaktif untuk membeli Slash FX, 9 model Click SFX, Ascend Special, Emblem Diamond, Senjata, dan Upgrade permanen.',
      pts:['Toggle LIST vs TILES: Ketuk tile ringkas untuk membuka popup interaktif Beli/Equip/Upgrade','Efek tebasan (Slash VFX) & tab SFX berisi 9 variasi suara klik (6 di Shop + 3 dari Gacha, ada tombol ▶ TES)','Diamond Emblems & Permanent Upgrades: Lipat gandakan Coin, XP, Crit & Crit Damage selamanya','Weapons (Akordeon Tier C–S): Equip, upgrade (LV.1–3) & evolusi senjata beserta efek tempurnya']}},

  {id:'gacha',wm:'cards',
    en:{t:'GACHA PACKS, CAPRI T4 & SHOWROOM',where:'SHOP ▸ GACHA · SHOWROOM · HISTORY',
      d:'Inspect pack drop rates before pulling, rip open animated card sleeves, chase Capri Tier 4 with 5-pull pity, and browse your 50-pull log.',
      pts:['4 Card Packs (GK-01 to GK-04, 250–15,000 Coins): Tap the pack card to view Drop Rates & full Drop Pool','Animated Pack-Rip & card-flip reveal: Tap opened cards for details & Tier aura effects','Duplicates refund Coins (75–4,500) by tier; 5th Tier 4 guarantees NEW (resets on any NEW T4)','Showroom & History: Browse all collectible Chibi Badges & exclusive gear + max 50 recent pulls']},
    jp:{t:'ガチャ開封・Capri T4・図鑑＆履歴',where:'ショップ ▸ ガチャ · 図鑑 · 履歴',
      d:'排出率と中身リストの確認、パック開封演出、Tier 4天井とコイン還元、コレクション図鑑・最大50件履歴を解説します。',
      pts:['4種のパック（250〜15,000コイン）：パックタップで排出率＆対象アイテム一覧（Capri T4含む）を確認','パック開封（リップ）＆フリップ演出：開いたカードをタップしてTierオーラと詳細を表示','重複時はTier別コイン還元（75〜4,500）、Tier 4は5回目で新規確定（途中新規でリセット）','図鑑＆履歴：ちびバッジや限定装備のコレクションと最新50件の排出履歴を確認']},
    indo:{t:'GACHA PACK, CAPRI T4 & SHOWROOM',where:'SHOP ▸ GACHA · SHOWROOM · HISTORY',
      d:'Cek Drop Rate & isi pack sebelum gacha, sobek kemasan animasi, kejar Capri Tier 4 dengan sistem pity, dan pantau 50 riwayat terakhir.',
      pts:['4 Pack (GK-01 s/d GK-04): Ketuk kartu pack untuk melihat Drop Rate & daftar seluruh isi drop','Animasi sobek pack (Pack-Rip) & balik kartu: Ketuk kartu terbuka untuk detail & aura tier','Duplikat langsung cashback koin (75–4.500) per tier; Tier 4 ke-5 dijamin BARU (reset jika dapat T4 baru)','Showroom & History: Koleksi Badge Chibi + senjata/efek eksklusif & log maksimal 50 pull terakhir']}},

  {id:'plan',wm:'calendar',
    en:{t:'STUDY PLAN, MISSIONS & PRESTIGE',where:'MAIN MENU ▸ STUDY PLAN · PROGRESS HUB',
      d:'Schedule automated multi-week study plans with exams, complete daily missions and priority SRS reviews, and chase Prestige multipliers.',
      pts:['Study Plan Wizard: Set target profile, daily quota & Weekly/Final Exam schedule on a calendar','Completion Trophy: Clear a plan\'s Final Exam to earn permanent Study Plan Achievements','Daily Missions & Review Priority: Earn Coins & Diamonds and drill your due/weak SRS words','Player Ranks (Lv 1–500 Apex), Achievements & Prestige reset for permanent reward multipliers']},
    jp:{t:'学習プラン・ミッション・実績',where:'メインメニュー ▸ 学習プラン · 進捗ハブ',
      d:'週間＆最終試験つきの学習スケジュール、毎日のミッション＆優先SRS復習、実績＆プレステージを解説します。',
      pts:['学習プラン：対象単語・1日の目標数・週間＆最終試験をカレンダーに自動編成','完走トロフィー：最終試験クリアで学習プラン実績カードを永久記録','デイリーミッション＆優先復習：コイン・ダイヤ獲得と期限到来SRS単語の集中復習','ランク昇格（Lv 1〜500 Apex）、実績達成、全解除後のプレステージ倍率リセット']},
    indo:{t:'STUDY PLAN, MISI HARIAN & PRESTIGE',where:'MENU UTAMA ▸ STUDY PLAN · PROGRESS HUB',
      d:'Susun jadwal belajar multi-minggu lengkap dengan ujian, selesaikan misi harian & review SRS prioritas, hingga Prestige.',
      pts:['Wizard Study Plan: Atur target profil, kuota harian & jadwal Ujian Mingguan/Akhir di kalender','Trofi Kelulusan: Tuntaskan Ujian Akhir untuk mengoleksi pencapaian permanen','Misi Harian & Daily Review Priority: Raih Koin & Diamond sambil melatih kata terlemah (SRS)','Pangkat (Lv 1–500 Apex), Achievements & Prestige reset untuk bonus pengali permanen']}},

  {id:'tools',wm:'book',
    en:{t:'VOCAB DB, ANALYST, ACCOUNT & SETTINGS',where:'TOOLS ▸ DATABASE · ANALYST · ACCOUNT · SETTINGS',
      d:'Search and annotate every word, diagnose weak groups in Benkyou Analyst, manage your Google account & 3 save slots, and tune audio, display & vocab language.',
      pts:['Vocab Database & Benkyou Analyst: Search/edit notes, tag ★ marks, rank weakest groups & train them','Session History & Account Management: Google Drive sync, 3 save slots, auto-save timer & offline .ktb import/export per slot','Settings (Audio & Scale): Fine-tune SFX volume, UI Scale (80–140%) & Font Size preview','Main Vocabulary Language: Switch N5–N1 meanings between Indonesian (ID) and English (EN) independently of the UI language']},
    jp:{t:'単語DB・分析・アカウント管理・設定',where:'ツール ▸ DB · 分析 · アカウント管理 · 設定',
      d:'単語の検索とメモ編集、弱点分析、Google連携＆3つのセーブスロット管理、音量・表示スケール・単語言語の調整を解説します。',
      pts:['単語DB＆勉強アナリスト：検索・解説メモ編集・マーク付与＆弱点グループの自動分析','履歴＆アカウント管理：Googleドライブ同期・3セーブスロット・自動保存・スロット別 .ktb 入出力','設定（音量＆拡大率）：効果音ボリューム、UIスケール(80〜140%)、フォントサイズ調整','メイン単語言語：UI言語とは独立して、N5〜N1の意味をインドネシア語(ID)／英語(EN)で切替可能']},
    indo:{t:'VOCAB DB, ANALYST, AKUN & PENGATURAN',where:'ALAT ▸ DATABASE · ANALYST · AKUN · PENGATURAN',
      d:'Cari & catat kosakata, analisis grup terlemah, kelola akun Google & 3 save slot, serta atur audio, tampilan & bahasa kosakata utama.',
      pts:['Vocab Database & Benkyou Analyst: Edit catatan/mark ★ serta ranking grup dengan error tertinggi','Session History & Manajemen Akun: Sinkron Google Drive, 3 save slot, auto-save & impor/ekspor .ktb per slot','Settings (Audio & Skala): Atur volume SFX, UI Scale (80–140%) & pratinjau Ukuran Font','Bahasa Kosakata Utama: Ubah arti kosakata N5–N1 antara Indonesia (ID) & Inggris (EN) terpisah dari bahasa antarmuka']}}
];

function ttOpenBtnHtml(id,hero){
  if(hero){
    const doneArr=ttDoneGet(), doneN=TT_TOPICS.filter(x=>doneArr.indexOf(x.id)>=0).length;
    return `<button id="${id}" class="mm-btn dark tt-hero" aria-label="${L3('Open tutorial','チュートリアルを開く','Buka tutorial')}">
      <i class="tt-hero-ic">${ipIcon('play')}</i>
      <span class="tt-hero-m"><span class="tt-hero-t">${L3('TUTORIAL','チュートリアル','TUTORIAL')}</span><small>${TT_TOPICS.length} ${L3('TASKS','タスク','TUGAS')} · ${doneN}/${TT_TOPICS.length} ${L3('DONE','完了','SELESAI')}</small></span>
      <em class="tt-hero-go">${L3('OPEN','開く','BUKA')} ▸</em>
    </button>`;
  }
  return `<button id="${id}" class="mm-btn ghost st-sm tt-open"><span>${L3('TUTORIAL','チュートリアル','TUTORIAL')}</span><em>${TT_TOPICS.length} ${L3('TASKS','タスク','TUGAS')} ▸</em></button>`;
}
function ttBindOpenBtn(id){
  const b=document.getElementById(id); if(!b) return;
  b.addEventListener('click',()=>ipMorphNavigate(b,renderTutorial,b.querySelector('.tt-hero-t')||b.querySelector('span')));
}

function renderTutorial(){ window._ttOpen=''; _ttRender(); }

function _ttRender(){
  const isJP=appLang==='jp', L=L3, pad2=n=>String(n).padStart(2,'0');
  const open=window._ttOpen||'';
  const doneArr=ttDoneGet(), doneN=TT_TOPICS.filter(x=>doneArr.indexOf(x.id)>=0).length;
  const fullReady=typeof TT_START.__all__==='function';

  const rowHtml=(x,i)=>{
    const tx=(appLang==='id'?x.indo:x[appLang])||x.en, on=(open===x.id), ready=typeof TT_START[x.id]==='function', isDone=doneArr.indexOf(x.id)>=0;
    const idx=pad2(i+1);
    const body=on?`<div class="tt-body">
        <div class="tt-where"><span>${L('WHERE','場所','LOKASI')}</span>${ipEsc(tx.where)}</div>
        <p class="tt-d">${ipEsc(tx.d)}</p>
        <div class="tt-sub">${L('COVERED IN THIS TASK','このタスクで学べること','CAKUPAN TUGAS INI')}</div>
        <div class="mm-steps">${tx.pts.map((p,k)=>`<div class="mm-step"><span>${pad2(k+1)}</span><p>${ipEsc(p)}</p></div>`).join('')}</div>
        <button class="mm-btn dark st-sm tt-start${ready?'':' is-soon'}" data-tt-start="${x.id}"${ready?'':' aria-disabled="true"'}><span>${L('START TASK','このタスクを開始','MULAI TUGAS')}</span><em>${ready?(isDone?L('REPLAY ▸','もう一度 ▸','ULANGI ▸'):'▸'):L('COMING SOON','準備中','SEGERA HADIR')}</em></button>
      </div>`:'';
    return `<div class="mm-cell"><div class="tt-item${on?' open':''}">
      <button class="tt-head" data-tt="${x.id}" aria-expanded="${on}">
        <span class="tt-n">${idx}</span>
        <span class="tt-m"><b>${ipEsc(tx.t)}</b><i>${ipEsc(tx.where)}</i></span>
        <span class="tt-c${isDone?' ok':''}" title="${isDone?L('Completed','完了','Selesai'):L('Not completed','未完了','Belum selesai')}">${isDone?'✓':''}</span>
        <span class="tt-chev" aria-hidden="true">${on?'▾':'▸'}</span>
      </button>${body}</div></div>`;
  };

  const fullBanner=fullReady?`<button class="mm-btn dark tt-full" data-tt-start="__all__">
    <i class="tt-full-ic">${ipIcon('play')}</i>
    <span class="tt-full-m"><b>${L('START FULL WALKTHROUGH (ALL 7 TASKS)','全7タスクを一括で開始（完全ガイド）','MULAI TUTORIAL LENGKAP (SEMUA 7 TUGAS)')}</b>
    <small>${L('One continuous guided tour covering every system end-to-end','基本操作からショップ・ガチャ・分析まで1回で一気に確認できます','1 tur terpadu dari awal sampai fitur lanjutan tanpa terpotong')}</small></span>
    <em>▸</em>
  </button>`:'';

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:TT_TOPICS.length,l:L('TASKS','タスク','TUGAS')},{v:'100%',l:L('COVERAGE','網羅率','CAKUPAN')},{v:doneN+'/'+TT_TOPICS.length,l:L('COMPLETED','完了','SELESAI')}],crumbL:'ANKI ATTACK / TUTORIAL',crumbR:'INDEX',title:L('TUTORIAL','チュートリアル','TUTORIAL'),em:L('COMPLETE','完全ガイド','TERPADU'),glyph:isJP?'習':'T',backId:'btn-back-tutorial',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${fullBanner}
    ${ipSec('01',L('UNIFIED GUIDE · 7 COMPACT TASKS','統合チュートリアル（全7タスク）','PANDUAN PADAT · 7 TUGAS'),`${doneN}/${TT_TOPICS.length}`)}
    <div class="mm-rows tt-list">${TT_TOPICS.map(rowHtml).join('')}</div>
    <div class="mm-note2">${L('Run the Full Walkthrough above or tap any task below. The screen dims with a spotlight highlighting where each feature lives.','上の「一括で開始」または各タスクを選んで開始します。注目箇所が明るく強調され、ポップアップで解説します。','Jalankan Tutorial Lengkap di atas atau pilih salah satu dari 7 tugas di bawah. Layar meredup dengan sorotan melingkar ke fitur terkait.')}</div>
    ${ipFooter('TUTORIAL // 7 COMPACT TASKS //')}
  </div></div>`;

  ipEnter();

  document.getElementById('btn-back-tutorial').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _ttRender(); });
  document.querySelectorAll('[data-tt]').forEach(b=>b.addEventListener('click',()=>{
    const id=b.getAttribute('data-tt'); window._ttOpen=(window._ttOpen===id)?'':id; _ttRender();
  }));
  document.querySelectorAll('[data-tt-start]').forEach(b=>b.addEventListener('click',()=>{
    const fn=TT_START[b.getAttribute('data-tt-start')];
    if(typeof fn==='function') fn();
    else if(typeof _bkToast==='function') _bkToast(L('TUTORIAL COMING SOON','チュートリアルは準備中です','TUTORIAL SEGERA HADIR'));
  }));
}
