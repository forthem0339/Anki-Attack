/* ── LANGUAGE HELPER ── */
const T={
  jp:{
    menu:"メインメニュー",deployOp:"⬡ &nbsp;ゲームスタート",combatRec:"▣ &nbsp;ゲーム記録",
    achiev:"🏆 &nbsp;実績ギャラリー",dailyMiss:"◈ &nbsp;デイリーミッション",
    vocabDB:"📖 &nbsp;単語データベース",sessHist:"📋 &nbsp;セッション履歴",
    transmit:"💾 &nbsp;バックアップ ＆ 復元",langBtn:"JP",langLabel:"言語",
    howToPlay:"❓ &nbsp;遊び方",
    // header/nav
    back:"戻る",profile:"プロフィール",selectProfile:"プロフィール選択",
    newProfile:"＋ 新規プロフィール",deleteProfile:"削除",confirmDelete:"本当に削除しますか？",
    enterName:"プロフィール名を入力",create:"作成",cancel:"キャンセル",
    // stats
    operator:"プロフィール",streak:"連続ログイン",missions:"ミッション",
    easyKotoba:"簡単な単語",masteredKotobaShort:"習得済み",
    sessions:"セッション数",avgAcc:"平均正解率",best:"最高評価",totalXp:"合計XP",
    // game mode
    selectMode:"ゲームモード選択",modeKanji:"漢字 → 読み",modeHira:"読み → 漢字",
    modeArti:"漢字 → 意味",modeChoice:"四択クイズ",
    startGame:"ゲーム開始",customAmt:"カスタム出題数",customBlock:"ブロック選択",
    allWords:"全単語",
    // gameplay
    correct:"正解！",wrong:"不正解",lives:"ライフ",combo:"コンボ",
    revealFuri:"読み仮名を表示",skip:"スキップ",next:"次へ",
    // results
    sessionComplete:"セッション完了",accuracy:"正解率",grade:"評価",
    xpGained:"獲得XP",backMenu:"メインメニューへ",playAgain:"もう一度",
    // vocab
    vocabTitle:"単語データベース",masteredWords:"習得済み単語",totalWords:"総単語数",
    // history
    histTitle:"セッション履歴",runs:"回",recentOps:"直近のオペレーション",clearHist:"✕ 履歴を削除",
    confirmClearHist:"全セッション履歴を削除しますか？",
    // daily missions
    todayMissions:"本日のミッション",grindStreak:"連続ログイン",
    dayStreak:"日連続",keepStreak:"毎日ログインしてストリークを維持しよう！",
    resets:"リセット",
    // achievements
    achievTitle:"実績一覧",locked:"未達成",unlocked:"達成済み",
    achUnlocked:"⬡ 実績解除",xpBonus:"XP ボーナス",
    achNames:{
      r_correct1:"コツコツ",r_correct2:"歴戦の勇士",r_correct3:"伝説",
      r_lv1:"上級ランク",r_lv2:"エキスパートランク",r_lv3:"最高位",
      r_sess1:"精鋭",r_sess2:"容赦なし",r_sess3:"不屈",
      r_mast1:"学者",r_mast2:"賢者",r_mast3:"生き字引",
      reset1:"初回リセット",reset2:"二重リセット",reset3:"三重の脅威",
      reset5:"無限ループ",reset10:"無限プレイヤー",
    },
    achDescs:{
      r_correct1:"{5000}問正解する",r_correct2:"{20000}問正解する",r_correct3:"{75000}問正解する",
      r_lv1:"レベル{40}に到達",r_lv2:"レベル{70}に到達",r_lv3:"レベル{100}に到達",
      r_sess1:"{200}セッション完了（各20問以上正解）",r_sess2:"{600}セッション完了（各20問以上正解）",r_sess3:"{1500}セッション完了（各20問以上正解）",
      r_mast1:"{500}単語を習得（全レベル）",r_mast2:"{2000}単語を習得（全レベル）",r_mast3:"{5000}単語を習得（全レベル）",
      reset1:"1回フルリセット完了",reset2:"2回フルリセット完了",reset3:"3回フルリセット完了",
      reset5:"5回フルリセット完了",reset10:"10回フルリセット完了",
    },
    // daily mission titles
    missionTitles:{
      m_c20:"本日20問正解する",m_c50:"本日50問正解する",
      m_s2:"本日2セッション完了",m_cb8:"8コンボ達成",
      m_ne10:"ミスなし10問正解",m_c100:"本日100問正解する",
      m_s3:"本日3セッション完了",m_cb15:"15コンボ達成",
    },
    // prestige / reset UI
    allComplete:"全{N}実績達成！",
    prestigeReset:"⟳ プレステージリセット",
    prestigeBtn:"🔁 プレステージリセット → {M}× 難易度",
    prestigeLocked:"🔒 プレステージリセット解除済み — まず全実績を達成してください",
    prestigeRemaining:"{R}個残り · リセット回数: {C}",
    trueMax:"👑 全実績達成 — 最高難易度到達 — 真の伝説",
    hardnessBanner:"⚡ リセット #{N} アクティブ — 難易度 {M}×",
    // share
    shareTitle:"進捗を送信",
    // settings
    settings:"設定",hardcoreMode:"ハードコアモード",answerDelay:"回答遅延",
  },
  en:{
    menu:"MAIN MENU",deployOp:"⬡ &nbsp;Start Game",combatRec:"▣ &nbsp;Game Records",
    achiev:"🏆 &nbsp;Achievement Gallery",dailyMiss:"◈ &nbsp;Daily Missions",
    vocabDB:"📖 &nbsp;Vocabulary Database",sessHist:"📋 &nbsp;Session History",
    transmit:"💾 &nbsp;Backup &amp; Restore",langBtn:"EN",langLabel:"Language",
    howToPlay:"❓ &nbsp;How to Play",
    // header/nav
    back:"BACK",profile:"PROFILE",selectProfile:"SELECT PROFILE",
    newProfile:"+ NEW PROFILE",deleteProfile:"DELETE",confirmDelete:"Really delete this profile?",
    enterName:"Enter profile name",create:"CREATE",cancel:"CANCEL",
    // stats
    operator:"Profile",streak:"Streak",missions:"Missions",
    easyKotoba:"Easy Kotoba",masteredKotobaShort:"Mastered",
    sessions:"Sessions",avgAcc:"Avg Acc.",best:"Best",totalXp:"Total XP",
    // game mode
    selectMode:"SELECT MODE",modeKanji:"Kanji → Reading",modeHira:"Reading → Kanji",
    modeArti:"Kanji → Meaning",modeChoice:"Multiple Choice",
    startGame:"START",customAmt:"Custom Amount",customBlock:"Block Select",
    allWords:"All Words",
    // gameplay
    correct:"CORRECT!",wrong:"WRONG",lives:"LIVES",combo:"COMBO",
    revealFuri:"Reveal Furigana",skip:"SKIP",next:"NEXT",
    // results
    sessionComplete:"SESSION COMPLETE",accuracy:"Accuracy",grade:"Grade",
    xpGained:"XP Gained",backMenu:"MAIN MENU",playAgain:"PLAY AGAIN",
    // vocab
    vocabTitle:"VOCABULARY DATABASE",masteredWords:"Mastered Words",totalWords:"Total Words",
    // history
    histTitle:"Session History",runs:"RUNS",recentOps:"RECENT OPERATIONS — LAST",
    clearHist:"✕ &nbsp;CLEAR HISTORY",confirmClearHist:"Clear all session history?",
    // daily missions
    todayMissions:"TODAY'S MISSIONS",grindStreak:"GRIND STREAK",
    dayStreak:"DAY CONSECUTIVE STREAK",keepStreak:"Log in daily to keep your streak alive!",
    resets:"RESETS",
    // achievements
    achievTitle:"ACHIEVEMENTS",locked:"LOCKED",unlocked:"UNLOCKED",
    achUnlocked:"⬡ ACHIEVEMENT UNLOCKED",xpBonus:"XP BONUS",
    achNames:{
      r_correct1:"Grinder",r_correct2:"Veteran",r_correct3:"Legendary",
      r_lv1:"Advanced Rank",r_lv2:"Expert Rank",r_lv3:"Master Rank",
      r_sess1:"Dedicated",r_sess2:"Relentless",r_sess3:"Unbreakable",
      r_mast1:"Scholar",r_mast2:"Sage",r_mast3:"Lexicon",
      reset1:"First Reset",reset2:"Double Reset",reset3:"Triple Threat",
      reset5:"Endless Loop",reset10:"Infinite Player",
    },
    achDescs:{
      r_correct1:"Answer {5000} correctly",r_correct2:"Answer {20000} correctly",r_correct3:"Answer {75000} correctly",
      r_lv1:"Reach level {40}",r_lv2:"Reach level {70}",r_lv3:"Reach level {100}",
      r_sess1:"Complete {200} sessions (≥20 correct each)",r_sess2:"Complete {600} sessions (≥20 correct each)",r_sess3:"Complete {1500} sessions (≥20 correct each)",
      r_mast1:"Master {500} words (all levels)",r_mast2:"Master {2000} words (all levels)",r_mast3:"Master {5000} words (all levels)",
      reset1:"Complete 1 full reset",reset2:"Complete 2 full resets",reset3:"Complete 3 full resets",
      reset5:"Complete 5 full resets",reset10:"Complete 10 full resets",
    },
    missionTitles:{
      m_c20:"Answer 20 correctly today",m_c50:"Answer 50 correctly today",
      m_s2:"Complete 2 sessions today",m_cb8:"Reach an 8-combo streak",
      m_ne10:"10 correct with no mistakes",m_c100:"Answer 100 correctly today",
      m_s3:"Complete 3 sessions today",m_cb15:"Reach a 15-combo streak",
    },
    prestigeReset:"⟳ PRESTIGE RESET",
    prestigeBtn:"🔁 PRESTIGE RESET → {M}× HARDNESS",
    prestigeLocked:"🔒 PRESTIGE RESET LOCKED — COMPLETE ALL ACHIEVEMENTS FIRST",
    prestigeRemaining:"{R} remaining · Resets completed: {C}",
    allComplete:"🎉 ALL {N} ACHIEVEMENTS COMPLETE!",
    trueMax:"👑 ALL ACHIEVEMENTS COMPLETE — MAX HARDNESS REACHED — TRUE LEGEND",
    hardnessBanner:"⚡ RESET #{N} ACTIVE — HARDNESS {M}×",
    // share
    shareTitle:"TRANSMIT PROGRESS",
    // settings
    settings:"SETTINGS",hardcoreMode:"Hardcore Mode",answerDelay:"Answer Delay",
  },
  id:{
    menu:"MENU UTAMA",deployOp:"⬡ &nbsp;Mulai Game",combatRec:"▣ &nbsp;Catatan Game",
    achiev:"🏆 &nbsp;Galeri Pencapaian",dailyMiss:"◈ &nbsp;Misi Harian",
    vocabDB:"📖 &nbsp;Database Kosakata",sessHist:"📋 &nbsp;Riwayat Sesi",
    transmit:"💾 &nbsp;Cadangkan &amp; Pulihkan",langBtn:"ID",langLabel:"Bahasa",
    howToPlay:"❓ &nbsp;Cara Bermain",
    // header/nav
    back:"KEMBALI",profile:"PROFIL",selectProfile:"PILIH PROFIL",
    newProfile:"+ PROFIL BARU",deleteProfile:"HAPUS",confirmDelete:"Yakin ingin menghapus profil ini?",
    enterName:"Masukkan nama profil",create:"BUAT",cancel:"BATAL",
    // stats
    operator:"Profil",streak:"Streak",missions:"Misi",
    easyKotoba:"Kotoba Mudah",masteredKotobaShort:"Dikuasai",
    sessions:"Sesi",avgAcc:"Rata-rata Akurasi",best:"Terbaik",totalXp:"Total XP",
    // game mode
    selectMode:"PILIH MODE",modeKanji:"Kanji → Bacaan",modeHira:"Bacaan → Kanji",
    modeArti:"Kanji → Arti",modeChoice:"Pilihan Ganda",
    startGame:"MULAI",customAmt:"Jumlah Kustom",customBlock:"Pilih Blok",
    allWords:"Semua Kata",
    // gameplay
    correct:"BENAR",wrong:"SALAH",lives:"NYAWA",combo:"KOMBO",
    revealFuri:"Tampilkan Furigana",skip:"LEWATI",next:"LANJUT",
    // results
    sessionComplete:"SESI SELESAI",accuracy:"Akurasi",grade:"Nilai",
    xpGained:"XP Didapat",backMenu:"MENU UTAMA",playAgain:"MAIN LAGI",
    // vocab
    vocabTitle:"DATABASE KOSAKATA",masteredWords:"Kata Dikuasai",totalWords:"Total Kata",
    // history
    histTitle:"Riwayat Sesi",runs:"SESI",recentOps:"OPERASI TERBARU — TERAKHIR",
    clearHist:"✕ &nbsp;HAPUS RIWAYAT",confirmClearHist:"Hapus semua riwayat sesi?",
    // daily missions
    todayMissions:"MISI HARI INI",grindStreak:"STREAK HARIAN",
    dayStreak:"HARI BERTURUT-TURUT",keepStreak:"Masuk setiap hari untuk menjaga streak!",
    resets:"RESET",
    // achievements
    achievTitle:"PENCAPAIAN",locked:"TERKUNCI",unlocked:"TERBUKA",
    achUnlocked:"⬡ PENCAPAIAN TERBUKA",xpBonus:"BONUS XP",
    achNames:{
      r_correct1:"Pekerja Keras",r_correct2:"Veteran",r_correct3:"Legendaris",
      r_lv1:"Peringkat Lanjut",r_lv2:"Peringkat Ahli",r_lv3:"Peringkat Master",
      r_sess1:"Berdedikasi",r_sess2:"Tak Kenal Lelah",r_sess3:"Tak Tergoyahkan",
      r_mast1:"Pelajar",r_mast2:"Bijak",r_mast3:"Kamus Hidup",
      reset1:"Reset Pertama",reset2:"Reset Ganda",reset3:"Ancaman Tiga Kali",
      reset5:"Lingkaran Abadi",reset10:"Pemain Tanpa Batas",
    },
    achDescs:{
      r_correct1:"Jawab {5000} dengan benar",r_correct2:"Jawab {20000} dengan benar",r_correct3:"Jawab {75000} dengan benar",
      r_lv1:"Capai level {40}",r_lv2:"Capai level {70}",r_lv3:"Capai level {100}",
      r_sess1:"Selesaikan {200} sesi (≥20 benar per sesi)",r_sess2:"Selesaikan {600} sesi (≥20 benar per sesi)",r_sess3:"Selesaikan {1500} sesi (≥20 benar per sesi)",
      r_mast1:"Kuasai {500} kata (semua level)",r_mast2:"Kuasai {2000} kata (semua level)",r_mast3:"Kuasai {5000} kata (semua level)",
      reset1:"Selesaikan 1 reset penuh",reset2:"Selesaikan 2 reset penuh",reset3:"Selesaikan 3 reset penuh",
      reset5:"Selesaikan 5 reset penuh",reset10:"Selesaikan 10 reset penuh",
    },
    missionTitles:{
      m_c20:"Jawab 20 dengan benar hari ini",m_c50:"Jawab 50 dengan benar hari ini",
      m_s2:"Selesaikan 2 sesi hari ini",m_cb8:"Capai 8 kombo beruntun",
      m_ne10:"10 benar tanpa salah",m_c100:"Jawab 100 dengan benar hari ini",
      m_s3:"Selesaikan 3 sesi hari ini",m_cb15:"Capai 15 kombo beruntun",
    },
    prestigeReset:"⟳ RESET PRESTIGE",
    prestigeBtn:"🔁 RESET PRESTIGE → {M}× KESULITAN",
    prestigeLocked:"🔒 RESET PRESTIGE TERKUNCI — SELESAIKAN SEMUA PENCAPAIAN DULU",
    prestigeRemaining:"{R} tersisa · Reset selesai: {C}",
    allComplete:"SEMUA {N} PENCAPAIAN SELESAI",
    trueMax:"👑 SEMUA PENCAPAIAN SELESAI — KESULITAN MAKSIMAL — LEGENDA SEJATI",
    hardnessBanner:"⚡ RESET #{N} AKTIF — KESULITAN {M}×",
    // share
    shareTitle:"KIRIM PROGRES",
    // settings
    settings:"PENGATURAN",hardcoreMode:"Mode Hardcore",answerDelay:"Jeda Jawaban",
  }
};
const LANG_CYCLE=['jp','en','id'];
function cycleAppLang(){
  let i=LANG_CYCLE.indexOf(appLang);
  appLang=LANG_CYCLE[(i+1)%LANG_CYCLE.length];
  if(typeof saveAll==='function') saveAll();
  return appLang;
}
function L3(en,jp,id){
  if(appLang==='jp') return jp;
  if(appLang==='id') return (id!==undefined&&id!==null)?id:en;
  return en;
}
function t(key){return (T[appLang]||T.en)[key]||T.en[key]||key;}

/* ── RESET ACHIEVEMENTS ── */
const RESET_ACHIEVEMENTS=[
  {id:"reset1", resets:1,  mult:1.5, icon:"🔁", name:"First Reset",       desc:"Complete 1 full reset",          reward:1000},
  {id:"reset2", resets:2,  mult:2.0, icon:"🔄", name:"Double Reset",       desc:"Complete 2 full resets",         reward:2500},
  {id:"reset3", resets:3,  mult:2.5, icon:"⚡", name:"Triple Threat",      desc:"Complete 3 full resets",         reward:5000},
  {id:"reset5", resets:5,  mult:3.0, icon:"💀", name:"Endless Loop",       desc:"Complete 5 full resets",         reward:10000},
  {id:"reset10",resets:10, mult:4.0, icon:"👑", name:"Infinite Player",  desc:"Complete 10 full resets",        reward:25000},
];
