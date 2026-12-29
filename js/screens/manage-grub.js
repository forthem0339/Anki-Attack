/* ══════════════════════════════════════════════════════════
   KELOLA GRUB & KOTOBA — mode klasik (grup 25 / 50) + komponen bersama untuk mode Free (manage-free.js)
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js + css/theme-manage.css, lihat KOTOBA-UI-GUIDE.md §18).
   Layar: renderManageGrub (daftar grub, akordeon) · renderManageKotoba (isi satu grub 25). Mode Free: lihat manage-free.js.
   Render ulang internal (hapus, tambah, ganti ukuran, bahasa) selalu lewat _mgGrubRender()/_mgKotobaRender() — tidak menambah back-stack.
   State: window._mgOpen = indeks kartu grub yang terbuka (-1 = tidak ada).
   Konfirmasi hapus = ipConfirm(); input nama = ipPrompt(); galat = toast (tidak ada alert/confirm/prompt).
   ══════════════════════════════════════════════════════════ */

// Helper: ALWAYS store groups of 25 internally (atomic unit)
// stepSize=50 means "view two 25-groups together as one visual grub"
function getProfileGroups(profName){
  let p=profiles[profName||currentProfile];
  if(!p) return [];
  if(Array.isArray(p.groups)) return p.groups;
  // Migrate flat words into groups of 25 always
  let ws=p.words||[];
  let groups=[];
  for(let i=0;i<ws.length;i+=25) groups.push(ws.slice(i,i+25));
  p.groups=groups;
  return p.groups;
}

// Helper: sync profile.words (flat) from profile.groups so gameplay still works
function syncWordsFromGroups(profName){
  let p=profiles[profName||currentProfile];
  if(!p) return;
  let groups=p.groups||[];
  p.words=groups.reduce((acc,g)=>acc.concat(g),[]);
  if(profName===currentProfile||!profName) words=[...p.words];
}

const MG_SUB=25;   // ukuran grup internal (selalu 25)
function _mgL(en,jp){ return appLang==='jp'?jp:en; }
function _mgErr(msg){ _bkToast(msg,'err'); try{ if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong(); }catch(e){} }
function _mgBack(fallback){ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else fallback(); }

/* ── cangkang halaman bersama (klasik + free): header, ringkasan, #mg-body, footer, bahasa, tombol kembali, delegasi klik/input ──
   o: {crumbL,title,em,glyph,backId,onBack,tools,summary,body,ticker,cls,rerender,onClick,onInput} */
function _mgShell(o){
  const isJP=appLang==='jp';
  let hadRoot=!!document.querySelector('.mg-root');
  app.innerHTML=`<div class="mm-root st-root mg-root${isJP?' mm-jp':''}${o.cls?' '+o.cls:''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:o.summary||[],crumbL:o.crumbL,crumbR:'INDEX',title:o.title,em:o.em,glyph:o.glyph,backId:o.backId,
      right:`<div class="sp-tools">${o.tools||''}<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div></div>`})}
    <div class="mg-body" id="mg-body">${o.body}</div>
    ${ipFooter(o.ticker)}
  </div></div>`;
  ipEnter();
  if(!hadRoot&&typeof _stCountUp==='function') _stCountUp();
  document.getElementById(o.backId).addEventListener('click',o.onBack);
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); o.rerender(); });
  let b=document.getElementById('mg-body');
  if(o.onClick) b.addEventListener('click',o.onClick);
  if(o.onInput) b.addEventListener('input',o.onInput);
}

/* ══════════ DAFTAR GRUB (klasik) ══════════ */
function renderManageGrub(){
  if(isBuiltinProfile(currentProfile)){ renderGroup(); return; }   // kosakata bawaan read-only
  if(!currentProfile||!profiles[currentProfile]){ renderGroup(); return; }
  if(profiles[currentProfile].freeMode){ renderManageGrubFree(); return; }
  window._mgOpen=-1;
  _mgGrubRender();
}

