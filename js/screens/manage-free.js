/* ══════════════════════════════════════════════════════════
   KELOLA GRUB — MODE FREE: grub tanpa batas ukuran + judul sendiri (profiles[name].groupTitles[idx]).
   Memakai profiles[name].groups yang sama dengan mode klasik (getProfileGroups/syncWordsFromGroups) sehingga gameplay tidak berubah.
   Gaya "Industrial Instrument Panel" (css/theme-manage.css, KOTOBA-UI-GUIDE.md §18); cangkang & komponen bersama ada di manage-grub.js (_mgShell, _mgAddForm, …).
   Layar: renderManageGrubFree (daftar) · renderAddFreeGrub (tempel teks) · renderFreeGrubDupReview (cek duplikat) · renderManageKotobaFree (isi grub).
   Render ulang internal: _mgfRender() / _mgfKotobaRender(idx). Konfirmasi = ipConfirm, nama = ipPrompt, galat = toast.
   ══════════════════════════════════════════════════════════ */

// Parse "Kanji,Furigana,Arti[,Penjelasan,Grub,Jenis,Kode]" paste-text into word objects (same rules as createProfileText)
function parseKotobaText(text){
  return parseKotobaLines(text);
}

// Scan every profile/grub for a matching kanji. Returns [{profile, groupIdx, label}]
function findKanjiLocations(kanji){
  let matches=[];
  Object.keys(profiles).forEach(pn=>{
    let p=profiles[pn];
    if(!p||typeof p!=='object') return;
    let groups=getProfileGroups(pn);
    groups.forEach((g,gi)=>{
      (g||[]).forEach(w=>{
        if(w&&w.kanji===kanji){
          let label;
          if(p.freeMode){
            label=(p.groupTitles&&p.groupTitles[gi])?p.groupTitles[gi]:('Grub '+(gi+1));
          } else {
            label=(gi*25+1)+'\u2013'+(gi*25+25);
          }
          matches.push({profile:pn, groupIdx:gi, label:label});
        }
      });
    });
  });
  return matches;
}

function _mgfTitle(p,idx){ return (p.groupTitles&&p.groupTitles[idx])||(_mgL('Grub ','グループ ')+(idx+1)); }
function _mgfLoc(loc){ return (loc.profile===currentProfile?_mgL('This profile','このプロフィール'):loc.profile)+' \u203a '+loc.label; }

