/* ══════════════════════════════════════════════════════════
   PILIH STEP / WORD LIST — isi satu blok (zone): daftar kata, tingkat pemahaman, grup Custom Kotoba, riwayat Final Test.
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-step.css, lihat KOTOBA-UI-GUIDE.md §17).
   Satu halaman, empat tab (pills). Hanya tab aktif yang dirender; ganti tab = hanya #bf-body yang menyapu.
   State di window._bf (nama state ≠ nama fungsi):
     tab 'list'|'und'|'custom'|'final'   sort 'hardest'|'easiest'|'seen'   tier 0..5 (tab LEVEL)   mark ★-filter
     open indeks baris terbuka (-1 = tidak ada)   n jumlah baris tampil   flash indeks baris yang disapu cyan
     ck state builder grup custom   quick state Quick Create   delArm id grup yang menunggu konfirmasi hapus
   renderCurrentStepKotoba() = titik masuk (nav / morph / tombol kembali): mulai bersih. Render ulang internal = _bfRender()/_bfSwapBody().
   Id lama dipertahankan: brief-item-<i>, brief-mark-filter-btn, brief-copy-btn, brief-export-btn, tab-content-*, ck-* (builder & quick create).
   ══════════════════════════════════════════════════════════ */

const BF_PAGE=40;

function _bfPool(){ return isCustomMode?customPool:words.slice(currentBlockStart,currentBlockEnd); }
function _bfZoneRaw(){ return isCustomMode?'Custom Block':`${currentBlockStart+1}–${currentBlockEnd}`; }
function _bfPW(w){
  if(!currentProfile||!profiles[currentProfile]) return w;
  return profiles[currentProfile].words.find(x=>x.kanji===w.kanji)||w;
}
function _bfErr(msg){ _bkToast(msg,'err'); try{ if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong(); }catch(e){} }
function _bfCkFresh(){ return {mode:'list',editId:null,title:'',selected:new Set(),search:''}; }

/* ── titik masuk ── */
function renderCurrentStepKotoba(){
  let res=window._bfResume; window._bfResume=null;   // dari ftViewHistory / FINAL TEST hub: kembali ke tab FINAL
  let tab=(res&&res.tab==='final'&&!isCustomMode&&res.start===currentBlockStart&&res.end===currentBlockEnd&&Date.now()-res.ts<600000)?'final':'list';
  window._bf={tab:tab,sort:'hardest',tier:0,mark:false,open:-1,n:BF_PAGE,flash:-1,
    ck:_bfCkFresh(),quick:{amt:5,filter:'unused',confirming:false,pendingTitle:'',pendingWords:[]},delArm:null,delTimer:null};
  _bfRender(false);
}

/* ══════════ CUSTOM KOTOBA — grup bernama; grup yang di-ON-kan memfilter kata yang masuk sesi ══════════ */
function _bfCkGroups(){
  if(!currentProfile||!profiles[currentProfile]) return [];
  if(!Array.isArray(profiles[currentProfile].customGroups)) profiles[currentProfile].customGroups=[];
  return profiles[currentProfile].customGroups;
}
/* grup yang terlihat di zone ini (grup lama tanpa blockStart/blockEnd tampil di mana-mana) */
function _bfCkForBlock(){
  return _bfCkGroups().filter(g=>(g.blockStart===undefined&&g.blockEnd===undefined)||(g.blockStart===currentBlockStart&&g.blockEnd===currentBlockEnd));
}
function _bfCkUsed(){ let u=new Set(); _bfCkForBlock().forEach(g=>(g.words||[]).forEach(k=>u.add(k))); return u; }
/* set kanji yang diizinkan Custom Kotoba filter (null = filter tidak aktif di zone ini) */
function _bfAllowed(pool){
  if(!customKotobaMode) return null;
  let act=_bfCkGroups().filter(g=>_ckGroupActiveHere(g));
  if(!act.length) return null;
  let s=new Set(); act.forEach(g=>(g.words||[]).forEach(k=>s.add(k)));
  return (s.size&&pool.some(w=>s.has(w.kanji)))?s:null;
}
function _bfCkCand(mode,pool){
  let base=pool.slice();
  if(mode==='unused'){ let u=_bfCkUsed(); return base.filter(w=>!u.has(w.kanji)); }
  if(mode==='marked') return base.filter(w=>!!_bfPW(w).mark);
  if(mode==='unmastered') return base.filter(w=>!isMasteredKotoba(_bfPW(w)));
  if(mode==='hardest') return base.sort((a,b)=>getCoreScore(_bfPW(a))-getCoreScore(_bfPW(b)));
  if(mode==='easiest') return base.sort((a,b)=>getCoreScore(_bfPW(b))-getCoreScore(_bfPW(a)));
  if(mode==='random') return shuffle(base);
  return base;
}

/* ══════════ DAFTAR KATA ══════════ */
/* indeks (di dalam pool) yang lolos Custom Kotoba filter + ★ filter, urut asli */
function _bfListIdx(pool){
  let al=_bfAllowed(pool), out=[];
  pool.forEach((w,i)=>{
    if(al&&!al.has(w.kanji)) return;
    if(window._bf.mark&&!_bfPW(w).mark) return;
    out.push(i);
  });
  return out;
}

/* satu baris kata: header 2 tingkat + detail akordeon (skor, benar/salah, chip, penjelasan, ★, edit).
   compact = hanya header tanpa interaksi (kartu spotlight) */
function _bfRow(w,i,anim,delay,editable,compact){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let pw=_bfPW(w), t=_klTierOf(pw), cs=getCoreScore(pw), un=t===1, pct=Math.round(cs/50*100);
  let open=!compact&&window._bf.open===i, mkBadge=markBadgeHtml(pw.mark), hasExpl=!!(pw.expl&&String(pw.expl).trim());
  let c=pw.correct||0, x=pw.wrong||0, acc=c+x>0?Math.round(c/(c+x)*100):null;
  let tl=isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  let head=`<span class="kl-n">${i+1}</span>
      <span class="kl-w"><span class="kl-l1"><span class="kl-k">${ipEsc(pw.kanji)}</span>${mkBadge}${hasExpl?'<em class="kl-d"></em>':''}<span class="kl-y">${ipEsc(pw.hira||'')}</span></span><span class="kl-m">${ipEsc(pw.arti||'—')}</span></span>
      <span class="kl-s"><em class="kl-sn">${un?'–':cs}</em><span class="mm-mini"><i style="width:${un?0:pct}%"></i><b></b></span></span>`;
  let cls=`kl-it k${t}${open?' open':''}${anim?' kl-in':''}${compact?' bf-cp':''}`;
  if(compact) return `<div class="${cls}" style="--i:${delay}"><div class="kl-h">${head}</div></div>`;
  let chips=_wordMetaChipsHtml(pw,currentProfile);
  let leech=pw.isLeech?`<span class="mm-chip amber">⛓ LEECH</span>`:'';
  let pulse=window._bf.flash===i?'<i class="kl-pulse"></i>':'';
  return `<div class="${cls}" id="brief-item-${i}" data-i="${i}" style="--i:${delay}">
    <button class="kl-h" aria-expanded="${open}">${head}</button>
    <div class="kl-bw"><div class="kl-bi"><div class="kl-dt">
      <div class="kl-dh"><div><div class="kl-bk">${ipEsc(pw.kanji)}</div>${pw.hira?`<span class="kl-by">${ipEsc(pw.hira)}</span>`:''}</div><span class="mm-chip kl-tg">${tl[t-1]}</span></div>
      ${pw.arti?`<div class="kl-ba">${ipEsc(pw.arti)}</div>`:''}
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(c)}</b>${L('CORRECT','正解')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(x)}</b>${L('WRONG','不正解')}</span>
        <span><b>${un?'–':cs}</b>${un?'':'/50'} ${L('SCORE','スコア')}</span>
        <span><b>${acc==null?'–':acc+'%'}</b>${L('ACC','正答率')}</span>
      </div>
      ${(chips||leech)?`<div class="bf-tags">${chips}${leech}</div>`:''}
      ${markSelectorHtml(pw.kanji,'bf-mk-bar')}
      ${hasExpl?`<div class="kl-ex">${ipEsc(pw.expl)}</div>`:''}
      <div class="bf-acts">
        <button class="mm-btn ghost st-sm bf-expl" aria-label="${L('Edit explanation','解説を編集')}">${ipIcon('edit')} ${hasExpl?L('EDIT EXPLANATION','解説を編集'):L('ADD EXPLANATION','解説を追加')}</button>
        ${editable?`<button class="mm-btn dark st-sm bf-edit" aria-label="${L('Edit','編集')}">${ipIcon('edit')} ${L('EDIT','編集')}</button>`
          :`<div class="kl-ro">${L('BUILT-IN VOCAB · READ ONLY','組み込み単語 · 編集不可')}</div>`}
      </div>
    </div></div></div>${pulse}</div>`;
}

