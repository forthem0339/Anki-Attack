/* ══════════════════════════════════════════════════════════
   SETTINGS & GUIDE — gaya "Industrial Instrument Panel" (.mm-root, ip-parts.js)
   State halaman (pola renderProfile / Progress Hub), render ulang lewat _htRender():
     window._htTab  'settings' | 'howto'
     window._htSec  '' (indeks topik) | id topik (detail satu topik)
   Fokus: tab SETTINGS = 3 kendali setara tanpa dekorasi · tab GUIDE = indeks topik (tile) →
   satu topik per layar, bukan 8 blok teks panjang berwarna-warni sekaligus.
   ══════════════════════════════════════════════════════════ */
function renderHowToPlay(activeTab){
  window._htTab=(activeTab==='howto')?'howto':'settings';   // argumen lain (mis. event klik) → settings
  window._htSec='';
  _htRender();
}

/* Isi panduan. Blok: steps · dl(name,desc,tone) · code · note · text */
function _htTopics(isJP){
  const dl=(a)=>({t:'dl',items:a});
  return isJP?[
    {id:'profile',label:'プロフィール',sub:'作り方',wm:'user',blocks:[
      {t:'steps',items:['メインメニューから <b>「ゲームスタート」</b> を選択','<b>「プロフィール名」</b> の入力欄に名前を入力する','CSVファイルまたはテキストで単語をインポートする','<b>「インポート」</b> ボタンを押して作成完了！']}]},
    {id:'format',label:'インポート形式',sub:'CSV / テキスト',wm:'file',blocks:[
      {t:'text',text:'各行を以下の形式で入力してください：'},{t:'code',lines:['漢字,ひらがな,意味']},
      {t:'code',lines:['日本語,にほんご,Japanese language','学校,がっこう,school','食べる,たべる,to eat','電車,でんしゃ,train','友達,ともだち,friend']},
      {t:'note',text:'※ 3列必須：漢字 / ひらがな / 意味 · カンマ区切り、1行1単語'}]},
    {id:'modes',label:'ゲームモード',sub:'5種類',wm:'grid',blocks:[
      dl([['四択クイズ','4つの選択肢から正解を選ぶ。素早く学習するのに最適！','cyan'],['手動入力','答えを自分でキーボード入力する。より深い定着を目指せる！','cyan'],
        ['文字並び替え','バラバラになった文字を正しい順番に並べるモード。','cyan'],['単語列','出題単語が一列にまとめて表示され、一つずつ順番に回答。緑＝正解・赤＝不正解・グレー＝未回答。','cyan'],
        ['ハードコード','タイマー制＋ライフ制の緊張感あるモード。','red']]),
      {t:'note',text:'※ 四択・手動入力・文字並び替えには「漢字→ひらがな」「漢字→意味」「ひらがな→漢字」「意味→漢字」の4方向がある。'}]},
    {id:'mods',label:'モディファイア',sub:'8種類',wm:'gear',blocks:[
      dl([['ランダム選択肢','全プロフィールの単語から漢字・読みが最も酷似した紛らわしい選択肢を生成。+30% XP。','purple'],['バンブーズル','全選択肢が正解に酷似した紛らわしい偽物になる。+20% XP。','amber'],
        ['セカンドチャンス','不正解になった単語を、設定した確率で同じセッション内に再出題する。','green'],['間隔反復 (SRS)','SM-2アルゴリズムで単語ごとの復習タイミングを自動最適化。','cyan'],
        ['ハード集中','苦手な単語（スコアが低い単語）を4倍の重みで優先出題。','red'],['先に問題だけ表示','四択モード限定。タップするまで選択肢を隠しておける。',''],
        ['シークレット回答','コンボ・CRIT・レーザー・アセンドバーなどのリアルタイム表示を全て非表示にする。結果はセッション終了後のセッション結果で確認。',''],['カスタム単語','有効化した「カスタム単語グループ」の単語だけを出題。','amber']]),
      {t:'note',text:'※ 各モディファイアは「ゲーム設定」画面から個別にON/OFFできる。'}]},
    {id:'hardcore',label:'ハードコア',sub:'タイマー＋ライフ',wm:'sword',danger:true,blocks:[
      dl([['タイマー制限','時間内に答えないとライフを失う','red'],['ライフ制 ×4','ライフが0でゲームオーバー','red'],['XP減少','ミスするとXPが減少（−15XP）','red'],['タイマー設定','タイマー時間はゲーム設定画面で変更可能',''],['実績','全問正解するとスピードスター実績を獲得！','amber']])]},
    {id:'info',label:'解説・マーク',sub:'似た語 / ★',wm:'book',blocks:[
      dl([['解説 (Penjelasan)','単語ごとの説明。CSV の「penjelasan」列から取り込まれ、プレイ画面の「解説を表示」を押すまで隠れている。編集は「単語リスト確認」の✎や「単語データベース」の✏から。','amber'],
        ['グループ・品詞','単語のグループ(例: N3)と品詞(KK 動詞 / KB 名詞 / KS 形容詞 / UNG 表現 など)がプレイ画面に表示される。',''],
        ['似た語コード','同じコード(例: SP024)を持つ単語があると「≈ 似た語」ボタンが出る。押すと同じコードの単語がスワイプできるカードで並ぶ。出題中の単語のカードはぼかされ、タップで表示。','purple'],
        ['マーク ★','後で復習したい単語に★を付けられる。プレイ画面・単語リスト確認・単語データベースのどこからでもワンタップでON/OFF。','amber'],
        ['マークフィルター','「単語リスト確認」右上の「☆ 絞込」で★マークした単語だけを表示。もう一度タップで解除。','amber']])]},
    {id:'custom',label:'カスタム単語',sub:'グループの作り方',wm:'list',blocks:[
      {t:'steps',items:['「単語リスト確認 (Word List)」を開き、「カスタム」タブへ移動','「＋ 新規作成」でグループ名を付け、含めたい単語にチェックを入れて保存','使いたいグループのスイッチをONにする（複数同時にONも可）','「ゲーム設定」で「カスタム単語」モディファイアをONにすると、有効化したグループの単語だけが出題される']}]},
    {id:'ach',label:'実績・ミッション',sub:'進捗の確認',wm:'target',blocks:[
      {t:'text',text:'メインメニューの <b>「デイリーミッション」</b> から実績一覧とデイリーミッションをまとめて確認できる。プレイするたびに自動で進捗が記録され、条件を達成すると通知が表示される。'}]},
    {id:'rollback',label:'セーブ復元',sub:'ロールバック / Admin解除',wm:'rollback',blocks:[
      {t:'text',text:'誤ってAdminコードを入力したり意図しないショップ購入をした場合でも、<b>設定（SETTINGS）→ 03 / セーブ復元（SAVE ROLLBACK）</b> から安全にやり直せます。'},
      {t:'steps',items:[
        'Adminモード起動時は自動で <b>PRE-ADMIN</b> スナップショットがピン留め保存されます',
        '起動時（BOOT）・セッション終了時（AUTO）・手動ボタン（＋セーブポイント）で最大8件まで履歴を保持',
        'Admin使用後にスナップショットが無かった場合は <b>ショップリセット / ADMIN解除</b> を押すと、学習データ・XP・記録を100%残したままショップ状態とコインだけを正常値に戻せます'
      ]},
      {t:'note',text:'※ ロールバック実行直前にも自動で PRE-ROLLBACK チェックポイントが作られるため、やり直しも可能です。'}]}
  ]:appLang==='id'?[
    {id:'profile',label:'PROFIL',sub:'Cara membuatnya',wm:'user',blocks:[
      {t:'steps',items:['Dari menu utama ketuk <b>"Mulai Game"</b>','Ketik nama di kolom <b>"Profile Designation"</b>','Impor kosakata lewat file CSV atau tempel teks di kotak bawah','Tekan <b>"Import"</b> — profil langsung siap!']}]},
    {id:'format',label:'FORMAT IMPOR',sub:'CSV / teks',wm:'file',blocks:[
      {t:'text',text:'Setiap baris wajib mengikuti format berikut:'},{t:'code',lines:['Kanji,Hiragana,Arti']},
      {t:'code',lines:['日本語,にほんご,Japanese language','学校,がっこう,school','食べる,たべる,to eat','電車,でんしゃ,train','友達,ともだち,friend']},
      {t:'note',text:'※ Wajib 3 kolom: Kanji / Hiragana / Arti · pisahkan dengan koma, 1 kata per baris'}]},
    {id:'modes',label:'MODE GAME',sub:'5 protokol',wm:'grid',blocks:[
      dl([['Multi-Choice','Pilih jawaban benar dari 4–8 opsi. Cocok untuk latihan cepat!','cyan'],['Input Manual','Ketik sendiri jawabannya agar hafalan lebih melekat.','cyan'],
        ['Word Sort','Susun huruf acak menjadi kata yang benar.','cyan'],['Baris (Row)','Semua kata tampil sejajar, jawab berurutan satu per satu. Hijau = benar · Merah = salah · Abu = belum dijawab.','cyan'],
        ['Hardcore','Mode ber-timer + sistem 4 nyawa untuk latihan bertekanan tinggi.','red']]),
      {t:'note',text:'※ Choice, Manual Input, dan Word Sort masing-masing mendukung 4 arah: Kanji→Hira, Kanji→Arti, Hira→Kanji, Arti→Kanji.'}]},
    {id:'mods',label:'MODIFIER',sub:'8 opsi',wm:'gear',blocks:[
      dl([['Random Distractors','Pengecoh diambil dari kanji/bacaan paling mirip di SELURUH profil. +30% XP.','purple'],['Bamboozle','Semua opsi dimutasi menjadi jebakan mirip jawaban asli. +20% XP.','amber'],
        ['Second Chance','Kata yang salah akan dijadwalkan ulang dalam sesi yang sama.','green'],['Spaced Repetition (SRS)',"Algoritma SM-2 otomatis mengatur jadwal ulangan tiap kata.",'cyan'],
        ['Hard Focus',"Kata terlemah (skor rendah) diprioritaskan dengan bobot 4×.",'red'],['Show Question First','Khusus Multi-Choice. Opsi tersembunyi sampai kamu ketuk untuk membuka.',''],
        ['Secret Answer','Sembunyikan indikator skor langsung (combo, CRIT, dll) dan tampilkan semuanya di hasil akhir.',''],['Custom Kotoba','Hanya mengambil kata dari grup Custom Kotoba yang aktif.','amber']]),
      {t:'note',text:'※ Setiap modifier bisa dinyalakan/matikan secara bebas di layar Game Config.'}]},
    {id:'hardcore',label:'HARDCORE',sub:'Timer + nyawa',wm:'sword',danger:true,blocks:[
      dl([['Tekanan timer','Jawab sebelum bar habis atau kehilangan 1 nyawa','red'],['4 nyawa','Habis = Game Over','red'],['Penalti XP','Setiap jawaban salah memotong XP (−15 XP)','red'],['Durasi timer','Bisa diatur di layar Game Config',''],['Achievement','Menangkan sesi tanpa mati untuk membuka Speedster!','amber']])]},
    {id:'info',label:'INFO KATA & MARK',sub:'Mirip / ★',wm:'book',blocks:[
      dl([['Penjelasan','Catatan tiap kata. Di game tersembunyi sampai kotak catatan ditekan. Bisa diedit di Word List atau Vocab DB.','amber'],
        ['Grup & Jenis','Menampilkan grup (mis. N3) dan kelas kata (KK/KB/KS/UNG).',''],
        ['Kode Mirip','Kata dengan kode sama (mis. SP024) memunculkan tombol "≈ MIRIP" untuk membandingkan kartu kata mirip.','purple'],
        ['Mark ★','Tandai kata sulit untuk difokuskan nanti. Sinkron antara game, Word List, dan Vocab DB.','amber']])]},
    {id:'custom',label:'GRUP KUSTOM',sub:'Buat set sendiri',wm:'list',blocks:[
      {t:'steps',items:['Buka "Word List" lalu pindah ke tab "CUSTOM"','Ketuk "+ New" untuk menamai grup & centang kata yang diinginkan','Nyalakan sakelar grup yang ingin dimainkan','Aktifkan modifier "Custom Kotoba" di Game Settings']}]},
    {id:'ach',label:'PROGRES',sub:'Misi & pencapaian',wm:'target',blocks:[
      {t:'text',text:'Ketuk <b>"Daily Mission"</b> di menu utama untuk memantau Achievement & Misi Harian. Semua pencapaian memberi hadiah XP <b>dan</b> Koin.'}]},
    {id:'rollback',label:'ROLLBACK SAVE',sub:'Batal Admin & Pembelian',wm:'rollback',blocks:[
      {t:'text',text:'Tidak sengaja menyalakan mode <b>Admin</b> atau membeli item yang tidak diinginkan? Buka <b>Pengaturan → 03 / ROLLBACK SAVE</b> untuk memulihkan kondisi sebelumnya.'},
      {t:'steps',items:[
        'Setiap kode Admin dimasukkan, sistem otomatis mengunci snapshot <b>PRE-ADMIN</b> terlebih dahulu',
        'Snapshot otomatis juga dibuat saat buka app (BOOT), selesai sesi (AUTO), atau lewat tombol <b>+ TITIK SAVE</b> (maks. 8 slot)',
        'Jika terlanjur memakai Admin sebelum fitur ini ada, pakai tombol <b>BERSIHKAN SHOP / BATAL ADMIN</b>: progres kosakata, XP, level, histori & Study Plan tetap 100% utuh, hanya Shop & koin yang dibersihkan!'
      ]},
      {t:'note',text:'※ Sebelum rollback dijalankan, sistem juga membuat snapshot PRE-ROLLBACK agar bisa dibatalkan lagi.'}]}
  ]:[
    {id:'profile',label:'PROFILE',sub:'How to create one',wm:'user',blocks:[
      {t:'steps',items:['From the main menu tap <b>"Start Game"</b>','Type a name in the <b>"Profile Designation"</b> field','Import vocabulary via CSV file or paste text in the box below','Hit <b>"Import"</b> — your profile is ready!']}]},
    {id:'format',label:'IMPORT FORMAT',sub:'CSV / text',wm:'file',blocks:[
      {t:'text',text:'Each line must follow this format:'},{t:'code',lines:['Kanji,Hiragana,Meaning']},
      {t:'code',lines:['日本語,にほんご,Japanese language','学校,がっこう,school','食べる,たべる,to eat','電車,でんしゃ,train','友達,ともだち,friend']},
      {t:'note',text:'※ 3 columns required: Kanji / Hiragana / Meaning · comma-separated, one word per line, no headers'}]},
    {id:'modes',label:'GAME MODES',sub:'5 protocols',wm:'grid',blocks:[
      dl([['Multi-Choice','Pick the correct answer from 4 options. Great for speed learning!','cyan'],['Manual Input','Type the answer yourself. Builds deeper retention.','cyan'],
        ['Word Sort','Rearrange scrambled characters into the correct word.','cyan'],['Row','All queued words show as a row up front; answer them one at a time. Green = correct · Red = wrong · Gray = not yet answered.','cyan'],
        ['Hardcore','Timer + lives system for high-pressure training.','red']]),
      {t:'note',text:'※ Choice, Manual Input, and Word Sort each support 4 directions: Kanji→Hira, Kanji→Meaning, Hira→Kanji, Meaning→Kanji.'}]},
    {id:'mods',label:'MODIFIERS',sub:'8 options',wm:'gear',blocks:[
      dl([['Random Distractors','Distractors are the most similar-looking/sounding kanji & readings from your ENTIRE vocabulary across all profiles. +30% XP.','purple'],['Bamboozle','Every choice is mutated into a fake that closely resembles the real answer. +20% XP.','amber'],
        ['Second Chance','Wrong answers get re-queued later in the same session at your chosen chance.','green'],['Spaced Repetition (SRS)',"SM-2 algorithm automatically optimizes each word's review timing.",'cyan'],
        ['Hard Focus',"Words you're weakest on (low score) are prioritized with 4× weight.",'red'],['Show Question First','Multi-choice only. Answer options stay hidden until you tap to reveal them.',''],
        ['Secret Answer','Hides all live feedback (combo, CRIT, laser, ascend bar, toasts). Results are only revealed together in the end-of-session Session Result.',''],['Custom Kotoba','Only deploys words from your active Custom Kotoba group(s).','amber']]),
      {t:'note',text:'※ Each modifier can be toggled independently from the Game Settings screen — mix and match!'}]},
    {id:'hardcore',label:'HARDCORE',sub:'Timer + lives',wm:'sword',danger:true,blocks:[
      dl([['Timer pressure','Answer before the bar runs out or lose a life','red'],['4 lives','Reach zero and it is game over','red'],['XP penalty','Each wrong answer deducts XP (−15 XP per miss)','red'],['Timer length','Adjustable in the Game Config screen',''],['Achievement','Beat a full session without dying to unlock Speedster!','amber']])]},
    {id:'info',label:'WORD INFO & MARKS',sub:'Mirip / ★',wm:'book',blocks:[
      dl([['Penjelasan','Explanation attached to each word (CSV "penjelasan" column). Hidden in-game until you tap "EXPLANATION". Edit from ✎ in "Word List" or ✏ in "Vocab Database".','amber'],
        ['Grub Kanji & Jenis','Each word shows its group (e.g. N3) and type (KK verb / KB noun / KS adjective / UNG expression, …) in-game.',''],
        ['Kode Mirip','Words sharing a code (e.g. SP024) get a "≈ MIRIP" button. Tap it to swipe through cards of every word with that code. The card of the word you are asked is blurred (tap to open) so the answer is not spoiled.','purple'],
        ['Mark ★','Star any word you want to revisit. Toggle with one tap from the in-game screen, Word List, or Vocab Database — it stays in sync everywhere.','amber'],
        ['Mark Filter','Tap "☆ FILTER" at the top-right of "Word List" to show only ★ words. Tap again to clear.','amber']])]},
    {id:'custom',label:'CUSTOM GROUP',sub:'Build your own set',wm:'list',blocks:[
      {t:'steps',items:['Open "Word List" (Word List) and switch to the "CUSTOM" tab','Tap "+ New" to name a group and check off the words you want, then save','Switch ON any group(s) you want active (multiple can be active at once)','Enable the "Custom Kotoba" modifier in Game Settings so only those words get played']}]},
    {id:'ach',label:'PROGRESS',sub:'Missions & achievements',wm:'target',blocks:[
      {t:'text',text:'Tap <b>"Daily Mission"</b> from the main menu to see the full achievement list and your daily missions in one place. Progress is tracked automatically as you play, and you get a toast the moment you unlock something. Every achievement needs at least 10 hours of real play time, and each one pays XP <b>and</b> coins. Bars with a ⏱ mark mean the goal is done but the play-time floor is not reached yet.'}]},
    {id:'rollback',label:'SAVE ROLLBACK',sub:'Undo Admin & Purchases',wm:'rollback',blocks:[
      {t:'text',text:'Accidentally unlocked <b>Admin</b> funds or bought items by mistake? Open <b>Settings → 03 / SAVE ROLLBACK</b> to jump back cleanly without losing your learning data.'},
      {t:'steps',items:[
        'Enabling Admin mode automatically pins a <b>PRE-ADMIN</b> snapshot right before funds are added',
        'Up to 8 encrypted checkpoints (BOOT, AUTO after sessions, or manual <b>+ SAVE POINT</b>) are stored safely',
        'If Admin was used before snapshots existed, use <b>CLEAN SHOP / UNDO ADMIN</b>: keeps 100% of your vocab progress, XP, level, history & Study Plans while resetting only Shop items & Admin coins'
      ]},
      {t:'note',text:'※ Every rollback also saves a PRE-ROLLBACK snapshot first so even a restore can be undone.'}]}
  ];
}

