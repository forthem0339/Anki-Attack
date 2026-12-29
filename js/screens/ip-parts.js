/* ══════════════════════════════════════════════════════════
   IP-PARTS — potongan tampilan bersama untuk SEMUA halaman (gaya "industrial instrument panel")
   Memakai gaya .mm- yang sama dengan menu utama (css/style.css + css/theme-industrial.css).
   Halaman memakai:  <div class="mm-root"><div class="mm-wrap"> ...ipHeader()... isi ... ipFooter() </div></div>
   ══════════════════════════════════════════════════════════ */

function ipEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* Ikon tambahan (selain mmIcon) */
function ipIcon(name){
  const P={
    plus:'<path d="M32 10v44M10 32h44"/>',
    user:'<circle cx="32" cy="20" r="11"/><path d="M10 56c2-14 12-20 22-20s20 6 22 20"/>',
    trash:'<path d="M10 16h44M24 16V8h16v8M16 16l3 40h26l3-40M27 26v22M37 26v22"/>',
    file:'<path d="M14 6h24l14 14v38H14z"/><path d="M38 6v14h14M22 34h20M22 44h20"/>',
    text:'<path d="M8 12h48M8 26h48M8 40h34M8 54h24"/>',
    free:'<path d="M32 4l24 14v28L32 60 8 46V18z"/><path d="M32 22v20M22 32h20"/>',
    tag:'<path d="M6 8h24l28 28-22 22L8 30z"/><circle cx="20" cy="22" r="3.5"/>',
    back:'<path d="M40 10L18 32l22 22"/>',
    star:'<path d="M32 6l8 18 20 2-15 13 5 19-18-10-18 10 5-19L4 26l20-2z"/>',
    list:'<path d="M20 14h40M20 32h40M20 50h40"/><circle cx="8" cy="14" r="3"/><circle cx="8" cy="32" r="3"/><circle cx="8" cy="50" r="3"/>',
    grid:'<rect x="6" y="6" width="22" height="22"/><rect x="36" y="6" width="22" height="22"/><rect x="6" y="36" width="22" height="22"/><rect x="36" y="36" width="22" height="22"/>',
    sliders:'<path d="M6 16h26M46 16h12M6 32h10M30 32h28M6 48h34M54 48h4"/><circle cx="39" cy="16" r="6"/><circle cx="23" cy="32" r="6"/><circle cx="47" cy="48" r="6"/>',
    play:'<path d="M16 8l36 24-36 24z"/>',
    check:'<path d="M8 34l16 16L56 14"/>',
    edit:'<path d="M10 54l4-14L42 12l10 10L24 50z"/><path d="M36 18l10 10"/>',
    search:'<circle cx="28" cy="28" r="18"/><path d="M41 41l16 16"/>',
    x:'<path d="M14 14l36 36M50 14L14 50"/>',
    coin:'<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="14"/><path d="M32 25v14"/>',
    spark:'<path d="M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z"/>',
    gem:'<path d="M16 8h32l12 16-28 34L4 24z"/><path d="M4 24h56M24 8l-8 16 16 34M40 8l8 16-16 34"/>',
    up:'<path d="M32 56V12M14 30l18-18 18 18"/><path d="M14 58h36"/>',
    crown:'<path d="M6 50L10 18l16 16 6-22 6 22 16-16 4 32z"/><path d="M6 57h52"/>',
    cards:'<rect x="10" y="14" width="28" height="40" rx="2"/><path d="M22 14V8h28v40h-6"/><path d="M24 28l4 6-4 6-4-6z"/>',
    sound:'<path d="M12 24h10l14-12v40L22 40H12z"/><path d="M44 22a14 14 0 0 1 0 20"/><path d="M51 15a24 24 0 0 1 0 34"/>',
    rollback:'<path d="M12 26a22 22 0 1 1-2 12"/><path d="M12 12v14h14"/><path d="M32 20v14l10 6"/>'
  };
  if(P[name]) return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
  return mmIcon(name);
}

/* Kepala halaman (satu model untuk SEMUA layar):
     crumb mono  ─  [ LV │ rank · XP / bar ]   [ JUDUL BESAR ]
                    [ statistik satu baris  ]   (huruf raksasa = watermark tipis)
     lalu toolbar (tombol kembali + slot kanan).
   o: {crumbL, crumbR, title, em, glyph, backId, right, noBack}   (o.sum diabaikan: baris statistik sudah dihapus)
   Nama rank ada di bawah level, tinggi baris tetap (1 baris dicadangkan); nama panjang melebar ke BAWAH saja. */
