function handleCsvFileSelected(){
  let f=document.getElementById("csvfile").files[0];
  let el=document.getElementById("csvFilename");
  if(el&&f)el.textContent="// "+f.name+" //";
}
function createProfileCSV(){
  let name=document.getElementById("pname").value.trim(),file=document.getElementById("csvfile").files[0];
  if(!name||!file)return alert("Fill profile name & choose a CSV file");
  if(isReservedProfileName(name))return alert(L3('N1–N5 are reserved for built-in vocabulary. Please choose another name.','N1〜N5は組み込み単語の名前です。別の名前にしてください。','Nama N1–N5 dipakai oleh kosakata bawaan. Pilih nama lain.'));
  let r=new FileReader();
  r.onload=e=>{
    let data=parseKotobaLines(e.target.result);
    if(!data.length)return alert("No valid data found in CSV! (Check that it has at least Kanji,Furigana,Arti columns (optional: Penjelasan, Grub Kanji, Jenis, Kode Mirip) separated by comma, semicolon, or tab.)");
    profiles[name]={words:data,xp:0};saveAll();_newOperatorStep='closed';renderProfile();
  };
  r.onerror=()=>alert("Could not read that file — please try again.");
  r.readAsText(file,'utf-8');
}
function createProfileText(){
  let name=document.getElementById("pname").value.trim(),text=document.getElementById("txtImport").value.trim();
  if(!name||!text)return alert("Fill name & text");
  if(isReservedProfileName(name))return alert(L3('N1–N5 are reserved for built-in vocabulary. Please choose another name.','N1〜N5は組み込み単語の名前です。別の名前にしてください。','Nama N1–N5 dipakai oleh kosakata bawaan. Pilih nama lain.'));
  let data=parseKotobaLines(text);
  if(!data.length)return alert("Invalid text!");
  profiles[name]={words:data,xp:0};saveAll();_newOperatorStep='closed';renderProfile();
}
function createFreeModeProfile(){
  let isJP=appLang==='jp';
  let name=(document.getElementById("pnameFree").value||"").trim();
  if(!name)return alert(isJP?'プロフィール名を入力してください。':'Enter a profile name.');
  if(profiles[name]||isReservedProfileName(name))return alert(isReservedProfileName(name)?L3('N1–N5 are reserved for built-in vocabulary. Please choose another name.','N1〜N5は組み込み単語の名前です。別の名前にしてください。','Nama N1–N5 dipakai oleh kosakata bawaan. Pilih nama lain.'):L3('That name is already taken.','その名前は既に使われています。','Nama tersebut sudah digunakan.'));
  profiles[name]={words:[],groups:[],groupTitles:[],freeMode:true,xp:0};
  saveAll();
  currentProfile=name;
  words=[];
  _newOperatorStep='closed';
  renderManageGrubFree();
}
function deleteProfileMenu(){
  let names=Object.keys(profiles).filter(n=>profiles[n]&&!profiles[n].builtin);   // kosakata bawaan tidak bisa dihapus
  if(!names.length)return alert(L3('No custom groups available to delete.','削除できるカスタムがありません。','Belum ada Custom Grub yang bisa dihapus.'));
  let listHtml=names.map((n,i)=>`<button id="del-prof-${i}" data-name="${n.replace(/"/g,'&quot;')}">${n}</button>`).join('');
  app.innerHTML=`<div class="container"><div class="ark-header"><button id="btn-back-del" class="back">${t('back')}</button><div class="ark-title">${appLang==='jp'?'プロフィール <span>削除</span>':'Remove <span>Profile</span>'}</div></div><div class="ark-section">${appLang==='jp'?'削除するプロフィールを選択':'SELECT TO REMOVE'}</div>${listHtml}<button id="btn-cancel-del" style="border-color:var(--border);color:var(--text-dim);justify-content:center;margin-top:10px;">✕ ${appLang==='jp'?'キャンセル':'CANCEL'}</button></div>`;
  document.getElementById("btn-back-del").addEventListener("click", function(){ if(typeof window._kotobaGoBack==="function") window._kotobaGoBack(); else renderProfile(); });
  document.getElementById("btn-cancel-del").addEventListener("click", renderProfile);
  names.forEach((n,i)=>{
    let btn=document.getElementById("del-prof-"+i);
    if(btn) btn.addEventListener("click", ()=>deleteProfile(n));
  });
}
function deleteProfile(name){if(isBuiltinProfile(name)){renderProfile();return;}if(confirm(`Remove "${name}"?`)){delete profiles[name];saveAll();}renderProfile();}
let _learnedLvlFilter = lsGet('learnedLvlFilter', ['N5','N4','N3','N2','N1']);

/* Mengumpulkan seluruh kosakata dari semua profil yang sudah berstatus learn (pernah dijawab benar / ada score learn) */
function getGlobalLearnedKotobaList(){
  let seen = new Set();
  let list = [];
  let allNames = Object.keys(profiles);
  allNames.forEach(n => {
    let p = profiles[n];
    if(!p || !Array.isArray(p.words) || p.isLearnedPool) return;
    let profLvl = String(n).toUpperCase().match(/^N[1-5]$/) ? String(n).toUpperCase() : null;
    p.words.forEach(w => {
      if(!w || !w.kanji || seen.has(w.kanji)) return;
      let isLearned = (w.correct || 0) > 0 || isCoreDataKotoba(w) || isMasteredKotoba(w);
      if(isLearned){
        seen.add(w.kanji);
        if(!w.lvl && profLvl) w.lvl = profLvl;
        list.push(w);
      }
    });
  });
  return list;
}

function selectLearnedProfile(){
  let allLearned = getGlobalLearnedKotobaList();
  profiles['LEARNED POOL'] = {
    words: allLearned,
    isLearnedPool: true,
    builtin: true,
    xp: 0
  };
  currentProfile = 'LEARNED POOL';
  _dailyReviewProfileOverride = null;
  words = [...allLearned];
  renderGroup();
}

function selectProfile(name){
  let p=profiles[name];
  if(!p||typeof p!=='object'){alert("Profile data is missing or corrupt. Please re-import.");renderProfile();return;}
  if(!Array.isArray(p.words)) p.words=[];
  currentProfile=name;
  _dailyReviewProfileOverride=null; // an explicit deploy always wins over any stale Daily Review Mission picker choice
  // Migrate flat words to groups structure if not already done
  getProfileGroups(name);
  words=[...p.words];renderGroup();
}

/* ── GROUP ── */
let _missionSize = (typeof lastMissionSize==='number')?lastMissionSize:25; // current selected size pill: 25 | 50 | 0=all | -1=custom | -2=grouppick

/* ── KOTOBA SEARCH (Group Select) ──
   Given a word's index in the flat `words` array for the current profile,
   figure out which "block"/grub it lives in — fixed 25-unit blocks for
   classic profiles, or the real variable-size grub for Free Mode profiles —
   so a search hit can jump straight into that block's Word List. */
function _wordBlockRangeForIndex(idx){
  let isFreeMode=!!(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode);
  if(isFreeMode){
    let fgroups=getProfileGroups(currentProfile);
    let offset=0;
    for(let gi=0;gi<fgroups.length;gi++){
      let g=fgroups[gi];
      if(idx>=offset&&idx<offset+g.length) return {start:offset,end:offset+g.length,groupIdx:gi};
      offset+=g.length;
    }
    return {start:0,end:words.length,groupIdx:0};
  }
  let size=25;
  let start=Math.floor(idx/size)*size;
  return {start,end:Math.min(start+size,words.length),groupIdx:Math.floor(idx/size)};
}
function _wordGroupLabelForIndex(idx){
  let range=_wordBlockRangeForIndex(idx);
  let isFreeMode=!!(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode);
  if(isFreeMode){
    let ftitles=(profiles[currentProfile]&&profiles[currentProfile].groupTitles)||[];
    return ftitles[range.groupIdx]||(L3('Group ','グループ ','Grub ')+(range.groupIdx+1));
  }
  return (range.start+1)+'\u2013'+range.end;
}
// Jump straight from a Group Select search hit into that word's Intelligence
// Briefing entry — sets the same navigation state selectBlock() would, then
// scrolls to and briefly highlights the matching row.
function jumpToKotobaBriefing(kanji,idxOverride){
  let idx=(idxOverride!=null&&words[idxOverride]&&words[idxOverride].kanji===kanji)?idxOverride:words.findIndex(w=>w.kanji===kanji);
  if(idx<0) return;
  let range=_wordBlockRangeForIndex(idx);
  isCustomMode=false; currentBlockStart=range.start; currentBlockEnd=range.end;
  renderCurrentStepKotoba();
  let localIdx=idx-range.start;
  setTimeout(()=>{ if(typeof _bfFocusWord==='function') _bfFocusWord(localIdx); },80);   // buka + sapu cyan baris kata itu
}