/* blok daftar (kartu baris + tombol "lainnya"); animFrom = indeks baris pertama yang diberi animasi masuk */
function _bfListBlock(pool,idx,animFrom,emptyTile){
  const L=_bfL;
  if(!idx.length) return emptyTile;
  let S=window._bf, n=Math.min(S.n,idx.length), editable=!isBuiltinProfile(currentProfile);
  let rows=idx.slice(0,n).map((i,k)=>_bfRow(pool[i],i,k>=animFrom,Math.min(Math.max(0,k-animFrom),10),editable,false)).join('');
  S.flash=-1;
  let more=idx.length>n?`<button class="mm-btn ghost dr-open kl-more" id="bf-more">${ipIcon('plus')}<span>${L('SHOW MORE','もっと見る')}</span><em>+${Math.min(BF_PAGE,idx.length-n)} · ${fmtNum(idx.length-n)} ${L('LEFT','残り')}</em></button>`:'';
  return `<div class="kl-cell"><div class="kl-list${(typeof kotobaView!=='undefined'&&kotobaView==='tiles')?' kl-tiles':''}">${rows}</div></div>${more}`;
}
function _bfL(en,jp){ return appLang==='jp'?jp:en; }

/* isi #bf-list untuk tab aktif (list / und) */
function _bfListInner(pool,animFrom){
  const L=_bfL, S=window._bf;
  if(S.tab==='list'){
    let idx=_bfListIdx(pool);
    return _bfListBlock(pool,idx,animFrom,ipTile({label:pool.length?L('NO MATCH','該当なし'):L('EMPTY','空'),locked:true,wide:true,wm:'search',
      sub:pool.length?L('NO KOTOBA FITS THIS FILTER','条件に合う単語なし'):L('NO KOTOBA IN THIS BLOCK','このブロックに単語なし')}));
  }
  let d=_bfUndData(pool), idx=_bfUndIdx(d);
  let note=(!S.tier&&d.unseen.length)?`<div class="gs-more-n">+ ${fmtNum(d.unseen.length)} ${L('NOT YET PRACTICED','未練習')}</div>`:'';
  return _bfListBlock(pool,idx,animFrom,ipTile({label:L('NO MATCH','該当なし'),locked:true,wide:true,wm:'search',sub:L('NO KOTOBA IN THIS TIER','この段階の単語なし')}))+note;
}
function _bfRefreshList(animFrom){
  let box=document.getElementById('bf-list'); if(!box) return;
  let pool=_bfPool();
  box.innerHTML=_bfListInner(pool,animFrom==null?0:animFrom);
  box.classList.toggle('bf-hide-furi',!!(typeof kotobaHideFuri!=='undefined'&&kotobaHideFuri));
  box.classList.toggle('bf-hide-arti',!!(typeof kotobaHideArti!=='undefined'&&kotobaHideArti));
  _bfSyncControls(pool);
}
/* penghitung "n / total", tombol tingkat, bar sebaran, segmen urutan, tombol ★ mengikuti state */
function _bfSyncControls(pool){
  let S=window._bf;
  document.querySelectorAll('.kl-t').forEach(b=>b.classList.toggle('on',(+b.getAttribute('data-bf-tier'))===(S.tier|0)));
  let op=document.querySelector('.kl-op'); if(op) op.setAttribute('data-t',S.tier||'');
  document.querySelectorAll('[data-bf-sort]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-bf-sort')===S.sort));
  document.querySelectorAll('[data-bf-view]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-bf-view')===(typeof kotobaView!=='undefined'?kotobaView:'list')));
  /* sync FURI/ARTI toggle buttons */
  let furiOn=typeof kotobaHideFuri!=='undefined'?kotobaHideFuri:false;
  let artiOn=typeof kotobaHideArti!=='undefined'?kotobaHideArti:false;
  document.querySelectorAll('[data-bf-toggle="furi"]').forEach(b=>{b.classList.toggle('on',!furiOn);b.setAttribute('aria-pressed',!furiOn);});
  document.querySelectorAll('[data-bf-toggle="arti"]').forEach(b=>{b.classList.toggle('on',!artiOn);b.setAttribute('aria-pressed',!artiOn);});
  let cnt=document.getElementById('bf-cnt');
  if(cnt){
    if(S.tab==='list'){ let n=_bfListIdx(pool).length; cnt.textContent=n===pool.length?fmtNum(pool.length):fmtNum(n)+' / '+fmtNum(pool.length); }
    else { let n=_bfUndIdx(_bfUndData(pool)).length; cnt.textContent=fmtNum(n); }
  }
}