/* ══════════ DAFTAR GRUB ══════════ */
function renderManageGrubFree(){
  if(isBuiltinProfile(currentProfile)){ renderGroup(); return; }   // kosakata bawaan read-only
  if(!currentProfile||!profiles[currentProfile]){ renderProfile(); return; }
  _mgfRender();
}
function _mgfRender(){
  const isJP=appLang==='jp', L=_mgL;
  let p=profiles[currentProfile], groups=getProfileGroups(currentProfile);
  let totalWords=groups.reduce((s,g)=>s+g.length,0);
  let cards=groups.length?`<div class="mm-list">${groups.map((g,idx)=>{
      let mast=g.filter(w=>isMasteredKotoba(w)).length, pct=g.length?Math.floor(mast/g.length*100):0;
      return `<div class="mm-cell"><div class="mg-fc">
        <span class="mm-idx">${String(idx+1).padStart(2,'0')} /</span><span class="mm-tbar"></span>
        <div class="mg-ft">${ipEsc(_mgfTitle(p,idx))}</div>
        <div class="mg-fs">${fmtNum(g.length)} ${L('WORDS','語')} · ${pct}% ${L('MASTERED','習得')}</div>
        <span class="mm-mini"><i style="width:${pct}%"></i><b></b></span>
        <div class="mg-three">
          <button class="mm-btn dark st-sm" data-mgf-edit="${idx}">${ipIcon('edit')} ${L('EDIT','編集')}</button>
          <button class="mm-btn ghost st-sm" data-mgf-ren="${idx}">${L('RENAME','改名')}</button>
          <button class="mm-btn ghost st-sm red-o" data-mgf-er="${idx}">${ipIcon('trash')} ${L('ERASE','削除')}</button>
        </div></div></div>`;
    }).join('')}</div>`
    :`<div class="mm-list">${ipTile({label:L('NO GRUBS','グループなし'),locked:true,wide:true,wm:'list',sub:L('NO GRUBS YET — ADD ONE ABOVE','まだグループがありません')})}</div>`;
  let cn=v=>`<span data-n="${v}">${fmtNum(v)}</span>`;
  _mgShell({crumbL:'ANKI ATTACK / MANAGE / FREE',title:L('FREE MODE','フリーモード'),em:L('GRUBS','グループ'),glyph:isJP?'自':'F',backId:'btn-back-mgf',cls:'mg-free',
    onBack:()=>_mgBack(renderGroup),rerender:_mgfRender,
    summary:([{v:cn(groups.length),l:L('GRUBS','グループ')},{v:cn(totalWords),l:L('TOTAL','総単語数')}]),
    body:ipSec('01',L('ACTIONS','操作'))
      +`<div class="mm-list">${ipTile({id:'btn-add-free-grub',idx:'A',label:L('NEW GRUB','新グループ'),sub:L('PASTE KOTOBA · NO SIZE LIMIT','単語を貼り付け · 上限なし'),dark:true,wide:true,free:true,wm:'free'})}</div>`
      +`<button type="button" class="fg-btn" data-open-format-guide>? ${L3('FORMAT GUIDE (CSV / TEXT)','形式ガイド (CSV / テキスト)','PANDUAN FORMAT (CSV / TEKS)')}</button>`
      +ipSec('02',L('GRUB LIST','グループ一覧'),ipEsc(currentProfile))+cards,
    ticker:'FREE MODE // '+groups.length+' GRUBS',
    onClick:function(e){
      let t=e.target, el;
      if(t.closest('#btn-add-free-grub')){ renderAddFreeGrub(); return; }
      if((el=t.closest('[data-mgf-edit]'))){ renderManageKotobaFree(+el.getAttribute('data-mgf-edit')); return; }
      if((el=t.closest('[data-mgf-ren]'))){ renameFreeGrubTitle(+el.getAttribute('data-mgf-ren')); return; }
      if((el=t.closest('[data-mgf-er]'))){ eraseFreeGrub(+el.getAttribute('data-mgf-er')); return; }
    }});
}

function eraseFreeGrub(idx){
  const L=_mgL;
  let p=profiles[currentProfile]; if(!p) return;
  let groups=getProfileGroups(currentProfile), g=groups[idx]; if(!g) return;
  let title=_mgfTitle(p,idx);
  ipConfirm({title:L('ERASE GRUB','グループを削除'),sub:title,danger:true,ok:L('ERASE','削除'),
    warn:L(`${g.length} WORDS WILL BE REMOVED — CANNOT BE UNDONE`,`${g.length}語が失われます — 元に戻せません`),
    onOk:function(){
      groups.splice(idx,1);
      if(Array.isArray(p.groupTitles)) p.groupTitles.splice(idx,1);
      syncWordsFromGroups(currentProfile); saveAll();
      _mgfRender(); _bkToast(L('✓ GRUB ERASED','✓ グループを削除しました'));
    }});
}

function renameFreeGrubTitle(idx, stayOnKotoba){
  const L=_mgL;
  let p=profiles[currentProfile]; if(!p) return;
  if(!Array.isArray(p.groupTitles)) p.groupTitles=[];
  ipPrompt({title:L('RENAME GRUB','グループ名を変更'),sub:'#'+(idx+1),label:L('GRUB TITLE','グループ名'),value:p.groupTitles[idx]||'',ok:L('SAVE','保存'),
    onOk:function(name){
      p.groupTitles[idx]=name; saveAll();
      if(stayOnKotoba) _mgfKotobaRender(idx); else _mgfRender();
      _bkToast(L('✓ RENAMED','✓ 名前を変更しました'));
    }});
}