/* ══════════════════════════════════════════════════════════
   GROUP SELECT (Pilih Grup) — gaya "Industrial Instrument Panel" (KOTOBA-UI-GUIDE.md §15, css/theme-group.css)
   Judul = nama operator (morph dari tile operator di renderProfile). Urutan seksi:
     01 SEARCH · 02 VIEW / FILTER · 03 QUESTION COUNT · 04 isi sesuai ukuran (blok / grub / jumlah / semua)
   Render ulang internal (ukuran, filter, tampilan, bahasa, SHOW MORE) lewat msRerender() → renderGroup() tanpa menambah back-stack.
   State: _missionSize, window._gsN (jumlah blok tampil), window._gsSel (Set id grup terpilih), window._msSwapNext.
   ══════════════════════════════════════════════════════════ */
function renderGroup(mSize){
  if(mSize!==undefined&&mSize!==_missionSize){ _missionSize=mSize; window._gsN=GS_PAGE; window._gsSel=new Set(); }
  isCustomMode=false;
  const isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let isLPool=!!(currentProfile==='LEARNED POOL'||(profiles[currentProfile]&&profiles[currentProfile].isLearnedPool));
  if(isLPool){
    if(!Array.isArray(_learnedLvlFilter)||!_learnedLvlFilter.length) _learnedLvlFilter=['N5','N4','N3','N2','N1'];
  }
  let baseWords = isLPool ? words.filter(w=>!w.lvl||_learnedLvlFilter.includes(w.lvl)) : words;
  let total=baseWords.length;
  let isFree=!!(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode);
  if(isFree&&(_missionSize===25||_missionSize===50)) _missionSize=-3;     // free mode tidak punya pill 25/50 — pakai Normal
  if(!isFree&&_missionSize===-3) _missionSize=25;                         // sebaliknya: profil biasa tidak punya Normal(free)
  if(!window._gsN) window._gsN=GS_PAGE;
  if(!(window._gsSel instanceof Set)) window._gsSel=new Set();

  msEnsureFilterScope();
  let filtered=msFilterActive();
  let pool=filtered?baseWords.filter(msMatchWord):baseWords;          // kata yang dipakai (hasil filter bila aktif)
  let ptotal=pool.length;
  window._msBlocks=[]; window._msCardWords={};
  let list=missionView==='list', simple=missionView==='simple';
  let gridCls='mm-list '+(list?'gs-lv':simple?'gs-sm':'gs-tl');
  let noMatch=(filtered&&!ptotal)?`<div class="mm-list">${ipTile({label:L('NO MATCH','該当なし'),locked:true,wide:true,wm:'search',sub:L('NO KOTOBA MATCH THIS FILTER','条件に合う単語がありません')})}</div>`:'';
  let grubTitle=(ft,gi)=>ft[gi]||((isJP?'グループ ':'Grub ')+(gi+1));
  let num=n=>String(n).padStart(2,'0');

  /* ── entri blok untuk mode 25 / 50 / Normal(free) / Group ── */
  let entries=[];                                      // {title,words,start,end}
  if(_missionSize===25||_missionSize===50){
    for(let s=0;s<ptotal;s+=_missionSize){ let e=Math.min(s+_missionSize,ptotal); entries.push({title:(s+1)+'–'+e,words:pool.slice(s,e),start:s,end:e}); }
  } else if(isFree&&(_missionSize===-3||_missionSize===-2)){
    let fg=getProfileGroups(currentProfile),ft=(profiles[currentProfile]&&profiles[currentProfile].groupTitles)||[],off=0;
    fg.forEach((g,gi)=>{ let s=off,e=off+g.length; off=e; let gw=filtered?g.filter(msMatchWord):g; if(!gw.length) return;
      entries.push({title:grubTitle(ft,gi),words:gw,start:s,end:e,of:g.length}); });
  } else if(_missionSize===-2){
    for(let s=0;s<ptotal;s+=25){ let e=Math.min(s+25,ptotal); entries.push({title:(s+1)+'–'+e,words:pool.slice(s,e),start:s,end:e}); }
  }
  entries.forEach(en=>{ en.gid='grp-'+en.start+'-'+en.end; window._msCardWords[en.gid]=en.words; });
  /* ── filter STATUS GRUB (hanya untuk mode yang membentuk blok/grub: 25 · 50 · Normal · Group) ── */
  let grpAvail=(_missionSize===25||_missionSize===50||_missionSize===-3||_missionSize===-2);
  let grpInfo={avail:grpAvail,counts:{},total:0,shown:0,on:false};
  if(grpAvail){
    let ap=msGrpApply(entries,filtered);
    grpInfo.counts=ap.counts; grpInfo.total=ap.total; grpInfo.on=msGrpActive();
    if(grpInfo.on){ entries=ap.list; if(!entries.length) noMatch=`<div class="mm-list">${ipTile({label:L('NO MATCH','該当なし'),locked:true,wide:true,wm:'search',sub:L('NO GRUB FITS THIS STATUS FILTER','この条件に合うグループはありません')})}</div>`; }
    grpInfo.shown=entries.length;
  }
  let blockCount=entries.length;
  window._msCtx={grp:grpInfo,ptotal,blockCount:filtered?blockCount:undefined};   // dibaca popup filter
  let shown=entries.slice(0,window._gsN), left=entries.length-shown.length;

  /* ── 04 / isi sesuai ukuran ── */
  let secTitle='',secRight='',blockContent='';
  let moreBtn=left>0?`<button class="mm-btn ghost gs-more" id="gs-more">+ ${L('SHOW MORE','もっと見る')} <em style="font-style:normal;color:var(--mm-dim);">+${Math.min(GS_PAGE,left)} · ${fmtNum(left)} ${L('LEFT','残り')}</em></button>`:'';
  if(_missionSize===-2){
    secTitle=L('SELECT GROUPS','グループを選択'); secRight=fmtNum(blockCount);
    let tiles=shown.map((en,i)=>msPickTile({gid:en.gid,idx:num(i+1),title:en.title,words:en.words,pct:getPoolProgress(en.words).pct,on:window._gsSel.has(en.gid),cleared:(en.start!=null&&en.end!=null&&!filtered&&!isLPool)?ftIsCleared(en.start,en.end):false})).join('');
    blockContent=(noMatch||(tiles?`<div class="${gridCls}">${tiles}</div>`:`<div class="mm-list">${ipTile({label:L('EMPTY','空'),locked:true,wide:true,wm:'grid',sub:L('NO GRUBS YET — ADD SOME KOTOBA FIRST','単語を追加してください')})}</div>`))+moreBtn;
  } else if(_missionSize===-1){
    let max=ptotal;
    if(!window._customAmtInline) window._customAmtInline=Math.min(10,max);
    window._customAmtInline=Math.max(1,Math.min(max||1,window._customAmtInline));
    let v=window._customAmtInline, pc=max>1?Math.round((v-1)/(max-1)*100):0;
    secTitle=L('SET UNIT COUNT','出題数を設定'); secRight='MAX '+fmtNum(max);
    blockContent=max?`<div class="mm-cell"><div class="mm-panel mm-ctl gs-amt">
        <div class="mm-ctl-h"><span>${L('UNIT COUNT','出題数')}</span><b id="amtDisplay">${v}</b></div>
        <div class="gs-step"><button data-action="stepAmt:-10">−10</button><button data-action="stepAmt:-1">−1</button><button data-action="stepAmt:1">+1</button><button data-action="stepAmt:10">+10</button></div>
        <input type="range" class="mm-range" id="amtSlider" min="1" max="${max}" value="${v}" style="background:linear-gradient(90deg,#14a8d8 ${pc}%,#c1c4c1 ${pc}%)" aria-label="${L('Unit count','出題数')}">
        <div class="mm-ctl-f"><span>1</span><span>${fmtNum(max)}</span></div>
      </div></div>
      <button class="mm-btn dark" data-action="startCustomAmount">${ipIcon('play')} ${L('PLAY','プレイ')}</button>`:noMatch;
  } else if(_missionSize===0){
    secTitle=L('PLAY ALL','すべてプレイ'); secRight=fmtNum(ptotal)+' '+L('WORDS','語');
    blockContent=ptotal?`<div class="mm-list">${ipTile({idx:'01',label:L('PLAY ALL','すべてプレイ'),dark:true,wide:true,wm:'play',
        sub:isJP?`全 ${fmtNum(ptotal)} 単語をシャッフル`:`ALL ${fmtNum(ptotal)} WORDS — SHUFFLED`,attr:`data-action="${(filtered||isLPool)?'startPoolAll':'startAll'}"`})}</div>`:noMatch;
  } else {
    let isBlk=_missionSize===25||_missionSize===50;
    secTitle=isBlk?L('SELECT BLOCK','ブロックを選択'):L('SELECT A GRUB','グループを選択');
    secRight=isBlk?_missionSize+' '+L('UNITS','問')+' · '+fmtNum(blockCount):fmtNum(blockCount);
    let tiles=shown.map((en,i)=>{
      let bp=getPoolProgress(en.words), action, played=false, cleared=false;
      if(filtered||isLPool) action='selectPoolBlock:'+(window._msBlocks.push(en.words)-1);
      else{ action='selectBlock:'+en.start+':'+en.end; played=!!playedGroups[currentProfile+'-'+en.start+'-'+en.end]; cleared=ftIsCleared(en.start,en.end); }
      return msBlockTile({action,gid:en.gid,idx:num(i+1),title:en.title,words:en.words,pct:bp.pct,avg:bp.avg,played,cleared,att:en.st?en.st.att:0,acc:en.st?en.st.acc:null});
    }).join('');
    blockContent=(noMatch||(tiles?`<div class="${gridCls}">${tiles}</div>`:`<div class="mm-list">${ipTile({label:L('EMPTY','空'),locked:true,wide:true,wm:'grid',sub:L('NO GRUBS YET — ADD SOME KOTOBA FIRST','単語を追加してください')})}</div>`))+moreBtn;
  }

  /* ── ukuran deploy: pills (aktif = terisi) ── */
  let sizes=isFree
    ?[[-3,L('NORMAL','ノーマル')],[0,L('ALL','全部')],[-2,L('GROUP','グループ')],[-1,L('CUSTOM','カスタム')]]
    :[[25,'25'],[50,'50'],[0,L('ALL','全部')],[-1,L('CUSTOM','カスタム')],[-2,L('GROUP','グループ')]];

  /* ── ringkasan ── */
  let mastered=baseWords.filter(w=>isMasteredKotoba(w)).length;
  let playedN=Object.keys(playedGroups||{}).filter(k=>k.indexOf(currentProfile+'-')===0).length;
  let cn=v=>`<span data-n="${v}">${fmtNum(v)}</span>`;
  let summary=([{v:cn(total),l:L('KOTOBA','単語')},{v:cn(mastered),l:L('MASTERED','習得')},{v:cn(playedN),l:L('PLAYED','挑戦済')}]);

  let pname=String(currentProfile==null?'—':currentProfile);
  let manage=isLPool
    ?`<div class="gs-lock">${mmIcon('lock')} ${L('SMART LEARNED POOL — SYNCED ACROSS ALL PROFILES','全プロフィールの学習済み単語から自動集約')}</div>`
    :(isBuiltinProfile(currentProfile)
      ?`<div class="gs-lock">${mmIcon('lock')} ${L('BUILT-IN VOCAB IS READ-ONLY — ADD YOUR OWN VIA CUSTOM GRUB','組み込み単語は編集できません（自作単語は Custom Grub で）')}</div>`
      :`<div class="gs-lock" style="border-top:0;padding-top:0;"></div><button class="mm-btn ghost" data-action="renderManageGrub">${ipIcon('edit')} <span class="gs-ml">${L('MANAGE GROUPS &amp; KOTOBA','グループ・単語を管理')}</span></button>`);

  let lvlFilterHtml='';
  if(isLPool){
    let lvls=['N5','N4','N3','N2','N1'];
    let pills=lvls.map(l=>{
      let on=_learnedLvlFilter.includes(l);
      let count=words.filter(w=>(w.lvl||'N5')===l).length;
      return `<button type="button" class="mm-pill${on?' on':''}" data-glvl="${l}">${l}<b>${fmtNum(count)}</b></button>`;
    }).join('');
    lvlFilterHtml=`<div class="mm-sec" style="margin:10px 0 5px;"><span>${L('JLPT LEVEL FILTER','レベル絞込 (N1〜N5)')}</span><em style="font-style:normal;color:var(--mm-dim);font-size:10px;">${_learnedLvlFilter.join(', ')}</em></div>
    <div class="mm-pills" id="lpool-lvl-row" style="margin:0 0 10px;">${pills}</div>`;
  }

  let hadRoot=!!document.querySelector('.gs-root');
  let swap=!!window._msSwapNext; window._msSwapNext=false;
  app.innerHTML=`<div class="mm-root st-root gs-root${isJP?' mm-jp':''}${pname.length>9?' gs-long':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:summary,crumbL:'ANKI ATTACK / GROUP SELECT',crumbR:'INDEX',title:ipEsc(pname),em:L('GROUP','グループ'),glyph:isJP?'選':'G',backId:'btn-back-group',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    <div class="gs-vrow"><button class="mm-btn ghost gs-vocab" id="btn-gs-vocab">${ipIcon('list')} <span>${L('VIEW ALL KOTOBA','全単語を見る')}</span> <em style="font-style:normal;color:var(--mm-dim);margin-left:auto;">${fmtNum(total)}</em></button><button class="mm-btn dark gs-vsearch" id="btn-gs-search" aria-label="${L('Search kotoba','コトバ検索')}">${ipIcon('search')}</button></div>
    ${lvlFilterHtml}
    ${_customGrubBarHtml()}
    ${ipSec('01',L('VIEW · FILTER · COUNT','表示・絞込・出題数'))}
    ${msControlsHtml(isJP,baseWords,ptotal,filtered?blockCount:undefined,grpInfo,sizes)}
    <div class="gs-body">
      ${ipSec('02',secTitle,secRight)}
      ${blockContent}
      ${manage}
    </div>
    ${ipFooter('GROUP SELECT // '+fmtNum(total)+' KOTOBA')}
  </div></div>`;
  ipEnter();

  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    let root=document.querySelector('.gs-root'); root.classList.add('gs-swap');
    [...root.querySelectorAll('.gs-body>*, .gs-body .mm-cell')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,9)*45)+'ms'));
    setTimeout(()=>root.classList.remove('gs-swap'),900);
  }
  _stCountUp();

  /* ── event (id lama dipertahankan) ── */
  document.getElementById('btn-back-group').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderProfile(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); msRerender(false); });
  /* VIEW ALL KOTOBA: daftar seluruh kosakata grup ini (halaman Vocab Database terkunci ke profil ini) */
  document.getElementById('btn-gs-vocab').addEventListener('click',()=>{
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    window._klFromGroup=true; window._ipEnterNext=true; renderKotoba();
  });
  let cgrubBtn=document.getElementById('btn-open-cgrub');
  if(cgrubBtn) cgrubBtn.addEventListener('click',()=>{
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    openCustomGrubsPopup();
  });
  document.querySelectorAll('[data-gs-size]').forEach(b=>b.addEventListener('click',()=>{
    let v=parseInt(b.dataset.gsSize); if(v===_missionSize) return;
    if(typeof lastMissionSize!=='undefined'){ lastMissionSize=v; saveAll(); }
    let y=window.scrollY||0; window._msSwapNext=true; renderGroup(v); window.scrollTo(0,y);
  }));
  msWireControls();
  if(isLPool){
    document.querySelectorAll('#lpool-lvl-row [data-glvl]').forEach(btn=>{
      btn.addEventListener('click',function(){
        let l=this.getAttribute('data-glvl');
        if(!Array.isArray(_learnedLvlFilter)) _learnedLvlFilter=['N5','N4','N3','N2','N1'];
        if(_learnedLvlFilter.includes(l)){
          if(_learnedLvlFilter.length>1) _learnedLvlFilter=_learnedLvlFilter.filter(x=>x!==l);
        } else {
          _learnedLvlFilter.push(l);
        }
        _lsSet('learnedLvlFilter',_learnedLvlFilter);
        renderGroup();
      });
    });
  }
  /* ── hold click (long-press) pada blok grub → popup daftar kosakata grup ── */
  if(typeof window._gsHoldCleanup==='function'){ window._gsHoldCleanup(); window._gsHoldCleanup=null; }
  window._gsHoldActive=false;
  window._gsHoldSuppressUntil=0;
  let gsBody=document.querySelector('.gs-body');
  if(gsBody){
    const HOLD_MS=420, MOVE_SLOP=16;
    const TILE_SEL='.gs-blk .mm-tile[data-gid], .gs-pick .mm-tile[data-gid]';
    let holdTid=null, holdTile=null, activePid=null, sx=0, sy=0;
    const cancelHold=()=>{
      if(holdTid){ clearTimeout(holdTid); holdTid=null; }
      if(holdTile){ holdTile.classList.remove('gs-holding'); holdTile=null; }
      activePid=null;
    };
    const onMove=e=>{
      if(!holdTid||(activePid!=null&&e.pointerId!==activePid)) return;
      if(Math.hypot(e.clientX-sx,e.clientY-sy)>MOVE_SLOP) cancelHold();
    };
    const onUp=e=>{
      if(activePid!=null&&e.pointerId!=null&&e.pointerId!==activePid) return;
      cancelHold();
      if(window._gsHoldActive){
        window._gsHoldActive=false;
        window._gsHoldSuppressUntil=Date.now()+450;
      }
    };
    const onBlur=()=>{
      cancelHold();
      if(window._gsHoldActive){
        window._gsHoldActive=false;
        window._gsHoldSuppressUntil=Date.now()+450;
      }
    };
    window.addEventListener('pointermove',onMove,{passive:true});
    window.addEventListener('pointerup',onUp,{passive:true});
    window.addEventListener('pointercancel',onUp,{passive:true});
    window.addEventListener('blur',onBlur,{passive:true});
    window._gsHoldCleanup=()=>{
      cancelHold();
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('pointerup',onUp);
      window.removeEventListener('pointercancel',onUp);
      window.removeEventListener('blur',onBlur);
    };
    gsBody.addEventListener('pointerdown',e=>{
      if(e.isPrimary===false) return;
      if(e.pointerType==='mouse'&&e.button!==0) return;
      let tile=e.target&&e.target.closest?e.target.closest(TILE_SEL):null;
      if(!tile||!tile.dataset.gid) return;
      window._gsHoldActive=false;
      cancelHold();
      holdTile=tile; activePid=e.pointerId; sx=e.clientX; sy=e.clientY;
      tile.classList.add('gs-holding');
      holdTid=setTimeout(()=>{
        holdTid=null;
        let t=holdTile; holdTile=null;
        if(t) t.classList.remove('gs-holding');
        if(!t||!t.dataset.gid) return;
        window._gsHoldActive=true;
        window._gsHoldSuppressUntil=Date.now()+900;
        if(typeof kotobaHaptic==='function') kotobaHaptic(true);
        openGroupKotobaPopup(t.dataset.gid, t.dataset.gtitle||'');
      },HOLD_MS);
    },{passive:true});
    ['contextmenu','dragstart'].forEach(ev=>gsBody.addEventListener(ev,e=>{
      if(e.target&&e.target.closest&&e.target.closest(TILE_SEL)) e.preventDefault();
    }));
    gsBody.addEventListener('click',e=>{
      if(window._gsHoldActive||Date.now()<(window._gsHoldSuppressUntil||0)){
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
      }
    },true);
  }

  /* ── morph: tile blok / FULL DEPLOY → Pilih Mode (label tile terbang jadi judul COMBAT; tombol non-tile tetap lewat dispatcher) ── */
  document.querySelectorAll('.gs-body .mm-tile[data-action]').forEach(b=>{
    let a=b.getAttribute('data-action').split(':'), k=a[0], go=null;
    if(k==='selectBlock') go=()=>selectBlock(parseInt(a[1]),parseInt(a[2]));
    else if(k==='selectPoolBlock') go=()=>selectPoolBlock(parseInt(a[1]));
    else if(k==='startAll') go=()=>startAll();
    else if(k==='startPoolAll') go=()=>startPoolAll();
    if(go) b.addEventListener('click',function(e){
      if(window._gsHoldActive||Date.now()<(window._gsHoldSuppressUntil||0)){ e.preventDefault(); e.stopPropagation(); return; }
      e.stopPropagation(); ipMorphNavigate(b,go);
    },true);
  });
  let more=document.getElementById('gs-more');
  if(more) more.addEventListener('click',()=>{ window._gsN+=GS_PAGE; msRerender(false); });

  /* MANAGE GROUPS & KOTOBA: morph label tombol → judul halaman (free mode ke daftar grub free) */
  let mg=document.querySelector('.gs-root [data-action="renderManageGrub"]');
  if(mg) mg.addEventListener('click',function(e){
    e.stopPropagation();
    ipMorphNavigate(mg,function(){ (profiles[currentProfile]&&profiles[currentProfile].freeMode)?renderManageGrubFree():renderManageGrub(); },mg.querySelector('.gs-ml'));
  },true);

  /* ── ikon cari (samping VIEW ALL KOTOBA): popup cari kotoba profil ini, ketuk hasil → Word List kata itu ── */
  document.getElementById('btn-gs-search').addEventListener('click',()=>{
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    ipSearchModal({
      title:L('SEARCH KOTOBA','コトバ検索'), sub:pname,
      search:q=>{ let h=[]; words.forEach((w,i)=>{ if(ipWordMatch(w,q)) h.push({w,i,tag:_wordGroupLabelForIndex(i)}); }); return h; },
      onPick:h=>jumpToKotobaBriefing(h.w.kanji,h.i)
    });
  });

  /* ── jumlah kustom: slider ── */
  let slider=document.getElementById('amtSlider');
  if(slider) slider.addEventListener('input',function(){ syncSlider(this.value); });

  /* ── Group Pick: ketuk tile = pilih (tile menggelap + centang); selesai = DEPLOY atau + GRUB ── */
  if(_missionSize===-2){
    let dep=document.getElementById('btn-cgp-deploy');
    let sav=document.getElementById('btn-cgp-save-custom');
    let refresh=()=>{
      let n=window._gsSel.size;
      if(dep) dep.disabled=!n;
      if(sav) sav.disabled=!n;
      let dt=document.getElementById('gs-dep-t');
      if(dt) dt.textContent=L3('PLAY','プレイ','PLAY')+(n?' · '+n:'');
    };
    document.querySelectorAll('.gs-pick .mm-tile').forEach(b=>b.addEventListener('click',e=>{
      if(window._gsHoldActive||Date.now()<(window._gsHoldSuppressUntil||0)){ e.preventDefault(); e.stopPropagation(); return; }
      e.stopPropagation(); let gid=b.dataset.gid, on=!window._gsSel.has(gid);
      if(on) window._gsSel.add(gid); else window._gsSel.delete(gid);
      b.classList.toggle('dark',on); b.setAttribute('aria-pressed',on); b.querySelector('.gs-ck').classList.toggle('on',on);
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      refresh();
    }));
    if(sav) sav.addEventListener('click',()=>{
      if(!window._gsSel.size) return;
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      let pickedKeys=[];
      entries.forEach(en=>{
        if(window._gsSel.has(en.gid)){
          pickedKeys.push(isFree?('free:'+en.title):(en.start+'-'+en.end));
        }
      });
      openCustomGrubEditorModal({ preselectedKeys:pickedKeys });
    });
    if(dep) dep.addEventListener('click',()=>{
      if(!window._gsSel.size) return;
      isCustomMode=true; customPool=[];
      entries.forEach(en=>{ if(window._gsSel.has(en.gid)) customPool.push(...en.words); });
      sessionPool=[...customPool]; sessionWords=shuffle([...customPool]); sessionSourceWords=[...sessionWords]; currentStepAmount=sessionWords.length; window._skipCustomKotobaOnce=false; renderMode();
    });
  }
}

