/* ══════════════════════════════════════════════════════════
   WORD INFO — tampilan informasi kata (menggantikan sistem note)
   • Info bar di game : chip grub kanji + jenis, tombol "≈ MIRIP", tombol "PENJELASAN"
   • Panel kata mirip : kotak-kotak yang bisa digeser (kata dengan kode sama)
   • Form meta        : input penjelasan / grub / jenis / kode untuk layar edit
   • Chip untuk daftar: dipakai Vocab Database & Word List
   Data/helper murni ada di core/word-model.js.
   ══════════════════════════════════════════════════════════ */

function _wiEsc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* Cari objek kata lengkap (dengan meta) dari kanji. Prioritas: profil aktif, lalu semua profil. */
function getWordFull(w){
  if(!w) return null;
  if(typeof profiles==='object'&&profiles&&Object.keys(profiles).some(pn=>profiles[pn]&&Array.isArray(profiles[pn].words)&&profiles[pn].words.includes(w))) return w;
  if(w.expl||w.lvl||w.pos||w.sim) return w;
  let hit=null;
  if(typeof currentProfile!=='undefined'&&currentProfile&&profiles[currentProfile])
    hit=(profiles[currentProfile].words||[]).find(x=>x.kanji===w.kanji);
  if(!hit) for(let pn of Object.keys(profiles||{})){
    hit=(profiles[pn].words||[]).find(x=>x.kanji===w.kanji); if(hit) break;
  }
  return hit||w;
}

/* Semua kata dengan kode mirip yang sama. Cakupan: profil aktif; kalau kosong → semua profil.
   Hasil: kata `m` di urutan pertama, lalu kata lain. */
function getSimilarGroup(m,profName){
  if(!m||!m.sim) return [];
  let scopes=[];
  let pn=profName||(typeof currentProfile!=='undefined'?currentProfile:'');
  if(pn&&profiles[pn]) scopes.push(profiles[pn]);
  let collect=()=>{
    let seen=new Set(),out=[];
    scopes.forEach(p=>(p.words||[]).forEach(x=>{
      if(x.sim===m.sim&&x.kanji!==m.kanji&&!seen.has(x.kanji)){ seen.add(x.kanji); out.push(x); }
    }));
    return out;
  };
  let others=collect();
  if(!others.length){ scopes=Object.keys(profiles||{}).map(k=>profiles[k]); others=collect(); }
  return [m].concat(others);
}

/* ── chip ── */
function _wiPosChips(m){
  let isJP=appLang==='jp';
  return (m.pos||[]).map(c=>{
    let col=wordPosColor(c);
    return `<span class="wi-chip" style="color:${col};border-color:${col}66;background:${col}14;" title="${_wiEsc(wordPosLabel(c,false))}">${_wiEsc(c.toUpperCase())}<span class="wi-chip-sub"> ${_wiEsc(wordPosLabel(c,isJP))}</span></span>`;
  }).join('');
}
/* Level JLPT: satu kotak berisi maksimal 2 level (mis. kata ada di N5 & N4). Sumber: label lvl ("n5/n4", "n5, n4") + level lain
   dari kosakata bawaan (_lv2, tidak disimpan di save). */
function _wiLvlParts(m){
  let parts=String(m.lvl||'').split(/[\/,&+・\s]+/).map(x=>x.trim().toUpperCase()).filter(Boolean);
  (m._lv2||[]).forEach(x=>parts.push(String(x).toUpperCase()));
  return parts.filter((x,i)=>parts.indexOf(x)===i).slice(0,2);
}
function _wiLvlChip(m){
  let ps=_wiLvlParts(m);
  return ps.length?`<span class="wi-chip wi-lvl wi-lvl${ps.length}">${ps.map(x=>`<b>${_wiEsc(x)}</b>`).join('')}</span>`:'';
}