function ipHeader(o){
  let lvl=(typeof globalStats!=='undefined'&&globalStats.level)||0;
  let rank=getRankTitle(lvl), cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
    /* judul panjang (kata > 8 huruf latin / > 6 kana-kanji, atau > 2 kata panjang) → ukuran huruf lebih kecil */
  let plain=String(o.title||'').replace(/<[^>]*>/g,'').replace(/&[a-z#0-9]+;/gi,'x').trim();
  let longest=plain.split(/\s+/).reduce((m,w)=>Math.max(m,w.length),0);
  let long=(longest>8||plain.length>18)?' long':'';
  return `<div class="mm-fixhead"><div class="mm-crumb"><span>${o.crumbL||'ANKI ATTACK'}</span><span>${o.crumbR||('AA–'+String(lvl).padStart(2,'0'))}</span></div>
    <div class="mm-top${long}">
      <div class="mm-sum">
        <div class="mm-sum-lv"><b>${lvl}</b><span>LV</span></div>
        <div class="mm-sum-bar">
          <div class="mm-sum-top"><span>XP ${fmtNum(cur)} / ${fmtNum(need)} · ${pct}%</span></div>
          <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span>
        </div>
      </div>
      <div class="mm-rank-row"><span class="mm-sum-rank" style="--rk:${rank.color};"><span>${rank.title}</span>${(typeof getRankBadgeSvg==='function'?getRankBadgeSvg(rank.title,13):'')}</span></div>
      <div class="mm-top-r">
        <div class="mm-head"><div class="mm-title"><span class="ip-t1">${o.title}</span>${o.em?`<em>${o.em}</em>`:''}</div><div class="mm-k" aria-hidden="true">${o.glyph||''}</div></div>
      </div>
    </div>
    <div class="mm-toolbar">
      ${o.noBack?'':`<div class="mm-seg mm-back-seg"><button id="${o.backId||'ip-back'}" aria-label="${ipEsc(t('back'))}">◄ ${ipEsc(t('back'))}</button></div>`}
      ${o.right||''}
    </div></div>`;
}

/* Footer protokol + ticker, sama seperti menu */
function ipFooter(tickerText){
  return `<div class="mm-foot"><span>ANKI ATTACK</span><span>VERSION 3.8</span><span>+</span></div>
    <div class="mm-ticker">// ${tickerText||'TRAINING PROTOCOL ACTIVE'} //</div>`;
}

/* Label seksi bernomor: "01 / JUDUL" + slot kanan */
function ipSec(idx,label,right){
  return `<div class="mm-sec"><span>${idx?idx+' / ':''}${label}</span>${right?`<span>${right}</span>`:''}</div>`;
}

/* Hero level global: bar XP miring + ring level (sama dengan menu) */
function ipHero(){
  let lvl=globalStats.level||0, rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  return `<div class="mm-hero"><div class="mm-hero-l">${mmXpBarHtml(pct,cur,need)}</div>
    <div class="mm-hero-r">${mmRingHtml(lvl,pct)}<div class="mm-rank" style="--rk:${rank.color};"><span>${rank.title}</span>${(typeof getRankBadgeSvg==='function'?getRankBadgeSvg(rank.title,20):'')}</div></div></div>`;
}

/* Kartu statistik tenggelam. items: [{l, v, color}] */
function ipStats(items){
  return `<div class="mm-stats">${items.map(s=>`<div class="mm-stat"><span>${s.l}</span><b${s.color?` style="color:${s.color}"`:''}>${s.v}</b></div>`).join('')}</div>`;
}

/* Tile besar/lebar. o: {id, idx, label, sub, wm, dark, locked, free, tag, lv, track, bar, extra, cls} */
function ipTile(o){
  let c='mm-tile'+(o.dark?' dark':'')+(o.locked?' locked':'')+(o.free?' free':'')+(o.wide?' wide':'');
  return `<div class="mm-cell ${o.cls||''}"><button class="${c}"${o.id?` id="${o.id}"`:''}${o.attr?' '+o.attr:''} aria-label="${ipEsc(o.aria||o.label)}">`
    +(o.idx?`<span class="mm-idx">${o.idx} /</span>`:'')
    +`<span class="mm-tbar"></span>`
    +(o.lv!=null?`<span class="mm-tlv">${o.lv}</span>`:'')
    +`<span class="mm-label">${o.label}</span>`
    +(o.sub?`<span class="mm-sub">${o.sub}</span>`:'')
    +(o.chips?`<span class="mm-chips">${o.chips}</span>`:'')
    +(o.track!=null?`<span class="mm-mini"><i style="width:${Math.max(0,Math.min(100,o.track))}%"></i><b></b></span>`:'')
    +(o.extra||'')
    +(o.wm?`<span class="mm-wm">${ipIcon(o.wm)}</span>`:'')
    +`</button></div>`;
}


/* Ringkasan ringkas (pengganti hero besar): level + bar XP tipis + statistik satu baris.
   items: [{v, l}] */
function ipSummary(items){
  let lvl=globalStats.level||0, rank=getRankTitle(lvl);
  let cur=xpInCurrentLevel(globalStats.xp), need=xpForLevel(lvl+1);
  let pct=Math.min(100,Math.floor((cur/need)*100));
  return `<div class="mm-sum">
      <div class="mm-sum-lv"><b>${lvl}</b><span>LV</span></div>
      <div class="mm-sum-bar">
        <div class="mm-sum-top"><span class="mm-sum-rank" style="--rk:${rank.color};"><span>${rank.title}</span>${(typeof getRankBadgeSvg==='function'?getRankBadgeSvg(rank.title,13):'')}</span><span>XP ${fmtNum(cur)} / ${fmtNum(need)} · ${pct}%</span></div>
        <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span>
      </div>
    </div>
    <div class="mm-sum-line">${items.map(x=>`<span><b>${x.v}</b>${x.l}</span>`).join('')}</div>`;
}

/* ── DIALOG KONFIRMASI bertema terang (pengganti confirm()) ─────────────────
   Overlay membawa .mm-root sendiri (di body, di luar halaman); tombol back HP / Esc / ketuk luar = BATAL.
   o: {title, sub, body (html, opsional), warn (html, opsional), ok, cancel, danger (OK merah), onOk}
   Fokus awal di tombol BATAL (aksi berbahaya tidak jalan karena Enter tak sengaja). */
function ipConfirm(o){
  let isJP=appLang==='jp';
  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${ipEsc(o.title)}">
    <div class="kl-box-h"><span class="kl-box-t">${ipEsc(o.title)}</span>${o.sub?`<span class="kl-box-s">${ipEsc(o.sub)}</span>`:''}</div>
    ${o.body?`<div class="bk-rows">${o.body}</div>`:''}
    ${o.warn?`<div class="bk-warn"><b>${o.warn}</b></div>`:''}
    <div class="kl-acts">
      <button class="mm-btn ${o.danger?'dng':'dark'}" id="ipc-ok">${ipIcon(o.danger?'trash':'check')} ${ipEsc(o.ok||'OK')}</button>
      <button class="mm-btn ghost" id="ipc-no">${ipEsc(o.cancel||(isJP?'キャンセル':'CANCEL'))}</button>
    </div>
  </div>`;
  let close0=_ktModalAttach(ov,'ipconfirm');
  let close=()=>{ close0(); if(document.getElementById('vm-overlay')) window._kotobaModalOpen=true; };   // dialog migrasi di bawahnya tetap 'modal terbuka'
  let no=ov.querySelector('#ipc-no');
  setTimeout(()=>{ if(no) no.focus(); },60);
  no.addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  ov.querySelector('#ipc-ok').addEventListener('click',()=>{ close(); if(o.onOk) o.onOk(); });
}

/* ── DIALOG INPUT TEKS bertema terang (pengganti prompt()) ───────────────────
   ipPrompt({title,sub,label,value,placeholder,ok,cancel,onOk(valueTrim)}): fokus awal di input, Enter = OK, Esc / back HP / ketuk luar = batal.
   Kosong → pesan galat bergetar di dalam dialog (bukan alert). */
function ipPrompt(o){
  let isJP=appLang==='jp';
  let ov=document.createElement('div'); ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true" aria-label="${ipEsc(o.title)}">
    <div class="kl-box-h"><span class="kl-box-t">${ipEsc(o.title)}</span>${o.sub?`<span class="kl-box-s">${ipEsc(o.sub)}</span>`:''}</div>
    ${o.label?`<div class="kl-lab">${ipEsc(o.label)}</div>`:''}
    <input id="ipp-in" type="text" value="${ipEsc(o.value||'')}" placeholder="${ipEsc(o.placeholder||'')}" autocomplete="off">
    <div class="kl-err" id="ipp-err" role="alert"></div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="ipp-ok">${ipIcon('check')} ${ipEsc(o.ok||'OK')}</button>
      <button class="mm-btn ghost" id="ipp-no">${ipEsc(o.cancel||(isJP?'キャンセル':'CANCEL'))}</button>
    </div>
  </div>`;
  let close=_ktModalAttach(ov,'ipprompt'), inp=ov.querySelector('#ipp-in');
  setTimeout(()=>{ inp.focus(); inp.select(); },60);
  function go(){
    let v=inp.value.trim();
    if(!v){ let er=ov.querySelector('#ipp-err'); er.textContent=isJP?'入力してください。':'Cannot be empty.'; er.classList.remove('on'); void er.offsetWidth; er.classList.add('on');
      if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong(); return; }
    close(); if(o.onOk) o.onOk(v);
  }
  ov.querySelector('#ipp-ok').addEventListener('click',go);
  ov.querySelector('#ipp-no').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); if(e.key==='Enter'){ e.preventDefault(); go(); } });
}

