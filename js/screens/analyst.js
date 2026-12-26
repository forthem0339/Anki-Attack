/* ══════════════════════════════════════════════════════════
   BENKYOU ANALYST — analisis belajar per operator, per grub (yang paling lemah dulu)
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-analyst.css, lihat KOTOBA-UI-GUIDE.md §14).
   Satu halaman, satu operator dalam satu waktu (pill). Render ulang internal tidak menambah back-stack:
     window._baProf  operator yang dilihat      window._baOpen  indeks grub yang terbuka (-1 = tidak ada)
     window._baN     jumlah grub tampil
   Detail grub (kotoba fokus) baru dihitung saat baris dibuka, supaya operator besar (ratusan grub) tetap ringan.
   computeGrubStats() tetap di menu.js.
   ══════════════════════════════════════════════════════════ */

const BA_PAGE=12;

function _baNames(){ return Object.keys(profiles).filter(n=>profiles[n]&&typeof profiles[n]==='object'); }

/* titik masuk (tile BENKYOU ANALYST di menu / tombol kembali): selalu mulai dari keadaan bersih */
function renderBenkyouAnalyst(){
  let names=_baNames();
  window._baProf=(profiles[currentProfile]&&names.includes(currentProfile))?currentProfile:(names[0]||'');
  window._baOpen=-1; window._baN=BA_PAGE;
  _baRender(false);
}
/* kompatibilitas: dulu halaman kedua; sekarang cukup memilih operator di halaman yang sama */
function renderBenkyouAnalystProfile(profName){
  let names=_baNames();
  window._baProf=names.includes(profName)?profName:(names[0]||'');
  window._baOpen=-1; window._baN=BA_PAGE;
  _baRender(false);
}

/* grub terlemah dulu: akurasi terendah → yang belum pernah dilatih → persen dikuasai */
function _baRanked(prof){
  return computeGrubStats(prof).slice().sort((a,b)=>{
    if(a.practiced&&b.practiced) return a.acc-b.acc;
    if(a.practiced&&!b.practiced) return -1;
    if(!a.practiced&&b.practiced) return 1;
    return a.pct-b.pct;
  });
}
function _baAccCls(g){ return !g.practiced?'a0':g.acc<50?'a1':g.acc<75?'a2':'a3'; }

/* kotoba fokus satu grub: lebih banyak salah daripada benar; leech dulu, lalu rasio salah */
function _baFocusHtml(prof,gi){
  let isJP=appLang==='jp', L=L3;
  let gw=(getProfileGroups(prof)||[])[gi]||[];
  let f=gw.filter(w=>(w.wrong||0)>(w.correct||0))
    .map(w=>({w,ratio:(w.wrong||0)/Math.max(1,(w.correct||0)+(w.wrong||0))}))
    .sort((a,b)=>((b.w.isLeech?1:0)-(a.w.isLeech?1:0))||(b.ratio-a.ratio)||((b.w.wrong||0)-(a.w.wrong||0)))
    .slice(0,12);
  let head=`<div class="ba-dh"><span>${L('FOCUS KOTOBA','集中すべき単語','KOTOBA FOKUS')}</span><b>${f.length}</b></div>`;
  if(!f.length) return head+`<div class="ba-ok">${ipIcon('check')}<span>${L('NO KOTOBA NEED FOCUS IN THIS GRUB','このグループに集中すべき単語はありません','TIDAK ADA KOTOBA YANG PERLU FOKUS DI GRUB INI')}</span></div>`;
  return head+`<div class="ba-fg">`+f.map(({w,ratio})=>{
    let p=Math.round(ratio*100), sev=(w.isLeech||p>=70)?'s1':'s2';
    return `<div class="ba-fc ${sev}">
      <div class="ba-fc-t"><span class="ba-fc-k">${ipEsc(w.kanji)}</span><span class="ba-fc-p">${p}%</span></div>
      ${w.arti?`<div class="ba-fc-m">${ipEsc(String(w.arti).slice(0,32))}</div>`:''}
      <div class="ba-fc-s"><span class="ok">✓${fmtNum(w.correct||0)}</span><span class="no">✗${fmtNum(w.wrong||0)}</span>${w.isLeech?`<span class="mm-chip ba-lc">⛓ LEECH</span>`:''}</div>
      <span class="mm-mini"><i style="width:${p}%"></i><b></b></span>
    </div>`;
  }).join('')+`</div>`;
}