/* Chip ringkas untuk daftar kata (Vocab Database / Word List). Chip kode mirip bisa diklik. */
function _wordMetaChipsHtml(w,profName){
  if(!w) return '';
  let simChip=w.sim?`<span class="wi-chip wi-sim-chip" data-kanji="${encodeURIComponent(w.kanji||'')}" data-prof="${encodeURIComponent(profName||'')}" title="${L3('See similar words','似た言葉を見る','Lihat kata mirip')}">≈ ${_wiEsc(w.sim)}</span>`:'';
  let html=_wiLvlChip(w)+_wiPosChips(w)+simChip;
  return html?`<span class="wi-chips">${html}</span>`:'';
}

/* ══ EDIT PENJELASAN (dipakai di game & Word List) ══
   Kata bawaan (N5–N1) bersifat read-only, tetapi penjelasannya boleh diubah: disimpan sebagai `explUser`
   di progres kata dan menimpa penjelasan bawaan saat app dibuka. */
function _wiIsBuiltinWord(w){
  return Object.keys(profiles||{}).some(n=>profiles[n]&&profiles[n].builtin&&(profiles[n].words||[]).includes(w));
}
function setWordExpl(word,text){
  let m=getWordFull(word); if(!m) return;
  text=String(text==null?'':text).trim();
  if(_wiIsBuiltinWord(m)&&typeof setBuiltinWordEdits==='function'){
    setBuiltinWordEdits(m,{expl:text});
    if(word&&word!==m){ setWordMeta(word,{expl:text}); word.explUser=text; word.explUserAt=m.explUserAt; }
    return;
  }
  setWordMeta(m,{expl:text});
  if(word&&word!==m) setWordMeta(word,{expl:text});
  if(typeof saveAll==='function') saveAll();
}
function openBuiltinMeaningEditor(word,opts){
  opts=opts||{};
  let m=getWordFull(word); if(!m) return;
  let old=document.getElementById('builtin-edit-overlay'); if(old) old.remove();
  let isJP=appLang==='jp', L=L3;
  let defId=(m._defArtiId!==undefined)?m._defArtiId:(m.artiId||'');
  let defEn=(m._defArtiEn!==undefined)?m._defArtiEn:(m.artiEn||'');
  let curId=(typeof m.artiUserId==='string'&&m.artiUserId.trim())?m.artiUserId.trim():defId;
  let curEn=(typeof m.artiUserEn==='string'&&m.artiUserEn.trim())?m.artiUserEn.trim():defEn;
  let vLang=(typeof vocabLang!=='undefined'&&vocabLang==='en')?'en':'id';
  let overlay=document.createElement('div');
  overlay.id='builtin-edit-overlay';
  overlay.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${L('EDIT MEANING','意味を編集','EDIT ARTI')}</span><span class="kl-box-s">${_wiEsc(m.kanji)}${m.hira?' · '+_wiEsc(m.hira):''}</span></div>
    <div class="kl-lab" style="display:flex;justify-content:space-between;align-items:center;"><span>${L('MEANING (ID)','意味 (ID)','ARTI (INDONESIA)')}</span><button type="button" id="bme-rst-id" style="font-size:10px;color:#095f7d;text-decoration:underline;">↺ ${L('DEFAULT','標準','DEFAULT')}</button></div>
    <input id="bme-id" type="text" value="${_wiEsc(curId)}" placeholder="${_wiEsc(defId)}">
    ${defId?`<div class="kl-ro" style="margin:3px 0 8px;font-size:9.5px;text-align:left;">DEFAULT ID: ${_wiEsc(defId)}</div>`:''}
    <div class="kl-lab" style="display:flex;justify-content:space-between;align-items:center;"><span>${L('MEANING (EN)','意味 (EN)','ARTI (ENGLISH)')}</span><button type="button" id="bme-rst-en" style="font-size:10px;color:#095f7d;text-decoration:underline;">↺ ${L('DEFAULT','標準','DEFAULT')}</button></div>
    <input id="bme-en" type="text" value="${_wiEsc(curEn)}" placeholder="${_wiEsc(defEn)}">
    ${defEn?`<div class="kl-ro" style="margin:3px 0 8px;font-size:9.5px;text-align:left;">DEFAULT EN: ${_wiEsc(defEn)}</div>`:''}
    <div class="kl-lab">${L('EXPLANATION','解説','PENJELASAN')}</div>
    <textarea id="bme-expl" class="wi-form-ta" rows="4" placeholder="${L('e.g. more formal / academic than 勉強','例：勉強より学術的で硬い','cth: lebih formal / akademis dari 勉強')}">${_wiEsc(m.expl||'')}</textarea>
    <div class="kl-ro" style="margin-top:6px;">${L('BUILT-IN WORD · SYNCED TO DRIVE BY LATEST EDIT','組み込み単語 · 最新編集がDriveへ自動同期','KATA BAWAAN · SINKRON OTOMATIS PERUBAHAN TERBARU')}</div>
    <div class="kl-acts">
      <button class="mm-btn dark" id="bme-save">${ipIcon('check')} ${L('SAVE','保存','SIMPAN')}</button>
      <button class="mm-btn ghost" id="bme-cancel">${L('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=_ktModalAttach(overlay,'bme');
  let closedDone=false;
  const finishClose=()=>{ if(closedDone) return; closedDone=true; close(); if(opts.onClose) opts.onClose(); };
  let inpId=overlay.querySelector('#bme-id');
  let inpEn=overlay.querySelector('#bme-en');
  let ta=overlay.querySelector('#bme-expl');
  setTimeout(()=>{ try{ let f=vLang==='en'?inpEn:inpId; f.focus(); f.setSelectionRange(f.value.length,f.value.length); }catch(e){} },50);
  overlay.querySelector('#bme-rst-id').addEventListener('click',()=>{ inpId.value=defId; });
  overlay.querySelector('#bme-rst-en').addEventListener('click',()=>{ inpEn.value=defEn; });
  overlay.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape') finishClose(); },true);
  overlay.addEventListener('click',e=>{ if(e.target===overlay&&opts.onClose) opts.onClose(); });
  const doSave=()=>{
    if(typeof setBuiltinWordEdits==='function'){
      setBuiltinWordEdits(m,{artiId:inpId.value,artiEn:inpEn.value,expl:ta.value});
    }
    closedDone=true; close();
    if(opts.onSave) opts.onSave(m);
    if(opts.onClose) opts.onClose();
  };
  overlay.querySelector('#bme-save').addEventListener('click',doSave);
  overlay.querySelector('#bme-cancel').addEventListener('click',finishClose);
}
function openExplEditor(word,opts){
  opts=opts||{};
  let m=getWordFull(word); if(!m) return;
  let old=document.getElementById('expl-edit-overlay'); if(old) old.remove();
  let isJP=appLang==='jp', L=L3;
  let isBuiltin=_wiIsBuiltinWord(m);
  let vLang=(typeof vocabLang!=='undefined'&&vocabLang==='en')?'en':'id';
  let defActive=isBuiltin?(vLang==='en'?(m._defArtiEn!==undefined?m._defArtiEn:(m.artiEn||'')):(m._defArtiId!==undefined?m._defArtiId:(m.artiId||''))):'';
  let curActive=isBuiltin?(vLang==='en'?(m.artiEn||defActive):(m.artiId||defActive)):'';
  let meaningBlock=isBuiltin?`<div class="kl-lab" style="display:flex;justify-content:space-between;align-items:center;"><span>${vLang==='en'?L('MEANING (EN)','意味 (EN)','ARTI (EN)'):L('MEANING (ID)','意味 (ID)','ARTI (ID)')}</span><button type="button" id="expl-edit-rst-m" style="font-size:10px;color:#095f7d;text-decoration:underline;">↺ ${L('DEFAULT','標準','DEFAULT')}</button></div>
    <input id="expl-edit-meaning" type="text" value="${_wiEsc(curActive)}" placeholder="${_wiEsc(defActive)}" style="margin-bottom:8px;">`:'';
  let overlay=document.createElement('div');
  overlay.id='expl-edit-overlay';
  overlay.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  overlay.innerHTML=`<div class="kl-box" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${isBuiltin?L('EDIT MEANING & NOTE','意味・解説を編集','EDIT ARTI & CATATAN'):L('EXPLANATION','解説','PENJELASAN')}</span><span class="kl-box-s">${_wiEsc(m.kanji)}${m.hira?' · '+_wiEsc(m.hira):''}</span></div>
    ${meaningBlock}
    <div class="kl-lab">${L('EDIT EXPLANATION','解説を編集','EDIT PENJELASAN')}</div>
    <textarea id="expl-edit-ta" class="wi-form-ta" rows="5" placeholder="${L('e.g. more formal / academic than 勉強','例：勉強より学術的で硬い','cth: lebih formal / akademis dari 勉強')}">${_wiEsc(m.expl||'')}</textarea>
    ${isBuiltin?`<div class="kl-ro" style="margin-top:6px;">${L('BUILT-IN WORD · MEANING & NOTE SYNC TO DRIVE','組み込み単語 · 意味と解説をDrive同期','KATA BAWAAN · ARTI & CATATAN SINKRON KE DRIVE')}</div>`:''}
    <div class="kl-acts">
      <button class="mm-btn dark" id="expl-edit-save">${ipIcon('check')} ${L('SAVE','保存','SIMPAN')}</button>
      ${(m.expl&&m.expl.trim())?`<button class="mm-btn ghost" id="expl-edit-clear">${L('DELETE NOTE','解説削除','HAPUS CATATAN')}</button>`:''}
      <button class="mm-btn ghost" id="expl-edit-cancel">${L('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=_ktModalAttach(overlay,'expl');
  let closedDone=false;
  const finishClose=()=>{ if(closedDone) return; closedDone=true; close(); if(opts.onClose) opts.onClose(); };
  let ta=overlay.querySelector('#expl-edit-ta');
  let mInp=overlay.querySelector('#expl-edit-meaning');
  let rstM=overlay.querySelector('#expl-edit-rst-m');
  if(rstM&&mInp) rstM.addEventListener('click',()=>{ mInp.value=defActive; });
  setTimeout(()=>{ try{ let f=mInp||ta; f.focus(); f.setSelectionRange(f.value.length,f.value.length); }catch(e){} },50);
  // tombol keyboard saat mengetik tidak boleh memicu shortcut game
  overlay.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape') finishClose(); },true);
  overlay.addEventListener('click',e=>{ if(e.target===overlay&&opts.onClose) opts.onClose(); });
  function done(text){
    if(isBuiltin&&typeof setBuiltinWordEdits==='function'){
      let patch={expl:text};
      if(mInp){ if(vLang==='en') patch.artiEn=mInp.value; else patch.artiId=mInp.value; }
      setBuiltinWordEdits(m,patch);
      if(word&&word!==m){ word.arti=m.arti; word.artiId=m.artiId; word.artiEn=m.artiEn; word.expl=m.expl; }
      let qEl=document.querySelector('.gm-card .gm-q');
      if(qEl&&typeof gameType!=='undefined'&&gameType==='arti-kanji') qEl.textContent=m.arti;
      let fg=document.getElementById('furigana');
      if(fg&&typeof gameType!=='undefined'&&gameType!=='arti-kanji'&&fg.textContent&&m.arti){
        if(gameType==='kanji-arti'||gameType==='hira-arti') fg.textContent=m.arti;
      }
    } else {
      setWordExpl(m,text);
    }
    closedDone=true; close(); if(opts.onSave) opts.onSave(text); if(opts.onClose) opts.onClose();
  }
  overlay.querySelector('#expl-edit-save').addEventListener('click',()=>done(ta.value));
  let clr=overlay.querySelector('#expl-edit-clear'); if(clr) clr.addEventListener('click',()=>done(''));
  overlay.querySelector('#expl-edit-cancel').addEventListener('click',finishClose);
}

/* ══ INFO BAR di dalam game ══ */
/* Helper terpisah untuk layout 2-baris in-game v3 (chips atas + mark kanan, tombol aksi sejajar) */
function _wordAttrParts(word){
  let m=getWordFull(word); if(!m) return {chipsHtml:'',simBtnHtml:'',editBtnHtml:''};
  let hasExpl=!!(m.expl&&m.expl.trim());
  let simCount=m.sim?Math.max(0,getSimilarGroup(m).length-1):0;
  let chips=_wiLvlChip(m)+_wiPosChips(m);
  return {
    chipsHtml: chips?`<div class="wi-chips">${chips}</div>`:'',
    simBtnHtml: simCount?`<button type="button" id="wi-sim-btn" class="wi-btn wi-btn-sim wi-ico" title="${L3('SIMILAR','似た語','MIRIP')} ${_wiEsc(m.sim)}" aria-label="${L3('Similar words','似た語','Kata mirip')} ${_wiEsc(m.sim)} (${simCount})">≈<span class="wi-count">${simCount}</span></button>`:'',
    editBtnHtml: `<button type="button" id="wi-edit-btn" class="wi-btn wi-btn-edit" aria-label="${L3('Edit note','解説を編集','Edit catatan')}">✎ ${hasExpl?L3('EDIT','編集','EDIT'):L3('ADD','追加','TAMBAH')}</button>`
  };
}
/* Strip ringkas untuk kotak atribut (.gm-meta-panel): chip level + POS + tombol ≈ mirip + EDIT (tanpa kotak #wi-expl) */
function _wordAttrStripHtml(word){
  let p=_wordAttrParts(word);
  if(!p.chipsHtml&&!p.simBtnHtml&&!p.editBtnHtml) return '';
  return `<div class="wi-bar wi-strip" id="wi-bar">
    ${p.chipsHtml}
    <div class="wi-actions">${p.simBtnHtml}${p.editBtnHtml}</div>
  </div>`;
}
function _wordInfoBarHtml(word){
  let m=getWordFull(word); if(!m) return '';
  let isJP=appLang==='jp';
  let hasExpl=!!(m.expl&&m.expl.trim());
  let simCount=m.sim?Math.max(0,getSimilarGroup(m).length-1):0;
  let chips=_wiLvlChip(m)+_wiPosChips(m);
  return `<div class="wi-bar" id="wi-bar">
    ${chips?`<div class="wi-chips">${chips}</div>`:''}
    <div class="wi-actions">
      ${simCount?`<button id="wi-sim-btn" class="wi-btn wi-btn-sim wi-ico" title="${L3('SIMILAR','似た語','MIRIP')} ${_wiEsc(m.sim)}" aria-label="${L3('Similar words','似た語','Kata mirip')} ${_wiEsc(m.sim)} (${simCount})">≈<span class="wi-count">${simCount}</span></button>`:''}
      ${hasExpl?`<button id="wi-expl-btn" class="wi-btn wi-btn-expl wi-ico" aria-pressed="false" title="${L3('EXPLANATION','解説','PENJELASAN')}" aria-label="${L3('Explanation','解説','Penjelasan')}">?</button>`:''}
      <button id="wi-edit-btn" class="wi-btn wi-btn-edit" aria-label="${L3('Edit explanation','解説を編集','Edit penjelasan')}">✎ ${hasExpl?L3('EDIT','編集','EDIT'):L3('ADD','追加','TAMBAH')}</button>
    </div>
    ${hasExpl?`<div id="wi-expl" class="wi-expl" style="display:none;"><span class="wi-expl-text">${_wiEsc(m.expl)}</span></div>`:''}
  </div>`;
}

/* Tombol EXPLANATION: label tetap, status buka/tutup ditandai kelas .on (tanpa ikon/teks berganti) */
function _wiSetExplBtn(btn,open){ if(!btn) return; btn.classList.toggle('on',!!open); btn.setAttribute('aria-pressed',open?'true':'false'); }

function _wireWordInfoBar(word,keepOpen){
  let m=getWordFull(word); if(!m) return;
  let simBtn=document.getElementById('wi-sim-btn');
  if(simBtn) simBtn.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation();
    if(typeof window._gmPauseDelay==='function') window._gmPauseDelay();
    openSimilarPanel(m,{maskCurrent:true,onClose:function(){ if(typeof window._gmResumeDelay==='function') window._gmResumeDelay(); }});
  });
  let eBtn=document.getElementById('wi-expl-btn');
  if(eBtn){
    let box0=document.getElementById('wi-expl');
    if(keepOpen&&box0){ box0.style.display='flex'; _wiSetExplBtn(eBtn,true); }
    eBtn.addEventListener('click',e=>{
      e.preventDefault(); e.stopPropagation();
      let box=document.getElementById('wi-expl'); if(!box) return;
      let open=box.style.display!=='none';
      box.style.display=open?'none':'flex';
      _wiSetExplBtn(eBtn,!open);
    });
  }
  let edBtn=document.getElementById('wi-edit-btn');
  if(edBtn) edBtn.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation();
    if(typeof window._gmPauseDelay==='function') window._gmPauseDelay();
    openExplEditor(m,{
      onSave:function(text){
        let clean=String(text||'').trim();
        let noteBox=document.getElementById('gm-note-box');
        if(noteBox){
          noteBox.dataset.hasNote=clean?'1':'0';
          noteBox.classList.toggle('has-note',!!clean);
          noteBox.classList.toggle('no-note',!clean);
          let txtEl=document.getElementById('gm-note-text');
          if(txtEl) txtEl.textContent=clean;
          let ph=noteBox.querySelector('.gm-note-ph');
          if(ph){
            ph.textContent=clean
              ?L3('NOTE · TAP TO REVEAL','解説 · タップして表示','CATATAN · KETUK UNTUK BUKA')
              :L3('NO NOTE','解説なし','BELUM ADA CATATAN');
          }
          let curEd=document.getElementById('wi-edit-btn');
          if(curEd) curEd.textContent='✎ '+(clean?L3('EDIT','編集','EDIT'):L3('ADD','追加','TAMBAH'));
          if(typeof window._gmSetNoteOpen==='function') window._gmSetNoteOpen(!!clean);
          return;
        }
        // Fallback untuk row/sort mode: perbarui info bar di tempat
        let bar=document.getElementById('wi-bar'); if(!bar) return;
        let tmp=document.createElement('div'); tmp.innerHTML=_wordInfoBarHtml(word);
        bar.replaceWith(tmp.firstElementChild);
        _wireWordInfoBar(word,!!clean);
      },
      onClose:function(){ if(typeof window._gmResumeDelay==='function') window._gmResumeDelay(); }
    });
  });
}

/* ══ Helper modal: sama seperti modal lain (tombol back HP menutup modal, bukan keluar layar) ══ */
function _ktModalAttach(overlay,tag){
  document.body.appendChild(overlay);
  if(window._ttrActive){
    let closed=false;
    function closeTtr(){ if(closed) return; closed=true; overlay.remove(); }
    overlay.addEventListener('click',e=>{ if(e.target===overlay) closeTtr(); });
    return closeTtr;
  }
  history.pushState({_kotoba:'modal',_modal:tag},'');
  window._kotobaModalOpen=true;
  let closed=false;
  const _hasRemainingModal=()=>!!document.querySelector('.kl-ov:not(.closing), .kt-modal-overlay:not(.closing)');
  function onPop(){
    if(!overlay.isConnected) return;
    window.removeEventListener('popstate',onPop);
    closed=true; overlay.remove();
    window._kotobaModalOpen=_hasRemainingModal();
    history.pushState({_kotoba:'guard'},'');
  }
  window.addEventListener('popstate',onPop);
  function close(){
    if(closed) return; closed=true;
    window.removeEventListener('popstate',onPop);
    history.replaceState({_kotoba:'guard'},'');
    let rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const syncFlag=()=>{ window._kotobaModalOpen=_hasRemainingModal(); };
    if(rm||!overlay.isConnected){ overlay.remove(); syncFlag(); return; }
    overlay.classList.add('closing');
    setTimeout(()=>{ try{overlay.remove();}catch(e){} syncFlag(); },150);
  }
  overlay.addEventListener('click',e=>{ if(e.target===overlay) close(); });
  return close;
}

/* ══ PANEL KATA MIRIP — kotak-kotak yang bisa digeser ══
   opts.maskCurrent : kartu kata yang sedang jadi soal diburamkan (ketuk untuk membuka),
                      supaya jawaban tidak bocor.  opts.profName : profil asal (Vocab Database). */
function openSimilarPanel(word,opts){
  opts=opts||{};
  let m=getWordFull(word); if(!m||!m.sim) return;
  let old=document.getElementById('sim-overlay'); if(old) old.remove();
  let isJP=appLang==='jp';
  let list=getSimilarGroup(m,opts.profName);
  let cards=list.map((x,i)=>{
    let locked=!!opts.maskCurrent&&i===0;
    let chips=_wiLvlChip(x)+_wiPosChips(x);
    return `<div class="sim-card${locked?' sim-locked':''}${i===0?' sim-first':''}" data-idx="${i}">
      ${locked?`<div class="sim-curtag">★ ${L3('CURRENT QUESTION','出題中','SOAL SAAT INI')}</div>`:''}
      <div class="sim-inner">
        <div class="sim-kanji">${_wiEsc(x.kanji)}</div>
        <div class="sim-hira">${_wiEsc(x.hira||'')}</div>
        <div class="sim-arti">${_wiEsc(x.arti||'')}</div>
        ${chips?`<div class="wi-chips" style="margin:6px 0 0;">${chips}</div>`:''}
        ${x.expl?`<div class="sim-expl">${_wiEsc(x.expl)}</div>`:''}
      </div>
      ${locked?`<div class="sim-lock">🔒 ${L3('TAP TO REVEAL','タップで表示','KETUK UNTUK BUKA')}</div>`:''}
    </div>`;
  }).join('');
  let overlay=document.createElement('div');
  overlay.id='sim-overlay';
  overlay.className='kt-modal-overlay';
  overlay.innerHTML=`<div class="sim-panel">
    <div class="sim-head">
      <div>
        <div class="kt-modal-label" style="margin:0;">≈ ${L3('SIMILAR WORDS','似た単語','KOTOBA MIRIP')}</div>
        <div class="sim-code">${_wiEsc(m.sim)} <span>· ${list.length} ${L3('words','語','kata')}</span></div>
      </div>
      <button id="sim-close" class="mini-btn" style="margin-left:auto;">✕</button>
    </div>
    <div class="sim-track" id="sim-track">${cards}</div>
    <div class="sim-foot">
      <button id="sim-prev" class="mini-btn">‹</button>
      <span>${L3('swipe left / right','左右にスワイプ','geser kiri / kanan')}</span>
      <button id="sim-next" class="mini-btn">›</button>
    </div>
  </div>`;
  let close0=_ktModalAttach(overlay,'similar');
  let closedDone=false;
  const close=()=>{ if(closedDone) return; closedDone=true; close0(); if(opts.onClose) opts.onClose(); };
  overlay.querySelector('#sim-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{ if(e.target===overlay&&opts.onClose&&!closedDone){ closedDone=true; opts.onClose(); } });
  let track=overlay.querySelector('#sim-track');
  let step=()=>Math.max(120,Math.round(track.clientWidth*0.8));
  let by=dx=>{ if(track.scrollBy) track.scrollBy({left:dx,behavior:'smooth'}); else track.scrollLeft+=dx; };
  overlay.querySelector('#sim-prev').addEventListener('click',()=>by(-step()));
  overlay.querySelector('#sim-next').addEventListener('click',()=>by(step()));
  overlay.querySelectorAll('.sim-locked').forEach(c=>c.addEventListener('click',()=>c.classList.remove('sim-locked')));
  document.addEventListener('keydown',function _esc(e){
    if(!overlay.isConnected){ document.removeEventListener('keydown',_esc); return; }
    if(e.key==='Escape') close();
  });
}

/* Chip "≈ SP024" di daftar kata → buka panel (satu delegasi untuk seluruh app) */
document.addEventListener('click',function(e){
  let c=e.target&&e.target.closest&&e.target.closest('.wi-sim-chip');
  if(!c) return;
  let kanji=decodeURIComponent(c.getAttribute('data-kanji')||'');
  let prof=decodeURIComponent(c.getAttribute('data-prof')||'');
  let w=null;
  if(prof&&profiles[prof]) w=(profiles[prof].words||[]).find(x=>x.kanji===kanji);
  if(!w) w=getWordFull({kanji:kanji});
  if(w&&w.sim) openSimilarPanel(w,{profName:prof});
});

/* ══ FORM META (penjelasan / grub kanji / jenis / kode mirip) ══ */
function _wordMetaFormHtml(prefix,w){
  w=w||{};
  let isJP=appLang==='jp';
  let sel=new Set(w.pos||[]);
  let codes=Object.keys(WORD_POS_TYPES);
  (w.pos||[]).forEach(c=>{ if(!codes.includes(c)) codes.push(c); });
  let pills=codes.map(c=>`<label class="wi-pill" title="${_wiEsc(wordPosLabel(c,false))}"><input type="checkbox" value="${_wiEsc(c)}" ${sel.has(c)?'checked':''}><span style="--pc:${wordPosColor(c)}">${_wiEsc(c.toUpperCase())}</span></label>`).join('');
  return `<div class="wi-form" id="${prefix}-meta">
    <div class="wi-form-label">💡 ${isJP?'解説 (任意)':'PENJELASAN (opsional)'}</div>
    <textarea id="${prefix}-expl" class="wi-form-ta" rows="3" placeholder="${isJP?'例：勉強より学術的で硬い':'mis. lebih formal/akademis daripada 勉強'}">${_wiEsc(w.expl||'')}</textarea>
    <div class="wi-form-row">
      <div><div class="wi-form-label">${isJP?'グループ漢字':'GRUB KANJI'}</div><input id="${prefix}-lvl" type="text" value="${_wiEsc(w.lvl||'')}" placeholder="n3" style="margin:0;"></div>
      <div><div class="wi-form-label">${isJP?'似た語コード':'KODE MIRIP'}</div><input id="${prefix}-sim" type="text" value="${_wiEsc(w.sim||'')}" placeholder="sp024" style="margin:0;"></div>
    </div>
    <div class="wi-form-label">${isJP?'品詞':'JENIS KOSAKATA'}</div>
    <div class="wi-pos-row" id="${prefix}-pos">${pills}</div>
  </div>`;
}
/* Versi lipat untuk form tambah kata */
function _wordMetaDetailsHtml(prefix,w){
  let isJP=appLang==='jp';
  return `<details class="wi-details"><summary>＋ ${isJP?'詳細 (解説・グループ・品詞・コード)':'Detail (penjelasan, grub, jenis, kode)'}</summary>${_wordMetaFormHtml(prefix,w)}</details>`;
}
/* Baca form → {expl,lvl,sim,pos}. null bila form tidak ada di layar. */
function _readWordMetaForm(prefix){
  let ex=document.getElementById(prefix+'-expl');
  if(!ex) return null;
  let pos=[...document.querySelectorAll('#'+prefix+'-pos input:checked')].map(i=>i.value);
  return {
    expl:ex.value,
    lvl:(document.getElementById(prefix+'-lvl')||{}).value||'',
    sim:(document.getElementById(prefix+'-sim')||{}).value||'',
    pos:pos
  };
}