/* ── TRANSISI MORPH ──────────────────────────────────────────
   Teks tile di menu (mis. "NORMAL") terbang ke atas & membesar menjadi judul halaman tujuan
   (elemen .ip-t1 dari ipHeader). Semuanya JALAN SERENTAK — tidak ada jeda tunggu:
     • klik → halaman tujuan langsung dirender, teks langsung bergerak (tanpa menunggu menu lama memudar)
     • menu lama dipertahankan sebagai "hantu" (salinan) yang memudar sambil teks terbang → tidak ada layar kosong / kedip
     • isi halaman baru menyapu masuk (ipEnter) bersamaan dengan teks yang terbang
   Teks digerakkan dengan transform (jalan di compositor, tetap mulus walau render halaman berat) dan
   di akhir ditukar ke .ip-t1 asli lewat crossfade, bukan potong mendadak.
   Pakai:  ipMorphNavigate(tombolTile, renderProfile)                                           */
/* ── JEJAK MORPH (untuk animasi balik) ─────────────────────
   Tiap ipMorphNavigate mencatat: halaman tujuan (kedalaman + nama di nav stack), selector label sumber, teks, scrollY.
   Tombol kembali (lewat _kotobaGoBack / hardware back, lihat navigation.js) memakai catatan ini untuk menerbangkan
   judul kembali ke label semula = kebalikan animasi masuk. */
window._ipTrail=window._ipTrail||[];
function _ipSel(el){
  const root=document.getElementById('app')||document.body, parts=[]; let n=el;
  while(n&&n!==root&&n.nodeType===1){
    if(n.id){ parts.unshift('#'+(window.CSS&&CSS.escape?CSS.escape(n.id):n.id)); n=null; break; }
    const pr=n.parentElement; if(!pr) break;
    parts.unshift(n.tagName.toLowerCase()+':nth-child('+([...pr.children].indexOf(n)+1)+')'); n=pr;
  }
  if(n===root) parts.unshift('#app');
  return parts.join('>');
}
function _ipNorm(x){ return String(x||'').replace(/\s+/g,' ').trim().toUpperCase(); }
function _ipFindLab(ent){
  let el=null; try{ el=ent.sel?document.querySelector(ent.sel):null; }catch(e){}
  if(el&&_ipNorm(el.textContent)===_ipNorm(ent.text)) return el;
  // struktur halaman berubah → cari elemen daun bertulisan sama
  const all=document.querySelectorAll('#app .mm-root button *, #app .mm-root .mm-label, #app .mm-root .mm-tt b');
  for(const c of all){ if(!c.children.length&&_ipNorm(c.textContent)===_ipNorm(ent.text)&&c.getClientRects().length) return c; }
  return null;
}

