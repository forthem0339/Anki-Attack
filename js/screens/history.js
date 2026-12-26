/* ══════════════════════════════════════════════════════════
   SESSION HISTORY — riwayat sesi permainan (maks. 200 tersimpan)
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-history.css, lihat KOTOBA-UI-GUIDE.md §15).
   Satu halaman; render ulang internal tidak menambah back-stack:
     window._hsGrade  filter nilai ('' = semua | S A B C D)     window._hsN     jumlah baris tampil
     window._hsOpen   indeks sesi (di sessionHistory) yang terbuka (-1 = tidak ada)
   ══════════════════════════════════════════════════════════ */

const HS_PAGE=20, HS_GRADES=['S','A','B','C','D'], HS_TREND=30;

function _hsFmt(ts){
  let d=new Date(ts), p=n=>String(n).padStart(2,'0');
  return {day:p(d.getMonth()+1)+'/'+p(d.getDate()), time:p(d.getHours())+':'+p(d.getMinutes()), year:d.getFullYear()};
}
function _hsType(k,isJP){
  let m=isJP?{'kanji-hira':'漢字→読み','kanji-arti':'漢字→意味','hira-kanji':'読み→漢字','arti-kanji':'意味→漢字'}
            :{'kanji-hira':'KANJI → READING','kanji-arti':'KANJI → MEANING','hira-kanji':'READING → KANJI','arti-kanji':'MEANING → KANJI'};
  return m[k]||k||'?';
}
function _hsMode(k,isJP){
  let m=isJP?{choice:'選択',typing:'入力',sort:'並べ替え',row:'ロウ'}:{choice:'MULTIPLE CHOICE',typing:'TYPING',sort:'SORT',row:'ROW'};
  return m[k]||k||'?';
}
const _HS_TYPE_SHORT={'kanji-hira':'K→H','kanji-arti':'K→M','hira-kanji':'H→K','arti-kanji':'M→K'};
const _HS_MODE_SHORT={choice:'MC',typing:'TYPE',sort:'SORT',row:'ROW'};

/* titik masuk (juga dipanggil tombol kembali / morph dari menu): selalu mulai dari keadaan bersih */
function renderHistory(){
  window._hsGrade=''; window._hsN=HS_PAGE; window._hsOpen=-1; window._hsClr=0;
  _hsRender(false);
}

/* indeks sesi yang lolos filter nilai (urutan asli: terbaru dulu) */
function _hsFiltered(){
  let g=window._hsGrade, out=[];
  sessionHistory.forEach((h,i)=>{ if(!g||(h.grade||'D')===g) out.push(i); });
  return out;
}

function _hsRow(h,i,anim,delay,isJP){
  const L=(en,jp)=>isJP?jp:en;
  let g=h.grade||'D', dt=_hsFmt(h.ts), open=window._hsOpen===i;
  let acc=h.accuracy||0, tot=h.total||((h.correct||0)+(h.wrong||0));
  let ty=_HS_TYPE_SHORT[h.gameType]||h.gameType||'?', md=_HS_MODE_SHORT[h.gameMode]||h.gameMode||'?';
  return `<div class="hs-it g-${g}${open?' open':''}${anim?' hs-in':''}" data-i="${i}" style="--i:${delay}">
    <button class="hs-h" aria-expanded="${open}">
      <span class="hs-g">${g}</span>
      <span class="hs-w"><span class="hs-p">${ipEsc(h.profile||'?')}</span><span class="hs-m">${ty} · ${md}${h.hardcore?' · <em>HC</em>':''}<span class="hs-d">${dt.day} ${dt.time}</span></span></span>
      <span class="hs-s"><em class="hs-sn">${acc}%</em><span class="mm-mini"><i style="width:${acc}%"></i><b></b></span></span>
    </button>
    <div class="hs-bw"><div class="hs-bi"><div class="hs-dt">
      <div class="kl-sl">
        <span><b style="color:#1f7a45;">${fmtNum(h.correct||0)}</b>${L('CORRECT','正解')}</span>
        <span><b style="color:var(--mm-red);">${fmtNum(h.wrong||0)}</b>${L('WRONG','不正解')}</span>
        <span><b>${fmtNum(tot)}</b>${L('TOTAL','合計')}</span>
      </div>
      <div class="kl-sl">
        <span><b style="color:#0f86ad;">+${fmtNum(h.xpGain||0)}</b>XP</span>
        <span><b>×${fmtNum(h.combo||0)}</b>${L('MAX COMBO','最大コンボ')}</span>
        <span><b>${dt.year}</b>${dt.day} ${dt.time}</span>
      </div>
      <div class="hs-ch"><span class="mm-chip">${_hsType(h.gameType,isJP)}</span><span class="mm-chip">${_hsMode(h.gameMode,isJP)}</span>${h.hardcore?`<span class="mm-chip hs-hc">HARDCORE</span>`:''}${h.isCustom?`<span class="mm-chip purple">CUSTOM</span>`:''}</div>
    </div></div></div>
    ${window._hsFlash===i?'<i class="hs-pulse"></i>':''}</div>`;
}