/* ══════════ TAMBAH GRUB (tempel teks) ══════════ */
function renderAddFreeGrub(keep){
  if(isBuiltinProfile(currentProfile)){ renderGroup(); return; }   // kosakata bawaan read-only
  if(!currentProfile||!profiles[currentProfile]){ renderProfile(); return; }
  const isJP=appLang==='jp', L=_mgL;
  keep=keep||{title:'',text:''};
  let n0=keep.text?parseKotobaText(keep.text).length:0;
  const cnt=n=>L(`<b>${n}</b> words detected`,`<b>${n}</b> 語を検出`);
  _mgShell({crumbL:'ANKI ATTACK / MANAGE / NEW GRUB',title:L('NEW','新規'),em:L('FREE GRUB','フリーグループ'),glyph:isJP?'新':'N',backId:'btn-back-addgrub',cls:'mg-free',
    onBack:renderManageGrubFree,
    rerender:()=>renderAddFreeGrub({title:(document.getElementById('inp-grub-title')||{}).value||'',text:(document.getElementById('inp-grub-text')||{}).value||''}),
    body:ipSec('01',L('GRUB TITLE','グループ名'))
      +`<div class="mm-panel mg-form"><input id="inp-grub-title" type="text" value="${ipEsc(keep.title)}" placeholder="${L('e.g. Lesson 1 - Greetings','例：第1課 - 挨拶')}" aria-label="${L('Grub title','グループ名')}" autocomplete="off"></div>`
      +ipSec('02',L('PASTE KOTOBA','単語を貼り付け'),L('NO LIMIT','上限なし'))
      +`<div class="mg-sec-row"><div class="st-ins">${L3('One entry per line: <b>Kanji,Furigana,Meaning</b> (+4 optional cols)','1行に1語：<b>漢字,ひらがな,意味</b>（任意4列追加可）','1 baris 1 kata: <b>Kanji,Furigana,Arti</b> (+4 kolom opsional)')}</div><button type="button" class="fg-btn inline" data-open-format-guide>? ${L3('FORMAT','形式','FORMAT')}</button></div>`
      +`<div class="mm-panel mg-form"><textarea id="inp-grub-text" placeholder="日本語,にほんご,Japanese language" aria-label="${L('Kotoba text','単語テキスト')}">${ipEsc(keep.text)}</textarea></div>`
      +`<div id="grub-count-preview" class="st-ins mg-cnt">${cnt(n0)}</div>`
      +`<button id="btn-submit-free-grub" class="mm-btn dark">${ipIcon('plus')} ${L('CREATE GRUB','グループを作成')}</button>`,
    ticker:'NEW FREE GRUB // PASTE KOTOBA',
    onClick:function(e){ if(e.target.closest('#btn-submit-free-grub')) submitFreeGrub(); },
    onInput:function(e){
      if(e.target.id==='inp-grub-text'){ document.getElementById('grub-count-preview').innerHTML=cnt(parseKotobaText(e.target.value).length); }
    }});
}

function submitFreeGrub(){
  const L=_mgL;
  let title=(document.getElementById('inp-grub-title').value||'').trim();
  let text=(document.getElementById('inp-grub-text').value||'').trim();
  if(!text){ _mgErr(L('PASTE SOME KOTOBA FIRST','単語を貼り付けてください')); return; }
  let parsed=parseKotobaText(text);
  if(!parsed.length){ _mgErr(L('NO VALID KOTOBA FOUND','有効な単語が見つかりません')); return; }
  if(!title) title=L('Grub ','グループ ')+(getProfileGroups(currentProfile).length+1);

  let dupInfo=parsed.map(w=>({word:w, locations:findKanjiLocations(w.kanji)}));
  let hasDup=dupInfo.some(d=>d.locations.length>0);
  window._pendingFreeGrub={title:title, dupInfo:dupInfo, text:text};
  window._freeGrubRemoveSet=new Set();
  if(hasDup){ renderFreeGrubDupReview(); }
  else { saveFreeGrub(title, parsed); }
}