const IP_MORPH_MS=460;   // durasi dasar; durasi nyata = ipMorphDur(jarak) supaya kecepatan terasa sama di semua tile
function ipMorphDur(dist){ return Math.round(Math.min(640,IP_MORPH_MS-40+Math.min(Math.abs(dist),1000)*.2)); }
function _ipGhost(out){
  const root=document.querySelector('#app .mm-root')||document.querySelector('.mm-root'); if(!root) return null;
  const r=root.getBoundingClientRect();
  const g=root.cloneNode(true);
  if(out){ g.classList.remove('ip-enter','ip-back'); g.classList.add('ip-ghost-out'); } else g.classList.add('ip-ghost');
  g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  Object.assign(g.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0',boxSizing:'border-box',
    minHeight:'0',overflow:'hidden',zIndex:'10030',pointerEvents:'none',background:'transparent',opacity:'1'});
  g.setAttribute('aria-hidden','true');
  document.body.appendChild(g);
  return g;
}
function ipMorphNavigate(srcBtn, fn, labEl){
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const lab=labEl||(srcBtn&&srcBtn.querySelector('.mm-label'));
  if(reduce||!lab||!lab.animate||window._ipMorphBusy){ if(!window._ipMorphBusy) fn(); return; }
  window._ipMorphBusy=true;
  if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
  if(typeof _setNavCooldown==='function') _setNavCooldown();

  /* 1) ukur sumber, sembunyikan label asli, simpan menu lama sebagai hantu */
  const sr=lab.getBoundingClientRect(), scs=getComputedStyle(lab);
  const DUR=window._ipMorphDur=ipMorphDur(sr.top-40);   // judul selalu di dekat atas layar
  const text=lab.textContent.trim();
  const sFs=parseFloat(scs.fontSize)||20, sLs=parseFloat(scs.letterSpacing)||0, sCy=sr.top+sr.height/2;
  const sFont={fam:scs.fontFamily,wt:scs.fontWeight,tt:scs.textTransform,col:scs.color};
  lab.style.visibility='hidden';
  const ghost=_ipGhost();
  const mk=(fs,ls,fam,wt,tt,col)=>{
    const d=document.createElement('div'); d.className='ip-morph'; d.textContent=text;
    Object.assign(d.style,{position:'fixed',left:'0',top:'0',margin:'0',zIndex:'10050',pointerEvents:'none',whiteSpace:'nowrap',transformOrigin:'0 0',willChange:'transform',
      fontFamily:fam,fontWeight:wt,fontSize:fs+'px',letterSpacing:ls+'px',lineHeight:'1',textTransform:tt,color:col});
    document.body.appendChild(d); return d;
  };
  const layers=[];
  let busyOff=false;
  const free=()=>{ if(!busyOff){ busyOff=true; window._ipMorphBusy=false; } };
  const killAll=()=>{ layers.forEach(l=>l.remove()); if(ghost) ghost.remove(); free(); };

  /* 2) render halaman tujuan SEKARANG (tanpa setTimeout) */
  window._ipEnterNext=true;
  const trailSel=_ipSel(lab), trailY=window.scrollY||0;
  try{ fn(); }catch(e){ lab.style.visibility=''; killAll(); throw e; }
  try{
    const info=window._kotobaNavInfo&&window._kotobaNavInfo();
    if(info){ window._ipTrail=window._ipTrail.filter(e=>e.depth<info.depth); window._ipTrail.push({depth:info.depth,name:info.name,sel:trailSel,text,scrollY:trailY}); }
  }catch(e){}
  window.scrollTo(0,0);
  if(ghost){
    const ga=ghost.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-out',fill:'forwards'});
    ga.onfinish=()=>ghost.remove(); setTimeout(()=>{ if(ghost.parentNode) ghost.remove(); },700);
  }
  const t1=document.querySelector('.ip-t1');
  if(!t1){ free(); return; }

  /* 3) ukur target & jalankan teks terbang (transform + sedikit letter-spacing/warna) */
  t1.style.visibility='hidden';
  const tr=t1.getBoundingClientRect(), tcs=getComputedStyle(t1);
  const tFs=parseFloat(tcs.fontSize)||44, tLs=parseFloat(tcs.letterSpacing)||0, tCy=tr.top+tr.height/2;
  const s=sFs/tFs;
  const opt={duration:DUR,easing:'cubic-bezier(.4,0,.15,1)',fill:'forwards'};
  /* SATU lapisan saja (font judul) — dua lapisan yang saling memudar terlihat sebagai dua teks bertumpuk.
     Bila lebar teks sumber ≠ lebar teks di font judul, skala X dikoreksi di awal lalu kembali ke 1. */
  const B=mk(tFs,sLs/s,tcs.fontFamily,tcs.fontWeight,tcs.textTransform,sFont.col);
  let sx=1;
  try{
    const rg=document.createRange(); rg.selectNodeContents(lab); const sw0=rg.getBoundingClientRect().width;
    const bw=B.getBoundingClientRect().width*s;
    if(sw0>0&&bw>0) sx=Math.max(.7,Math.min(1.4,sw0/bw));
  }catch(e){}
  if(Math.abs(sx-1)<.03) sx=1;
  layers.push(B);
  const mainAnim=B.animate([
    {transform:`translate(${sr.left}px,${sCy-sFs/2}px) scale(${s*sx},${s})`,letterSpacing:(sLs/s)+'px',color:sFont.col},
    {transform:`translate(${tr.left}px,${tCy-tFs/2}px) scale(1,1)`,letterSpacing:tLs+'px',color:tcs.color}
  ],opt);

  /* 4) selesai — TANPA dua teks bertumpuk:
     teks sama  → tukar langsung di frame yang sama (judul asli tampil, clone dihapus);
     teks beda  → clone memudar keluar dulu, baru judul asli memudar masuk (berurutan, tidak bersamaan). */
  const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toUpperCase();
  let ended=false;
  const fin=()=>{
    if(ended) return; ended=true; free();
    const same=norm(t1.firstChild&&t1.firstChild.nodeType===3?t1.firstChild.nodeValue:t1.textContent)===norm(text);
    if(same){ t1.style.visibility=''; layers.forEach(l=>l.remove()); return; }
    const f=B.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'});
    f.onfinish=()=>{
      layers.forEach(l=>l.remove()); t1.style.visibility='';
      if(t1.animate) t1.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out'});
    };
    setTimeout(()=>{ layers.forEach(l=>l.remove()); t1.style.visibility=''; },500);
  };
  mainAnim.onfinish=fin;
  setTimeout(fin,DUR+350);
}

/* ── ANIMASI BALIK (kebalikan morph masuk) ──────────────────
   Dipanggil dari tombol kembali / hardware back. Bila halaman saat ini dibuka lewat ipMorphNavigate:
     • halaman sekarang jadi "hantu" yang keluar: blok menyapu KELUAR (kanan→kiri, urutan terbalik), ikon geser ke kiri
     • judul terbang kembali ke posisi label semula (transform, durasi mengikuti jarak, easing sama)
     • halaman sebelumnya dirender seketika & memudar masuk; garis cyan menyusut kanan→kiri
   Semuanya serentak. Mengembalikan true bila animasi dijalankan (goFn sudah dipanggil), false bila tidak. */