/* satu baris grub: header 2 tingkat + detail yang membuka dengan animasi tinggi */
function _baRow(g,rank,anim,delay,isJP){
  let L=L3, open=window._baOpen===g.idx, cls=_baAccCls(g);
  let acc=g.practiced?g.acc+'%':L('NO DATA','未練習','BELUM LATIHAN');
  return `<div class="ba-it ${cls}${open?' open':''}${anim?' ba-in':''}" data-g="${g.idx}" style="--i:${delay}">
    <button class="ba-h" aria-expanded="${open}">
      <span class="ba-n">${String(rank).padStart(2,'0')}</span>
      <span class="ba-w"><span class="ba-l">${ipEsc(g.label)}</span><span class="ba-m"><span>${L('ACC','正答','AKURASI')} <b>${acc}</b></span>${g.leeches?`<span class="ba-lk">⛓${g.leeches}</span>`:''}</span></span>
      <span class="ba-s"><em class="ba-sn">${fmtNum(g.mastered)}<small>/${fmtNum(g.total)}</small></em><span class="mm-mini"><i style="width:${g.pct}%"></i><b></b></span></span>
    </button>
    <div class="ba-bw"><div class="ba-bi"><div class="ba-dt">${open?_baFocusHtml(window._baProf,g.idx):''}</div></div></div>
  </div>`;
}

function _baListHtml(animFrom){
  let isJP=appLang==='jp', L=L3;
  let ranked=_baRanked(window._baProf);
  if(!ranked.length) return ipTile({label:L('NO GRUBS','なし','TIDAK ADA GRUB'),locked:true,wide:true,wm:'book',sub:L('NO GRUBS IN THIS PROFILE','グループがありません','BELUM ADA GRUB DI PROFIL INI')});
  let n=Math.min(window._baN,ranked.length);
  let rows=ranked.slice(0,n).map((g,k)=>_baRow(g,k+1,k>=animFrom,Math.min(Math.max(0,k-animFrom),10),isJP)).join('');
  let more=ranked.length>n?`<button class="mm-btn ghost dr-open kl-more" id="ba-more">${ipIcon('plus')}<span>${L('SHOW MORE','もっと見る','TAMPILKAN LAGI')}</span><em>+${Math.min(BA_PAGE,ranked.length-n)} · ${fmtNum(ranked.length-n)} ${L('LEFT','残り','TERSISA')}</em></button>`:'';
  return `<div class="ba-cell"><div class="ba-list">${rows}</div></div>${more}`;
}

