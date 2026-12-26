/* ══════════════════════════════════════════════════════════
   TUTORIAL ENGINE — layar digelapkan, lingkaran terang (opacity normal) di elemen yang dijelaskan,
   kotak popup berisi penjelasan + tombol BACK / NEXT / SKIP.
   Isi tutorial (langkah per topik) ada di js/tutorial/tutorial-data.js  →  TT_FLOWS[id].
   Dipanggil dari tombol START di halaman Tutorial (js/screens/tutorial.js → TT_START[id]).

   Langkah (step):
     sel  selector elemen yang disorot (atau array selector cadangan). Kosong/tak ketemu → popup di tengah, layar gelap penuh.
     at   layar yang harus tampil, mis. ['renderShop','weapon']. Hanya dirender ulang bila berbeda dari langkah sebelumnya.
     t, d judul & isi, masing-masing [EN, JP].
     pos  'top' = utamakan popup di atas sorotan (default: di bawah).
     pad  jarak sorotan dari elemen (px, default 8).
   Overlay menutupi seluruh app: pemain tidak bisa menekan apa pun di belakangnya (aman, tidak ada state yang berubah).
   ══════════════════════════════════════════════════════════ */
const TT_FLOWS={};
const TTR={on:false,id:'',flow:null,i:0,tok:0,at:'',saved:null,root:null,onPop:null,onKey:null,onResize:null,done:false};

function ttrTx(v){ return Array.isArray(v)?(appLang==='jp'?v[1]:(appLang==='id'&&v[2]!=null?v[2]:v[0])):(v||''); }
function ttrSleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

/* panggil fungsi layar (versi ber-stack) dengan aman */
function ttrGo(name){
  const a=[].slice.call(arguments,1), fn=window[name];
  if(typeof fn==='function'){ try{ fn.apply(null,a); }catch(e){ console.warn('[Tutorial] go',name,e); } }
  try{ window.scrollTo(0,0); }catch(e){}
}

function ttrFind(sel){
  const list=Array.isArray(sel)?sel:[sel];
  const pop=document.getElementById('md-pop-overlay');
  for(const s of list){
    if(!s) continue;
    let el=null;
    try{
      if(pop) el=pop.querySelector(s);
      if(!el) el=document.querySelector('#app '+s);
    }catch(e){}
    if(el){ const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0) return el; }
  }
  return null;
}

function ttrClosePop(){
  try{
    ['md-pop-overlay','ms-filter-overlay','gs-words-ov','gc-packinfo-ov','sp-item-popup-ov','wpn-det-ov'].forEach(id=>{
      const ov=document.getElementById(id);
      if(!ov) return;
      const btn=ov.querySelector('#md-pop-close, #ms-fx, #gs-w-close, #gc-pi-close, #sp-pop-close, #wpn-det-close');
      if(btn) btn.click(); else ov.remove();
    });
  }catch(e){}
}

/* bentuk sorotan: elemen kecil/persegi → LINGKARAN; elemen lebar → kapsul membulat */
function ttrGeom(r,pad){
  const w=r.width+pad*2, h=r.height+pad*2, cx=r.left+r.width/2, cy=r.top+r.height/2;
  const ar=Math.max(w,h)/Math.min(w,h);
  if(ar<=1.5){ const d=Math.max(w,h)*1.25; return {x:cx-d/2,y:cy-d/2,w:d,h:d,rad:'50%'}; }
  return {x:r.left-pad,y:r.top-pad,w:w,h:h,rad:Math.min(h/2,34)+'px'};
}

function ttrSetSpot(g){
  const sp=TTR.root.querySelector('.ttr-spot');
  if(!g){ sp.classList.add('off'); sp.style.left=(innerWidth/2)+'px'; sp.style.top=(innerHeight/2)+'px'; sp.style.width='0px'; sp.style.height='0px'; return; }
  sp.classList.remove('off');
  sp.style.left=g.x+'px'; sp.style.top=g.y+'px'; sp.style.width=g.w+'px'; sp.style.height=g.h+'px'; sp.style.borderRadius=g.rad;
}