/* ══════════ CEK DUPLIKAT ══════════ */
function renderFreeGrubDupReview(){
  const isJP=appLang==='jp', L=_mgL, hl=s=>`<b>${s}</b>`;
  let pending=window._pendingFreeGrub;
  if(!pending){ renderAddFreeGrub(); return; }
  if(!window._freeGrubRemoveSet) window._freeGrubRemoveSet=new Set();
  let removeSet=window._freeGrubRemoveSet, dupInfo=pending.dupInfo;
  let dupCount=dupInfo.filter(d=>d.locations.length>0).length, cleanCount=dupInfo.length-dupCount;
  let rows=dupInfo.map((d,idx)=>{
    if(!d.locations.length) return '';
    let rm=removeSet.has(idx);
    return `<div class="mm-cell"><div class="mg-dup${rm?' rm':''}">
      <div class="mg-dh"><span class="mg-dw"><b>${ipEsc(d.word.kanji)}</b>${d.word.hira?`<i>${ipEsc(d.word.hira)}</i>`:''}<span>${ipEsc(d.word.arti||'—')}</span></span>
        <button class="mm-btn ${rm?'dng':'ghost'} st-sm mg-dk" data-mgf-dup="${idx}" aria-pressed="${rm}">${rm?'✕ '+L('WILL REMOVE','削除される'):'✓ '+L('KEEP','このまま保存')}</button></div>
      <div class="mg-dl">⚠ ${L('ALREADY EXISTS IN','既にここにあります')}<br>${d.locations.map(l=>ipEsc(_mgfLoc(l))).join('<br>')}</div>
    </div></div>`;
  }).join('');
  _mgShell({crumbL:'ANKI ATTACK / MANAGE / DUPLICATES',title:L('DUPLICATE','重複'),em:L('CHECK','確認'),glyph:isJP?'重':'D',backId:'btn-back-dupreview',cls:'mg-free',
    onBack:()=>{ let t=pending.title,x=pending.text; window._pendingFreeGrub=null; window._freeGrubRemoveSet=null; renderAddFreeGrub({title:t,text:x||''}); },
    rerender:renderFreeGrubDupReview,
    summary:([{v:String(dupCount),l:L('DUPLICATES','重複')},{v:String(cleanCount),l:L('NEW','新規')},{v:String(removeSet.size),l:L('TO REMOVE','削除予定')}]),
    body:`<div class="st-ins">${L(`${hl(dupCount)} word(s) already exist elsewhere — keep or remove each, then confirm`,`${hl(dupCount)} 語が他の場所に存在 — 保存か削除を選んで確定`)}</div>`
      +ipSec('01',L('DUPLICATES','重複'),`${dupCount}`)+`<div class="mm-list">${rows}</div>`
      +`<button id="btn-confirm-free-grub" class="mm-btn dark">${ipIcon('check')} ${L('CONFIRM & SAVE','確定して保存')}</button>`,
    ticker:'DUPLICATE CHECK // '+dupCount+' FOUND',
    onClick:function(e){
      let el=e.target.closest('[data-mgf-dup]');
      if(el){ toggleFreeGrubDupRemove(+el.getAttribute('data-mgf-dup')); return; }
      if(e.target.closest('#btn-confirm-free-grub')) confirmFreeGrubSave();
    }});
}

function toggleFreeGrubDupRemove(idx){
  if(!window._freeGrubRemoveSet) window._freeGrubRemoveSet=new Set();
  let s=window._freeGrubRemoveSet;
  if(s.has(idx)) s.delete(idx); else s.add(idx);
  let y=window.scrollY; renderFreeGrubDupReview(); window.scrollTo(0,y);
}

function confirmFreeGrubSave(){
  let pending=window._pendingFreeGrub;
  if(!pending) return;
  let removeSet=window._freeGrubRemoveSet||new Set();
  let finalWords=pending.dupInfo.filter(function(d,idx){ return !removeSet.has(idx); }).map(function(d){ return d.word; });
  window._pendingFreeGrub=null;
  window._freeGrubRemoveSet=null;
  saveFreeGrub(pending.title, finalWords);
}

function saveFreeGrub(title, wordsArr){
  const L=_mgL;
  if(!wordsArr||!wordsArr.length){ _mgErr(L('NO WORDS LEFT TO SAVE','保存する単語が残っていません')); return; }
  let p=profiles[currentProfile];
  if(!p) return;
  let groups=getProfileGroups(currentProfile);
  if(!Array.isArray(p.groupTitles)) p.groupTitles=[];
  groups.push(wordsArr);
  p.groupTitles[groups.length-1]=title;
  syncWordsFromGroups(currentProfile);
  saveAll();
  renderManageGrubFree();
  _bkToast(L('✓ GRUB CREATED','✓ グループを作成しました'));
}