function _mgWordRow(w,num,gi,li){
  const L=_mgL, m=isMasteredKotoba(w);
  return `<div class="mg-wr${m?' ok':''}">
    <span class="kl-n">${num}</span>
    <span class="mg-w"><span class="mg-k">${ipEsc(w.kanji)}</span>${w.hira?`<span class="mg-y">${ipEsc(w.hira)}</span>`:''}<span class="mg-m">${ipEsc(w.arti||'—')}</span></span>
    <span class="mg-s">${m?'✓':'×'+fmtNum(w.correct||0)}</span>
    <button class="bf-ib mg-x" data-mg-rm="${gi}:${li}" aria-label="${L('Remove','削除')} ${ipEsc(w.kanji)}">${ipIcon('x')}</button>
  </div>`;
}

function _mgCard(vi,groups,groupSize,sub){
  const L=_mgL;
  let s0=vi*sub, s1=Math.min(s0+sub,groups.length), subGroups=groups.slice(s0,s1);
  let rangeLabel=(vi*groupSize+1)+'\u2013'+(vi*groupSize+groupSize);
  let count=subGroups.reduce((s,g)=>s+g.length,0), maxSlots=sub*MG_SUB, full=count>=maxSlots;
  let pct=Math.floor(count/maxSlots*100), open=window._mgOpen===vi, inner='';
  if(sub===1){
    let g=subGroups[0]||[];
    inner=g.length?g.map((w,idx)=>_mgWordRow(w,vi*groupSize+idx+1,s0,idx)).join(''):`<div class="gs-none">${L('EMPTY','空')}</div>`;
  } else {
    for(let k=0;k<sub;k++){
      let real=s0+k, g=groups[real]||[], a=vi*groupSize+k*MG_SUB+1, lab=a+'\u2013'+(a+MG_SUB-1), f=g.length>=MG_SUB;
      inner+=`<div class="mg-sr${f?' full':''}"><span class="mg-sl">${lab}</span><span class="mg-sn">${g.length}/${MG_SUB}${f?' ● FULL':''}</span>
        <span class="mm-mini"><i style="width:${Math.floor(g.length/MG_SUB*100)}%"></i><b></b></span>
        <button class="mm-btn ghost st-sm mg-sb" data-mg-sub="${real}">${ipIcon('edit')} ${L('EDIT','編集')}</button></div>`;
    }
  }
  return `<div class="mm-cell"><div class="mg-it${open?' open':''}${full?' full':''}" data-vi="${vi}">
    <div class="mg-hd${sub===1?'':' one'}">
      <button class="mg-t" aria-expanded="${open}">
        <span class="mg-rg">${rangeLabel}</span>
        <span class="mg-cn">${count}/${maxSlots} ${L('UNITS','語')}${full?' <em>● FULL</em>':''}</span>
        <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span>
      </button>
      ${sub===1?`<button class="bf-ib" data-mg-edit="${s0}" aria-label="${L('Edit','編集')} ${rangeLabel}">${ipIcon('edit')}</button>`:''}
      <button class="bf-ib mg-er" data-mg-erase="${vi}:${sub}" aria-label="${L('Erase','削除')} ${rangeLabel}">${ipIcon('trash')}</button>
    </div>
    <div class="kl-bw"><div class="kl-bi"><div class="mg-in">${inner}</div></div></div>
  </div></div>`;
}