function ttrPlace(card,g,pos){
  const vw=innerWidth, vh=innerHeight, M=12, cw=Math.min(vw-2*M,380);
  card.style.width=cw+'px';
  const ch=card.offsetHeight; let x,y;
  if(!g){ x=(vw-cw)/2; y=Math.max(M,(vh-ch)/2); }
  else{
    const cx=g.x+g.w/2; x=Math.max(M,Math.min(vw-cw-M,cx-cw/2));
    const below=g.y+g.h+16, above=g.y-16-ch;
    const okB=below+ch<=vh-M, okA=above>=M;
    if(pos==='top'&&okA) y=above; else if(okB) y=below; else if(okA) y=above; else y=Math.max(M,vh-ch-M);
  }
  card.style.left=x+'px'; card.style.top=y+'px';
}

async function ttrShow(i){
  if(!TTR.on) return;
  const flow=TTR.flow, st=flow.steps[i], tok=++TTR.tok, root=TTR.root, card=root.querySelector('.ttr-card');
  const L=(en,jp)=>appLang==='jp'?jp:en, pad2=n=>String(n).padStart(2,'0');
  TTR.i=i;

  try{
    /* 1) pindah layar bila perlu */
    if(st.at){
      const key=JSON.stringify(st.at);
      if(key!==TTR.at){
        TTR.at=key; card.classList.add('hide'); ttrSetSpot(null);
        ttrClosePop();
        ttrGo.apply(null,st.at);
        await ttrSleep(560); if(tok!==TTR.tok||!TTR.on) return;
      }
    }

    /* 1b) aksi khusus langkah (misal buka popup) bila ada; tutup popup jika langkah tidak membutuhkannya */
    if(typeof st.act==='function'){
      try{ st.act(); }catch(e){}
      await ttrSleep(180); if(tok!==TTR.tok||!TTR.on) return;
    } else {
      ttrClosePop();
    }

    /* 2) cari elemen sasaran (tunggu sebentar bila belum muncul) */
    let el=null;
    if(st.sel){ for(let k=0;k<8;k++){ el=ttrFind(st.sel); if(el) break; await ttrSleep(100); if(tok!==TTR.tok||!TTR.on) return; } }
    if(el){
      const r0=el.getBoundingClientRect();
      if(r0.top<70||r0.bottom>innerHeight-70){ try{ el.scrollIntoView({block:r0.height>innerHeight*.6?'start':'center'}); }catch(e){} await ttrSleep(80); if(tok!==TTR.tok||!TTR.on) return; }
    }

    /* 3) isi kartu */
    const total=flow.steps.length, last=(i===total-1);
    card.querySelector('.ttr-name').textContent=ttrTx(flow.name);
    card.querySelector('.ttr-n').textContent=pad2(i+1)+' / '+pad2(total);
    card.querySelector('.ttr-seg').innerHTML=flow.steps.map((_,k)=>`<i class="${k<i?'dn':k===i?'on':''}"></i>`).join('');
    card.querySelector('.ttr-t').textContent=ttrTx(st.t);
    card.querySelector('.ttr-d').textContent=ttrTx(st.d);
    card.querySelector('.ttr-prev').disabled=(i===0);
    card.querySelector('.ttr-skip').textContent=L3('SKIP','スキップ','LEWATI');
    card.querySelector('.ttr-prev').textContent='◄ '+L3('BACK','戻る','KEMBALI');
    const nx=card.querySelector('.ttr-next'); nx.textContent=last?L3('DONE ✓','完了 ✓','SELESAI ✓'):L3('NEXT ▸','次へ ▸','LANJUT ▸');
    nx.classList.toggle('fin',last);

    /* 4) sorotan + posisi kartu */
    const g=el?ttrGeom(el.getBoundingClientRect(),st.pad==null?8:st.pad):null;
    ttrSetSpot(g);
    card.classList.remove('hide');
    ttrPlace(card,g,st.pos);
    if(typeof _SFX!=='undefined'&&_SFX.click&&i>0) { try{ _SFX.click(); }catch(e){} }
  }catch(e){
    console.warn('[Tutorial] step error',i,e);
    if(TTR.on&&tok===TTR.tok){
      ttrSetSpot(null);
      card.classList.remove('hide');
      ttrPlace(card,null);
    }
  }
}