const IP_BACK_OUT=330;   // lama halaman lama keluar; judul baru terbang SETELAH ini (berurutan, tidak bertumpuk)
function ipBackNavigate(goFn){
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce||window._ipMorphBusy) return false;
  const root=document.querySelector('#app .mm-root'), t1=document.querySelector('#app .ip-t1');
  const info=window._kotobaNavInfo&&window._kotobaNavInfo();
  if(!root||!t1||!t1.animate||!info) return false;
  const ent=[...window._ipTrail].reverse().find(e=>e.depth===info.depth&&e.name===info.name);
  if(!ent) return false;

  window._ipMorphBusy=true;
  if(typeof _setNavCooldown==='function') _setNavCooldown();
  const tr=t1.getBoundingClientRect(), tcs=getComputedStyle(t1), text=t1.textContent.trim();
  const tFs=parseFloat(tcs.fontSize)||44, tLs=parseFloat(tcs.letterSpacing)||0, tCy=tr.top+tr.height/2;
  t1.style.visibility='hidden';
  const ghost=_ipGhost(true);
  t1.style.visibility='';
  if(ghost){
    const els=[...ghost.querySelectorAll('.mm-k,.mm-toolbar,.mm-sum,.mm-sum-line,.mm-sec,.mm-cell,.mm-panel,.mm-btn,.mm-pills,.mm-exitrow,.mm-foot,.mm-title em,.mm-hdr')];
    const last=Math.min(els.length-1,12);
    els.forEach((el,i)=>el.style.setProperty('--do',((last-Math.min(i,12))*10)+'ms'));
    const ga=ghost.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:IP_BACK_OUT,fill:'forwards'});
    ga.onfinish=()=>ghost.remove(); setTimeout(()=>{ if(ghost.parentNode) ghost.remove(); },IP_BACK_OUT+300);
  }
  const B=document.createElement('div'); B.className='ip-morph'; B.textContent=text;
  Object.assign(B.style,{position:'fixed',left:'0',top:'0',margin:'0',zIndex:'10050',pointerEvents:'none',whiteSpace:'nowrap',transformOrigin:'0 0',willChange:'transform',
    fontFamily:tcs.fontFamily,fontWeight:tcs.fontWeight,fontSize:tFs+'px',letterSpacing:tLs+'px',lineHeight:'1',textTransform:tcs.textTransform,color:tcs.color,
    transform:`translate(${tr.left}px,${tCy-tFs/2}px)`});
  document.body.appendChild(B);
  const free=()=>{ window._ipMorphBusy=false; };
  const sw=document.createElement('div'); sw.className='ip-sweep-b'; document.body.appendChild(sw); setTimeout(()=>sw.remove(),800);

  /* halaman sebelumnya dirender SEKARANG */
  try{ goFn(); }catch(e){ B.remove(); if(ghost) ghost.remove(); sw.remove(); free(); throw e; }
  window._ipTrail=window._ipTrail.filter(e=>e.depth<info.depth);
  window.scrollTo(0,ent.scrollY||0);
  const nroot=document.querySelector('#app .mm-root');
  if(nroot){
    nroot.classList.add('ip-back','ip-done'); setTimeout(()=>nroot.classList.remove('ip-back'),IP_BACK_OUT+700);
    // halaman sebelumnya tetap tak terlihat sampai halaman lama hilang total, baru memudar masuk (tidak tumpang tindih)
    if(nroot.animate) nroot.animate([{opacity:0},{opacity:1}],{duration:260,delay:IP_BACK_OUT,easing:'ease-out',fill:'backwards'});
    else nroot.style.opacity='';
  }
  const lab=_ipFindLab(ent);
  const fadeOut=()=>{ const f=B.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}); f.onfinish=()=>B.remove(); setTimeout(()=>B.remove(),400); free(); };
  if(!lab){ fadeOut(); return true; }

  const rg=document.createRange(); rg.selectNodeContents(lab);
  let lr=rg.getBoundingClientRect(); if(!lr.width) lr=lab.getBoundingClientRect();
  const lcs=getComputedStyle(lab);
  const lFs=parseFloat(lcs.fontSize)||20, lLs=parseFloat(lcs.letterSpacing)||0, lCy=lr.top+lr.height/2;
  const s=lFs/tFs, DUR=ipMorphDur(tr.top-lr.top);
  lab.style.visibility='hidden';
  const bw=B.getBoundingClientRect().width;     // lebar teks judul pada ukuran penuh
  let sx=(lr.width>0&&bw>0)?Math.max(.7,Math.min(1.4,lr.width/(bw*s))):1; if(Math.abs(sx-1)<.03) sx=1;
  const a=B.animate([
    {transform:`translate(${tr.left}px,${tCy-tFs/2}px) scale(1,1)`,letterSpacing:tLs+'px',color:tcs.color},
    {transform:`translate(${lr.left}px,${lCy-tFs*s/2}px) scale(${s*sx},${s})`,letterSpacing:(lLs/s)+'px',color:lcs.color}
  ],{duration:DUR,delay:IP_BACK_OUT,easing:'cubic-bezier(.4,0,.15,1)',fill:'both'});   // judul menunggu halaman lama hilang dulu
  let ended=false;
  const fin=()=>{
    if(ended) return; ended=true; free();
    if(_ipNorm(lab.textContent)===_ipNorm(text)){ lab.style.visibility=''; B.remove(); return; }
    const f=B.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'});
    f.onfinish=()=>{ B.remove(); lab.style.visibility=''; if(lab.animate) lab.animate([{opacity:0},{opacity:1}],{duration:120,easing:'ease-out'}); };
    setTimeout(()=>{ B.remove(); lab.style.visibility=''; },500);
  };
  a.onfinish=fin; setTimeout(fin,IP_BACK_OUT+DUR+350);
  return true;
}

/* Animasi masuk halaman (serentak dengan teks yang terbang): garis cyan menyapu kiri→kanan, tiap blok + ikon
   menyapu masuk berurutan dari kiri ke kanan. Dipanggil di akhir render halaman; hanya jalan sesudah ipMorphNavigate. */