function _htBlock(b){
  if(b.t==='steps') return `<div class="mm-steps">${b.items.map((x,i)=>`<div class="mm-step"><span>${String(i+1).padStart(2,'0')}</span><p>${x}</p></div>`).join('')}</div>`;
  if(b.t==='dl')    return `<div class="mm-dl">${b.items.map(x=>`<div class="mm-dli"><b${x[2]?` class="${x[2]}"`:''}>${ipEsc(x[0])}</b><p>${ipEsc(x[1])}</p></div>`).join('')}</div>`;
  if(b.t==='code')  return `<div class="mm-code">${b.lines.map(l=>`<span>${ipEsc(l)}</span>`).join('')}</div>`;
  if(b.t==='note')  return `<div class="mm-note2">${ipEsc(b.text)}</div>`;
  return `<p class="mm-p">${b.text}</p>`;
}

function _htRender(){
  let isJP=appLang==='jp';
  let tab=window._htTab==='howto'?'howto':'settings';
  let sec=window._htSec||'';
  let pad2=n=>String(n).padStart(2,'0');

  /* ══════════ SETTINGS ══════════ */
  let sfxPct=Math.round(sfxVolume*100), uiPct=Math.round(uiScale*100), fontPct=Math.round(fontScale*100);
  let rangeBg=(v,min,max)=>{ let p=Math.round((v-min)/(max-min)*100); return `background:linear-gradient(90deg,#14a8d8 ${p}%,#c1c4c1 ${p}%)`; };
  let ctl=(idx,id,label,val,min,max,lo,hi,extra)=>`<div class="mm-panel mm-ctl">
      <div class="mm-ctl-h"><span>${idx} / ${label}</span><b id="${id}-val">${val}%</b></div>
      <input type="range" class="mm-range" id="${id}-range" min="${min}" max="${max}" value="${val}" style="${rangeBg(val,min,max)}" aria-label="${ipEsc(label)}">
      <div class="mm-ctl-f"><span>${lo}</span><span>${hi}</span></div>${extra||''}
    </div>`;

  let rbSlots=(typeof getRollbackSlots==='function')?getRollbackSlots():[];
  const rbReasonMeta=(r)=>{
    if(r==='pre_admin')    return {cls:'adm',  txt:'PRE-ADMIN'};
    if(r==='manual')       return {cls:'man',  txt:L3('MANUAL','手動','MANUAL')};
    if(r==='pre_rollback') return {cls:'prev', txt:L3('BEFORE ROLLBACK','復元前','SEBELUM ROLLBACK')};
    if(r==='auto')         return {cls:'auto', txt:L3('AUTO SESSION','自動・対戦後','OTOMATIS')};
    return {cls:'boot', txt:'BOOT'};
  };
  const rbFmtTs=(ts)=>{
    try{
      let d=new Date(ts||0);
      if(isNaN(d.getTime())) return '—';
      let p=n=>String(n).padStart(2,'0');
      return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    }catch(e){ return '—'; }
  };
  let rbRowsHtml=rbSlots.length?rbSlots.map(sl=>{
    let m=sl.meta||{}, rm=rbReasonMeta(sl.reason);
    let coinsTxt=(m.coins>=99999999)?'999M+ (ADM)':fmtNum(m.coins||0);
    return `<div class="rb-row">
      <div class="rb-info">
        <div class="rb-top"><span class="rb-tag ${rm.cls}">${rm.txt}</span><span class="rb-ts">${rbFmtTs(sl.ts)}</span></div>
        <div class="rb-meta">LV.${m.level||0} · ${coinsTxt} 🪙 · ${m.ownedItems||0} ${L3('ITEMS','個','ITEM')}</div>
      </div>
      <div class="rb-btns">
        <button type="button" class="rb-act" data-rb-restore="${sl.id}">${L3('RESTORE','復元','PULIHKAN')}</button>
        <button type="button" class="rb-del" data-rb-del="${sl.id}" aria-label="${L3('Delete snapshot','削除','Hapus')}">✕</button>
      </div>
    </div>`;
  }).join(''):`<div class="mm-empty" style="padding:10px 0;">${L3('No snapshots yet. Tap + SAVE POINT above to record one.','スナップショットはまだありません。上のボタンで作成できます。','Belum ada titik save. Ketuk + TITIK SAVE di atas untuk membuat cadangan.')}</div>`;

  let wdCount=(typeof widgetDailyCount==='number')?widgetDailyCount:20;
  let widgetHtml=ipSec('03',L3('DAILY WIDGET (2×2)','デイリーウィジェット (2×2)','WIDGET HARIAN (2×2)'),wdCount+' '+L3('KOTOBA','語','KOTOBA'))
    +`<div class="mm-panel mm-ctl">
      <div class="mm-ctl-h"><span>${L3('DAILY MASTERED WORDS','1日の習得単語数','JUMLAH KOTOBA HARIAN')}</span><b id="wd-count-val">${wdCount}</b></div>
      <input type="range" class="mm-range" id="wd-count-range" min="5" max="50" step="5" value="${wdCount}" style="${rangeBg(wdCount,5,50)}" aria-label="${L3('Daily widget word count','ウィジェット出題数')}">
      <div class="mm-ctl-f"><span>5</span><span>50</span></div>
      <div class="mm-note2" style="margin:6px 0 0;">${L3('2×2 Android home widget plays mastered Kanji → Hiragana words daily & silently syncs XP + Coins into the app.','2×2 ホーム画面ウィジェットで習得済み漢字→ひらがなを出題し、XPとコインを静かに同期します。','Widget layar utama 2×2 memutar kotoba Mastered (Kanji → Hiragana) setiap hari & otomatis menyinkronkan XP + Koin ke dalam game.')}</div>
    </div>`;

  let rollbackHtml=ipSec('04',L3('SAVE ROLLBACK','セーブ復元','ROLLBACK SAVE'),`${rbSlots.length}/8`)
    +`<div id="rollback-panel" class="mm-panel rb-panel">
      <div class="mm-note2" style="margin:0 0 8px;">${L3('Restore an earlier checkpoint (including automatic PRE-ADMIN snapshots) or cleanly undo Admin shop funds/items without erasing vocab progress.','以前の状態（Admin起動直前の自動バックアップ含む）へ復元、または学習進捗を残したままショップ・Admin状態だけ初期化できます。','Kembalikan save ke titik sebelumnya (termasuk backup otomatis PRE-ADMIN), atau bersihkan status Admin/Shop tanpa menghapus progres belajar.')}</div>
      <div class="rb-actions">
        <button type="button" id="btn-rb-save" class="mm-btn dark st-sm">+ ${L3('SAVE POINT','セーブポイント作成','TITIK SAVE')}</button>
        <button type="button" id="btn-rb-clean-admin" class="mm-btn ghost st-sm">↺ ${L3('CLEAN SHOP / UNDO ADMIN','ショップ初期化 / ADMIN解除','BERSIHKAN SHOP / BATAL ADMIN')}</button>
        <button type="button" id="btn-rb-backup" class="mm-btn ghost st-sm">↗ ${L3('BACKUP FILE','バックアップファイル','FILE BACKUP')}</button>
      </div>
      <div class="rb-list">${rbRowsHtml}</div>
    </div>`;

  let settingsHtml=ipSec('01',L3('SOUND','サウンド','SUARA'))
    +ctl('A','sfx',L3('VOLUME','効果音ボリューム','VOLUME EFEK'),sfxPct,0,100,L3('MUTE','無音','BISU'),L3('MAX','最大','MAKS'))
    +ipSec('02',L3('DISPLAY','表示','TAMPILAN'))
    +ctl('A','ui',L3('UI SCALE','UIスケール','SKALA UI'),uiPct,80,140,'80% '+L3('(SMALL)','(小)','(KECIL)'),'140% '+L3('(LARGE)','(大)','(BESAR)'))
    +ctl('B','font',L3('FONT SIZE','フォントサイズ','UKURAN FONT'),fontPct,80,140,'80% '+L3('(SMALL)','(小)','(KECIL)'),'140% '+L3('(LARGE)','(大)','(BESAR)'),
        `<div id="font-preview" class="mm-fprev" style="font-size:${Math.round(fontScale*16)}px;">ANKI ATTACK — ${L3('Preview','プレビュー','Pratinjau')}</div>`)
    +`<button id="btn-settings-reset" class="mm-btn ghost" style="margin-top:6px;">↺ ${L3('RESET TO DEFAULT','デフォルトに戻す','KEMBALIKAN KE DEFAULT')}</button>`
    +widgetHtml
    +rollbackHtml;

  /* ══════════ GUIDE ══════════ */
  let topics=_htTopics(isJP);
  let guideHtml='';
  let cur=topics.findIndex(x=>x.id===sec);
  if(cur<0){
    guideHtml=ipSec('01',L3('TOPICS','トピック','TOPIK'),`${topics.length}`)+`<div class="mm-list two">${topics.map((x,i)=>
      ipTile({id:'ht-'+x.id,cls:'mm-ht',idx:pad2(i+1),label:x.label,sub:x.sub,wm:x.wm,attr:`data-ht="${x.id}"`})).join('')}</div>`;
  } else {
    let x=topics[cur], nx=topics[cur+1];
    guideHtml=ipSec(pad2(cur+1),x.label,`${cur+1}/${topics.length}`)
      +`<div class="mm-panel mm-guide${x.danger?' danger':''}">${x.blocks.map(_htBlock).join('')}</div>`
      +(nx?`<button id="btn-ht-next" class="mm-btn dark" data-ht="${nx.id}">${L3('NEXT','次','LANJUT')}: ${nx.label} ▶</button>`:'')
      +`<button id="btn-ht-index" class="mm-btn ghost">◄ ${L3('ALL TOPICS','トピック一覧','SEMUA TOPIK')}</button>`;
  }

  let tabsHtml=`<div class="mm-pills">
    <button id="tab-settings" class="mm-pill${tab==='settings'?' on':''}">${L3('SETTINGS','設定','PENGATURAN')}</button>
    <button id="tab-howto" class="mm-pill${tab==='howto'?' on':''}">${L3('GUIDE','遊び方','PANDUAN')}</button>
  </div>`;

  app.innerHTML=`<div class="mm-root${isJP?' mm-jp':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'ANKI ATTACK / SETTINGS & TUTORIAL',crumbR:'INDEX',title:mmT('settings'),em:L3('&amp; TUTORIAL','＆ チュートリアル','&amp; TUTORIAL'),glyph:isJP?'設':'S',backId:'btn-back-settings',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${tabsHtml}
    ${(tab==='settings'||cur<0)?ttOpenBtnHtml('btn-tut-open',true):''}
    ${tab==='settings'?settingsHtml:guideHtml}
    ${ipFooter(tab==='settings'?'SETTINGS // '+L3('CONFIG','設定','KONFIGURASI'):'GUIDE // '+(cur<0?L3('INDEX','一覧','INDEKS'):topics[cur].label)+' //')}
  </div></div>`;

  ipEnter();

  /* ── event (id lama dipertahankan) ── */
  document.getElementById('btn-back-settings').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _htRender(); });
  ttBindOpenBtn('btn-tut-open');
  document.getElementById('tab-settings').addEventListener('click',()=>{ window._htTab='settings'; _htRender(); });
  document.getElementById('tab-howto').addEventListener('click',()=>{ window._htTab='howto'; window._htSec=''; _htRender(); });
  document.querySelectorAll('[data-ht]').forEach(b=>b.addEventListener('click',()=>{ window._htSec=b.getAttribute('data-ht'); _htRender(); window.scrollTo(0,0); }));
  let bi=document.getElementById('btn-ht-index');
  if(bi) bi.addEventListener('click',()=>{ window._htSec=''; _htRender(); window.scrollTo(0,0); });

  if(tab==='settings'){
    const bind=(id,min,max,fn)=>{
      const r=document.getElementById(id+'-range'), v=document.getElementById(id+'-val');
      r.addEventListener('input',function(){
        v.textContent=this.value+'%';
        let p=Math.round((this.value-min)/(max-min)*100);
        this.style.background=`linear-gradient(90deg,#14a8d8 ${p}%,#c1c4c1 ${p}%)`;
        fn(this.value/100);
      });
    };
    bind('sfx',0,100,v=>{ sfxVolume=v; saveAll(); _SFX.click(); });
    bind('ui',80,140,v=>{ uiScale=v; saveAll(); applyAppSettings(); });
    bind('font',80,140,v=>{ fontScale=v; let fp=document.getElementById('font-preview'); if(fp) fp.style.fontSize=Math.round(fontScale*16)+'px'; saveAll(); applyAppSettings(); });
    const wdRange=document.getElementById('wd-count-range'), wdVal=document.getElementById('wd-count-val');
    if(wdRange){
      wdRange.addEventListener('input',function(){
        let val=Math.max(5,Math.min(50,parseInt(this.value,10)||20));
        if(wdVal) wdVal.textContent=val;
        let p=Math.round((val-5)/45*100);
        this.style.background=`linear-gradient(90deg,#14a8d8 ${p}%,#c1c4c1 ${p}%)`;
        widgetDailyCount=val; saveAll();
        if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool();
      });
    }
    document.getElementById('btn-settings-reset').addEventListener('click',function(){
      sfxVolume=0.8; uiScale=1.0; fontScale=1.0; widgetDailyCount=20;
      saveAll(); applyAppSettings();
      if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool();
      _htRender();
    });
    let rbSave=document.getElementById('btn-rb-save');
    if(rbSave) rbSave.addEventListener('click',()=>{
      if(typeof createRollbackSnapshot==='function'){
        let sl=createRollbackSnapshot('manual',{});
        if(typeof _bkToast==='function') _bkToast(sl?('✓ '+L3('SAVE POINT CREATED','セーブポイント作成完了','TITIK SAVE DIBUAT')):'⚠ '+L3('FAILED TO SAVE','作成に失敗しました','GAGAL MEMBUAT SAVE'),sl?'':'err');
        _htRender();
      }
    });
    let rbClean=document.getElementById('btn-rb-clean-admin');
    if(rbClean) rbClean.addEventListener('click',()=>{
      let estCoins=(typeof getCleanAdminRestoreCoins==='function')?getCleanAdminRestoreCoins():0;
      ipConfirm({
        title:L3('CLEAN SHOP / UNDO ADMIN','ショップ初期化 / ADMIN解除','BERSIHKAN SHOP / BATAL ADMIN'),
        sub:L3('KEEP STUDY PROGRESS','学習進捗は維持','PROGRES BELAJAR TETAP AMAN'),
        body:`<div class="bk-rw"><span>${L3('KEPT 100%','完全保持','TETAP UTUH')}</span><b>${L3('Vocab, XP, LV, Streaks & Plans','単語・XP・LV・記録・プラン','Kosakata, XP, LV, Histori & Plan')}</b></div>`
          +`<div class="bk-rw"><span>${L3('RESET','初期化','DIRESET')}</span><b>${L3('Weapons, Effects, Upgrades & Gacha','武器・効果・強化・ガチャ','Senjata, Efek, Upgrade & Gacha')}</b></div>`
          +`<div class="bk-rw"><span>${L3('ESTIMATED COINS','再計算コイン','KOIN NORMAL')}</span><b>${fmtNum(estCoins)} 🪙</b></div>`,
        warn:L3('A safety PRE-ROLLBACK snapshot will be created before cleaning.','実行前に復元用チェックポイント(PRE-ROLLBACK)を自動作成します。','Snapshot pengaman PRE-ROLLBACK otomatis dibuat sebelum dibersihkan.'),
        ok:L3('CLEAN NOW','初期化する','BERSIHKAN'),
        danger:true,
        onOk:()=>{
          if(typeof cleanAdminShopReset==='function'){
            let res=cleanAdminShopReset();
            if(res>=0&&typeof _bkToast==='function') _bkToast('✓ '+L3('SHOP CLEANED · ','初期化完了 · ')+fmtNum(res)+' 🪙');
            _htRender();
          }
        }
      });
    });
    let rbBackup=document.getElementById('btn-rb-backup');
    if(rbBackup) rbBackup.addEventListener('click',()=>{ if(typeof renderShare==='function') renderShare(); });
    document.querySelectorAll('[data-rb-restore]').forEach(btn=>btn.addEventListener('click',()=>{
      let id=btn.getAttribute('data-rb-restore');
      let sl=rbSlots.find(x=>x.id===id); if(!sl) return;
      let m=sl.meta||{}, rm=rbReasonMeta(sl.reason);
      ipConfirm({
        title:L3('RESTORE SNAPSHOT','スナップショット復元','PULIHKAN SAVE'),
        sub:rm.txt+' · '+rbFmtTs(sl.ts),
        body:`<div class="bk-rw"><span>${L3('CURRENT','現在','SAAT INI')}</span><b>LV.${globalStats.level||0} · ${fmtNum(shopData.coins||0)} 🪙</b></div>`
          +`<div class="bk-rw"><span>${L3('TARGET SAVE','復元先','TARGET SAVE')}</span><b>LV.${m.level||0} · ${fmtNum(m.coins||0)} 🪙 · ${m.ownedItems||0} ${L3('ITEMS','個','ITEM')}</b></div>`,
        warn:L3('Current state is backed up as PRE-ROLLBACK before restoring.','復元直前に現在の状態も PRE-ROLLBACK として自動保存されます。','Kondisi saat ini otomatis dicadangkan sebagai PRE-ROLLBACK sebelum dipulihkan.'),
        ok:L3('RESTORE','復元する','PULIHKAN'),
        onOk:()=>{
          if(typeof restoreRollbackSnapshot==='function'&&restoreRollbackSnapshot(id)){
            if(typeof _bkToast==='function') _bkToast('✓ '+L3('ROLLBACK COMPLETE','ロールバック完了','ROLLBACK SELESAI'));
            _htRender();
          } else if(typeof _bkToast==='function'){
            _bkToast('⚠ '+L3('ROLLBACK FAILED','復元に失敗しました','ROLLBACK GAGAL'),'err');
          }
        }
      });
    }));
    document.querySelectorAll('[data-rb-del]').forEach(btn=>btn.addEventListener('click',()=>{
      let id=btn.getAttribute('data-rb-del');
      if(typeof deleteRollbackSnapshot==='function'){ deleteRollbackSnapshot(id); _htRender(); }
    }));
  }
}