function _mgGrubRender(){
  const isJP=appLang==='jp', L=_mgL;
  let groupSize=stepSize||25, groups=getProfileGroups(currentProfile);
  let totalWords=groups.reduce((s,g)=>s+g.length,0), sub=Math.max(1,Math.floor(groupSize/MG_SUB)), numGrubs=Math.ceil(groups.length/sub);
  let cards=groups.length?`<div class="mm-list">${Array.from({length:numGrubs},(_,vi)=>_mgCard(vi,groups,groupSize,sub)).join('')}</div>`
    :`<div class="mm-list">${ipTile({label:L('NO GROUPS','グループなし'),locked:true,wide:true,wm:'list',sub:L('NO GROUPS YET','グループがありません')})}</div>`;
  let cn=v=>`<span data-n="${v}">${fmtNum(v)}</span>`;
  let body=ipSec('01',L('GROUP SIZE','グループサイズ'),`${groupSize}`)
    +`<div class="mm-pills mg-size"><button id="btn-mgr-size25" class="mm-pill${groupSize===25?' on':''}" aria-pressed="${groupSize===25}">⬡ SIZE 25</button><button id="btn-mgr-size50" class="mm-pill${groupSize===50?' on':''}" aria-pressed="${groupSize===50}">⬡ SIZE 50</button></div>`
    +ipSec('02',L('ACTIONS','操作'))
    +`<div class="mm-list">${ipTile({id:'btn-add-grub',idx:'A',label:L('ADD NEW GROUP','新グループを追加'),sub:L('+25 SLOTS · THEN ADD KOTOBA','25枠 · 続けて単語を追加'),dark:true,wide:true,wm:'plus'})}</div>`
    +`<button type="button" class="fg-btn" data-open-format-guide>? ${L3('FORMAT GUIDE (CSV / TEXT)','形式ガイド (CSV / テキスト)','PANDUAN FORMAT (CSV / TEKS)')}</button>`
    +ipSec('03',L('GROUP LIST','グループ一覧'),`${ipEsc(currentProfile)}`)
    +cards;
  _mgShell({crumbL:'ANKI ATTACK / MANAGE',title:L('MANAGE','管理'),em:L('GROUPS','グループ'),glyph:isJP?'管':'M',backId:'btn-back-mgr',
    onBack:()=>_mgBack(renderGroup),rerender:_mgGrubRender,
    summary:([{v:cn(numGrubs),l:L('GRUBS','グループ')},{v:cn(totalWords),l:L('TOTAL','総単語数')},{v:String(groupSize),l:L('SIZE','サイズ')}]),
    body:body,ticker:'GROUP REGISTRY // '+numGrubs+' GRUBS',cls:'',
    onClick:function(e){
      let t=e.target, el;
      if((el=t.closest('[data-mg-erase]'))){ let a=el.getAttribute('data-mg-erase').split(':'); eraseGrub(+a[0],+a[1]); return; }
      if((el=t.closest('[data-mg-edit]'))){ renderManageKotoba(+el.getAttribute('data-mg-edit')); return; }
      if((el=t.closest('[data-mg-sub]'))){ renderManageKotoba(+el.getAttribute('data-mg-sub')); return; }
      if((el=t.closest('[data-mg-rm]'))){ let a=el.getAttribute('data-mg-rm').split(':'); removeKotoba(+a[0],+a[1]); return; }
      if((el=t.closest('.mg-t'))){
        let it=el.closest('.mg-it'), vi=+it.getAttribute('data-vi'), was=it.classList.contains('open');
        document.querySelectorAll('.mg-it.open').forEach(o=>{ o.classList.remove('open'); o.querySelector('.mg-t').setAttribute('aria-expanded','false'); });
        window._mgOpen=was?-1:vi;
        if(!was){ it.classList.add('open'); el.setAttribute('aria-expanded','true');
          setTimeout(()=>{ let r=it.getBoundingClientRect(); if(r.bottom>window.innerHeight-12) window.scrollBy({top:r.bottom-window.innerHeight+16,behavior:'smooth'}); },320); }
        return;
      }
      if(t.closest('#btn-mgr-size25')){ stepSize=25; saveAll(); window._mgOpen=-1; _mgGrubRender(); return; }
      if(t.closest('#btn-mgr-size50')){ stepSize=50; saveAll(); window._mgOpen=-1; _mgGrubRender(); return; }
      if(t.closest('#btn-add-grub')){ addGrub(); return; }
    }});
}

function addGrub(){
  // Always add a new internal group of 25
  let groups=getProfileGroups(currentProfile);
  groups.push([]);
  syncWordsFromGroups(currentProfile);
  saveAll();
  renderManageKotoba(groups.length-1);
}

function eraseGrub(visualIdx, subsPerGrub){
  const L=_mgL;
  let groups=getProfileGroups(currentProfile);
  let s0=visualIdx*subsPerGrub, s1=Math.min(s0+subsPerGrub,groups.length);
  let totalCount=groups.slice(s0,s1).reduce((s,g)=>s+g.length,0);
  let a=visualIdx*(subsPerGrub*MG_SUB)+1, b=visualIdx*(subsPerGrub*MG_SUB)+subsPerGrub*MG_SUB;
  ipConfirm({title:L('ERASE GROUP','グループを削除'),sub:a+'\u2013'+b,danger:true,ok:L('ERASE','削除'),
    warn:L(`${totalCount} KOTOBA WILL BE REMOVED — CANNOT BE UNDONE`,`${totalCount}語が削除されます — 元に戻せません`),
    onOk:function(){
      groups.splice(s0,s1-s0);
      syncWordsFromGroups(currentProfile); saveAll();
      window._mgOpen=-1; _mgGrubRender(); _bkToast(L('✓ GROUP ERASED','✓ グループを削除しました'));
    }});
}