function _baRender(swap){
  let isJP=appLang==='jp', L=L3;
  let names=_baNames();
  if(!names.includes(window._baProf)) window._baProf=names[0]||'';
  let hadRoot=!!document.querySelector('.ba-root');

  /* ringkasan global */
  let allC=0,allW=0,allLeech=0;
  names.forEach(n=>(profiles[n].words||[]).forEach(w=>{ allC+=(w.correct||0); allW+=(w.wrong||0); if(w.isLeech) allLeech++; }));
  let gAcc=(allC+allW)>0?Math.round(allC/(allC+allW)*100):0;
  let cn=(v,suf)=>`<span data-n="${v}"${suf?` data-suf="${suf}"`:''}>${fmtNum(v)}${suf||''}</span>`;
  let summary=([{v:cn(names.length),l:L('PROFILES','プロフィール','PROFIL')},{v:cn(gAcc,'%'),l:L('ACCURACY','正答率','AKURASI')},{v:cn(allLeech),l:L('LEECHES','リーチ','LEECH')}]);

  let head=ipHeader({sum:summary,crumbL:'ANKI ATTACK / BENKYOU ANALYST',crumbR:'STATS',title:mmT('analyst'),glyph:isJP?'析':'B',backId:'btn-back-analyst',
    right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`});

  let body='';
  if(!names.length){
    body=`<div class="mm-list">${ipTile({label:L('EMPTY','空','KOSONG'),locked:true,wide:true,wm:'user',sub:L('NO PROFILES YET','プロフィール未登録','BELUM ADA PROFIL')})}</div>`;
  } else {
    let prof=window._baProf, pw=profiles[prof].words||[], tot=pw.length;
    let cnt=[0,0,0,0,0,0]; pw.forEach(w=>cnt[_klTierOf(w)]++);
    let c=pw.reduce((s,w)=>s+(w.correct||0),0), wr=pw.reduce((s,w)=>s+(w.wrong||0),0);
    let acc=(c+wr)>0?Math.round(c/(c+wr)*100):0, mast=cnt[5], pct=tot?Math.floor(mast/tot*100):0;
    let leech=pw.filter(w=>w.isLeech).length, lv=calcLevel(profiles[prof].xp||0);
    let tl=isJP?['未学習','要注意','学習中','定着','習得']:['UNLEARN','CRITICAL','LEARNING','SOLID','MASTERED'];
    let pills=names.length>1?`<div class="mm-pills">${names.map((n,i)=>`<button class="mm-pill kl-pill${n===prof?' on':''}" data-ba-prof="${i}">${ipEsc(n)}<b>${fmtNum((profiles[n].words||[]).length)}</b></button>`).join('')}</div>`:'';

    let opCard=tot?`<div class="mm-cell"><div class="ba-op">
        <div class="ba-op-top"><span class="ba-name">${ipEsc(prof)}</span><span class="ba-pc"><span data-n="${pct}" data-suf="%">${pct}%</span><small>${L('MASTERED','習得')}</small></span></div>
        <div class="st-stack lt">${[1,2,3,4,5].map(k=>`<i class="c${k}" style="width:${cnt[k]/tot*100}%"></i>`).join('')}<b></b></div>
        <div class="ba-tiers">${[1,2,3,4,5].map(k=>`<div class="kl-t k${k}"><b><i></i>${fmtNum(cnt[k])}</b><span>${tl[k-1]}</span></div>`).join('')}</div>
        <div class="kl-sl">
          <span><b data-n="${tot}">${fmtNum(tot)}</b>${L('TOTAL','全単語')}</span>
          <span><b data-n="${acc}" data-suf="%" style="color:${acc>=70?'#1f7a45':acc>=50?'var(--mm-amber)':'var(--mm-red)'};">${acc}%</b>${L('ACCURACY','正答率')}</span>
          <span><b>${lv}</b>LV</span>
          ${leech?`<span><b style="color:var(--mm-red);">${leech}</b>⛓ ${L('LEECH','リーチ')}</span>`:''}
        </div>
      </div></div>`
      :ipTile({label:ipEsc(prof),locked:true,wide:true,wm:'book',sub:L('NO KOTOBA IN THIS PROFILE','単語が未登録')});

    let ranked=tot?_baRanked(prof):[];
    let w0=ranked[0], ins='';
    if(tot){
      ins=(w0&&w0.practiced)
        ?`<div class="st-ins">${L('WEAKEST GRUB','最弱グループ')} <b>${ipEsc(w0.label)}</b> · <b>${w0.acc}%</b> ${L('ACCURACY','正答率')}</div>`
        :`<div class="st-ins">${L('NO PRACTICE DATA YET — PLAY A ROUND TO START THE ANALYSIS','まだ練習データがありません — 1回プレイして分析を開始')}</div>`;
    }
    body=ipSec('01',L('PROFILE','プロフィール'),`${names.length} ${L('REGISTERED','登録')}`)+pills
      +`<div class="ba-body">${opCard}${tot?ipSec('02',L('WEAK GRUBS','弱いグループ'),`${ranked.length} ${L('GRUBS','グループ')}`)+ins:''}<div id="ba-list">${tot?_baListHtml(0):''}</div></div>`;
  }

  app.innerHTML=`<div class="mm-root st-root ba-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head}${body}
    ${ipFooter('BENKYOU ANALYST // '+(names.length?ipEsc(window._baProf):'NO DATA'))}
  </div></div>`;
  ipEnter();

  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    let root=document.querySelector('.ba-root'); root.classList.add('ba-swap');
    [...root.querySelectorAll('.ba-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,8)*45)+'ms'));
    setTimeout(()=>root.classList.remove('ba-swap'),900);
  }
  _stCountUp();

  /* ── event ── */
  document.getElementById('btn-back-analyst').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _baRender(false); });
  if(!names.length) return;

  document.querySelectorAll('[data-ba-prof]').forEach(b=>b.addEventListener('click',()=>{
    let n=names[+b.getAttribute('data-ba-prof')]; if(!n||n===window._baProf) return;
    window._baProf=n; window._baOpen=-1; window._baN=BA_PAGE;
    _baRender(true);
  }));

  /* satu delegasi untuk seluruh daftar */
  let list=document.getElementById('ba-list');
  list.addEventListener('click',function(e){
    let more=e.target.closest('#ba-more');
    if(more){
      let from=Math.min(window._baN,_baRanked(window._baProf).length); window._baN+=BA_PAGE;
      list.innerHTML=_baListHtml(from);
      return;
    }
    let h=e.target.closest('.ba-h'); if(!h) return;
    let it=h.closest('.ba-it'), gi=+it.getAttribute('data-g'), was=it.classList.contains('open');
    list.querySelectorAll('.ba-it.open').forEach(o=>{ o.classList.remove('open'); o.querySelector('.ba-h').setAttribute('aria-expanded','false'); });
    window._baOpen=was?-1:gi;
    if(!was){
      let dt=it.querySelector('.ba-dt');
      if(dt&&!dt.firstChild) dt.innerHTML=_baFocusHtml(window._baProf,gi);   // hitung saat dibuka
      it.classList.add('open'); h.setAttribute('aria-expanded','true');
      setTimeout(()=>{ let r=it.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },320);
    }
  });
}
