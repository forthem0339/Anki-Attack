/* ══════════════════════════════════════════════════════════
   VOCAB DATABASE — daftar semua kosakata per operator
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-vocab.css, lihat KOTOBA-UI-GUIDE.md §13).
   Satu halaman, satu operator dalam satu waktu (state di variabel, render ulang internal tidak menambah back-stack):
     window._klProf  nama operator yang dilihat      window._klTier  0 = semua | 1..4 = tingkat kekuatan
     window._klQ     teks cari                        window._klSort  'no' | 'weak'
     window._klN     jumlah baris tampil              window._klOpen  indeks kata yang terbuka (-1 = tidak ada)
   Tingkat: 1 UNLEARN (belum pernah muncul: benar+salah = 0) · lalu dari coreScore: 2 CRITICAL (<15) · 3 LEARNING (15–24) · 4 SOLID (25–36) · 5 MASTERED (37+).
   ══════════════════════════════════════════════════════════ */

const KL_PAGE=24;
/* tampilan daftar kata: 'list' (baris) | 'tiles' (kotak). Pilihan diingat di localStorage ('kotobaView').
   kotobaView, kotobaHideFuri, kotobaHideArti are global vars defined in state.js — do NOT redeclare here. */

function _klTierOf(w){ if(!isCoreDataKotoba(w)) return 1; let s=getCoreScore(w); return s>=37?5:s>=25?4:s>=15?3:2; }
function _klNames(){ return Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'); }

/* titik masuk (juga dipanggil tombol kembali / morph dari menu): selalu mulai dari keadaan bersih */
function renderKotoba(){
  let names=_klNames();
  window._klProf=(profiles[currentProfile]&&names.includes(currentProfile))?currentProfile:(names[0]||'');
  window._klTier=0; window._klQ=''; window._klSort='no'; window._klMark=''; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; window._klFlash=-1;
  /* mode terkunci: dibuka dari tombol "DAFTAR KOTOBA" di Group Select → hanya kosakata grup itu (tanpa pilihan profil lain) */
  window._klLock=(window._klFromGroup&&names.includes(currentProfile))?currentProfile:null; window._klFromGroup=false;
  window._klChunk={}; window._klPos=[]; window._klSim=false;   // toggle per-100 & filter jenis kata (hanya mode terkunci)
  if(window._klLock) window._klProf=window._klLock;
  _klRender(false);
}

/* indeks kata (di dalam profil) yang lolos filter tingkat + cari + mark, sudah diurutkan */
function _klFiltered(){
  let ws=(profiles[window._klProf]&&profiles[window._klProf].words)||[];
  let q=String(window._klQ||'').trim().toLowerCase(), tier=window._klTier|0, mk=window._klMark||'', out=[];
  let pos=window._klLock?(window._klPos||[]):[], sim=!!(window._klLock&&window._klSim);
  ws.forEach((w,i)=>{
    if(tier&&_klTierOf(w)!==tier) return;
    if(mk){
      let wm=normalizeMark(w.mark);
      if(mk==='all'?(!wm):(wm!==mk)) return;
    }
    if(pos.length){ let pp=w.pos||[]; if(!pp.some(c=>pos.includes(c))) return; }
    if(sim&&!w.sim) return;
    if(q&&!(typeof wordMatchesQuery==='function'?wordMatchesQuery(w,q):(((w.kanji||'')+' '+(w.hira||'')+' '+(w.arti||'')).toLowerCase().includes(q)))) return;
    out.push(i);
  });
  if(window._klSort==='weak') out.sort((a,b)=>getCoreScore(ws[a])-getCoreScore(ws[b])||a-b);
  return out;
}

function _klRowDetailHtml(w,i,editable,isJP){
  const L=(en,jp)=>isJP?jp:en;
  let t=_klTierOf(w), cs=getCoreScore(w), un=t===1;
  let tl=isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  let hasExpl=!!(w.expl&&String(w.expl).trim());
  let chips=_wordMetaChipsHtml(w,window._klProf);
  return `<div class="kl-bi"><div class="kl-dt">
      <div class="kl-dh"><div><div class="kl-bk">${ipEsc(w.kanji)}</div>${w.hira?`<span class="kl-by">${ipEsc(w.hira)}</span>`:''}</div><span class="mm-chip kl-tg">${tl[t-1]}</span></div>
      ${w.arti?`<div class="kl-ba">${ipEsc(w.arti)}</div>`:''}
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(w.correct||0)}</b>${L('CORRECT','正解')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(w.wrong||0)}</b>${L('WRONG','不正解')}</span>
        <span><b>${un?'–':cs}</b>${un?'':'/50'} ${L('SCORE','スコア')}</span>
      </div>
      ${chips}
      ${markSelectorHtml(w.kanji,'kl-mk-bar')}
      ${hasExpl?`<div class="kl-ex">${ipEsc(w.expl)}</div>`:''}
      <button class="mm-btn ghost st-sm kl-expl" aria-label="${L('Edit explanation','解説を編集')}">${ipIcon('edit')} ${hasExpl?L('EDIT EXPLANATION','解説を編集'):L('ADD EXPLANATION','解説を追加')}</button>
      ${editable?`<button class="mm-btn dark st-sm kl-edit" aria-label="${L('Edit','編集')}">${ipIcon('edit')} ${L('EDIT KOTOBA','単語を編集')}</button>`
        :`<button class="mm-btn dark st-sm kl-edit-builtin" aria-label="${L3('Edit meaning','意味を編集','Edit arti')}">${ipIcon('edit')} ${L3('EDIT MEANING','意味を編集','EDIT ARTI')}${((typeof vocabLang!=='undefined'&&vocabLang==='en')?w.artiUserEn:w.artiUserId)?' · CUSTOM':''}</button>`}
    </div></div>`;
}

/* satu baris kata: detail hanya di-render saat dibuka (pangkas ±85% jumlah DOM awal) */
function _klRow(w,i,anim,delay,editable,isJP){
  let t=_klTierOf(w), cs=getCoreScore(w), pct=Math.round(cs/50*100), open=(kotobaView!=='tiles'&&window._klOpen===i), un=t===1;
  let hasExpl=!!(w.expl&&String(w.expl).trim());
  let mkBadge=markBadgeHtml(w.mark);
  let pulse=window._klFlash===i?'<i class="kl-pulse"></i>':'';
  return `<div class="kl-it k${t}${open?' open':''}${anim?' kl-in':''}" data-i="${i}" style="--i:${delay}">
    <button class="kl-h" aria-expanded="${open}">
      <span class="kl-n">${i+1}</span>
      <span class="kl-w"><span class="kl-l1"><span class="kl-k">${ipEsc(w.kanji)}</span>${mkBadge}${hasExpl?'<em class="kl-d"></em>':''}<span class="kl-y">${ipEsc(w.hira||'')}</span></span><span class="kl-m">${ipEsc(w.arti||'—')}</span></span>
      <span class="kl-s"><em class="kl-sn">${un?'–':cs}</em><span class="mm-mini"><i style="width:${un?0:pct}%"></i><b></b></span></span>
    </button>
    <div class="kl-bw">${open?_klRowDetailHtml(w,i,editable,isJP):''}</div>${pulse}</div>`;
}

/* isi #kl-list: kartu daftar + tombol "lainnya". animFrom = indeks baris pertama yang diberi animasi masuk */
function _klListHtml(animFrom){
  let isJP=appLang==='jp', L=L3;
  let prof=window._klProf, ws=(profiles[prof]&&profiles[prof].words)||[];
  let idx=_klFiltered(), n=Math.min(window._klN,idx.length), editable=!isBuiltinProfile(prof);
  if(!idx.length){
    return ipTile({label:ws.length?L('NO MATCH','該当なし','TIDAK COCOK'):L('EMPTY','空','KOSONG'),locked:true,wide:true,wm:'search',
      sub:ws.length?L('NO KOTOBA FITS THIS FILTER','条件に合う単語なし','TIDAK ADA KOTOBA YANG COCOK'):L('NO KOTOBA IN THIS PROFILE','単語が未登録','BELUM ADA KOTOBA DI PROFIL INI')});
  }
  if(window._klLock){ let h=_klChunksHtml(idx,ws,editable,isJP); window._klFlash=-1; return h; }
  let rows=idx.slice(0,n).map((i,k)=>_klRow(ws[i],i,k>=animFrom,Math.min(Math.max(0,k-animFrom),10),editable,isJP)).join('');
  window._klFlash=-1;
  let more=idx.length>n?`<button class="mm-btn ghost dr-open kl-more" id="kl-more">${ipIcon('plus')}<span>${L('SHOW MORE','もっと見る','TAMPILKAN LAGI')}</span><em>+${Math.min(KL_PAGE,idx.length-n)} · ${fmtNum(idx.length-n)} ${L('LEFT','残り','TERSISA')}</em></button>`:'';
  return `<div class="kl-cell"><div class="kl-list${kotobaView==='tiles'?' kl-tiles':''}">${rows}</div></div>${more}`;
}

/* ── MODE TERKUNCI (Group Select → VIEW ALL KOTOBA): daftar dipecah per 100 kata, tiap bagian = toggle.
      Isi bagian baru dibuat saat dibuka (ringan). Status buka/tutup di window._klChunk {indeks:true/false};
      tanpa status → terbuka otomatis hanya bila hasilnya satu bagian & ada filter/pencarian aktif. ── */
const KL_CHUNK=100;
function _klFilterActive(){ return !!(window._klTier||String(window._klQ||'').trim()||(window._klPos&&window._klPos.length)||window._klSim); }
function _klChunkOn(ci,n){ let m=window._klChunk||{}; return (ci in m)?!!m[ci]:(n===1&&_klFilterActive()); }
function _klChunkRows(ci,idx,ws,editable,isJP){
  let part=idx.slice(ci*KL_CHUNK,(ci+1)*KL_CHUNK);
  return `<div class="kl-list${kotobaView==='tiles'?' kl-tiles':''}">${part.map((i,k)=>_klRow(ws[i],i,true,Math.min(k,10),editable,isJP)).join('')}</div>`;
}
function _klChunksHtml(idx,ws,editable,isJP){
  const L=L3;
  let n=Math.ceil(idx.length/KL_CHUNK), out='';
  for(let ci=0;ci<n;ci++){
    let s0=ci*KL_CHUNK, e0=Math.min(s0+KL_CHUNK,idx.length), part=idx.slice(s0,e0);
    let cnt=[0,0,0,0,0,0]; part.forEach(i=>cnt[_klTierOf(ws[i])]++);
    let pct=Math.round(cnt[5]/part.length*100), on=_klChunkOn(ci,n);
    out+=`<div class="kl-ck${on?' open':''}" data-ck="${ci}"><button class="kl-ck-h" aria-expanded="${on}">
        <span class="kl-ck-n">${String(ci+1).padStart(2,'0')}</span>
        <span class="kl-ck-t">${s0+1}–${e0}</span>
        <span class="kl-ck-c">${fmtNum(part.length)} ${L('WORDS','語','KATA')} · ${pct}% ${L('MASTERED','習得','DIKUASAI')}</span>
        <span class="kl-ck-v" aria-hidden="true">${on?'▾':'▸'}</span>
        <div class="st-stack lt">${[1,2,3,4,5].map(k=>`<i class="c${k}" style="width:${cnt[k]/part.length*100}%"></i>`).join('')}<b></b></div>
      </button><div class="kl-ck-b">${on?_klChunkRows(ci,idx,ws,editable,isJP):''}</div></div>`;
  }
  return `<div class="kl-cks">${out}</div>`;
}

/* ── POPUP kata (tampilan TILES): ringkasan lengkap + sebelumnya/berikutnya dalam daftar yang sedang terfilter ── */
function _klPopup(i){
  let prof=window._klProf, ws=(profiles[prof]||{}).words||[], w=ws[i]; if(!w) return;
  let isJP=appLang==='jp', L=L3, editable=!isBuiltinProfile(prof);
  let t=_klTierOf(w), cs=getCoreScore(w), un=t===1, hasExpl=!!(w.expl&&String(w.expl).trim());
  let tl=isJP?['未学習','要注意','学習中','定着','習得']:appLang==='id'?['BELUM','KRITIS','BELAJAR','MANTAP','DIKUASAI']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
  let idx=_klFiltered(), pos=idx.indexOf(i), prev=pos>0?idx[pos-1]:-1, next=(pos>=0&&pos<idx.length-1)?idx[pos+1]:-1;
  let html=`<div class="kl-box kl-pop k${t}" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">#${i+1}</span><span class="kl-box-s">${ipEsc(prof)}${pos>=0?' · '+fmtNum(pos+1)+' / '+fmtNum(idx.length):''}</span></div>
    <div class="kl-dt">
      <div class="kl-dh"><div><div class="kl-bk">${ipEsc(w.kanji)}</div>${w.hira?`<span class="kl-by">${ipEsc(w.hira)}</span>`:''}</div><span class="mm-chip kl-tg">${tl[t-1]}</span></div>
      ${w.arti?`<div class="kl-ba">${ipEsc(w.arti)}</div>`:''}
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(w.correct||0)}</b>${L('CORRECT','正解')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(w.wrong||0)}</b>${L('WRONG','不正解')}</span>
        <span><b>${un?'–':cs}</b>${un?'':'/50'} ${L('SCORE','スコア')}</span>
      </div>
      ${_wordMetaChipsHtml(w,prof)}
      ${markSelectorHtml(w.kanji,'kl-pop-mk-bar')}
      ${hasExpl?`<div class="kl-ex">${ipEsc(w.expl)}</div>`:''}
      <button class="mm-btn ghost st-sm" id="kl-pop-expl">${ipIcon('edit')} ${hasExpl?L('EDIT EXPLANATION','解説を編集'):L('ADD EXPLANATION','解説を追加')}</button>
      ${editable?`<button class="mm-btn dark st-sm kl-edit" id="kl-pop-edit">${ipIcon('edit')} ${L('EDIT KOTOBA','単語を編集')}</button>`:`<button class="mm-btn dark st-sm kl-edit-builtin" id="kl-pop-edit-builtin">${ipIcon('edit')} ${L3('EDIT MEANING','意味を編集','EDIT ARTI')}${((typeof vocabLang!=='undefined'&&vocabLang==='en')?w.artiUserEn:w.artiUserId)?' · CUSTOM':''}</button>`}
    </div>
    <div class="kl-pop-nav"><button class="mm-btn ghost" id="kl-pop-prev"${prev<0?' disabled':''} aria-label="${L('Previous','前へ')}">◄ ${L('PREV','前')}</button><button class="mm-btn ghost" id="kl-pop-next"${next<0?' disabled':''} aria-label="${L('Next','次へ')}">${L('NEXT','次')} ►</button></div>
    <div class="kl-acts"><button class="mm-btn dark" id="kl-pop-x">${ipIcon('check')} ${L('CLOSE','閉じる')}</button></div>
  </div>`;
  let ov=document.getElementById('kl-pop-overlay'), fresh=!ov;
  if(fresh){ ov=document.createElement('div'); ov.id='kl-pop-overlay'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':''); }
  ov.innerHTML=html;
  if(fresh) window._klPopClose=_ktModalAttach(ov,'klpop');   // pasang ke body + back HP menutup popup
  let again=()=>{ window._klFlash=i; _klRefreshList(9999); _klPopup(i); };
  ov.querySelector('#kl-pop-x').addEventListener('click',()=>{ if(window._klPopClose) window._klPopClose(); });
  ov.querySelector('#kl-pop-prev').addEventListener('click',()=>{ if(prev>=0) _klPopup(prev); });
  ov.querySelector('#kl-pop-next').addEventListener('click',()=>{ if(next>=0) _klPopup(next); });
  ov.querySelector('#kl-pop-expl').addEventListener('click',()=>openExplEditor(w,{onSave:()=>{ again(); _klToast(isJP?'✓ 解説を更新しました':'✓ EXPLANATION UPDATED'); }}));
  let mkBar=ov.querySelector('.kl-pop-mk-bar');
  if(mkBar) mkBar.addEventListener('click',e=>{
    let btn=e.target.closest('.mk-pill'); if(!btn) return;
    let type=btn.getAttribute('data-mk-type');
    let next=toggleWordMark(w.kanji,type);
    let info=getMarkInfo(next);
    _klToast(info?`✓ ${info.icon} ${isJP?info.jp:info.en}`:(isJP?'☆ マーク解除':'☆ UNMARKED'));
    again();
  });
  let ed=ov.querySelector('#kl-pop-edit');
  if(ed) ed.addEventListener('click',()=>openKotobaEditModal(w,prof,()=>{ again(); _klToast(isJP?'✓ 単語を更新しました':'✓ KOTOBA UPDATED'); }));
  let edB=ov.querySelector('#kl-pop-edit-builtin');
  if(edB) edB.addEventListener('click',()=>openBuiltinMeaningEditor(w,{onSave:()=>{ again(); _klToast(L3('✓ MEANING UPDATED','✓ 意味を更新しました','✓ ARTI DIPERBARUI')); }}));
  ov.scrollTop=0;
}

/* ganti isi daftar saja (header, kolom cari & fokus ketik tetap) */
function _klRefreshList(animFrom){
  let box=document.getElementById('kl-list'); if(!box) return;
  let idx=_klFiltered(), ws=(profiles[window._klProf]&&profiles[window._klProf].words)||[];
  box.innerHTML=_klListHtml(animFrom==null?0:animFrom);
  let cnt=document.getElementById('kl-cnt');
  if(cnt) cnt.textContent=idx.length===ws.length?fmtNum(ws.length):fmtNum(idx.length)+' / '+fmtNum(ws.length);
  _klSyncControls();
}
/* tombol tingkat, bar sebaran, tombol ✕ dan segmen urutan mengikuti state */
function _klSyncControls(){
  let tier=window._klTier|0, mk=window._klMark||'';
  document.querySelectorAll('.kl-t').forEach(b=>b.classList.toggle('on',(+b.getAttribute('data-kl-tier'))===tier));
  document.querySelectorAll('[data-kl-mk]').forEach(b=>{ let on=b.getAttribute('data-kl-mk')===mk; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  let op=document.querySelector('.kl-op'); if(op) op.setAttribute('data-t',tier||'');
  let x=document.getElementById('kl-x'); if(x) x.hidden=!(tier||mk||String(window._klQ||'').length||(window._klLock&&((window._klPos||[]).length||window._klSim)));
  document.querySelectorAll('[data-kl-pos]').forEach(b=>{ let on=(window._klPos||[]).includes(b.getAttribute('data-kl-pos')); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  document.querySelectorAll('[data-kl-sim]').forEach(b=>{ b.classList.toggle('on',!!window._klSim); b.setAttribute('aria-pressed',!!window._klSim); });
  document.querySelectorAll('[data-kl-sort]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-kl-sort')===window._klSort));
  document.querySelectorAll('[data-kl-view]').forEach(b=>b.classList.toggle('on',b.getAttribute('data-kl-view')===kotobaView));
}

function _klToast(msg,tone){
  let t=document.createElement('div'); t.className='kl-toast'; t.textContent=msg;
  if(tone) t.setAttribute('data-tone',tone);
  document.body.appendChild(t); setTimeout(()=>t.remove(),2050);
}

function _klRender(swap){
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let names=_klNames();
  let lock=(window._klLock&&names.includes(window._klLock))?window._klLock:null;
  if(lock) window._klProf=lock;
  if(!names.includes(window._klProf)) window._klProf=names[0]||'';
  let hadRoot=!!document.querySelector('.kl-root');
  let totalAll=0,masteredAll=0;
  names.forEach(n=>(profiles[n].words||[]).forEach(w=>{ totalAll++; if(isMasteredKotoba(w)) masteredAll++; }));

    let cn=v=>`<span data-n="${v}">${fmtNum(v)}</span>`;
  let _lw=lock?(profiles[lock].words||[]):[];
  let summary=lock
    ?([{v:cn(_lw.length),l:isJP?'単語':'KOTOBA'},{v:cn(_lw.filter(w=>isMasteredKotoba(w)).length),l:isJP?'習得':'MASTERED'},{v:cn(_lw.filter(w=>_klTierOf(w)===1).length),l:isJP?'未学習':'UNLEARN'}])
    :([{v:cn(names.length),l:isJP?'プロフィール':'PROFILES'},{v:cn(totalAll),l:isJP?'単語':'KOTOBA'},{v:cn(masteredAll),l:isJP?'習得':'MASTERED'}]);
  let head=ipHeader({sum:summary,crumbL:lock?'ANKI ATTACK / GROUP / VOCAB LIST':'ANKI ATTACK / VOCAB DATABASE',crumbR:'INDEX',title:lock?ipEsc(lock):mmT('vocab'),em:lock?L('VOCAB','単語帳'):undefined,glyph:isJP?'語':'V',backId:'btn-back-kotoba',
    right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`});
  let body='', pills='';

  if(!names.length){
    body=`<div class="mm-list">${ipTile({label:L('EMPTY','空'),locked:true,wide:true,wm:'user',sub:L('CREATE AN PROFILE FIRST','先にプロフィールを作成')})}</div>`;
  } else {
    let prof=window._klProf, ws=profiles[prof].words||[];
    let cnt=[0,0,0,0,0,0]; ws.forEach(w=>cnt[_klTierOf(w)]++);
    let tot=ws.length, pct=tot?Math.round(cnt[5]/tot*100):0;
    let tl=isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
    let rg=[isJP?'未出題':'NEVER SEEN','0–14','15–24','25–36','37–50'];
    let tierBtns=[1,2,3,4,5].map(k=>`<button class="kl-t k${k}${window._klTier===k?' on':''}" data-kl-tier="${k}" title="${tl[k-1]} · ${rg[k-1]}" aria-pressed="${window._klTier===k}"><b><i></i>${fmtNum(cnt[k])}</b><span>${tl[k-1]}</span></button>`).join('');
    if(names.length>1&&!lock){
      pills=`<div class="mm-pills">${names.map((n,i)=>`<button class="mm-pill kl-pill${n===prof?' on':''}" data-kl-prof="${i}">${ipEsc(n)}<b>${fmtNum((profiles[n].words||[]).length)}</b></button>`).join('')}</div>`;
    }
    let opCard=tot?`<div class="mm-cell"><div class="kl-op" data-t="${window._klTier||''}">
        <div class="kl-op-top"><span class="kl-name">${ipEsc(prof)}</span><span class="kl-pc"><span data-n="${pct}" data-suf="%">${pct}%</span><small>${L('MASTERED','習得')}</small></span></div>
        <div class="st-stack lt">${[1,2,3,4,5].map(k=>`<i class="c${k}" style="width:${cnt[k]/tot*100}%"></i>`).join('')}<b></b></div>
        <div class="kl-tiers">${tierBtns}</div>
      </div></div>`
      :ipTile({label:ipEsc(prof),locked:true,wide:true,wm:'book',sub:L('NO KOTOBA IN THIS PROFILE','単語が未登録')});
    let idx=_klFiltered();
    let cntTxt=idx.length===tot?fmtNum(tot):fmtNum(idx.length)+' / '+fmtNum(tot);
    let bar=tot?`<div class="kl-bar">
        <div class="kl-qw"><input id="kl-q" class="kl-q" type="text" value="${ipEsc(window._klQ)}" placeholder="${L('SEARCH…','検索…')}" aria-label="${L('Search kanji, reading or meaning','漢字・読み・意味で検索')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
          <button id="kl-x" class="kl-x" aria-label="${L('Clear filter','解除')}"${(window._klTier||window._klQ)?'':' hidden'}>${ipIcon('x')}</button></div>
        <div class="mm-seg"><button data-kl-sort="no" class="${window._klSort==='no'?'on':''}"># ${L('ORDER','順')}</button><button data-kl-sort="weak" class="${window._klSort==='weak'?'on':''}">▲ ${L('WEAKEST','弱い順')}</button></div>
      </div>`:'';
    let mkCounts={all:0,mark:0,medium:0,hard:0,similar:0};
    ws.forEach(w=>{ let m=normalizeMark(w.mark); if(m){ mkCounts.all++; if(mkCounts[m]!=null) mkCounts[m]++; } });
    let mkRow=tot?`<div class="mm-pills kl-mkrow">`
      +`<button class="mm-pill gs-fp${window._klMark==='all'?' on':''}" data-kl-mk="all" aria-pressed="${window._klMark==='all'}">★ ${L('ALL MARKS','全マーク')}<b>${fmtNum(mkCounts.all)}</b></button>`
      +MARK_ORDER.map(k=>{
        let m=MARK_TYPES[k], on=window._klMark===k;
        return `<button class="mm-pill gs-fp ${m.cls}${on?' on':''}" data-kl-mk="${k}" aria-pressed="${on}">${m.icon} ${isJP?m.jp:m.en}<b>${fmtNum(mkCounts[k])}</b></button>`;
      }).join('')
      +`</div>`:'';
    let viewRow=tot?`<div class="gs-view kl-view"><div class="mm-seg"><button data-kl-view="tiles" class="${kotobaView==='tiles'?'on':''}">${ipIcon('grid')} ${L('TILES','タイル')}</button><button data-kl-view="list" class="${kotobaView==='list'?'on':''}">${ipIcon('list')} ${L('LIST','リスト')}</button></div></div>`:'';
    let posRow='';
    if(lock&&tot){
      let pc={},simN=0; ws.forEach(w=>{ (w.pos||[]).forEach(c=>{ pc[c]=(pc[c]||0)+1; }); if(w.sim) simN++; });
      let order=Object.keys(WORD_POS_TYPES).concat(Object.keys(pc).filter(c=>!WORD_POS_TYPES[c]));
      let pl=order.filter(c=>pc[c]).map(c=>`<button class="mm-pill gs-fp kl-pos${(window._klPos||[]).includes(c)?' on':''}" data-kl-pos="${ipEsc(c)}" aria-pressed="${(window._klPos||[]).includes(c)}" title="${ipEsc(wordPosLabel(c,isJP))}">${ipEsc(c.toUpperCase())}<b>${fmtNum(pc[c])}</b></button>`).join('');
      if(simN) pl+=`<button class="mm-pill gs-fp kl-pos" data-kl-sim aria-pressed="${!!window._klSim}" title="${L('Only kotoba with a similar-word code','似た語コードのある単語のみ')}">≈<b>${fmtNum(simN)}</b></button>`;
      pl+=`<button class="mm-pill gs-fp kl-poshelp" data-kl-poshelp aria-label="${L('What do KK, KB, KS mean?','品詞の説明')}">?</button>`;
      posRow=pl?`<div class="mm-pills kl-posrow">${pl}</div>`:'';
    }
    body=(lock?'':ipSec('01',L('PROFILE','プロフィール'),`${names.length} ${L('REGISTERED','登録')}`)+pills)
      +`<div class="kl-body">${opCard}${tot?ipSec(lock?'01':'02',L('KOTOBA','単語'),`<span id="kl-cnt">${cntTxt}</span>`):''}${bar}${mkRow}${posRow}${viewRow}<div id="kl-list">${tot?_klListHtml(0):''}</div></div>`;
  }

  app.innerHTML=`<div class="mm-root st-root kl-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head}${body}
    ${ipFooter(lock?('VOCAB LIST // '+lock+' // '+fmtNum(_lw.length)+' KOTOBA'):('VOCABULARY INDEX // '+names.length+' '+(isJP?'REGISTERED':'PROFILES')))}
  </div></div>`;
  ipEnter();

  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    let root=document.querySelector('.kl-root'); root.classList.add('kl-swap');
    [...root.querySelectorAll('.kl-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,8)*45)+'ms'));
    setTimeout(()=>root.classList.remove('kl-swap'),900);
  }
  _stCountUp();

  /* ── event (id lama dipertahankan) ── */
  document.getElementById('btn-back-kotoba').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _klRender(false); });
  if(!names.length) return;

  document.querySelectorAll('[data-kl-prof]').forEach(b=>b.addEventListener('click',()=>{
    let n=names[+b.getAttribute('data-kl-prof')]; if(!n||n===window._klProf) return;
    window._klProf=n; window._klTier=0; window._klQ=''; window._klSort='no'; window._klMark=''; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={};
    _klRender(true);
  }));
  document.querySelectorAll('.kl-t').forEach(b=>b.addEventListener('click',()=>{
    let k=+b.getAttribute('data-kl-tier'); window._klTier=window._klTier===k?0:k; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={};
    _klRefreshList(0);
  }));
  document.querySelectorAll('[data-kl-mk]').forEach(b=>b.addEventListener('click',()=>{
    let k=b.getAttribute('data-kl-mk'); window._klMark=window._klMark===k?'':k; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={};
    _klRefreshList(0);
  }));
  document.querySelectorAll('[data-kl-sort]').forEach(b=>b.addEventListener('click',()=>{
    let s=b.getAttribute('data-kl-sort'); if(s===window._klSort) return;
    window._klSort=s; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; _klRefreshList(0);
  }));
  document.querySelectorAll('[data-kl-pos]').forEach(b=>b.addEventListener('click',()=>{
    let c=b.getAttribute('data-kl-pos'), a=window._klPos||(window._klPos=[]), k=a.indexOf(c);
    if(k>=0) a.splice(k,1); else a.push(c);
    window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; _klRefreshList(0);
  }));
  document.querySelectorAll('[data-kl-sim]').forEach(b=>b.addEventListener('click',()=>{
    window._klSim=!window._klSim; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; _klRefreshList(0);
  }));
  document.querySelectorAll('[data-kl-poshelp]').forEach(b=>b.addEventListener('click',()=>{ if(typeof msPosHelp==='function') msPosHelp(); }));
  document.querySelectorAll('[data-kl-view]').forEach(b=>b.addEventListener('click',()=>{
    let v=b.getAttribute('data-kl-view'); if(v===kotobaView) return;
    kotobaView=v; try{ localStorage.setItem('kotobaView',JSON.stringify(v)); }catch(e){}
    window._klOpen=-1; _klRefreshList(0);
  }));
  let q=document.getElementById('kl-q');
  if(q) q.addEventListener('input',()=>{ window._klQ=q.value; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; _klRefreshList(0); });
  let x=document.getElementById('kl-x');
  if(x) x.addEventListener('click',()=>{ window._klQ=''; window._klTier=0; window._klMark=''; window._klPos=[]; window._klSim=false; window._klN=KL_PAGE; window._klOpen=-1; window._klChunk={}; if(q) q.value=''; _klRefreshList(0); });

  /* satu delegasi untuk seluruh daftar (elemen di dalamnya diganti tiap filter) */
  let list=document.getElementById('kl-list');
  list.addEventListener('click',function(e){
    let mkBtn=e.target.closest('.mk-pill');
    if(mkBtn){
      let it=mkBtn.closest('.kl-it'), i=+it.getAttribute('data-i'), w=((profiles[window._klProf]||{}).words||[])[i];
      if(!w) return;
      let type=mkBtn.getAttribute('data-mk-type');
      let next=toggleWordMark(w.kanji,type);
      let info=getMarkInfo(next);
      _klToast(info?`✓ ${info.icon} ${isJP?info.jp:info.en}`:(isJP?'☆ マーク解除':'☆ UNMARKED'));
      window._klFlash=i; _klRender(false);
      return;
    }
    let ckh=e.target.closest('.kl-ck-h');
    if(ckh){
      let box=ckh.closest('.kl-ck'), ci=+box.getAttribute('data-ck'), on=!box.classList.contains('open');
      (window._klChunk=window._klChunk||{})[ci]=on;
      box.classList.toggle('open',on); ckh.setAttribute('aria-expanded',on);
      let v=ckh.querySelector('.kl-ck-v'); if(v) v.textContent=on?'▾':'▸';
      let body=box.querySelector('.kl-ck-b');
      if(on&&!body.firstChild){ let pw=((profiles[window._klProf]||{}).words)||[]; body.innerHTML=_klChunkRows(ci,_klFiltered(),pw,!isBuiltinProfile(window._klProf),isJP); }
      return;
    }
    let more=e.target.closest('#kl-more');
    if(more){ let from=Math.min(window._klN,_klFiltered().length); window._klN+=KL_PAGE; _klRefreshList(from); return; }
    let xe=e.target.closest('.kl-expl');
    if(xe){
      let i=+xe.closest('.kl-it').getAttribute('data-i'), w=((profiles[window._klProf]||{}).words||[])[i];
      if(!w) return;
      openExplEditor(w,{onSave:function(){ window._klFlash=i; _klRefreshList(9999); _klToast(isJP?'✓ 解説を更新しました':'✓ EXPLANATION UPDATED'); }});
      return;
    }
    let ed=e.target.closest('.kl-edit');
    if(ed){
      let i=+ed.closest('.kl-it').getAttribute('data-i'), prof=window._klProf, w=((profiles[prof]||{}).words||[])[i];
      if(!w) return;
      openKotobaEditModal(w,prof,function(){ window._klFlash=i; _klRefreshList(9999); _klToast(isJP?'✓ 単語を更新しました':'✓ KOTOBA UPDATED'); });
      return;
    }
    let edB=e.target.closest('.kl-edit-builtin');
    if(edB){
      let i=+edB.closest('.kl-it').getAttribute('data-i'), w=((profiles[window._klProf]||{}).words||[])[i];
      if(!w) return;
      openBuiltinMeaningEditor(w,{onSave:function(){ window._klFlash=i; _klRefreshList(9999); _klToast(L3('✓ MEANING UPDATED','✓ 意味を更新しました','✓ ARTI DIPERBARUI')); }});
      return;
    }
    let h=e.target.closest('.kl-h'); if(!h) return;
    if(kotobaView==='tiles'){ _klPopup(+h.closest('.kl-it').getAttribute('data-i')); return; }   // TILES: detail dibuka sebagai popup
    let it=h.closest('.kl-it'), i=+it.getAttribute('data-i'), was=it.classList.contains('open');
    list.querySelectorAll('.kl-it.open').forEach(o=>{ o.classList.remove('open'); o.querySelector('.kl-h').setAttribute('aria-expanded','false'); });
    window._klOpen=was?-1:i;
    if(!was){
      let bw=it.querySelector('.kl-bw');
      if(bw&&!bw.firstElementChild){
        let w=((profiles[window._klProf]||{}).words||[])[i];
        if(w) bw.innerHTML=_klRowDetailHtml(w,i,!isBuiltinProfile(window._klProf),isJP);
      }
      it.classList.add('open'); h.setAttribute('aria-expanded','true');
      setTimeout(()=>{ let r=it.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },220);
    }
  });
  _klSyncControls();
}

/* ── DIALOG EDIT KATA (kanji / hira / arti + penjelasan / grub / jenis / kode mirip) ──
   Overlay membawa .mm-root sendiri (dipasang di body, di luar halaman) supaya tema terang & reset tombol ikut. */
function openKotobaEditModal(word, profName, onSave){
  if(isBuiltinProfile(profName)) return;   // kosakata bawaan read-only
  let existing=document.getElementById('kotoba-edit-overlay');
  if(existing) existing.remove();
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;

  let overlay=document.createElement('div');
  overlay.id='kotoba-edit-overlay';
  overlay.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${L('EDIT KOTOBA','単語を編集')}</span><span class="kl-box-s">${ipEsc(profName)}</span></div>
    <div class="kl-lab">${L('KANJI / WORD','漢字 / 語')}</div>
    <input id="kedit-kanji" type="text" value="${ipEsc(word.kanji||'')}" placeholder="${L('Kanji / Word','漢字・単語')}">
    <div class="kl-lab">${L('HIRAGANA / FURIGANA','ひらがな')}</div>
    <input id="kedit-hira" type="text" value="${ipEsc(word.hira||'')}" placeholder="${L('Hiragana','ひらがな')}">
    <div class="kl-lab">${L('MEANING / ARTI','意味')}</div>
    <input id="kedit-arti" type="text" value="${ipEsc(word.arti||'')}" placeholder="${L('Meaning / Arti','意味')}">
    ${_wordMetaFormHtml('kedit',word)}
    <div class="kl-err" id="kedit-err" role="alert"></div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="kedit-save-btn">${ipIcon('check')} ${L('SAVE','保存')}</button>
      <button class="mm-btn ghost" id="kedit-cancel-btn">${L('CLOSE','閉じる')}</button>
    </div>
  </div>`;
  // _ktModalAttach: pasang ke body + entri history agar tombol back HP menutup dialog, bukan keluar layar
  let close=_ktModalAttach(overlay,'kedit');
  setTimeout(()=>{ let f=document.getElementById('kedit-kanji'); if(f) f.focus(); },60);

  function fail(msg){
    let er=document.getElementById('kedit-err'); er.textContent=msg;
    er.classList.remove('on'); void er.offsetWidth; er.classList.add('on');
    if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong();
  }
  function save(){
    let newKanji=(document.getElementById('kedit-kanji').value||'').trim();
    let newHira=(document.getElementById('kedit-hira').value||'').trim();
    let newArti=(document.getElementById('kedit-arti').value||'').trim();
    if(!newKanji){ fail(L('Word cannot be empty.','語は空にできません。')); return; }
    let p=profiles[profName];
    if(p&&newKanji!==word.kanji&&(p.words||[]).find(x=>x.kanji===newKanji)){ fail(L('This word already exists in the profile.','同じ語がすでに存在します。')); return; }
    word.kanji=newKanji; word.hira=newHira; word.arti=newArti;
    let _meta=_readWordMetaForm('kedit'); if(_meta) setWordMeta(word,_meta);
    if(profName===currentProfile) words=[...(p.words||[])];
    saveAll();
    close();
    if(onSave) onSave(newKanji,newHira,newArti);
  }
  document.getElementById('kedit-save-btn').addEventListener('click',save);
  document.getElementById('kedit-cancel-btn').addEventListener('click',close);
  overlay.querySelectorAll('input').forEach(inp=>{
    inp.addEventListener('keydown',e=>{
      if(e.key==='Escape') close();
      if(e.key==='Enter'||((e.ctrlKey||e.metaKey)&&e.key==='Enter')) save();
    });
  });
  overlay.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}