function _mgRemoveWord(groupIdx,wordIdx,after){
  const L=_mgL;
  let g=getProfileGroups(currentProfile)[groupIdx];
  if(!g||!g[wordIdx]) return;
  let w=g[wordIdx];
  ipConfirm({title:L('REMOVE KOTOBA','単語を削除'),sub:w.kanji,danger:true,ok:L('REMOVE','削除'),
    body:`<div class="bk-rw"><span>${ipEsc(w.kanji)}${w.hira?' · '+ipEsc(w.hira):''}</span><b>${ipEsc(w.arti||'—')}</b></div>`,
    onOk:function(){
      g.splice(wordIdx,1);
      syncWordsFromGroups(currentProfile); saveAll();
      after(); _bkToast(L('✓ KOTOBA REMOVED','✓ 削除しました'));
    }});
}
function removeKotoba(groupIdx,wordIdx){ _mgRemoveWord(groupIdx,wordIdx,_mgGrubRender); }

/* ══════════ ISI SATU GRUB (klasik 25 kata) ══════════ */
function renderManageKotoba(groupIdx){
  if(isBuiltinProfile(currentProfile)){ renderGroup(); return; }   // kosakata bawaan read-only
  if(!currentProfile||!profiles[currentProfile]){ renderGroup(); return; }
  if(profiles[currentProfile].freeMode){ renderManageKotobaFree(groupIdx); return; }
  _mgKotobaRender(groupIdx);
}

/* kartu kapasitas / jumlah kata (klasik: n/25 + bar; free: jumlah + persen dikuasai) */
function _mgCapHtml(g,cap){
  const L=_mgL;
  let n=g.length, mast=g.filter(w=>isMasteredKotoba(w)).length;
  if(cap){
    let full=n>=cap, pct=Math.floor(n/cap*100);
    return `<div class="mm-cell"><div class="ft-card${full?' locked':''}"><div class="ft-top">
      <div class="ft-big"><b>${n}/${cap}</b><span>${L('IN GROUP','登録数')}</span></div>
      <span class="mm-chip ${full?'red':'green'}">${full?'● FULL':(cap-n)+' '+L('SLOTS LEFT','空き')}</span></div>
      <span class="mm-mini mg-cap${full?' full':''}"><i style="width:${pct}%"></i><b></b></span></div></div>`;
  }
  let pct=n?Math.floor(mast/n*100):0;
  return `<div class="mm-cell"><div class="ft-card"><div class="ft-top">
      <div class="ft-big"><b>${n}</b><span>${L('KOTOBA IN GRUB','登録語数')}</span></div><span class="mm-chip green">${pct}% ${L('MASTERED','習得')}</span></div>
      <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span></div></div>`;
}
/* form tambah kata (id lama: inp-kanji/hira/arti + btn-save-kotoba; free: sufiks -free) */
function _mgAddForm(sfx,meta){
  const L=_mgL;
  return `<div class="mm-panel mg-form">
    <input id="inp-kanji${sfx}" type="text" placeholder="${L('Kanji / Word','漢字 / 語')}" aria-label="${L('Kanji / Word','漢字 / 語')}" autocomplete="off">
    <input id="inp-hira${sfx}" type="text" placeholder="${L('Hiragana','ひらがな')}" aria-label="${L('Hiragana','ひらがな')}" autocomplete="off">
    <input id="inp-arti${sfx}" type="text" placeholder="${L('Meaning','意味')}" aria-label="${L('Meaning','意味')}" autocomplete="off" enterkeyhint="done">
    ${_wordMetaDetailsHtml(meta,null)}
    <button id="btn-save-kotoba${sfx}" class="mm-btn dark">${ipIcon('plus')} ${L('ADD KOTOBA','単語を追加')}</button>
  </div>`;
}
function _mgListHtml(g,numBase,gi){
  const L=_mgL;
  if(!g.length) return `<div class="mm-list">${ipTile({label:L('NO KOTOBA','単語なし'),locked:true,wide:true,wm:'book',sub:L('NO KOTOBA YET — ADD SOME ABOVE','まだ単語がありません')})}</div>`;
  return `<div class="mm-cell"><div class="kl-list">${g.map((w,i)=>_mgWordRow(w,numBase+i+1,gi,i)).join('')}</div></div>`;
}