function ipEnter(){
  if(!window._ipEnterNext) return;
  window._ipEnterNext=false;
  const root=document.querySelector('.mm-root'); if(!root) return;
  root.classList.remove('ip-done');
  root.style.setProperty('--mt',(window._ipMorphDur||IP_MORPH_MS)+'ms');   // judul baris 2 menunggu teks morph tiba
  root.classList.add('ip-enter');
  let i=0;
  root.querySelectorAll('.mm-hdr,.mm-k,.mm-toolbar,.mm-sum,.mm-sum-line,.mm-sec,.mm-cell,.mm-panel,.mm-btn,.mm-pills,.mm-exitrow,.mm-foot').forEach(el=>{
    el.style.setProperty('--d',(30+Math.min(i,12)*36)+'ms'); i++;
  });
  const sw=document.createElement('div'); sw.className='ip-sweep'; root.appendChild(sw);
  setTimeout(()=>{
    sw.remove();
    // 'ip-done' mematikan animasi bawaan .mm-cell (mmUp) SEBELUM ip-enter dilepas —
    // kalau tidak, begitu ip-enter hilang nama animasi kembali ke mmUp dan tampilan "pop" lagi.
    root.classList.add('ip-done');
    root.classList.remove('ip-enter');
  },1150+Math.min(i,12)*36);
}

/* ── GANTI BAHASA: teks "diproses" ───────────────────────────────────────
   Setelah halaman dirender ulang dalam bahasa baru, tiap huruf/kanji diacak berkali-kali (berkedip ±50ms,
   warna cyan) lalu mengunci satu per satu dari kiri ke kanan — seperti data yang sedang didekode.
   Angka & simbol tidak diacak (data tetap terbaca). Satu pendengar global untuk semua halaman:
   cukup pakai tombol id="btn-lang-toggle" (handler halaman me-render ulang lebih dulu, lalu ini jalan). */
