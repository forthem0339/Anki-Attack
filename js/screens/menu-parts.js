/* ══════════════════════════════════════════════════════════
   MAIN MENU — bagian-bagian tampilan ("industrial instrument panel")
   ──────────────────────────────────────────────────────────
   Isi menu = yang sudah ada (Normal/Play, Statistic, Shop, Missions & Achievements,
   Settings, Exit, Benkyou Analyst, Vocab DB, Session History, Backup). File ini hanya
   menyediakan potongan tampilan: teks, ikon SVG, ring level, bar XP, tile.
   Dipakai oleh renderMenu() di screens/menu.js. Gaya: css/style.css bagian ".mm-".
   ══════════════════════════════════════════════════════════ */

const MM_STR={
  en:{crumb:'ANKI ATTACK / PROFILE',level:'LEVEL',main:'MAIN MENU / INDEX',help:'HOW TO PLAY',
      normal:'NORMAL',normalSub:'Start Game',adventure:'STUDY PLAN',soon:'COMING SOON',soonToast:'Study Plan mode is coming soon',
      stat:'STATISTIC',statSub:'Game Records',shop:'SHOP',coins:'COINS',ach:'ACHIEVEMENT',daily:'DAILY MISSION',
      settings:'SETTINGS',settingsSub:'+ Tutorial',exit:'EXIT',tools:'TOOLS',
      analyst:'BENKYOU ANALYST',analystSub:'Study data',vocab:'VOCAB DATABASE',vocabSub:'All kotoba',
      history:'SESSION HISTORY',historySub:'Past runs',backup:'ACCOUNT MANAGEMENT',backupSub:'Account & Saves',
      bonus:'BONUS OVERVIEW',xpb:'Total XP Bonus',coinb:'Total Coin Bonus',crit:'Total CRIT',correct:'Total Correct Answers',
      simple:'SIMPLE',adv:'ADVANCED',simpleTitle:'SIMPLE MODE',simpleDesc:'Effects · Buffs · Weapon FX · CRIT · Ascend all disabled',
      unlocked:'unlocked'},
  jp:{crumb:'ANKI ATTACK / プロフィール',level:'レベル',main:'メインメニュー / INDEX',help:'遊び方',
      normal:'ノーマル',normalSub:'ゲームスタート',adventure:'STUDY PLAN',soon:'近日公開',soonToast:'スタディプランは近日公開です',
      stat:'統計',statSub:'ゲーム記録',shop:'ショップ',coins:'コイン',ach:'実績',daily:'デイリーミッション',
      settings:'設定',settingsSub:'＋ チュートリアル',exit:'終了',tools:'ツール',
      analyst:'勉強アナリスト',analystSub:'学習データ分析',vocab:'単語データベース',vocabSub:'すべての単語',
      history:'セッション履歴',historySub:'過去の記録',backup:'アカウント管理',backupSub:'アカウント＆セーブ',
      bonus:'ボーナス一覧',xpb:'XPボーナス合計',coinb:'コインボーナス合計',crit:'CRIT合計',correct:'総正解数',
      simple:'シンプル',adv:'アドバンスド',simpleTitle:'シンプルモード',simpleDesc:'エフェクト · バフ · 武器効果 · CRIT · アセンド 全て無効',
      unlocked:'解除'},
  id:{crumb:'ANKI ATTACK / PROFIL',level:'LEVEL',main:'MENU UTAMA / INDEX',help:'CARA MAIN',
      normal:'NORMAL',normalSub:'Mulai Game',adventure:'STUDY PLAN',soon:'SEGERA HADIR',soonToast:'Mode Study Plan segera hadir',
      stat:'STATISTIK',statSub:'Catatan Game',shop:'TOKO',coins:'KOIN',ach:'PENCAPAIAN',daily:'MISI HARIAN',
      settings:'PENGATURAN',settingsSub:'+ Tutorial',exit:'KELUAR',tools:'ALAT',
      analyst:'ANALIS BELAJAR',analystSub:'Data belajar',vocab:'DATABASE KATA',vocabSub:'Semua kotoba',
      history:'RIWAYAT SESI',historySub:'Sesi lalu',backup:'MANAJEMEN AKUN',backupSub:'Akun & Save',
      bonus:'RINGKASAN BONUS',xpb:'Total Bonus XP',coinb:'Total Bonus Koin',crit:'Total CRIT',correct:'Total Jawaban Benar',
      simple:'SEDERHANA',adv:'LANJUTAN',simpleTitle:'MODE SEDERHANA',simpleDesc:'Efek · Buff · FX Senjata · CRIT · Ascend semua nonaktif',
      unlocked:'terbuka'}
};
function mmT(k){ return ((MM_STR[appLang]||MM_STR.en)[k])||MM_STR.en[k]||k; }