function _bfListBody(pool){
  const L=_bfL, hl=s=>`<b>${s}</b>`, S=window._bf;
  let idx=_bfListIdx(pool), al=_bfAllowed(pool);
  let cnt=idx.length===pool.length?fmtNum(pool.length):fmtNum(idx.length)+' / '+fmtNum(pool.length);
  let info=(al?`<div class="st-ins" id="brief-filter-banner">${L(`${hl('CUSTOM KOTOBA FILTER')} active — only words in your marked set(s)`,`${hl('カスタム単語フィルター')}中 — 選択中のセットの単語のみ`)}</div>`:'')
    +(S.mark?`<div class="st-ins" id="brief-mark-filter-banner">${L(`${hl('★ MARK FILTER')} active — only marked words`,`${hl('★マーク絞込')}中 — マーク済みのみ`)}</div>`:'');
  let curV=(typeof kotobaView!=='undefined'?kotobaView:'list');
  let furiOn=typeof kotobaHideFuri!=='undefined'?kotobaHideFuri:false;
  let artiOn=typeof kotobaHideArti!=='undefined'?kotobaHideArti:false;
  let viewRow=`<div class="gs-view kl-view bf-view-row"><div class="mm-seg"><button data-bf-view="tiles" class="${curV==='tiles'?'on':''}">${ipIcon('grid')} ${L('TILES','タイル')}</button><button data-bf-view="list" class="${curV==='list'?'on':''}">${ipIcon('list')} ${L('LIST','リスト')}</button></div><div class="bf-disp-tgl"><button data-bf-toggle="furi" class="mm-btn ${!furiOn?'on':'ghost'} st-sm" aria-pressed="${!furiOn}" title="${L('Show/hide furigana','ふりがな表示切替')}">ふり</button><button data-bf-toggle="arti" class="mm-btn ${!artiOn?'on':'ghost'} st-sm" aria-pressed="${!artiOn}" title="${L('Show/hide meaning','意味表示切替')}">${L('意味','意味')}</button></div></div>`;
  let bfListClass=[(furiOn?'bf-hide-furi':''),(artiOn?'bf-hide-arti':'')].filter(Boolean).join(' ');
  return ipSec('01',L('KOTOBA LIST','単語リスト'),`<span id="bf-cnt">${cnt}</span> ${L('ENTRIES','語')}`)
    +info
    +`<div class="bf-tools">
      <button id="brief-mark-filter-btn" class="mm-btn ${S.mark?'dark':'ghost'} st-sm" aria-pressed="${S.mark}" title="${L('Show only marked ★','マーク済みのみ表示')}">${ipIcon('star')} ${L('FILTER','絞込')}</button>
      <button id="brief-copy-btn" class="mm-btn ghost st-sm" title="${L('Copy to clipboard — kanji,furigana,arti','kanji,furigana,arti をコピー')}">${ipIcon('file')} ${L('COPY','コピー')}</button>
      <button id="brief-export-btn" class="mm-btn ghost st-sm" title="${L('Export as CSV — kanji,furigana,arti','CSVでエクスポート')}">${ipIcon('backup')} ${L('EXPORT','出力')}</button>
    </div>`
    +viewRow
    +`<div id="bf-list"${bfListClass?` class="${bfListClass}"`:''}>${_bfListInner(pool,0)}</div>`;
}

/* ══════════ TAB LEVEL (pemahaman) ══════════ */
function _bfUndData(pool){
  let en=pool.map((w,i)=>{ let pw=_bfPW(w); return {i:i,cs:getCoreScore(pw),seen:isCoreDataKotoba(pw),n:(pw.correct||0)+(pw.wrong||0),t:_klTierOf(pw)}; });
  return {en:en,seen:en.filter(e=>e.seen),unseen:en.filter(e=>!e.seen)};
}
/* indeks baris daftar penuh: tingkat 0 = semua yang pernah muncul; 1 = belum pernah muncul; 2–5 = tingkat itu */
function _bfUndIdx(d){
  let S=window._bf, src;
  if(S.tier===1) return d.unseen.map(e=>e.i);
  src=d.seen.filter(e=>!S.tier||e.t===S.tier);
  if(S.sort==='hardest') src.sort((a,b)=>a.cs-b.cs||a.i-b.i);
  else if(S.sort==='easiest') src.sort((a,b)=>b.cs-a.cs||a.i-b.i);
  else src.sort((a,b)=>b.n-a.n||a.i-b.i);
  return src.map(e=>e.i);
}
function _bfUndBody(pool){
  const L=_bfL, hl=s=>`<b>${s}</b>`, S=window._bf, isJP=appLang==='jp';
  let d=_bfUndData(pool);
  let head=ipSec('01',L('UNDERSTANDING LEVEL','理解レベル'),L('CORE DATA','コアデータ'));
  if(!d.seen.length){
    return head+`<div class="mm-list">${ipTile({label:L('NO DATA YET','データなし'),locked:true,wide:true,wm:'chart',sub:L('NO PRACTICE DATA FOR THIS GROUP','このグループはまだ練習していません')})}</div>`;
  }
  let cnt=[0,0,0,0,0,0]; d.en.forEach(e=>cnt[e.t]++);
  let tot=pool.length, pct=tot?Math.round(cnt[5]/tot*100):0;
  let avg=Math.round(d.seen.reduce((s,e)=>s+e.cs,0)/d.seen.length);
  let at=avg>=37?5:avg>=25?4:avg>=15?3:2;
  let tl=isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  let rg=[isJP?'未出題':'NEVER SEEN','0–14','15–24','25–36','37–50'];
  let chipCls=['','','red','amber','','green'][at];
  let gauge=`<div class="mm-cell"><div class="ft-card">
      <div class="ft-top"><div class="ft-big"><b data-n="${avg}">${avg}</b><span>${L('AVG CORE SCORE · /50','平均コアスコア · /50')}</span></div><span class="mm-chip ${chipCls}">${tl[at-1]}</span></div>
      ${ftGaugeHtml(avg/50*100,[{at:0,top:'0'},{at:30,top:'15',sub:L('LEARN','学習')},{at:50,top:'25',sub:L('SOLID','定着')},{at:74,top:'37',sub:L('MASTER','習得')},{at:100,top:'50'}],L('Average core score','平均コアスコア'))}
    </div></div>`;
  let tierBtns=[1,2,3,4,5].map(k=>`<button class="kl-t k${k}${S.tier===k?' on':''}" data-bf-tier="${k}" title="${tl[k-1]} · ${rg[k-1]}" aria-pressed="${S.tier===k}"><b><i></i>${fmtNum(cnt[k])}</b><span>${tl[k-1]}</span></button>`).join('');
  let spread=`<div class="mm-cell"><div class="kl-op" data-t="${S.tier||''}">
      <div class="kl-op-top"><span class="kl-name">${L('ZONE','ゾーン')} ${ipEsc(_bfZoneRaw()==='Custom Block'?L('CUSTOM','カスタム'):_bfZoneRaw())}</span><span class="kl-pc"><span data-n="${pct}" data-suf="%">${pct}%</span><small>${L('MASTERED','習得')}</small></span></div>
      <div class="st-stack lt">${[1,2,3,4,5].map(k=>`<i class="c${k}" style="width:${tot?cnt[k]/tot*100:0}%"></i>`).join('')}<b></b></div>
      <div class="kl-tiers">${tierBtns}</div>
    </div></div>`;
  let rule=`<div class="st-ins">${L(`${hl('+3')} correct · ${hl('−4 to −10')} wrong · start ${hl('20')} · ${hl('≥37')} = mastered`,`正解 ${hl('+3')} · 不正解 ${hl('−4〜−10')} · 開始 ${hl('20')} · ${hl('≥37')} = 習得`)}</div>`;

  /* spotlight: 3 terlemah / 3 terkuat — baris ringkas (tanpa interaksi; daftar lengkap ada di bawah) */
  let weak=cnt[2]+cnt[3], strong=cnt[5], spot='', n=2;
  const spotRows=(arr)=>`<div class="mm-cell"><div class="kl-cell" style="flex:1"><div class="kl-list">${arr.map((e,k)=>_bfRow(pool[e.i],e.i,true,k,false,true)).join('')}</div></div></div>`;
  if(weak){
    let hard=d.seen.slice().sort((a,b)=>a.cs-b.cs||a.i-b.i).slice(0,3);
    spot+=ipSec(String(n++).padStart(2,'0'),L('WEAKNESSES','弱点'),L('NEEDS FOCUS','要復習'))+spotRows(hard);
  }
  if(strong){
    let easy=d.seen.slice().sort((a,b)=>b.cs-a.cs||a.i-b.i).slice(0,3);
    spot+=ipSec(String(n++).padStart(2,'0'),L('STRONG','得意'),L('WELL RETAINED','定着済み'))+spotRows(easy);
  }
  let idx=_bfUndIdx(d);
  let sortSeg=`<div class="bf-bar"><div class="mm-seg">
      <button data-bf-sort="hardest" class="${S.sort==='hardest'?'on':''}">▼ ${L('HARDEST','難しい順')}</button><button data-bf-sort="easiest" class="${S.sort==='easiest'?'on':''}">▲ ${L('EASIEST','易しい順')}</button><button data-bf-sort="seen" class="${S.sort==='seen'?'on':''}">◈ ${L('MOST SEEN','練習量')}</button></div></div>`;
  return head+rule+gauge+spread+spot
    +ipSec(String(n).padStart(2,'0'),L('ALL KOTOBA','全単語'),`<span id="bf-cnt">${fmtNum(idx.length)}</span>`)
    +`<div id="bf-sortbox"${S.tier===1?' style="display:none"':''}>${sortSeg}</div><div id="bf-list">${_bfListInner(pool,0)}</div>`;
}