function _mgKotobaRender(groupIdx){
  const isJP=appLang==='jp', L=_mgL;
  let groups=getProfileGroups(currentProfile);
  while(groups.length<=groupIdx) groups.push([]);
  let g=groups[groupIdx], count=g.length, full=count>=MG_SUB;
  let range=(groupIdx*MG_SUB+1)+'\u2013'+(groupIdx*MG_SUB+MG_SUB);
  let mast=g.filter(w=>isMasteredKotoba(w)).length;
  let body=ipSec('01',L('CAPACITY','容量'),`${MG_SUB} ${L('UNITS','枠')}`)+_mgCapHtml(g,MG_SUB)
    +(full?'':ipSec('02',L('ADD KOTOBA','単語を追加'))+`<button type="button" class="fg-btn" data-open-format-guide>? ${L3('FORMAT GUIDE (COLUMNS & POS)','形式ガイド（列・品詞）','PANDUAN FORMAT (KOLOM & JENIS)')}</button>`+_mgAddForm('','add'))
    +ipSec(full?'02':'03',L('KOTOBA LIST','単語一覧'),`${count}/${MG_SUB}`)
    +_mgListHtml(g,groupIdx*MG_SUB,groupIdx);
  _mgShell({crumbL:'ANKI ATTACK / MANAGE / '+range,title:L('KOTOBA','単語'),em:range,glyph:isJP?'語':'K',backId:'btn-back-mkotoba',
    onBack:()=>_mgBack(renderManageGrub),rerender:()=>_mgKotobaRender(groupIdx),
    summary:([{v:String(count),l:L('IN GROUP','登録')},{v:String(MG_SUB-count),l:L('SLOTS LEFT','空き')},{v:String(mast),l:L('MASTERED','習得')}]),
    body:body,ticker:'GROUP '+range+' // '+count+'/'+MG_SUB,
    onClick:function(e){
      let t=e.target, el;
      if((el=t.closest('[data-mg-rm]'))){ let a=el.getAttribute('data-mg-rm').split(':'); removeKotobaFromEdit(+a[0],+a[1]); return; }
      if(t.closest('#btn-save-kotoba')) addKotobaToGroup(groupIdx);
    },
    onInput:null});
  let ar=document.getElementById('inp-arti'); if(ar) ar.addEventListener('keydown',e=>{ if(e.key==='Enter') addKotobaToGroup(groupIdx); });
}

function addKotobaToGroup(groupIdx){
  const L=_mgL;
  let kanji=(document.getElementById('inp-kanji').value||'').trim();
  let hira=(document.getElementById('inp-hira').value||'').trim();
  let arti=(document.getElementById('inp-arti').value||'').trim();
  if(!kanji||!arti){ _mgErr(L('KANJI AND MEANING ARE REQUIRED','漢字と意味は必須です')); return; }
  let groups=getProfileGroups(currentProfile);
  while(groups.length<=groupIdx) groups.push([]);
  let g=groups[groupIdx];
  if(g.length>=MG_SUB){ _mgErr(L('THIS GROUP IS FULL','このグループは満杯です')); return; }
  g.push(makeWordObj(kanji,hira,arti,_readWordMetaForm('add')));
  syncWordsFromGroups(currentProfile); saveAll();
  _mgKotobaRender(groupIdx);
  _bkToast(L('✓ KOTOBA ADDED','✓ 追加しました'));
  let f=document.getElementById('inp-kanji'); if(f) f.focus();   // lanjut mengetik kata berikutnya
}

function removeKotobaFromEdit(groupIdx,wordIdx){ _mgRemoveWord(groupIdx,wordIdx,()=>_mgKotobaRender(groupIdx)); }