function ipScramble(o){
  const F=(o&&o.dur)?Math.max(.2,o.dur/1000):1;   // skala waktu (1 = ±1 dtk, seperti ganti bahasa)
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const root=document.querySelector('.mm-root'); if(!root) return;
  const tok=window._ipScrTok=(window._ipScrTok||0)+1;
  const KANA='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン日月火水木金土語学電';
  const LAT='ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@/<>+*=';
  const reCJK=/[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/, reLat=/[A-Za-z]/, reAny=/[A-Za-z\u3040-\u30ff\u3400-\u9fff]/;
  const rnd=s=>s.charAt(Math.floor(Math.random()*s.length));
  const items=[], pend=new Map();
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){
    const p=n.parentElement;
    if(!p||p.closest('script,style,svg,textarea,input,.mm-lang,[data-noscr]')||!reAny.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  let nd; while((nd=tw.nextNode())) items.push(nd);
  if(!items.length) return;
  const t0=performance.now();
  const jobs=items.map((n,i)=>{
    const fin=n.nodeValue, len=fin.length, step=Math.min(30,520/Math.max(1,len))*F;
    const delay=Math.min(i*16,340)*F, p=n.parentElement;
    pend.set(p,(pend.get(p)||0)+1); p.classList.add('ip-scr-t');
    return {n,p,fin,delay,step,done:false};
  });
  let last=0;
  const frame=now=>{
    if(tok!==window._ipScrTok) return;                  // ganti bahasa lagi → animasi lama dibatalkan
    if(now-last>=(F<1?35:50)){
      last=now; let left=0;
      jobs.forEach(j=>{
        if(j.done) return;
        if(!j.n.isConnected){ j.done=true; return; }
        const el=now-t0-j.delay;   // el<0 = belum giliran: tetap teracak penuh (tidak sempat tampil teks final)
        let out='', allDone=true;
        for(let k=0;k<j.fin.length;k++){
          const c=j.fin.charAt(k);
          if(!reCJK.test(c)&&!reLat.test(c)){ out+=c; continue; }
          if(el>=140*F+k*j.step){ out+=c; } else { allDone=false; out+=reCJK.test(c)?rnd(KANA):rnd(LAT); }
        }
        j.n.nodeValue=out;
        if(allDone){
          j.done=true; j.n.nodeValue=j.fin;
          const c=(pend.get(j.p)||1)-1; pend.set(j.p,c); if(c<=0) j.p.classList.remove('ip-scr-t');
        } else left++;
      });
      if(!left) return;
    }
    requestAnimationFrame(frame);
  };
  frame(performance.now());   // frame pertama sinkron: teks final tidak sempat berkedip sebelum diacak
}
if(!window._ipLangFxBound){
  window._ipLangFxBound=true;
  document.addEventListener('click',function(e){
    const b=e.target&&e.target.closest&&e.target.closest('#btn-lang-toggle');
    if(b) ipScramble();
  });
}


/* ══ POPUP CARI KOTOBA (dipakai Profile & Group Select) ══
   o: {title, sub, search:(q)=>[{w, tag, ...data}], onPick:(hit)=>void}
   q sudah huruf kecil & di-trim. Popup menampilkan 40 hasil pertama. Ketuk hasil → popup menutup, lalu onPick(hit). */
function ipWordMatch(w,q){ return typeof wordMatchesQuery==='function'?wordMatchesQuery(w,q):(((w.kanji||'')+' '+(w.hira||'')+' '+(w.arti||'')).toLowerCase().includes(q)); }
function ipSearchModal(o){
  if(document.getElementById('ip-search-overlay')) return;
  const isJP=appLang==='jp', LIM=40;
  let ov=document.createElement('div'); ov.id='ip-search-overlay'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box ms-sbox" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${ipEsc(o.title||'')}</span><span class="kl-box-s">${ipEsc(o.sub||'')}</span></div>
    <div class="kl-bar gs-sbar"><div class="kl-qw gs-sq"><i class="gs-si">${ipIcon('search')}</i><input id="ip-sm-q" class="kl-q" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${isJP?'漢字・ひらがな・意味…':'KANJI · HIRAGANA · MEANING…'}" aria-label="${isJP?'漢字・ひらがな・意味で検索':'Search kanji, hiragana, or meaning'}">
      <button id="ip-sm-x" class="kl-x" aria-label="${isJP?'消去':'Clear'}" hidden>${ipIcon('x')}</button></div></div>
    <div class="gs-res on" id="ip-sm-res"><div class="gs-res-in"><div class="gs-none gs-empty">${isJP?'空':'EMPTY'}</div></div></div>
    <div class="kl-acts"><button class="mm-btn ghost" id="ip-sm-close">${isJP?'閉じる':'CLOSE'}</button></div>
  </div>`;
  let close=_ktModalAttach(ov,'ipsearch');
  let inp=ov.querySelector('#ip-sm-q'), res=ov.querySelector('#ip-sm-res'), x=ov.querySelector('#ip-sm-x'), hits=[];
  let run=()=>{
    let q=inp.value.trim().toLowerCase(); x.hidden=!q;
    if(!q){ hits=[]; res.innerHTML=`<div class="gs-res-in"><div class="gs-none gs-empty">${isJP?'空':'EMPTY'}</div></div>`; return; }
    hits=o.search(q)||[];
    if(!hits.length){ res.innerHTML=`<div class="gs-res-in"><div class="gs-none gs-empty">${isJP?'空':'EMPTY'}</div></div>`; return; }
    res.innerHTML=`<div class="gs-res-in">`+hits.slice(0,LIM).map((h,k)=>
      `<button class="gs-hit" data-k="${k}"><span class="gs-h1"><span class="gs-hk">${ipEsc(h.w.kanji)}</span><span class="gs-hy">${ipEsc(h.w.hira||'')}</span></span>`
      +`<span class="gs-h2"><span class="gs-hm">${ipEsc(h.w.arti||'—')}</span><span class="gs-hg">${ipEsc(h.tag||'')}</span></span></button>`).join('')
      +(hits.length>LIM?`<div class="gs-more-n">${isJP?`他 ${hits.length-LIM} 件…`:`+${hits.length-LIM} MORE…`}</div>`:'')+`</div>`;
  };
  inp.addEventListener('input',run);
  x.addEventListener('click',()=>{ inp.value=''; run(); inp.focus(); });
  res.addEventListener('click',e=>{ let b=e.target.closest('.gs-hit'); if(!b) return; let h=hits[+b.dataset.k]; if(!h) return; close(); if(o.onPick) o.onPick(h); });
  ov.querySelector('#ip-sm-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  setTimeout(()=>{ inp.focus(); },80);
}

/* ══ POPUP PANDUAN FORMAT IMPOR KOTOBA (dipakai Manage New Group, Manage Kotoba & Profile Import) ══ */
function openFormatGuideModal(){
  if(document.getElementById('format-guide-overlay')) return;
  const isJP=appLang==='jp', L=L3;
  const sampleFull=[
    'kanji,furigana,arti,penjelasan,grub_kanji,jenis,kode_mirip',
    '先生,せんせい,"guru, dosen",Dipakai memanggil guru/dokter; bukan untuk profesi sendiri,n5,kb,SP090',
    '教師,きょうし,"guru, pengajar",Menyebut profesi guru di sekolah,n5,kb,SP090',
    '食べる,たべる,makan,Kata kerja golongan 2 (ichidan),n5,kk,',
    '早い,はやい,cepat,Menunjukkan waktu atau kecepatan awal,n5,ks,SP012'
  ].join('\n');
  const sampleShort=[
    '日本語,にほんご,bahasa Jepang',
    '学校,がっこう,sekolah',
    '友達,ともだち,teman'
  ].join('\n');

  const cols=[
    {n:'1',k:'kanji',req:true,t:L('KANJI / WORD','漢字 / 単語','KANJI / KATA'),
      d:L('Main question text shown during gameplay. Required on every row.',
          '出題時に大きく表示される語句。すべての行で必須です。',
          'Teks utama yang muncul sebagai soal di dalam game. Wajib di setiap baris.')},
    {n:'2',k:'furigana',req:true,t:L('FURIGANA / READING','ひらがな / 読み','FURIGANA / BACAAN'),
      d:L('Hiragana reading used for Kanji→Reading quiz and search (romaji search also works).',
          '読みクイズ・検索に使うひらがな。ローマ字検索にも対応します。',
          'Bacaan hiragana untuk kuis Kanji→Bacaan & pencarian (pencarian romaji ikut didukung).')},
    {n:'3',k:'arti',req:true,t:L('MEANING','意味','ARTI'),
      d:L('Translation shown/asked in Meaning quiz. If it contains commas, wrap it in quotes: "teacher, lecturer".',
          '意味クイズで出題・表示。カンマを含む場合は "teacher, lecturer" のように引用符で囲みます。',
          'Arti kata untuk kuis & petunjuk. Jika mengandung koma, bungkus tanda kutip: "guru, dosen".')},
    {n:'4',k:'penjelasan',req:false,t:L('EXPLANATION / NOTE','解説 / メモ','PENJELASAN / CATATAN'),
      d:L('Hidden note box inside gameplay (tap to reveal). Also editable anytime with the EDIT button in-game.',
          'プレイ画面の折りたたみ解説欄に表示（タップで開く）。ゲーム内の EDIT からいつでも編集できます。',
          'Isi kotak catatan di dalam game (ketuk untuk membuka). Bisa diedit kapan saja lewat tombol EDIT.')},
    {n:'5',k:'grub_kanji',req:false,t:L('LEVEL / GROUP TAG','レベル / グループ','LEVEL / GRUB'),
      d:L('Shown as the dark badge chip (e.g. n5, n4, bab1, custom). Great for tagging source chapter or JLPT level.',
          'バッジ表示されるレベル／分類タグ（例：n5, n4, 第1課）。出典やレベル管理に便利です。',
          'Tampil sebagai lencana kotak gelap (cth: n5, n4, bab1). Cocok untuk menandai bab atau level JLPT.')},
    {n:'6',k:'jenis',req:false,t:L('WORD TYPE (POS)','品詞 (POS)','JENIS KATA (POS)'),
      d:L('Colored chip & filter tag. Combine multiple types using + (e.g. kb+kk).',
          '色付きチップ＆絞り込みタグ。+ で複数指定可能（例：kb+kk）。',
          'Chip berwarna & filter di daftar kata. Bisa digabung dengan + (cth: kb+kk).')},
    {n:'7',k:'kode_mirip',req:false,t:L('SIMILAR CODE','似た語コード','KODE MIRIP'),
      d:L('Words sharing the exact same code (e.g. SP090) unlock the purple ≈ button in-game to compare them side by side.',
          '同じコード（例：SP090）を持つ単語同士が紐づき、ゲーム中に紫色の ≈ 比較ボタンが表示されます。',
          'Kata dengan kode sama (cth: SP090) akan terhubung dan memunculkan tombol ungu ≈ di game untuk perbandingan.')}
  ];

  const posList=[
    ['kk',L('Verb','動詞','Kata Kerja'),'#e8a838'],
    ['kb',L('Noun','名詞','Kata Benda'),'#3a9ad0'],
    ['ks',L('Adjective','形容詞','Kata Sifat'),'#3a9a5c'],
    ['kket',L('Adverb','副詞','Kata Keterangan'),'#9c55d0'],
    ['ksb',L('Conjunction','接続詞','Kata Sambung'),'#d06a9c'],
    ['ung',L('Expression','表現','Ungkapan'),'#c98a3a'],
    ['hit',L('Counter','助数詞','Hitungan'),'#4ab8b0']
  ];

  const tips=[
    L('Auto delimiter detection: comma (,), semicolon (;) from Excel ID/EU, or Tab copy-paste from Excel / Google Sheets.',
      '区切り文字は自動判定：カンマ (,)、セミコロン (;)、Excel/スプレッドシートからのタブ区切りに対応。',
      'Pemisah otomatis terdeteksi: koma (,), titik koma (;) dari Excel, atau Tab hasil salin langsung dari Excel / Google Sheets.'),
    L('Header row is optional — if you include it, column order can even be customized automatically.',
      '1行目のヘッダーは任意です。ヘッダーを入れると列順も自動で認識します。',
      'Baris header bersifat opsional — jika ditulis, urutan kolom akan otomatis dikenali oleh sistem.'),
    L('Duplicate kanji + reading inside the same import are merged cleanly (POS tags & notes combined).',
      '同一インポート内の重複（同じ漢字＋読み）は自動マージされ、品詞や解説も統合されます。',
      'Kata dengan kanji + bacaan sama dalam satu impor otomatis digabung (jenis & catatan disatukan).')
  ];

  let ov=document.createElement('div');
  ov.id='format-guide-overlay';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box fg-box" role="dialog" aria-modal="true" aria-label="${L('Format Guide','形式ガイド','Panduan Format')}">
    <div class="kl-box-h">
      <span class="kl-box-t">${L('IMPORT FORMAT','インポート形式','FORMAT IMPOR')}</span>
      <span class="kl-box-s">CSV / TEXT</span>
    </div>
    <div class="fg-scroll">
      <div class="fg-sec">${L('01 / SHORT FORMAT (MINIMUM 3 COLUMNS)','01 / 基本形式（最低3列）','01 / FORMAT SINGKAT (MINIMAL 3 KOLOM)')}</div>
      <pre class="fg-code">${ipEsc(sampleShort)}</pre>

      <div class="fg-sec">${L('02 / FULL FORMAT (ALL 7 COLUMNS)','02 / 完全形式（全7列）','02 / FORMAT LENGKAP (7 KOLOM)')}</div>
      <pre class="fg-code fg-code-full">${ipEsc(sampleFull)}</pre>

      <div class="fg-sec">${L('03 / COLUMN FUNCTIONS','03 / 各列の機能','03 / FUNGSI SETIAP KOLOM')}</div>
      <div class="fg-cols">
        ${cols.map(c=>`<div class="fg-col${c.req?' req':''}">
          <div class="fg-col-h">
            <em>${c.n}</em><b>${ipEsc(c.k)}</b><span>${ipEsc(c.t)}</span>
            <i class="mm-chip ${c.req?'cyan':''}">${c.req?L('REQUIRED','必須','WAJIB'):L('OPTIONAL','任意','OPSIONAL')}</i>
          </div>
          <p>${ipEsc(c.d)}</p>
        </div>`).join('')}
      </div>

      <div class="fg-sec">${L('04 / WORD TYPE CODES (JENIS)','04 / 品詞コード一覧 (jenis)','04 / KODE JENIS KATA (JENIS)')}</div>
      <div class="fg-pos">
        ${posList.map(p=>`<span class="fg-pos-it" style="--pc:${p[2]};"><b>${p[0]}</b><i>${ipEsc(p[1])}</i></span>`).join('')}
      </div>

      <div class="fg-sec">${L('05 / HOW TO USE','05 / 使い方のポイント','05 / CARA PEMAKAIAN')}</div>
      <ul class="fg-tips">${tips.map(x=>`<li>${ipEsc(x)}</li>`).join('')}</ul>
    </div>
    <div class="kl-acts">
      <button type="button" class="mm-btn dark" id="fg-copy">${ipIcon('file')} ${L('COPY 7-COL EXAMPLE','7列サンプルをコピー','SALIN CONTOH 7 KOLOM')}</button>
      <button type="button" class="mm-btn ghost" id="fg-close">${L('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;

  let close=_ktModalAttach(ov,'fmtguide');
  ov.querySelector('#fg-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  ov.querySelector('#fg-copy').addEventListener('click',()=>{
    const ok=()=>typeof _bkToast==='function'&&_bkToast('✓ '+L('EXAMPLE COPIED','サンプルをコピーしました','CONTOH DISALIN'));
    const fallback=()=>{ let ta=document.createElement('textarea'); ta.value=sampleFull; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); ok(); }catch(e){} ta.remove(); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(sampleFull).then(ok,fallback);
    else fallback();
  });
}

// Global delegation so any screen can place a [data-open-format-guide] button
if(!window._fgDelegated){
  window._fgDelegated=true;
  document.addEventListener('click',function(e){
    const b=e.target&&e.target.closest&&e.target.closest('[data-open-format-guide]');
    if(!b) return;
    e.preventDefault(); e.stopPropagation();
    openFormatGuideModal();
  });
}