/* ══════════ TAB CUSTOM ══════════ */
function _bfCkQuickHtml(pool){
  const L=_bfL, Q=window._bf.quick;
  if(Q.confirming){
    let pw=Q.pendingWords||[];
    return `<div class="mm-panel bf-qc">
      <div class="bf-lab">⚡ ${L('CONFIRM GROUP NAME','グループ名を確認')}</div>
      <input id="ck-quick-title-input" type="text" value="${ipEsc(Q.pendingTitle||'')}" aria-label="${L('Group name','グループ名')}" autocomplete="off">
      <div class="bf-note">${L(`${pw.length} words selected — keep the auto name or edit it`,`${pw.length}語を選択済み — 名前はそのままでも編集してもOK`)}</div>
      <div class="bf-two"><button id="ck-quick-confirm-btn" class="mm-btn dark">${ipIcon('check')} ${L('CREATE','作成')}</button><button id="ck-quick-confirm-cancel-btn" class="mm-btn ghost">${L('CANCEL','キャンセル')}</button></div>
    </div>`;
  }
  let fl={unused:L('UNUSED','未使用'),marked:L('★ MARKED','★マーク'),unmastered:L('UNMASTERED','未習得'),hardest:L('HARDEST','苦手優先'),easiest:L('EASIEST','得意優先'),random:L('RANDOM','ランダム')};
  let avail=_bfCkCand(Q.filter,pool).length, n=Math.min(Q.amt,avail);
  return `<div class="mm-panel bf-qc">
      <div class="bf-lab" title="${L(`Auto-picks words from zone ${_bfZoneRaw()} to build a new group`,`ゾーン ${_bfZoneRaw()} から自動で単語を選びグループを作成`)}">⚡ ${L('QUICK CREATE','クイック作成')}</div>
      <div class="bf-lab dim">${L('WORD COUNT','単語数')}</div>
      <div class="bf-amt">${[5,10,15].map(a=>`<button class="mm-pill${Q.amt===a?' on':''}" data-ck-quick-amt="${a}" aria-pressed="${Q.amt===a}">${a}</button>`).join('')}<div class="md-delay"><input id="ck-quick-amt-input" type="number" inputmode="numeric" min="1" max="${pool.length}" value="${Q.amt}" aria-label="${L('Word count','単語数')}"></div></div>
      <div class="bf-lab dim">${L('FILTER','フィルター')}</div>
      <div class="mm-pills bf-flt">${Object.keys(fl).map(k=>`<button class="mm-pill${Q.filter===k?' on':''}" data-ck-quick-filter="${k}" aria-pressed="${Q.filter===k}">${fl[k]}</button>`).join('')}</div>
      <div id="ck-quick-avail-note" class="bf-note${avail?'':' bad'}">${avail?L(`${avail} available → creates a group of ${n}`,`利用可能 ${avail}語 → ${n}語のグループを作成`):L('No matching words in this zone — try another filter','このゾーンに対象語なし — フィルターを変更')}</div>
      <button id="ck-quick-create-btn" class="mm-btn dark" style="margin-bottom:0"${avail?'':' disabled'}>${ipIcon('plus')} <span id="ck-quick-create-lbl">${L(`CREATE (${n})`,`作成 (${n}語)`)}</span></button>
    </div>`;
}
/* ubah Quick Create tanpa render ulang panel (fokus ketik di input angka tidak hilang) */
function _bfCkQuickSync(skipInput){
  const L=_bfL, Q=window._bf.quick, pool=_bfPool();
  document.querySelectorAll('[data-ck-quick-amt]').forEach(b=>{ let on=+b.getAttribute('data-ck-quick-amt')===Q.amt; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  document.querySelectorAll('[data-ck-quick-filter]').forEach(b=>{ let on=b.getAttribute('data-ck-quick-filter')===Q.filter; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  let inp=document.getElementById('ck-quick-amt-input'); if(inp&&!skipInput) inp.value=Q.amt;
  let avail=_bfCkCand(Q.filter,pool).length, n=Math.min(Q.amt,avail);
  let note=document.getElementById('ck-quick-avail-note');
  if(note){ note.classList.toggle('bad',!avail); note.textContent=avail?L(`${avail} available → creates a group of ${n}`,`利用可能 ${avail}語 → ${n}語のグループを作成`):L('No matching words in this zone — try another filter','このゾーンに対象語なし — フィルターを変更'); }
  let btn=document.getElementById('ck-quick-create-btn'); if(btn) btn.disabled=!avail;
  let lb=document.getElementById('ck-quick-create-lbl'); if(lb) lb.textContent=L(`CREATE (${n})`,`作成 (${n}語)`);
}
function _bfCkGroupsHtml(){
  const L=_bfL, S=window._bf;
  let groups=_bfCkForBlock();
  if(!groups.length) return `<div class="mm-list">${ipTile({label:L('NO GROUPS','グループなし'),locked:true,wide:true,wm:'list',sub:L('NO CUSTOM GROUPS YET','カスタムグループがまだありません')})}</div>`;
  return groups.map(g=>{
    let cnt=(g.words||[]).length, armed=S.delArm===g.id, id=ipEsc(g.id);
    return `<div class="bf-grp">
      <div class="mm-cell"><label class="md-tg${g.active?' on':''}" style="--tg:var(--mm-cyan);" title="${L('Mark active','マークしてアクティブ化')}">
        <input type="checkbox" data-ck-active="${id}"${g.active?' checked':''}>
        <span class="md-tt"><b>${ipEsc(g.title)}</b><i>${cnt} ${L('WORDS','語')}</i></span>
        <span class="md-st">${g.active?L('ACTIVE','有効'):'OFF'}</span><span class="md-sw" aria-hidden="true"><u></u></span>
      </label></div>
      <div class="mm-cell"><button class="bf-ib" data-ck-edit="${id}" aria-label="${L('Edit','編集')}">${ipIcon('edit')}</button></div>
      <div class="mm-cell"><button class="bf-ib${armed?' arm':''}" data-ck-del="${id}" aria-label="${L('Delete','削除')}">${armed?L('SURE?','確定?'):ipIcon('trash')}</button></div>
    </div>`;
  }).join('');
}
function _bfCkPickRows(pool){
  const L=_bfL, ck=window._bf.ck;
  let q=(ck.search||'').trim().toLowerCase();
  let f=q?pool.filter(w=>typeof wordMatchesQuery==='function'?wordMatchesQuery(w,q):((w.kanji||'').toLowerCase().includes(q)||(w.hira||'').toLowerCase().includes(q)||(w.arti||'').toLowerCase().includes(q))):pool;
  if(!f.length) return `<div class="gs-none">${L('No matching words','一致する単語がありません')}</div>`;
  return f.slice(0,300).map(w=>{
    let on=ck.selected.has(w.kanji);
    return `<button class="bf-pk${on?' on':''}" data-ck-word="${ipEsc(w.kanji)}" aria-pressed="${on}"><span class="bf-ck" aria-hidden="true"></span>
      <span class="bf-pkw"><b>${ipEsc(w.kanji)}</b><i>${ipEsc(w.hira||'')}</i></span><span class="bf-pkm">${ipEsc(w.arti||'')}</span></button>`;
  }).join('');
}
function _bfCustomBody(pool){
  const L=_bfL, S=window._bf, ck=S.ck;
  if(ck.mode==='builder'){
    return ipSec('01',ck.editId?L('EDIT CUSTOM GROUP','カスタムを編集'):L('NEW CUSTOM GROUP','新規カスタム作成'),`${L('ZONE','ゾーン')} ${ipEsc(_bfZoneRaw())}`)
      +`<div class="mm-panel bf-qc">
        <input id="ck-title-input" type="text" value="${ipEsc(ck.title||'')}" placeholder="${L('Custom group title','カスタムグループ名')}" aria-label="${L('Group title','グループ名')}" autocomplete="off">
        <div class="kl-qw bf-sw"><input id="ck-search-input" class="kl-q" type="text" value="${ipEsc(ck.search||'')}" placeholder="${L('SEARCH…','検索…')}" aria-label="${L('Search words','単語を検索')}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
        <div class="bf-note" style="margin-bottom:0">${L('SELECTED','選択中')}: <b id="ck-selected-count">${ck.selected.size}</b> / ${pool.length}</div>
      </div>
      <div class="mm-cell"><div class="bf-pkl" id="ck-word-list">${_bfCkPickRows(pool)}</div></div>
      <div class="bf-two"><button id="ck-save-btn" class="mm-btn dark">${ipIcon('check')} ${L('SAVE','保存')}</button><button id="ck-cancel-btn" class="mm-btn ghost">${L('CANCEL','キャンセル')}</button></div>`;
  }
  let groups=_bfCkForBlock();
  return ipSec('01',L('CUSTOM KOTOBA GROUPS','カスタム単語グループ'),`${groups.length} ${L('GROUPS','件')}`)
    +`<div class="st-ins">${L('Only <b>ACTIVE</b> groups feed a session — enable via the <b>Custom Kotoba</b> modifier','<b>有効</b>なグループの単語だけが出題対象 — モディファイアの<b>カスタム単語</b>で有効化')}</div>`
    +`<div id="bf-ck-quick">${_bfCkQuickHtml(pool)}</div>`
    +`<div id="bf-ck-groups">${_bfCkGroupsHtml()}</div>`
    +`<button id="ck-new-btn" class="mm-btn ghost">${ipIcon('plus')} ${L('NEW CUSTOM GROUP','新規カスタム作成')}</button>`;
}

/* ══════════ RENDER ══════════ */
function _bfBodyHtml(pool){
  let S=window._bf;
  if(S.tab==='und') return _bfUndBody(pool);
  if(S.tab==='custom') return _bfCustomBody(pool);
  if(S.tab==='final') return buildFinalTab(currentBlockStart,currentBlockEnd,isCustomMode);
  return _bfListBody(pool);
}
const BF_TABS=[{id:'list',en:'WORD LIST',jp:'単語リスト'},{id:'und',en:'LEVEL',jp:'理解度'},{id:'custom',en:'CUSTOM',jp:'カスタム'},{id:'final',en:'FINAL',jp:'ファイナル'}];

function _bfRender(swap){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en, S=window._bf;
  let pool=_bfPool(), hadRoot=!!document.querySelector('.bf-root');
  let seen=0,sum=0,mast=0;
  pool.forEach(w=>{ let pw=_bfPW(w); if(isCoreDataKotoba(pw)){ seen++; sum+=getCoreScore(pw); } if(isMasteredKotoba(pw)) mast++; });
  let avg=seen?Math.round(sum/seen):0, cn=v=>`<span data-n="${v}">${fmtNum(v)}</span>`;
  let zone=isCustomMode?L('CUSTOM BLOCK','カスタム'):`${L('ZONE','ゾーン')} ${currentBlockStart+1}–${currentBlockEnd}`;
  let tabs=BF_TABS.map(x=>`<button class="mm-pill${S.tab===x.id?' on':''}" id="tab-${x.id==='list'?'brief':x.id==='und'?'ul':x.id}" data-bf-tab="${x.id}" aria-pressed="${S.tab===x.id}">${isJP?x.jp:x.en}</button>`).join('');
  app.innerHTML=`<div class="mm-root st-root bf-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:cn(pool.length),l:L('KOTOBA','単語')},{v:cn(mast),l:L('MASTERED','習得')},{v:seen?cn(avg):'–',l:L('AVG SCORE','平均')}],crumbL:'ANKI ATTACK / WORD LIST',crumbR:'INDEX',title:L('WORD LIST','単語リスト'),em:zone,glyph:isJP?'確':'B',backId:'btn-back-step',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    <div class="mm-pills bf-tabs">${tabs}</div>
    <div class="bf-body" id="bf-body">${_bfBodyHtml(pool)}</div>
    ${ipFooter('WORD LIST // '+pool.length+' KOTOBA')}
  </div></div>`;
  ipEnter();
  if(!hadRoot&&typeof _stCountUp==='function') _stCountUp();
  _bfWire();
}

/* ganti isi tab: hanya #bf-body yang menyapu (header, ringkasan & pills diam) */
function _bfSwapBody(animate){
  let root=document.querySelector('.bf-root'), body=document.getElementById('bf-body'); if(!root||!body) return;
  let S=window._bf;
  body.innerHTML=_bfBodyHtml(_bfPool());
  document.querySelectorAll('[data-bf-tab]').forEach(b=>{ let on=b.getAttribute('data-bf-tab')===S.tab; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  if(animate&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    root.classList.add('bf-swap');
    [...body.querySelectorAll('.mm-cell,.mm-sec,.mm-panel,.st-ins,.bf-tools,.bf-bar,.bf-two,.mm-btn')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,8)*45)+'ms'));
    setTimeout(()=>root.classList.remove('bf-swap'),900);
  }
}

/* loncat dari hasil cari Group Select: buka & sapu baris kata itu di tab WORD LIST */
function _bfFocusWord(i){
  let S=window._bf; if(!S||!document.querySelector('.bf-root')) return;
  let pool=_bfPool(), idx=_bfListIdx(pool), pos=idx.indexOf(i);
  if(pos<0&&S.mark){ S.mark=false; idx=_bfListIdx(pool); pos=idx.indexOf(i); }
  if(pos<0) return;
  let isTiles=(typeof kotobaView!=='undefined'&&kotobaView==='tiles');
  S.tab='list'; S.n=Math.max(S.n,pos+1); S.open=isTiles?-1:i; S.flash=i;
  _bfSwapBody(false);
  let el=document.getElementById('brief-item-'+i);
  if(el) el.scrollIntoView({behavior:'smooth',block:'center'});
  if(isTiles) _bfPopup(i,pool);
}

/* ── EKSPOR / SALIN: "kanji,furigana,arti" sesuai filter yang sedang aktif ── */
function _bfExportText(){
  let pool=_bfPool(), idx=_bfListIdx(pool);
  if(!idx.length) return null;
  return idx.map(i=>{ let w=pool[i];
    return `${(w.kanji||'').replace(/,/g,'、')},${(w.hira||'').replace(/,/g,'、')},${(w.arti||'').replace(/,/g,'、')}`; }).join('\n');
}
function _bfExport(){
  const L=_bfL; let csv=_bfExportText();
  if(!csv){ _bfErr(L('NO WORDS TO EXPORT','エクスポートする単語がありません')); return; }
  let blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}), url=URL.createObjectURL(blob);
  let a=document.createElement('a');
  a.href=url; a.download=`${(currentProfile||'kotoba').replace(/[^a-zA-Z0-9_-]+/g,'_')}_${String(_bfZoneRaw()).replace(/[^a-zA-Z0-9_-]+/g,'_')}_export.csv`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  _bkPulse(document.getElementById('brief-export-btn')); _bkToast(L('✓ CSV EXPORTED','✓ CSVを出力しました'));
}
function _bfCopy(){
  const L=_bfL; let csv=_bfExportText(), btn=document.getElementById('brief-copy-btn');
  if(!csv){ _bfErr(L('NO WORDS TO COPY','コピーする単語がありません')); return; }
  let ok=()=>{ _bkPulse(btn); _bkToast(L('✓ COPIED','✓ コピーしました')); };
  /* execCommand: tetap jalan di iframe/webview yang menolak Clipboard API */
  let legacy=()=>{
    try{
      let ta=document.createElement('textarea'); ta.value=csv; ta.setAttribute('readonly','');
      ta.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:none;outline:none;box-shadow:none;background:transparent;opacity:0;';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0,csv.length);
      let r=document.execCommand('copy'); document.body.removeChild(ta); return r;
    }catch(e){ return false; }
  };
  let fallback=()=>{
    if(legacy()){ ok(); return; }
    _bfErr(L('COPY BLOCKED — SELECT MANUALLY','コピーがブロックされました'));
    prompt(L('Automatic copy was blocked — copy manually:','自動コピーがブロックされました。手動でコピーしてください:'),csv);   // jalan terakhir saja
  };
  if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext!==false) navigator.clipboard.writeText(csv).then(ok).catch(fallback);
  else fallback();
}