/* isi #hs-list: kartu daftar + tombol "lainnya". animFrom = indeks baris pertama yang diberi animasi masuk */
function _hsListHtml(animFrom){
  let isJP=appLang==='jp', L=L3;
  let idx=_hsFiltered(), n=Math.min(window._hsN,idx.length);
  if(!idx.length) return ipTile({label:L('NO MATCH','該当なし','TIDAK COCOK'),locked:true,wide:true,wm:'search',sub:L('NO SESSION WITH THIS GRADE','この評価のセッションなし','TIDAK ADA SESI DENGAN NILAI INI')});
  let rows=idx.slice(0,n).map((i,k)=>_hsRow(sessionHistory[i],i,k>=animFrom,Math.min(Math.max(0,k-animFrom),10),isJP)).join('');
  window._hsFlash=-1;
  let more=idx.length>n?`<button class="mm-btn ghost dr-open kl-more" id="hs-more">${ipIcon('plus')}<span>${L('SHOW MORE','もっと見る','TAMPILKAN LAGI')}</span><em>+${Math.min(HS_PAGE,idx.length-n)} · ${fmtNum(idx.length-n)} ${L('LEFT','残り','TERSISA')}</em></button>`:'';
  return `<div class="hs-cell"><div class="hs-list">${rows}</div></div>${more}`;
}

function _hsRefreshList(animFrom){
  let box=document.getElementById('hs-list'); if(!box) return;
  box.innerHTML=_hsListHtml(animFrom==null?0:animFrom);
  let idx=_hsFiltered(), cnt=document.getElementById('hs-cnt');
  if(cnt) cnt.textContent=idx.length===sessionHistory.length?fmtNum(sessionHistory.length):fmtNum(idx.length)+' / '+fmtNum(sessionHistory.length);
  _hsSyncControls();
}
/* tombol nilai, bar sebaran, dan tombol ✕ mengikuti state filter */
function _hsSyncControls(){
  let g=window._hsGrade||'';
  document.querySelectorAll('.hs-gb').forEach(b=>b.classList.toggle('on',b.getAttribute('data-hs-g')===g));
  let ov=document.querySelector('.hs-ov'); if(ov) ov.setAttribute('data-g',g);
  let x=document.getElementById('hs-x'); if(x) x.hidden=!g;
}