/* Ikon garis sederhana (64×64). Dipakai sebagai watermark besar di tile & ikon kecil di tools. */
function mmIcon(name){
  const P={
    sword:'<path d="M52 8l4 4-28 28-4-4z"/><path d="M18 34l12 12"/><path d="M22 42L12 52"/><circle cx="10" cy="54" r="3"/>',
    pin:'<path d="M44 5c-7 0-12 5-12 11 0 9 12 20 12 20s12-11 12-20c0-6-5-11-12-11z"/><circle cx="44" cy="16" r="4"/><path d="M6 40l14-5 14 5 14-5v20l-14 5-14-5-14 5z"/><path d="M20 35v20M34 40v20"/>',
    chart:'<path d="M10 54V30M24 54V18M38 54V36M52 54V10"/><path d="M5 58h56"/>',
    cart:'<path d="M5 10h9l7 32h30l6-22H17"/><circle cx="26" cy="52" r="4"/><circle cx="46" cy="52" r="4"/>',
    target:'<circle cx="30" cy="34" r="24"/><circle cx="30" cy="34" r="14"/><circle cx="30" cy="34" r="4"/><path d="M30 34L56 8M49 8h7v7"/>',
    gear:'<circle cx="32" cy="32" r="9"/><circle cx="32" cy="32" r="19"/><path d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l6 6M46 46l6 6M52 12l-6 6M12 52l6-6"/>',
    exit:'<path d="M26 8H10v48h16"/><path d="M26 32h30M44 20l12 12-12 12"/>',
    lock:'<rect x="12" y="28" width="40" height="28" rx="3"/><path d="M20 28v-8a12 12 0 0124 0v8"/><circle cx="32" cy="42" r="3"/>',
    book:'<path d="M6 12c9-4 17-3 26 3 9-6 17-7 26-3v40c-9-4-17-3-26 3-9-6-17-7-26-3z"/><path d="M32 15v40"/>',
    clock:'<circle cx="32" cy="32" r="25"/><path d="M32 16v16l11 7"/>',
    backup:'<path d="M20 24l12-12 12 12M32 12v32"/><path d="M10 44v12h44V44"/>',
    account:'<circle cx="32" cy="21" r="10"/><path d="M12 56c2-13 10-19 20-19s18 6 20 19"/><path d="M46 16l6 6 10-10"/>',
    analyst:'<path d="M6 48l14-16 10 8 14-22 12 10"/><path d="M6 58h52"/><circle cx="20" cy="32" r="2.5"/><circle cx="44" cy="18" r="2.5"/>'
  };
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]||''}</svg>`;
}

/* Ring level 270° (terbuka di bawah). Busur biru = progres XP level ini. */
function mmRingHtml(lvl,pct){
  const R=50,C=2*Math.PI*R,arc=C*0.75;
  const fill=arc*Math.max(0,Math.min(100,pct))/100;
  return `<div class="mm-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(135 60 60)">`
    +`<circle cx="60" cy="60" r="${R}" class="mm-ring-bg" stroke-dasharray="${arc.toFixed(1)} ${C.toFixed(1)}"/>`
    +(fill>0.5?`<circle cx="60" cy="60" r="${R}" class="mm-ring-fg" style="--len:${fill.toFixed(1)}" stroke-dasharray="${fill.toFixed(1)} ${C.toFixed(1)}"/>`:'')
    +`</g></svg><div class="mm-ring-in"><b>${lvl}</b><i>${mmT('level')}</i></div></div>`;
}

/* Bar XP miring (hitam) dengan skala tick */
function mmXpBarHtml(pct,cur,need){
  return `<div class="mm-xp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">`
    +`<div class="mm-xp-track"><span class="mm-xp-fill" style="width:${pct}%"></span><span class="mm-xp-ticks"></span></div>`
    +`<div class="mm-xp-txt"><span>XP</span><b>${fmtNum(cur)} / ${fmtNum(need)}</b><em>${pct}%</em></div></div>`;
}

/* Nilai ringkasan bonus (rumus sama persis dengan panel bonus sebelumnya) */
function _mmBonusValues(currentMult){
  const lvl=globalStats.level||0;
  let xpPct=0;
  if(currentMult>1) xpPct+=(currentMult-1)*100;
  if(hasEmblem('veteran'))    xpPct+=30;
  if(hasWeapon('keyboard'))   xpPct+=2;
  if(hasWeapon('cutter'))     xpPct+=1.5;
  if(hardcoreMode)            xpPct+=50;
  if(bamboozleMode)           xpPct+=20;
  else if(randomOptions)      xpPct+=10;
  if(shopData.specialEffectsOn&&shopData.specialEffectsOn['ascend']) xpPct+=30;
  if(typeof getGachaBadgeXpBonusPct==='function') xpPct+=getGachaBadgeXpBonusPct();
  let coinPct=Math.round((lvl*0.004+Math.floor(lvl/10)*0.01)*100);
  if(currentMult>1) coinPct+=(currentMult-1)*100;
  if(hasEmblem('workaholic')) coinPct+=50;
  if(hasWeapon('punch'))      coinPct+=30;
  if(hardcoreMode&&hasWeapon('heart')) coinPct+=120;
  let critPct=Math.min(0.31,0.01+lvl*0.001)*100;
  if(hasEmblem('devilhunter')) critPct+=10;
  if(shopData.specialEffectsOn&&shopData.specialEffectsOn['ascend']) critPct+=8;
  if(shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes('luckysession')&&shopData.specialEffectsOn&&shopData.specialEffectsOn['luckysession']) critPct+=5;
  critPct+=(_wpnChainsawCritBonus||0)*100;
  critPct=Math.round(critPct*10)/10;
  return {xp:Math.round(xpPct),coin:Math.round(coinPct),crit:critPct,correct:globalStats.totalCorrect||0};
}

/* Kartu bonus kecil (label mono, nilai besar, penanda naik/datar) */
function _mmBonusCard(label,valueText,positive,tone){
  return `<div class="mm-bcard"><span class="mm-bl">${label}</span><span class="mm-bv${tone?' '+tone:''}">${valueText}</span><span class="mm-bm${positive?' up':''}">${positive?'▲':'—'}</span></div>`;
}

/* Satu tile menu. o: {cls, id, action, idx, label, sub, icon, wm, locked, dark, extra} */
function mmTile(o){
  const attrs=(o.id?` id="${o.id}"`:'')+(o.action?` data-action="${o.action}"`:'');
  return `<div class="mm-cell ${o.cls||''}"><button class="mm-tile${o.dark?' dark':''}${o.locked?' locked':''}"${attrs} aria-label="${(o.label||'').replace(/"/g,'&quot;')}">`
    +(o.idx?`<span class="mm-idx">${o.idx} /</span>`:'')
    +`<span class="mm-tbar"></span>`
    +(o.extraTop||'')
    +`<span class="mm-label">${o.label}</span>`
    +(o.sub?`<span class="mm-sub">${o.sub}</span>`:'')
    +(o.extra||'')
    +(o.wm?`<span class="mm-wm">${mmIcon(o.wm)}</span>`:'')
    +`</button></div>`;
}
/* Tile kecil untuk deret TOOLS */
function mmToolTile(o){
  const attrs=(o.id?` id="${o.id}"`:'')+(o.action?` data-action="${o.action}"`:'');
  return `<div class="mm-cell"><button class="mm-tool"${attrs} aria-label="${o.label.replace(/"/g,'&quot;')}"><span class="mm-ti">${mmIcon(o.icon)}</span><span class="mm-tt"><b>${o.label}</b><i>${o.sub}</i></span></button></div>`;
}

/* Kolom Announcement bergulir (informasi pengingat, progress belajar, & study plan) */
function mmAnnouncementHtml(){
  let isJP = appLang === 'jp';
  let tag = isJP ? 'お知らせ' : 'NOTICE';
  let items = isJP ? [
    '【STUDY PLAN】毎日の学習目標を維持しよう — 継続は力なり',
    '【REMINDER】苦手な単語（Leech）は単語帳で早めに復習',
    '【PROGRESS】日々の進捗を積み上げてランクアップを目指そう',
    '【INFO】Study Plan 機能は順次アップデート予定です'
  ] : [
    '【STUDY PLAN】Maintain daily study goals — consistency is key to retention',
    '【REMINDER】Review challenging kotoba (leeches) in Vocab Database',
    '【PROGRESS】Track your daily sessions to reach the next rank',
    '【INFO】Study Plan interactive features coming soon'
  ];
  let text = items.join('   ✦   ') + '   ✦   ';
  return `<div class="mm-anno" role="region" aria-label="Announcement">`
    + `<div class="mm-anno-tag"><i class="mm-anno-dot"></i><span>${tag}</span></div>`
    + `<div class="mm-anno-track"><div class="mm-anno-text">${text}</div></div>`
    + `</div>`;
}