/* ── POPUP KATA (TILES VIEW di Word List / Level tab) ── */
function _bfPopup(i, pool){
  pool = pool || _bfPool();
  let w = pool[i]; if(!w) return;
  let pw = _bfPW(w);
  let isJP = appLang==='jp', L = _bfL, editable = !isBuiltinProfile(currentProfile);
  let t = _klTierOf(pw), cs = getCoreScore(pw), un = t===1, hasExpl = !!(pw.expl && String(pw.expl).trim());
  let marked = !!pw.mark;
  let tl = isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  let idx = (window._bf.tab==='und') ? _bfUndIdx(_bfUndData(pool)) : _bfListIdx(pool);
  let pos = idx.indexOf(i), prev = pos > 0 ? idx[pos-1] : -1, next = (pos >= 0 && pos < idx.length-1) ? idx[pos+1] : -1;
  let c = pw.correct||0, x = pw.wrong||0, acc = c+x>0?Math.round(c/(c+x)*100):null;
  let chips = _wordMetaChipsHtml(pw, currentProfile);
  let leech = pw.isLeech ? `<span class="mm-chip amber">⛓ LEECH</span>` : '';

  let overlay = document.createElement('div');
  overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
  overlay.innerHTML = `<div class="kl-box kl-pop k${t}" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">#${i+1}</span><span class="kl-box-s">${ipEsc(_bfZoneRaw())}${pos>=0?' · '+(pos+1)+' / '+idx.length:''}</span></div>
    <div class="kl-dt">
      <div class="kl-dh"><div><div class="kl-bk">${ipEsc(pw.kanji)}</div>${pw.hira?`<span class="kl-by">${ipEsc(pw.hira)}</span>`:''}</div><span class="mm-chip kl-tg">${tl[t-1]}</span></div>
      ${pw.arti?`<div class="kl-ba">${ipEsc(pw.arti)}</div>`:''}
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(c)}</b>${L('CORRECT','正解')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(x)}</b>${L('WRONG','不正解')}</span>
        <span><b>${un?'–':cs}</b>${un?'':'/50'} ${L('SCORE','スコア')}</span>
        <span><b>${acc==null?'–':acc+'%'}</b>${L('ACC','正答率')}</span>
      </div>
      ${(chips||leech)?`<div class="bf-tags">${chips}${leech}</div>`:''}
      ${markSelectorHtml(pw.kanji,'bf-pop-mk-bar')}
      ${hasExpl?`<div class="kl-ex">${ipEsc(pw.expl)}</div>`:''}
      <div class="bf-acts" style="margin-top:10px;">
        <button class="mm-btn ghost st-sm" id="bf-pop-expl" aria-label="${L('Edit explanation','解説を編集')}">${ipIcon('edit')} ${hasExpl?L('EDIT EXPLANATION','解説を編集'):L('ADD EXPLANATION','解説を追加')}</button>
        ${editable?`<button class="mm-btn dark st-sm bf-pop-edit" aria-label="${L('Edit','編集')}">${ipIcon('edit')} ${L('EDIT','編集')}</button>`
          :`<div class="kl-ro">${L('BUILT-IN VOCAB · READ ONLY','組み込み単語 · 編集不可')}</div>`}
      </div>
    </div>
    <div class="kl-pop-nav">
      <button class="mm-btn ghost st-sm" id="bf-pop-prev"${prev>=0?'':' disabled'}>◄ ${L('PREV','前へ')}</button>
      <button class="mm-btn ghost st-sm" id="bf-pop-next"${next>=0?'':' disabled'}>${L('NEXT','次へ')} ►</button>
    </div>
    <div class="kl-acts"><button class="mm-btn ghost" id="bf-pop-close">${L('CLOSE','閉じる')}</button></div>
  </div>`;

  let close = (typeof _ktModalAttach==='function') ? _ktModalAttach(overlay, 'bfpop') : (()=>{ overlay.remove(); });
  overlay.querySelector('#bf-pop-close').addEventListener('click', close);
  let pBtn = overlay.querySelector('#bf-pop-prev');
  if(pBtn && prev>=0) pBtn.addEventListener('click', ()=>{ close(); _bfPopup(prev, pool); });
  let nBtn = overlay.querySelector('#bf-pop-next');
  if(nBtn && next>=0) nBtn.addEventListener('click', ()=>{ close(); _bfPopup(next, pool); });
  let mkBar = overlay.querySelector('.bf-pop-mk-bar');
  if(mkBar) mkBar.addEventListener('click', (e)=>{
    let btn = e.target.closest('.mk-pill'); if(!btn) return;
    let type = btn.getAttribute('data-mk-type');
    let next = toggleWordMark(pw.kanji, type);
    mkBar.querySelectorAll('.mk-pill').forEach(p=>{
      let on = p.getAttribute('data-mk-type') === next;
      p.classList.toggle('on', on); p.setAttribute('aria-pressed', on);
    });
    _bfRefreshList(9999);
  });
  let explBtn = overlay.querySelector('#bf-pop-expl');
  if(explBtn) explBtn.addEventListener('click', ()=>{
    openExplEditor(pw, { onSave: function(text){
      if(w!==pw){ if(text) w.expl=text; else delete w.expl; }
      window._bf.flash=i; _bfRefreshList(9999); close(); _bfPopup(i, pool);
      _klToast(L('✓ EXPLANATION UPDATED','✓ 解説を更新しました'));
    }});
  });
  let edBtn = overlay.querySelector('.bf-pop-edit');
  if(edBtn) edBtn.addEventListener('click', ()=>{
    close();
    openKotobaEditModal(pw, currentProfile, function(){
      if(w!==pw) ['kanji','hira','arti','expl','lvl','pos','sim'].forEach(k=>{ w[k]=pw[k]; });
      window._bf.flash=i; _bfRefreshList(9999); _klToast(L('✓ KOTOBA UPDATED','✓ 単語を更新しました'));
    });
  });
}