function _hsRender(swap){
  let isJP=appLang==='jp', L=L3;
  let hist=sessionHistory, total=hist.length;
  let hadRoot=!!document.querySelector('.hs-root');
  let avgAcc=total?Math.floor(hist.reduce((s,h)=>s+(h.accuracy||0),0)/total):0;
  let xpTotal=hist.reduce((s,h)=>s+(h.xpGain||0),0);
  let cnt={S:0,A:0,B:0,C:0,D:0}; hist.forEach(h=>{ let g=h.grade||'D'; if(cnt[g]==null) g='D'; cnt[g]++; });
  let best=HS_GRADES.find(g=>cnt[g])||'—';
  let cn=(v,suf,pre)=>`<span data-n="${v}"${suf?` data-suf="${suf}"`:''}>${pre||''}${fmtNum(v)}${suf||''}</span>`;

  let summary=([{v:cn(total),l:L('SESSIONS','セッション','SESI')},{v:cn(avgAcc,'%'),l:L('AVG ACC','平均','RATA-RATA')},{v:`<span data-n="${xpTotal}">+${fmtNum(xpTotal)}</span>`,l:'XP'}]);
  let head=ipHeader({sum:summary,crumbL:'ANKI ATTACK / SESSION HISTORY',crumbR:'LOG',title:mmT('history'),glyph:isJP?'履':'H',backId:'btn-back-history',
    right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`});

  let body='';
  if(!total){
    body=`<div class="mm-list">${ipTile({label:L('NO DATA','データなし','BELUM ADA DATA'),locked:true,wide:true,wm:'clock',sub:L('PLAY A ROUND TO START THE LOG','1回プレイすると記録されます','MAIN 1 RONDE UNTUK MEMULAI CATATAN')})}</div>`;
  } else {
    /* ── 01 / OVERVIEW: sebaran nilai (sekaligus filter) + tren akurasi ── */
    let gbtn=HS_GRADES.map(g=>`<button class="hs-gb g-${g}${window._hsGrade===g?' on':''}" data-hs-g="${g}" aria-pressed="${window._hsGrade===g}" aria-label="${L('Filter grade','評価で絞り込み','Filter nilai')} ${g}"><b><i></i>${fmtNum(cnt[g])}</b><span>${g}</span></button>`).join('');
    let trend=hist.slice(0,HS_TREND).reverse();
    let bars=trend.map((h,k)=>{ let g=h.grade||'D', a=Math.max(4,Math.min(100,h.accuracy||0));
      return `<i class="g-${g}" style="height:${a}%;--k:${k};" title="${a}% · ${g}"></i>`; }).join('');
    let ov=`<div class="mm-cell"><div class="hs-ov" data-g="${window._hsGrade||''}">
        <div class="hs-ov-top"><span class="hs-ov-t">${L('GRADES','評価')}</span><span class="hs-ov-b">${L('BEST','最高')} <b class="g-${best}">${best}</b></span></div>
        <div class="st-stack lt hs-stack">${HS_GRADES.map(g=>`<i class="g-${g}" style="width:${cnt[g]/total*100}%"></i>`).join('')}<b></b></div>
        <div class="hs-gbs">${gbtn}</div>
        <div class="hs-ov-top hs-tr-h"><span class="hs-ov-t">${L('ACCURACY TREND','正答率の推移')}</span><span class="hs-ov-b">${L('LAST','直近')} ${trend.length}</span></div>
        <div class="hs-trend">${bars}</div>
        <div class="hs-ax"><span>${L('OLDEST','古い')}</span><span>${L('LATEST','最新')}</span></div>
      </div></div>`;
    let idx=_hsFiltered();
    let cntTxt=idx.length===total?fmtNum(total):fmtNum(idx.length)+' / '+fmtNum(total);
    body=ipSec('01',L('OVERVIEW','概要'),`${L('STORED','保存')} ${fmtNum(total)} / 200`)+`<div class="hs-body">${ov}`
      +ipSec('02',L('SESSIONS','セッション'),`<span id="hs-cnt">${cntTxt}</span> <button id="hs-x" class="hs-x" aria-label="${L('Clear filter','解除')}"${window._hsGrade?'':' hidden'}>${ipIcon('x')}</button>`)
      +`<div id="hs-list">${_hsListHtml(0)}</div>`
      +`<div class="mm-exitrow"><button id="btn-clear-history" class="mm-exit" aria-label="${L('Clear history','履歴を削除')}"><span>${L('CLEAR HISTORY','履歴を削除')}</span>${ipIcon('trash')}</button></div></div>`;
  }

  app.innerHTML=`<div class="mm-root st-root hs-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${head}${body}
    ${ipFooter('SESSION LOG // '+total+' '+L('RECORDS','件'))}
  </div></div>`;
  ipEnter();

  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    let root=document.querySelector('.hs-root'); root.classList.add('hs-swap');
    [...root.querySelectorAll('.hs-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,8)*45)+'ms'));
    setTimeout(()=>root.classList.remove('hs-swap'),900);
  }
  _stCountUp();

  /* ── event (id/aksi lama dipertahankan: kembali = _kotobaGoBack, hapus = konfirmasi) ── */
  document.getElementById('btn-back-history').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _hsRender(false); });
  if(!total) return;

  document.querySelectorAll('.hs-gb').forEach(b=>b.addEventListener('click',()=>{
    let g=b.getAttribute('data-hs-g'); window._hsGrade=window._hsGrade===g?'':g; window._hsN=HS_PAGE; window._hsOpen=-1;
    _hsRefreshList(0);
  }));
  let x=document.getElementById('hs-x');
  if(x) x.addEventListener('click',()=>{ window._hsGrade=''; window._hsN=HS_PAGE; window._hsOpen=-1; _hsRefreshList(0); });

  /* hapus riwayat: dua langkah di tempat (tanpa confirm()) — ketuk lagi dalam 3 dtk untuk menghapus */
  let clr=document.getElementById('btn-clear-history'), clrT=null;
  clr.addEventListener('click',()=>{
    if(clr.classList.contains('arm')){
      clearTimeout(clrT); sessionHistory=[]; saveAll(); _SFXsafe('wrong'); renderHistory(); return;
    }
    clr.classList.add('arm'); clr.querySelector('span').textContent=L('TAP AGAIN TO CONFIRM','もう一度タップで削除');
    _SFXsafe('click');
    clrT=setTimeout(()=>{ if(!clr.isConnected) return; clr.classList.remove('arm'); clr.querySelector('span').textContent=L('CLEAR HISTORY','履歴を削除'); },3000);
  });

  /* satu delegasi untuk seluruh daftar (elemen di dalamnya diganti tiap filter) */
  let list=document.getElementById('hs-list');
  list.addEventListener('click',function(e){
    let more=e.target.closest('#hs-more');
    if(more){ let from=Math.min(window._hsN,_hsFiltered().length); window._hsN+=HS_PAGE; _hsRefreshList(from); return; }
    let h=e.target.closest('.hs-h'); if(!h) return;
    let it=h.closest('.hs-it'), i=+it.getAttribute('data-i'), was=it.classList.contains('open');
    list.querySelectorAll('.hs-it.open').forEach(o=>{ o.classList.remove('open'); o.querySelector('.hs-h').setAttribute('aria-expanded','false'); });
    window._hsOpen=was?-1:i;
    if(!was){
      it.classList.add('open'); h.setAttribute('aria-expanded','true');
      setTimeout(()=>{ let r=it.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },320);
    }
  });
  _hsSyncControls();
}
function _SFXsafe(k){ try{ if(typeof _SFX!=='undefined'&&_SFX[k]) _SFX[k](); }catch(e){} }


/* ── ADVENTURE MODE STUBS (feature not yet active) ── */
function advPickProfile(p){renderMenu();}
function advSelectChar(id){renderMenu();}
function advChangeProfile(){renderMenu();}
function advNewGame(){renderMenu();}
function advBuyChar(id){renderMenu();}
function advStartRun(){renderMenu();}
function advCombatAction(a){renderMenu();}
function advSubmitAnswer(){renderMenu();}
function advContinueMap(){renderMenu();}
function advOpenShop(){renderMenu();}
function advBuyItem(id){renderMenu();}
function advCloseShop(){renderMenu();}
function advCombatChoice(c){renderMenu();}
function advSortSubmit(){renderMenu();}
function advSortTile(t){renderMenu();}
function advUseInventory(i){renderMenu();}
function advOpenCustomizeMenu(tab){renderMenu();}
function advStatUpgrade(s){renderMenu();}
function advBuyWeapon(id){renderMenu();}
function advEquipWeapon(id){renderMenu();}
function advBuyArmor(id){renderMenu();}
function advEquipArmor(id){renderMenu();}
function advStoreBuy(id){renderMenu();}
function advUpgradeGear(id){renderMenu();}
function advUpgradeGearPassive(id){renderMenu();}
function advScreenCharSelect(){renderMenu();}
function advCharDetail(id){renderMenu();}
function advAlmanac(){renderMenu();}
function advStartHiddenBoss(){renderMenu();}
function renderAdvStats(){renderMenu();}

/* ── BOOT ── */
updateDailyStreak();
ensureDailyMissions();