function ttrStart(id){
  const flow=TT_FLOWS[id]; if(!flow||TTR.on) return;
  Object.assign(TTR,{on:true,id:id,flow:flow,i:0,tok:0,at:'',done:false});
  TTR.saved={
    profile:(typeof currentProfile!=='undefined')?currentProfile:null,
    words:(typeof words!=='undefined'&&Array.isArray(words))?[...words]:[]
  };
  if(typeof flow.prep==='function'){ try{ flow.prep(); }catch(e){} }

  const isJP=appLang==='jp';
  const root=document.createElement('div');
  root.id='ttr'; root.className='ttr'+(isJP?' ttr-jp':'');
  root.innerHTML=`<div class="ttr-spot off"></div>
    <div class="ttr-card hide" role="dialog" aria-modal="true"><div class="ttr-in">
      <div class="ttr-top"><span class="ttr-name"></span><b class="ttr-n"></b></div>
      <div class="ttr-seg"></div>
      <h3 class="ttr-t"></h3>
      <p class="ttr-d"></p>
      <div class="ttr-acts"><button class="ttr-skip"></button><button class="ttr-prev"></button><button class="ttr-next"></button></div>
    </div></div>`;
  document.body.appendChild(root); TTR.root=root;

  /* tombol back HP / hardware: tutup tutorial (pola sama dengan modal lain) */
  history.pushState({_kotoba:'modal',_modal:'tutorial'},'');
  window._kotobaModalOpen=true; window._ttrActive=true;
  TTR.onPop=function(){ window.removeEventListener('popstate',TTR.onPop); TTR.onPop=null; history.pushState({_kotoba:'guard'},''); ttrClose(false,true); };
  window.addEventListener('popstate',TTR.onPop);
  TTR.onKey=function(e){ if(e.key==='Escape') ttrClose(false); else if(e.key==='ArrowRight'||e.key==='Enter') ttrNext(); else if(e.key==='ArrowLeft') ttrPrev(); };
  document.addEventListener('keydown',TTR.onKey);
  let rt=0; TTR.onResize=function(){ clearTimeout(rt); rt=setTimeout(()=>{ if(TTR.on) ttrShow(TTR.i); },150); };
  window.addEventListener('resize',TTR.onResize);

  root.querySelector('.ttr-next').addEventListener('click',ttrNext);
  root.querySelector('.ttr-prev').addEventListener('click',ttrPrev);
  root.querySelector('.ttr-skip').addEventListener('click',()=>ttrClose(false));
  ttrShow(0);
}

function ttrNext(){ if(!TTR.on) return; if(TTR.i>=TTR.flow.steps.length-1){ TTR.done=true; ttrClose(true); } else ttrShow(TTR.i+1); }
function ttrPrev(){ if(!TTR.on||TTR.i<=0) return; ttrShow(TTR.i-1); }

/* tutup: kembalikan state, balik ke daftar Tutorial */
function ttrClose(completed,fromPop){
  if(!TTR.on) return;
  TTR.on=false; TTR.tok++;
  if(TTR.root){ TTR.root.remove(); TTR.root=null; }
  ttrClosePop();
  document.removeEventListener('keydown',TTR.onKey);
  window.removeEventListener('resize',TTR.onResize);
  if(TTR.onPop){ window.removeEventListener('popstate',TTR.onPop); TTR.onPop=null; }
  if(!fromPop){ try{ history.replaceState({_kotoba:'guard'},''); }catch(e){} }
  window._kotobaModalOpen=false; window._ttrActive=false;
  try{
    if(typeof currentProfile!=='undefined') currentProfile=TTR.saved?TTR.saved.profile:null;
    if(typeof words!=='undefined'&&TTR.saved&&Array.isArray(TTR.saved.words)) words=TTR.saved.words;
  }catch(e){}
  const id=TTR.id;
  if(completed&&typeof ttDoneAdd==='function'){
    if(id==='__all__'&&typeof TT_TOPICS!=='undefined') TT_TOPICS.forEach(x=>ttDoneAdd(x.id));
    else ttDoneAdd(id);
  }
  if(typeof window._kotobaResetTo==='function') window._kotobaResetTo('renderTutorial'); else if(typeof renderTutorial==='function') renderTutorial();
  if(completed&&typeof _bkToast==='function') _bkToast(L3('TUTORIAL COMPLETE ✓','チュートリアル完了 ✓','TUTORIAL SELESAI ✓'));
}