/* ══════════ EVENT ══════════ */
function _bfWire(){
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en, S=window._bf;
  document.getElementById('btn-back-step').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMode(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _bfRender(false); });

  document.querySelectorAll('[data-bf-tab]').forEach(b=>b.addEventListener('click',()=>{
    let v=b.getAttribute('data-bf-tab'); if(v===S.tab) return;
    S.tab=v; S.open=-1; S.n=BF_PAGE; S.tier=0;
    _bfSwapBody(true);
  }));

  let body=document.getElementById('bf-body');

  /* FINAL TEST: morph tile → judul hub; riwayat → layar detail lama (kembali ke tab FINAL) */
  body.addEventListener('click',function(e){
    let hist=e.target.closest('[data-action^="ftViewHistory"]');
    if(hist){ window._bfResume={tab:'final',start:currentBlockStart,end:currentBlockEnd,ts:Date.now()}; return; }   // dispatcher biasa tetap jalan
    let fin=e.target.closest('#bf-open-final');
    if(fin){
      e.stopPropagation();
      window._bfResume={tab:'final',start:currentBlockStart,end:currentBlockEnd,ts:Date.now()};
      let a=fin.getAttribute('data-action').split(':');
      ipMorphNavigate(fin,()=>renderFinalTestHub(parseInt(a[1]),parseInt(a[2])));
    }
  },true);

  body.addEventListener('click',function(e){
    let pool=_bfPool(), t=e.target, el;

    /* ── daftar baris (tab WORD LIST & LEVEL) ── */
    if((el=t.closest('#bf-more'))){ let from=Math.min(S.n,(S.tab==='list'?_bfListIdx(pool):_bfUndIdx(_bfUndData(pool))).length); S.n+=BF_PAGE; _bfRefreshList(from); return; }
    if((el=t.closest('.bf-expl'))){
      let i=+el.closest('.kl-it').getAttribute('data-i'), w=pool[i]; if(!w) return;
      let pw=_bfPW(w);
      openExplEditor(pw,{onSave:function(text){
        if(w!==pw){ if(text) w.expl=text; else delete w.expl; }
        S.flash=i; _bfRefreshList(9999); _klToast(L('✓ EXPLANATION UPDATED','✓ 解説を更新しました'));
      }});
      return;
    }
    if((el=t.closest('.bf-edit'))){
      let i=+el.closest('.kl-it').getAttribute('data-i'), w=pool[i]; if(!w) return;
      let pw=_bfPW(w);
      openKotobaEditModal(pw,currentProfile,function(){
        if(w!==pw) ['kanji','hira','arti','expl','lvl','pos','sim'].forEach(k=>{ w[k]=pw[k]; });   // pool custom bisa berisi salinan
        S.flash=i; _bfRefreshList(9999); _klToast(L('✓ KOTOBA UPDATED','✓ 単語を更新しました'));
      });
      return;
    }
    if((el=t.closest('.mk-pill'))){
      let it=el.closest('.kl-it'), i=+it.getAttribute('data-i'), pw=_bfPW(pool[i]);
      let type=el.getAttribute('data-mk-type');
      let next=toggleWordMark(pw.kanji,type);
      if(S.mark&&!next){ _bfRefreshList(9999); return; }
      it.querySelectorAll('.mk-pill').forEach(p=>{
        let on=p.getAttribute('data-mk-type')===next;
        p.classList.toggle('on',on); p.setAttribute('aria-pressed',on);
      });
      let l1=it.querySelector('.kl-l1'), st=l1.querySelector('.bf-star');
      if(st) st.remove();
      if(next){ let k=l1.querySelector('.kl-k'); k.insertAdjacentHTML('afterend',markBadgeHtml(next)); }
      return;
    }
    if((el=t.closest('[data-bf-view]'))){
      let v=el.getAttribute('data-bf-view');
      if(v===(typeof kotobaView!=='undefined'?kotobaView:'list')) return;
      kotobaView=v;
      try{ localStorage.setItem('kotobaView',JSON.stringify(v)); }catch(e){}
      S.open=-1;
      document.querySelectorAll('[data-bf-view]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-bf-view')===kotobaView));
      _bfRefreshList(0);
      return;
    }
    if((el=t.closest('.kl-h'))&&el.tagName==='BUTTON'){
      let it=el.closest('.kl-it'), i=+it.getAttribute('data-i'), was=it.classList.contains('open'), list=document.getElementById('bf-list');
      if(typeof kotobaView!=='undefined'&&kotobaView==='tiles'){
        _bfPopup(i, pool);
        return;
      }
      list.querySelectorAll('.kl-it.open').forEach(o=>{ o.classList.remove('open'); o.querySelector('.kl-h').setAttribute('aria-expanded','false'); });
      S.open=was?-1:i;
      if(!was){
        it.classList.add('open'); el.setAttribute('aria-expanded','true');
        setTimeout(()=>{ let r=it.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },320);
      }
      return;
    }

    /* ── tab WORD LIST: ★ filter, salin, ekspor ── */
    if(t.closest('#brief-mark-filter-btn')){ S.mark=!S.mark; S.open=-1; S.n=BF_PAGE; _bfSwapBody(false); return; }
    if(t.closest('#brief-copy-btn')){ _bfCopy(); return; }
    if(t.closest('#brief-export-btn')){ _bfExport(); return; }
    /* ── FURI / ARTI display toggles ── */
    if((el=t.closest('[data-bf-toggle]'))){
      let tg=el.getAttribute('data-bf-toggle');
      if(tg==='furi'){
        kotobaHideFuri=!kotobaHideFuri;
        try{ localStorage.setItem('kotobaHideFuri',JSON.stringify(kotobaHideFuri)); }catch(e){}
        let box=document.getElementById('bf-list'); if(box) box.classList.toggle('bf-hide-furi',kotobaHideFuri);
        document.querySelectorAll('[data-bf-toggle="furi"]').forEach(b=>{b.classList.toggle('on',!kotobaHideFuri);b.setAttribute('aria-pressed',!kotobaHideFuri);});
      } else if(tg==='arti'){
        kotobaHideArti=!kotobaHideArti;
        try{ localStorage.setItem('kotobaHideArti',JSON.stringify(kotobaHideArti)); }catch(e){}
        let box=document.getElementById('bf-list'); if(box) box.classList.toggle('bf-hide-arti',kotobaHideArti);
        document.querySelectorAll('[data-bf-toggle="arti"]').forEach(b=>{b.classList.toggle('on',!kotobaHideArti);b.setAttribute('aria-pressed',!kotobaHideArti);});
      }
      return;
    }

    /* ── tab LEVEL: filter tingkat & urutan ── */
    if((el=t.closest('[data-bf-tier]'))){ let k=+el.getAttribute('data-bf-tier'); S.tier=S.tier===k?0:k; S.open=-1; S.n=BF_PAGE;
      let sb=document.getElementById('bf-sortbox'); if(sb) sb.style.display=S.tier===1?'none':'';
      _bfRefreshList(0); return; }
    if((el=t.closest('[data-bf-sort]'))){ let s=el.getAttribute('data-bf-sort'); if(s===S.sort) return; S.sort=s; S.open=-1; S.n=BF_PAGE; _bfRefreshList(0); return; }

    /* ── tab CUSTOM ── */
    const ck=S.ck, Q=S.quick;
    if((el=t.closest('[data-ck-quick-amt]'))){ Q.amt=parseInt(el.getAttribute('data-ck-quick-amt')); _bfCkQuickSync(false); return; }
    if((el=t.closest('[data-ck-quick-filter]'))){ Q.filter=el.getAttribute('data-ck-quick-filter'); _bfCkQuickSync(false); return; }
    if(t.closest('#ck-quick-create-btn')){
      let cand=_bfCkCand(Q.filter,pool);
      if(!cand.length){ _bfErr(L('NO WORDS AVAILABLE — CHANGE FILTER','対象語なし — フィルターを変更')); return; }
      let n=Math.min(Q.amt||5,cand.length), existing=_bfCkForBlock().length, z=_bfZoneRaw();
      Q.confirming=true; Q.pendingTitle=isJP?`クイックグループ ${existing+1} (${z})`:`Quick Group ${existing+1} (${z})`; Q.pendingWords=cand.slice(0,n).map(w=>w.kanji);
      document.getElementById('bf-ck-quick').innerHTML=_bfCkQuickHtml(pool); return;
    }
    if(t.closest('#ck-quick-confirm-btn')){
      let inp=document.getElementById('ck-quick-title-input'), ttl=((inp?inp.value:Q.pendingTitle)||'').trim();
      if(!ttl){ _bfErr(L('ENTER A TITLE','タイトルを入力してください')); return; }
      _bfCkGroups().push({id:'ck_'+Date.now()+'_'+Math.floor(Math.random()*10000),title:ttl,words:(Q.pendingWords||[]).slice(),active:false,blockStart:currentBlockStart,blockEnd:currentBlockEnd});
      saveAll();
      S.quick={amt:Q.amt,filter:Q.filter,confirming:false,pendingTitle:'',pendingWords:[]};
      document.getElementById('bf-ck-quick').innerHTML=_bfCkQuickHtml(pool);
      document.getElementById('bf-ck-groups').innerHTML=_bfCkGroupsHtml();
      _klToast(L('✓ GROUP CREATED','✓ グループを作成しました')); return;
    }
    if(t.closest('#ck-quick-confirm-cancel-btn')){
      S.quick={amt:Q.amt,filter:Q.filter,confirming:false,pendingTitle:'',pendingWords:[]};
      document.getElementById('bf-ck-quick').innerHTML=_bfCkQuickHtml(pool); return;
    }
    if((el=t.closest('[data-ck-edit]'))){
      let g=_bfCkGroups().find(x=>x.id===el.getAttribute('data-ck-edit')); if(!g) return;
      S.ck={mode:'builder',editId:g.id,title:g.title,selected:new Set(g.words||[]),search:''}; _bfSwapBody(false); return;
    }
    /* hapus: ketuk pertama "SURE?" (merah), ketuk kedua dalam 3 dtk menghapus (confirm() asli tidak andal di WebView/PWA) */
    if((el=t.closest('[data-ck-del]'))){
      let id=el.getAttribute('data-ck-del');
      if(S.delArm===id){
        if(S.delTimer){ clearTimeout(S.delTimer); S.delTimer=null; }
        S.delArm=null;
        let gs=_bfCkGroups(), g=gs.find(x=>x.id===id);
        if(g){ gs.splice(gs.indexOf(g),1); saveAll(); }
        document.getElementById('bf-ck-groups').innerHTML=_bfCkGroupsHtml();
        document.querySelector('#bf-body .mm-sec span').nextElementSibling.textContent=_bfCkForBlock().length+' '+L('GROUPS','件');
      } else {
        S.delArm=id;
        if(S.delTimer) clearTimeout(S.delTimer);
        S.delTimer=setTimeout(()=>{ S.delArm=null; let bx=document.getElementById('bf-ck-groups'); if(bx) bx.innerHTML=_bfCkGroupsHtml(); },3000);
        document.getElementById('bf-ck-groups').innerHTML=_bfCkGroupsHtml();
      }
      return;
    }
    if(t.closest('#ck-new-btn')){ S.ck={mode:'builder',editId:null,title:'',selected:new Set(),search:''}; _bfSwapBody(false); return; }
    if((el=t.closest('[data-ck-word]'))){
      let k=el.getAttribute('data-ck-word'), on=!ck.selected.has(k);
      if(on) ck.selected.add(k); else ck.selected.delete(k);
      el.classList.toggle('on',on); el.setAttribute('aria-pressed',on);
      let c=document.getElementById('ck-selected-count'); if(c) c.textContent=ck.selected.size;
      return;
    }
    if(t.closest('#ck-save-btn')){
      let ttl=(ck.title||'').trim();
      if(!ttl){ _bfErr(L('ENTER A TITLE','タイトルを入力してください')); return; }
      if(!ck.selected.size){ _bfErr(L('SELECT AT LEAST ONE WORD','単語を1つ以上選んでください')); return; }
      let gs=_bfCkGroups();
      if(ck.editId){ let g=gs.find(x=>x.id===ck.editId); if(g){ g.title=ttl; g.words=[...ck.selected]; } }
      else gs.push({id:'ck_'+Date.now()+'_'+Math.floor(Math.random()*10000),title:ttl,words:[...ck.selected],active:false,blockStart:currentBlockStart,blockEnd:currentBlockEnd});
      saveAll(); S.ck=_bfCkFresh(); _bfSwapBody(false); _klToast(L('✓ GROUP SAVED','✓ 保存しました')); return;
    }
    if(t.closest('#ck-cancel-btn')){ S.ck=_bfCkFresh(); _bfSwapBody(false); return; }
  });

  body.addEventListener('input',function(e){
    let t=e.target, S2=window._bf;
    if(t.id==='ck-title-input'){ S2.ck.title=t.value; return; }
    if(t.id==='ck-search-input'){
      S2.ck.search=t.value;
      let box=document.getElementById('ck-word-list'); if(box) box.innerHTML=_bfCkPickRows(_bfPool());
      return;
    }
    if(t.id==='ck-quick-amt-input'){
      let v=parseInt(t.value)||1; v=Math.max(1,Math.min(Math.max(1,_bfPool().length),v));
      S2.quick.amt=v; _bfCkQuickSync(true);
    }
  });
  body.addEventListener('change',function(e){
    let cb=e.target.closest&&e.target.closest('[data-ck-active]'); if(!cb) return;
    let g=_bfCkGroups().find(x=>x.id===cb.getAttribute('data-ck-active'));
    if(g){ g.active=cb.checked; saveAll(); }
    let lb=cb.closest('.md-tg'); if(lb){ lb.classList.toggle('on',cb.checked); let st=lb.querySelector('.md-st'); if(st) st.textContent=cb.checked?L('ACTIVE','有効'):'OFF'; }
  });
}