/* ══════════ CUSTOM GRUB SHORTCUTS (kombinasi blok grup tersimpan) ══════════ */
function _isLPoolCurrent(){
  return !!(currentProfile==='LEARNED POOL'||(profiles[currentProfile]&&profiles[currentProfile].isLearnedPool));
}
function _getCustomGrubList(){
  if(_isLPoolCurrent()){
    if(!Array.isArray(globalProfile.learnedCustomGrubs)) globalProfile.learnedCustomGrubs=[];
    return globalProfile.learnedCustomGrubs;
  }
  let p=currentProfile&&profiles[currentProfile];
  if(!p) return [];
  if(!Array.isArray(p.customGroupShortcuts)) p.customGroupShortcuts=[];
  return p.customGroupShortcuts;
}
function _setCustomGrubList(list){
  let clean=Array.isArray(list)?list:[];
  if(_isLPoolCurrent()) globalProfile.learnedCustomGrubs=clean;
  else if(currentProfile&&profiles[currentProfile]) profiles[currentProfile].customGroupShortcuts=clean;
}
function _allPickableGroupBlocks(){
  let isLPool=_isLPoolCurrent();
  let lvls=(Array.isArray(_learnedLvlFilter)&&_learnedLvlFilter.length)?_learnedLvlFilter:['N5','N4','N3','N2','N1'];
  let base=isLPool?words.filter(w=>!w.lvl||lvls.includes(w.lvl)):words;
  let isFree=!!(currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode);
  let out=[];
  if(isFree){
    let fg=getProfileGroups(currentProfile), ft=(profiles[currentProfile]&&profiles[currentProfile].groupTitles)||[], off=0;
    fg.forEach((g,gi)=>{
      let title=ft[gi]||((appLang==='jp'?'グループ ':'Grub ')+(gi+1));
      let s=off, e=off+g.length; off=e;
      out.push({ key:'free:'+title, title, start:s, end:e, isFree:true, words:g });
    });
  } else {
    for(let s=0;s<base.length;s+=25){
      let e=Math.min(s+25,base.length);
      out.push({ key:s+'-'+e, title:(s+1)+'–'+e, start:s, end:e, isFree:false, words:base.slice(s,e) });
    }
  }
  return out;
}
function _resolveCustomGrub(sc, allBlocks){
  let blocks=allBlocks||_allPickableGroupBlocks();
  let byKey=new Map(blocks.map(b=>[b.key,b]));
  let matched=[], seenWord=new Set(), wordList=[];
  (sc&&sc.blocks||[]).forEach(b=>{
    let k=typeof b==='string'?b:(b.key||(b.isFree?('free:'+(b.title||'')):(b.start+'-'+b.end)));
    let blk=byKey.get(k);
    if(!blk&&typeof b==='object'&&b){
      blk=blocks.find(x=>(b.title&&x.title===b.title)||(b.start!=null&&x.start===b.start&&x.end===b.end));
    }
    if(blk){
      matched.push(blk);
      (blk.words||[]).forEach(w=>{
        let wk=w&&w.kanji?w.kanji:null;
        if(wk){ if(!seenWord.has(wk)){ seenWord.add(wk); wordList.push(w); } }
        else wordList.push(w);
      });
    }
  });
  return { matched, words:wordList };
}
function _customGrubBarHtml(){
  let list=_getCustomGrubList();
  let sub=list.length
    ?(list.length+' '+L3('SAVED SHORTCUTS','件のショートカット','SHORTCUT TERSIMPAN'))
    :L3('SAVE GROUP COMBOS FOR QUICK PLAY','グループの組み合わせを保存','SIMPAN KOMBINASI GRUP');
  return `<button type="button" class="gs-cgrub-bar" id="btn-open-cgrub">
    <span class="gs-cgrub-ico">★</span>
    <span class="gs-cgrub-txt">
      <b>${L3('CUSTOM GRUB','カスタムグループ','CUSTOM GRUB')}</b>
      <i>${sub}</i>
    </span>
    <span class="gs-cgrub-cnt" id="gs-cgrub-cnt">${list.length}</span>
    <span class="gs-cgrub-arr">▸</span>
  </button>`;
}
function _refreshCustomGrubBar(){
  let el=document.getElementById('btn-open-cgrub');
  if(el){
    let tmp=document.createElement('div');
    tmp.innerHTML=_customGrubBarHtml();
    let nb=tmp.firstElementChild;
    if(nb){
      el.innerHTML=nb.innerHTML;
    }
  }
}
function openCustomGrubsPopup(){
  let prev=document.getElementById('gs-cgrub-ov');
  if(prev) prev.remove();
  let isJP=appLang==='jp';
  let ov=document.createElement('div');
  ov.id='gs-cgrub-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gs-cgbox" role="dialog" aria-modal="true" aria-label="CUSTOM GRUB">
    <div class="kl-box-h">
      <div style="min-width:0;">
        <div class="kl-box-t">${L3('CUSTOM GRUB','カスタムグループ','CUSTOM GRUB')}</div>
        <div class="gs-wsub">${ipEsc(currentProfile||'')} · ${L3('TAP TO CONFIGURE & PLAY','タップして設定・プレイ','KETUK UNTUK MAIN')}</div>
      </div>
      <span class="kl-box-s" id="gs-cg-pop-cnt">0</span>
    </div>
    <div class="gs-cg-list" id="gs-cg-list"></div>
    <div class="kl-acts" style="gap:8px;">
      <button type="button" class="mm-btn dark" id="gs-cg-new">+ ${L3('NEW GRUB','新規作成','GRUB BARU')}</button>
      <button type="button" class="mm-btn ghost" id="gs-cg-close">${L3('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gscgrub'):(()=>{ov.remove();});
  let allBlocks=_allPickableGroupBlocks();

  const renderCards=()=>{
    let list=_getCustomGrubList();
    let cntEl=ov.querySelector('#gs-cg-pop-cnt');
    if(cntEl) cntEl.textContent=String(list.length);
    let box=ov.querySelector('#gs-cg-list');
    if(!list.length){
      box.innerHTML=`<div class="gs-cg-empty">${L3('NO CUSTOM GRUBS YET.\nTAP "+ NEW GRUB" BELOW OR SELECT GROUPS IN COUNT → GROUP AND TAP "+ GRUB".','まだカスタムグループがありません。\n下の「+ 新規作成」または COUNT→GROUP でグループを選択して「+ 保存」を押してください。','BELUM ADA CUSTOM GRUB.\nKETUK "+ GRUB BARU" DI BAWAH ATAU PILIH GRUP DI COUNT → GROUP LALU KETUK "+ GRUB".').replace(/\n/g,'<br>')}</div>`;
      return;
    }
    box.innerHTML=list.map(sc=>{
      let res=_resolveCustomGrub(sc,allBlocks);
      let wList=res.words;
      let pct=wList.length?getPoolProgress(wList).pct:0;
      let grpNames=res.matched.map(m=>m.title).join(' · ')||(sc.blocks||[]).map(b=>b.title||b.key||'').join(' · ')||'—';
      let chipsHtml=msTypeChipsHtml(wList,8)||`<span class="mm-chip">${L3('EMPTY','空','KOSONG')}</span>`;
      return `<div class="gs-cg-card" data-cg-id="${ipEsc(sc.id)}">
        <button type="button" class="gs-cg-main" data-cg-play="${ipEsc(sc.id)}">
          <div class="gs-cg-top">
            <span class="gs-cg-name">${ipEsc(sc.name||'CUSTOM GRUB')}</span>
            <span class="gs-cg-stat">${fmtNum(wList.length)} ${L3('KOTOBA','語','KOTOBA')} · ${pct}%</span>
          </div>
          <div class="gs-cg-blocks">${res.matched.length} ${L3('GRUBS','件','GRUP')}: ${ipEsc(grpNames)}</div>
          <div class="gs-cg-chips">${chipsHtml}</div>
          <span class="gs-cg-bar"><i style="width:${pct}%"></i></span>
        </button>
        <div class="gs-cg-acts">
          <button type="button" data-cg-edit="${ipEsc(sc.id)}" title="${L3('Edit','編集','Edit')}" aria-label="${L3('Edit','編集','Edit')}">✎</button>
          <button type="button" class="gs-cg-del" data-cg-del="${ipEsc(sc.id)}" title="${L3('Delete','削除','Hapus')}" aria-label="${L3('Delete','削除','Hapus')}">✕</button>
        </div>
      </div>`;
    }).join('');
  };
  renderCards();

  ov.querySelector('#gs-cg-list').addEventListener('click',e=>{
    let playBtn=e.target.closest('[data-cg-play]');
    if(playBtn){
      let id=playBtn.getAttribute('data-cg-play');
      let sc=_getCustomGrubList().find(x=>x.id===id); if(!sc) return;
      let res=_resolveCustomGrub(sc,allBlocks);
      if(!res.words.length){
        if(typeof _bkToast==='function') _bkToast(L3('No matching words found in this Custom Grub','このグループに単語が見つかりません','Kata pada Custom Grub ini tidak ditemukan'),'err');
        return;
      }
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      close();
      isCustomMode=true; customPool=[...res.words];
      sessionPool=[...res.words]; sessionWords=shuffle([...res.words]); sessionSourceWords=[...sessionWords];
      currentStepAmount=sessionWords.length;
      window._skipCustomKotobaOnce=false;
      renderMode();
      return;
    }
    let editBtn=e.target.closest('[data-cg-edit]');
    if(editBtn){
      let id=editBtn.getAttribute('data-cg-edit');
      if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
      openCustomGrubEditorModal({ editId:id, onDone:()=>{ renderCards(); _refreshCustomGrubBar(); } });
      return;
    }
    let delBtn=e.target.closest('[data-cg-del]');
    if(delBtn){
      let id=delBtn.getAttribute('data-cg-del');
      let sc=_getCustomGrubList().find(x=>x.id===id); if(!sc) return;
      ipConfirm({
        title:L3('DELETE CUSTOM GRUB','カスタムグループ削除','HAPUS CUSTOM GRUB'),
        sub:ipEsc(sc.name),
        body:`<div class="mm-note2">${L3('Remove this saved group shortcut? Your words and progress are untouched.','このショートカットを削除しますか？（単語や学習履歴は消えません）','Hapus shortcut Custom Grub ini? Kosakata dan progres belajarmu tetap aman.')}</div>`,
        ok:L3('DELETE','削除','HAPUS'),
        danger:true,
        onOk:()=>{
          _setCustomGrubList(_getCustomGrubList().filter(x=>x.id!==id));
          saveAll();
          renderCards();
          _refreshCustomGrubBar();
          if(typeof _bkToast==='function') _bkToast('✓ '+L3('CUSTOM GRUB DELETED','削除しました','CUSTOM GRUB DIHAPUS'));
        }
      });
    }
  });
  ov.querySelector('#gs-cg-new').addEventListener('click',()=>{
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    openCustomGrubEditorModal({ onDone:()=>{ renderCards(); _refreshCustomGrubBar(); } });
  });
  ov.querySelector('#gs-cg-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

function openCustomGrubEditorModal(opts){
  opts=opts||{};
  let prev=document.getElementById('gs-cgedit-ov');
  if(prev) prev.remove();
  let isJP=appLang==='jp';
  let allBlocks=_allPickableGroupBlocks();
  let list=_getCustomGrubList();
  let existing=opts.editId?list.find(x=>x.id===opts.editId):null;
  let selKeys=new Set();
  if(existing){
    let res=_resolveCustomGrub(existing,allBlocks);
    res.matched.forEach(b=>selKeys.add(b.key));
  } else if(Array.isArray(opts.preselectedKeys)){
    opts.preselectedKeys.forEach(k=>{ if(allBlocks.some(b=>b.key===k)) selKeys.add(k); });
  }
  let defName=existing?existing.name:(() => {
    let picked=allBlocks.filter(b=>selKeys.has(b.key));
    if(picked.length===1) return 'CUSTOM · '+picked[0].title;
    if(picked.length>1) return 'MIX · '+picked[0].title+' (+'+(picked.length-1)+')';
    return 'CUSTOM GRUB '+(list.length+1);
  })();

  let ov=document.createElement('div');
  ov.id='gs-cgedit-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gs-cgbox" role="dialog" aria-modal="true" aria-label="${existing?L3('EDIT CUSTOM GRUB','編集','EDIT CUSTOM GRUB'):L3('NEW CUSTOM GRUB','新規作成','CUSTOM GRUB BARU')}">
    <div class="kl-box-h">
      <div style="min-width:0;">
        <div class="kl-box-t">${existing?L3('EDIT CUSTOM GRUB','カスタムグループ編集','EDIT CUSTOM GRUB'):L3('SAVE CUSTOM GRUB','カスタムグループ保存','SIMPAN CUSTOM GRUB')}</div>
        <div class="gs-wsub">${L3('NAME & CHOOSE GROUPS TO INCLUDE','名前と含めるグループを選択','BERI NAMA & PILIH GRUP')}</div>
      </div>
    </div>
    <input type="text" class="gs-cg-inp" id="gs-cge-name" maxlength="40" value="${ipEsc(defName)}" placeholder="${L3('Custom Grub Name','グループ名','Nama Custom Grub')}">
    <div class="gs-cg-preview" id="gs-cge-prev"></div>
    <div class="gs-cg-grid" id="gs-cge-grid">${allBlocks.map(b=>{
      let on=selKeys.has(b.key);
      return `<button type="button" class="gs-cg-chk${on?' on':''}" data-blk-key="${ipEsc(b.key)}"><b>${ipEsc(b.title)}</b><span>${b.words.length} ${L3('KOTOBA','語','KOTOBA')}</span></button>`;
    }).join('')}</div>
    <div class="kl-acts" style="gap:8px;">
      <button type="button" class="mm-btn dark" id="gs-cge-save">${ipIcon('check')} ${L3('SAVE','保存','SIMPAN')}</button>
      <button type="button" class="mm-btn ghost" id="gs-cge-cancel">${L3('CANCEL','キャンセル','BATAL')}</button>
    </div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gscgedit'):(()=>{ov.remove();});
  let prevEl=ov.querySelector('#gs-cge-prev');
  let saveBtn=ov.querySelector('#gs-cge-save');

  const updatePreview=()=>{
    let picked=allBlocks.filter(b=>selKeys.has(b.key));
    let seen=new Set(), wList=[];
    picked.forEach(b=>(b.words||[]).forEach(w=>{
      let k=w&&w.kanji;
      if(k){ if(!seen.has(k)){ seen.add(k); wList.push(w); } } else wList.push(w);
    }));
    let chips=wList.length?(msTypeChipsHtml(wList,8)||''):`<span class="mm-chip">${L3('SELECT AT LEAST 1 GROUP','グループを1つ以上選択','PILIH MINIMAL 1 GRUP')}</span>`;
    prevEl.innerHTML=`<div class="gs-cg-pstat"><span>${picked.length} ${L3('GROUPS SELECTED','グループ選択中','GRUP DIPILIH')}</span><b>${fmtNum(wList.length)} ${L3('KOTOBA','語','KOTOBA')}</b></div>
      <div class="gs-cg-chips">${chips}</div>`;
    saveBtn.disabled=!picked.length;
  };
  updatePreview();

  ov.querySelector('#gs-cge-grid').addEventListener('click',e=>{
    let btn=e.target.closest('[data-blk-key]'); if(!btn) return;
    let key=btn.getAttribute('data-blk-key');
    if(selKeys.has(key)) selKeys.delete(key); else selKeys.add(key);
    btn.classList.toggle('on',selKeys.has(key));
    if(typeof _SFX!=='undefined'&&_SFX.click) _SFX.click();
    updatePreview();
  });
  saveBtn.addEventListener('click',()=>{
    let picked=allBlocks.filter(b=>selKeys.has(b.key));
    if(!picked.length) return;
    let name=(ov.querySelector('#gs-cge-name').value||'').trim()||('CUSTOM GRUB '+(list.length+1));
    let blocksPayload=picked.map(b=>({ key:b.key, title:b.title, start:b.start, end:b.end, isFree:!!b.isFree }));
    let nextList=[..._getCustomGrubList()];
    if(existing){
      nextList=nextList.map(x=>x.id===existing.id?{...x, name, blocks:blocksPayload, updatedAt:Date.now()}:x);
    } else {
      nextList.unshift({ id:'cg_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), name, blocks:blocksPayload, createdAt:Date.now() });
    }
    _setCustomGrubList(nextList);
    saveAll();
    close();
    _refreshCustomGrubBar();
    if(typeof _bkToast==='function') _bkToast('✓ '+name+' · '+picked.length+' '+L3('GROUPS','グループ','GRUP'));
    if(typeof opts.onDone==='function') opts.onDone();
  });
  ov.querySelector('#gs-cge-cancel').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

function openGroupKotobaPopup(gid,title){
  let list=(window._msCardWords&&window._msCardWords[gid])||[];
  if(!list.length) return;
  let prev=document.getElementById('gs-words-ov');
  if(prev) prev.remove();
  let isJP=appLang==='jp';
  let masteredCount=list.filter(w=>typeof isMasteredKotoba==='function'&&isMasteredKotoba(w)).length;
  let learnCount=list.length-masteredCount;
  let curFilter='all';
  let ov=document.createElement('div');
  ov.id='gs-words-ov';
  ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gs-wbox" role="dialog" aria-modal="true" aria-label="${ipEsc(title||'GROUP KOTOBA')}">
    <div class="kl-box-h">
      <div style="min-width:0;">
        <div class="kl-box-t">${ipEsc(title||L3('GROUP','グループ','GRUP'))}</div>
        <div class="gs-wsub">${fmtNum(list.length)} ${L3('KOTOBA','語','KOTOBA')} · ${fmtNum(masteredCount)} ${L3('MASTERED','習得','DIKUASAI')}</div>
      </div>
      <span class="kl-box-s">${masteredCount}/${list.length}</span>
    </div>
    <div class="mm-pills gs-wfilt">
      <button type="button" class="mm-pill on" data-wf="all">${L3('ALL','すべて','SEMUA')} <b>${fmtNum(list.length)}</b></button>
      <button type="button" class="mm-pill" data-wf="mastered">${L3('MASTERED','習得','DIKUASAI')} <b>${fmtNum(masteredCount)}</b></button>
      <button type="button" class="mm-pill" data-wf="learning">${L3('LEARNING','学習中','BELAJAR')} <b>${fmtNum(learnCount)}</b></button>
    </div>
    <div class="gs-wlist" id="gs-wlist"></div>
    <div class="kl-acts"><button class="mm-btn ghost" id="gs-w-close">${L3('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  let close=(typeof _ktModalAttach==='function')?_ktModalAttach(ov,'gswords'):function(){ ov.remove(); };
  ov.addEventListener('click',e=>{
    if(e.target===ov&&(window._gsHoldActive||Date.now()<(window._gsHoldSuppressUntil||0))){
      e.preventDefault(); e.stopImmediatePropagation();
    }
  },true);
  let boxEl=ov.querySelector('#gs-wlist');
  const renderRows=()=>{
    let rows=list.filter(w=>{
      let m=typeof isMasteredKotoba==='function'&&isMasteredKotoba(w);
      if(curFilter==='mastered') return m;
      if(curFilter==='learning') return !m;
      return true;
    });
    if(!rows.length){
      boxEl.innerHTML=`<div class="gs-wempty">${L3('NO KOTOBA IN THIS FILTER','該当する単語はありません','TIDAK ADA KOTOBA')}</div>`;
      return;
    }
    boxEl.innerHTML=rows.map((w,idx)=>{
      let m=typeof isMasteredKotoba==='function'&&isMasteredKotoba(w);
      let sc=(typeof getCoreScore==='function'&&w)?getCoreScore(w):0;
      let meaning=typeof getArti==='function'?getArti(w):(w.arti||'—');
      let markHtml=w&&w.marked?`<span class="gs-wmark" aria-label="Marked">★</span>`:'';
      return `<div class="gs-wrow${m?' mastered':''}">
        <div class="gs-wn">${String(idx+1).padStart(2,'0')}</div>
        <div class="gs-wmain">
          <div class="gs-wtop"><span class="gs-wk">${ipEsc(w.kanji||'')}</span><span class="gs-wh">${ipEsc(w.hira||'')}</span></div>
          <div class="gs-wm">${ipEsc(meaning)}</div>
        </div>
        <div class="gs-wstat"><span class="gs-wsc">${markHtml}${sc}pt</span>${m?`<span class="gs-wtag">${L3('OK','済','OK')}</span>`:''}</div>
      </div>`;
    }).join('');
  };
  renderRows();
  ov.querySelectorAll('.gs-wfilt [data-wf]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      curFilter=btn.dataset.wf;
      ov.querySelectorAll('.gs-wfilt [data-wf]').forEach(b=>b.classList.toggle('on',b===btn));
      boxEl.scrollTop=0;
      renderRows();
    });
  });
  ov.querySelector('#gs-w-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

// (stepAmt handles both standalone and inline group custom amount)

function renderCustomAmount(){
  isCustomMode=false;let max=words.length;_customAmt=Math.min(10,max);
  app.innerHTML=`<div class="container">
    <div class="ark-header"><button class="back" data-action="goBack">BACK</button><div class="ark-title">Custom <span>Count</span></div></div>
    <div class="ark-section">SET QUESTION COUNT</div>
    <div style="background:var(--bg-card);border:1px solid var(--border);border-top:3px solid var(--accent);padding:24px 20px;clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,0 100%);margin-bottom:16px;">
      <div style="font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:3px;color:var(--text-dim);margin-bottom:12px;">UNIT COUNT (MAX: ${max})</div>
      <div style="display:flex;align-items:center;gap:10px;">
        <button data-action="stepAmt:-10" style="width:52px;min-width:52px;justify-content:center;padding:10px 6px;font-size:13px;">−10</button>
        <button data-action="stepAmt:-1"  style="width:44px;min-width:44px;justify-content:center;padding:10px 6px;font-size:13px;">−1</button>
        <div id="amtDisplay" style="flex:1;text-align:center;font-family:'Rajdhani',sans-serif;font-size:52px;font-weight:700;color:var(--accent);text-shadow:0 0 20px rgba(232,168,56,0.4);line-height:1;">${_customAmt}</div>
        <button data-action="stepAmt:1"   style="width:44px;min-width:44px;justify-content:center;padding:10px 6px;font-size:13px;">+1</button>
        <button data-action="stepAmt:10"  style="width:52px;min-width:52px;justify-content:center;padding:10px 6px;font-size:13px;">+10</button>
      </div>
      <input id="amtSlider" type="range" min="1" max="${max}" value="${_customAmt}">
    </div>
    <button data-action="startCustomAmount" style="justify-content:center;font-size:16px;">⬛ &nbsp;DEPLOY</button>
  </div>`;
  document.getElementById("amtSlider").addEventListener("input",function(){syncSlider(this.value);});
}
function stepAmt(d){
  let max=_msPlayPool().length;
  if(!window._customAmtInline) window._customAmtInline=Math.min(10,max);
  window._customAmtInline=Math.max(1,Math.min(max,(window._customAmtInline||_customAmt)+d));
  _customAmt=window._customAmtInline;
  let disp=document.getElementById("amtDisplay"),sl=document.getElementById("amtSlider");
  if(disp) disp.textContent=_customAmt;
  if(sl){ sl.value=_customAmt; _gsSliderBg(sl); }
}
/* trek slider persegi: bagian terisi cyan (sama seperti .mm-range di Settings) */
function _gsSliderBg(sl){ let mn=+sl.min||0,mx=+sl.max||1,p=mx>mn?Math.round((sl.value-mn)/(mx-mn)*100):0; sl.style.background='linear-gradient(90deg,#14a8d8 '+p+'%,#c1c4c1 '+p+'%)'; }
function syncSlider(v){_customAmt=parseInt(v);window._customAmtInline=_customAmt;document.getElementById("amtDisplay").textContent=_customAmt;let sl=document.getElementById("amtSlider");if(sl)_gsSliderBg(sl);}
function startCustomAmount(){
  window._skipCustomKotobaOnce=false;
  if(window._customAmtInline) _customAmt=window._customAmtInline;
  let _src=_msPlayPool();currentStepAmount=_customAmt;isCustomMode=true;customPool=[..._src];sessionPool=[..._src];sessionWords=shuffle([..._src]).slice(0,_customAmt);sessionSourceWords=[...sessionWords];renderMode();
}

function chooseStep(size){
  stepSize=size;let total=words.length,buttons="";
  for(let start=0;start<total;start+=size){
    let end=Math.min(start+size,total),key=currentProfile+"-"+start+"-"+end;
    let _bp3=getBlockProgress(start,end),pct=_bp3.pct,avg=_bp3.avg;
    let played=playedGroups[key]?"played":"",rank=getRankStyle(_bp3);
    let masteryBadge4=pct>=100?"<span style='font-size:8px;letter-spacing:1px;color:#b060e8;font-weight:700;'>✦ ALL MASTERED</span>":avg>=38?"<span style='font-size:8px;letter-spacing:1px;color:#3a9a5c;font-weight:700;'>✦ SOLID</span>":"";
    let ftBadge4=ftClearedBadgeFor(start,end);
    let stag2=(masteryBadge4||ftBadge4)?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:2px;">${masteryBadge4}${ftBadge4}</div>`:"";
    buttons+=`<button class="${played}" data-action="selectBlock:${start}:${end}" style="position:relative;overflow:hidden;box-shadow:${rank.glow};flex-direction:column;align-items:flex-start;gap:3px;padding:10px 12px;">${stag2}<div style="font-size:14px;letter-spacing:1px;">${start+1}–${end}${rank.emoji}</div><div style="display:flex;align-items:center;gap:6px;width:100%;margin-top:2px;"><div style="flex:1;min-width:0;height:3px;background:var(--border);overflow:hidden;"><div style="height:100%;width:${pct}%;background:${rank.color};box-shadow:0 0 4px ${rank.color};transition:width 0.4s;"></div></div><div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:${rank.color};letter-spacing:1px;white-space:nowrap;flex-shrink:0;">${pct}%</div></div></button>`;
  }
  app.innerHTML=`<div class="container">
    <div class="ark-header"><button class="back" data-action="goBack">BACK</button><div class="ark-title">Block <span>Select</span></div></div>
    <div class="ark-section">GROUPS — GROUP SIZE: ${size}</div>
    <div class="block-grid">${buttons}</div>
    <button data-action="renderCustomBlock" style="margin-top:10px;border-color:var(--accent-dim);color:var(--accent);">◈ &nbsp;Custom Formation</button>
  </div>`;
}

function selectBlock(start,end){
  window._skipCustomKotobaOnce=false;
  isCustomMode=false;currentBlockStart=start;currentBlockEnd=end;
  let pool=words.slice(start,end);
  if(!pool.length){if(typeof _bkNotify==='function')_bkNotify(appLang==='jp'?'このブロックに単語がありません。':'No words in this block.');renderGroup();return;}
  sessionPool=[...pool];
  sessionWords=shuffle([...pool]);
  sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length;
  playedGroups[currentProfile+"-"+start+"-"+end]=true;saveAll();renderMode();
}
function renderCustomBlock(){
  let total=words.length,size=stepSize,checkboxes="";
  for(let s=0;s<total;s+=size){let e=Math.min(s+size,total);checkboxes+=`<label style="display:block;margin:8px 0;"><input type="checkbox" value="${s}-${e}"> ${s+1}–${e}</label>`;}
  app.innerHTML=`<div class="container"><div class="ark-header"><button class="back" data-action="goBack">BACK</button><div class="ark-title">Custom <span>Formation</span></div></div><div class="ark-section">SELECT GROUPS</div>${checkboxes}<button data-action="startCustomBlock" style="justify-content:center;margin-top:12px;">⬛ DEPLOY FORMATION</button></div>`;
}
function startCustomBlock(){
  let sel=document.querySelectorAll("input[type=checkbox]:checked");
  if(!sel.length)return alert("Select at least 1 block");
  window._skipCustomKotobaOnce=false;
  isCustomMode=true;customPool=[];
  sel.forEach(cb=>{let[s,e]=cb.value.split("-").map(Number);customPool.push(...words.slice(s,e));});
  sessionPool=[...customPool];
  sessionWords=shuffle([...customPool]);
  sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length;renderMode();
}
function startAll(){
  window._skipCustomKotobaOnce=false;
  currentStepAmount=words.length;sessionPool=[...words];sessionWords=shuffle([...words]);sessionSourceWords=[...sessionWords];renderMode();
}

/* ── PLAY REVIEW PRIORITY NOW ──
   Called from the Game Records "NEED REVIEW" panel. Builds a temporary
   in-memory grub out of every kotoba currently flagged as needing review
   (same diff>=45 / leech criteria as the panel itself) and deploys straight
   into Game Settings with that word list loaded — exactly like picking a
   normal Custom Formation, just auto-selected instead of hand-picked. This
   group is NOT saved to profile.customGroups; it only lives for this deploy. */
function playReviewPriority(){
  let cp=currentProfile&&profiles[currentProfile]?profiles[currentProfile]:null;
  if(!cp){alert(appLang==='jp'?'プロフィールがありません。':'No profile selected.');return;}
  let ws=cp.words||[];
  ws.forEach(w=>updateLeechStatus(w));
  let wordsWithData=ws.filter(w=>(w.correct||0)+(w.wrong||0)>0);
  let needsReviewKanji=new Set(
    wordsWithData.filter(w=>{
      let diff=computeAdaptiveDifficulty(w);
      let leech=!!w.isLeech;
      return diff>=45||leech;
    }).map(w=>w.kanji)
  );
  if(!needsReviewKanji.size){
    alert(appLang==='jp'?'復習が必要な単語はありません！':'No words need review right now!');
    return;
  }
  // Prefer the live `words` array (same references used by every other deploy
  // path) but fall back to the profile's own word list if it's not loaded yet.
  let srcWords=(words&&words.length)?words:ws;
  let pool=srcWords.filter(w=>needsReviewKanji.has(w.kanji));
  if(!pool.length){alert(appLang==='jp'?'単語が見つかりません。':'No matching words found.');return;}
  // ── Skip Custom Kotoba only for this one fixed-pool launch without wiping user setting ──
  window._skipCustomKotobaOnce=true;
  isCustomMode=true;
  customPool=[...pool];
  sessionPool=[...customPool];
  sessionWords=shuffle([...customPool]);
  sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length;
  window._gameActive=false;
  renderMode();
}

/* ── DAILY KOTOBA REVIEW MISSION ──
   A once-a-day bonus mission (separate from the 3 rotating Daily Missions):
   review a batch of kotoba the player has already encountered before — words
   that have data (isCoreDataKotoba), whether merely "seen" or fully
   "mastered" — so it's always previously-studied vocabulary, never brand new
   words. Selection is weighted so struggling/weak-point kotoba (low
   coreScore) come up far more often than solid ones, while still mixing in
   some comfortable words for variety. Finishing the session — regardless of
   how well the player actually scores, win or lose — always pays out a flat
   completion bonus on top of normal session XP, scaled by how many words
   were chosen and the player's current level. Locked to once per day. */