/* ══════════ ISI SATU GRUB ══════════ */
function renderManageKotobaFree(groupIdx){
  if(isBuiltinProfile(currentProfile)){ renderGroup(); return; }   // kosakata bawaan read-only
  if(!currentProfile||!profiles[currentProfile]){ renderProfile(); return; }
  _mgfKotobaRender(groupIdx);
}
function _mgfKotobaRender(groupIdx){
  const isJP=appLang==='jp', L=_mgL;
  let p=profiles[currentProfile], groups=getProfileGroups(currentProfile);
  while(groups.length<=groupIdx) groups.push([]);
  let g=groups[groupIdx], title=_mgfTitle(p,groupIdx), mast=g.filter(w=>isMasteredKotoba(w)).length;
  _mgShell({crumbL:'ANKI ATTACK / MANAGE / FREE',title:ipEsc(title),glyph:isJP?'語':'K',backId:'btn-back-mkf',cls:'mg-free'+(String(title).length>9?' mg-long':''),
    onBack:()=>_mgBack(renderManageGrubFree),rerender:()=>_mgfKotobaRender(groupIdx),
    tools:`<div class="mm-seg"><button id="btn-rename-grub-inline">✎ ${L('RENAME','改名')}</button></div>`,
    summary:([{v:String(g.length),l:L('KOTOBA','単語')},{v:String(mast),l:L('MASTERED','習得')},{v:'#'+(groupIdx+1),l:L('GRUB','グループ')}]),
    body:ipSec('01',L('GRUB','グループ'),ipEsc(currentProfile))+_mgCapHtml(g,0)
      +ipSec('02',L('ADD KOTOBA','単語を追加'))+_mgAddForm('-free','addf')
      +ipSec('03',L('KOTOBA LIST','単語一覧'),`${g.length}`)+_mgListHtml(g,0,groupIdx),
    ticker:'FREE GRUB // '+g.length+' KOTOBA',
    onClick:function(e){
      let t=e.target, el;
      if((el=t.closest('[data-mg-rm]'))){ let a=el.getAttribute('data-mg-rm').split(':'); _mgRemoveWord(+a[0],+a[1],()=>_mgfKotobaRender(groupIdx)); return; }
      if(t.closest('#btn-save-kotoba-free')) addKotobaToFreeGroup(groupIdx);
    }});
  let rn=document.getElementById('btn-rename-grub-inline'); if(rn) rn.addEventListener('click',()=>renameFreeGrubTitle(groupIdx,true));
  let ar=document.getElementById('inp-arti-free'); if(ar) ar.addEventListener('keydown',e=>{ if(e.key==='Enter') addKotobaToFreeGroup(groupIdx); });
}

function addKotobaToFreeGroup(groupIdx){
  const L=_mgL;
  let kanji=(document.getElementById('inp-kanji-free').value||'').trim();
  let hira=(document.getElementById('inp-hira-free').value||'').trim();
  let arti=(document.getElementById('inp-arti-free').value||'').trim();
  if(!kanji||!arti){ _mgErr(L('KANJI AND MEANING ARE REQUIRED','漢字と意味は必須です')); return; }
  let meta=_readWordMetaForm('addf');
  const save=function(){
    let groups=getProfileGroups(currentProfile);
    while(groups.length<=groupIdx) groups.push([]);
    groups[groupIdx].push(makeWordObj(kanji,hira,arti,meta));
    syncWordsFromGroups(currentProfile); saveAll();
    _mgfKotobaRender(groupIdx);
    _bkToast(L('✓ KOTOBA ADDED','✓ 追加しました'));
    let f=document.getElementById('inp-kanji-free'); if(f) f.focus();
  };
  let locations=findKanjiLocations(kanji);
  if(locations.length){
    ipConfirm({title:L('ALREADY EXISTS','既に存在します'),sub:kanji,ok:L('SAVE ANYWAY','それでも保存'),
      body:locations.map(l=>`<div class="bk-rw"><span>${L('IN','場所')}</span><b>${ipEsc(_mgfLoc(l))}</b></div>`).join(''),
      warn:L('SAVE IT IN THIS GRUB ANYWAY?','このグループにも保存しますか？'),onOk:save});
    return;
  }
  save();
}
