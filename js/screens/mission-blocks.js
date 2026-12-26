/* ══════════════════════════════════════════════════════════
   GROUP SELECT — tampilan blok, filter, indikator jenis kata
   ──────────────────────────────────────────────────────────
   • Tampilan  : TILES (grid menyesuaikan lebar layar: 2–3+ kolom) atau LIST (baris ringkas).
                 Pilihan disimpan (missionView).
   • Filter    : per jenis kata (KK/KB/KS/…, boleh lebih dari satu) dan/atau "hanya kata
                 ber-kode mirip". Filter bekerja di tingkat KATA: blok dibentuk ulang
                 hanya dari kata yang lolos filter, lalu dimainkan sebagai sesi custom.
                 Filter hanya berlaku selama sesi app & di-reset saat ganti profil.
   • Indikator : tiap blok menampilkan chip jenis kata yang ada di dalamnya (mis. KK 12 · UNG 2)
                 dan jumlah kata ber-kode mirip (≈ 4).
   Dipakai oleh renderGroup() di screens/group-select.js. Gaya: css/theme-group.css (.gs-), lihat KOTOBA-UI-GUIDE.md §15.
   ══════════════════════════════════════════════════════════ */

const GS_PAGE=24;                                         // jumlah blok per halaman (tombol SHOW MORE menambah)
let missionView=lsGet('missionView','tiles');            // 'tiles' | 'list'
let _msFilter={pos:[],simOnly:false,grp:[]}, _msFilterFor=null;

/* ── Filter STATUS GRUB (tingkat blok/grub, bukan tingkat kata) ──
   Dipakai di mode blok (25/50), Normal(free), dan Group. Beberapa filter boleh aktif sekaligus (AND);
   pasangan yang saling bertentangan (SALAH↔BENAR, BELUM↔SUDAH final test) otomatis saling menggantikan.
   Dasar penilaian memakai penghitung jawaban tiap kata (w.correct / w.wrong) → akurasi grub. */
const MS_GRP_MIN=5;                                      // minimal jumlah jawaban agar akurasi dianggap berarti
const MS_GRP_WRONG_BELOW=60, MS_GRP_RIGHT_FROM=80;       // batas akurasi (%)
const MS_GRP_DEFS=[
  {k:'wrong',   g:'\u2715', en:'OFTEN WRONG',   jp:'間違い多い',     tipEn:'Accuracy below '+MS_GRP_WRONG_BELOW+'% (min. '+MS_GRP_MIN+' answers)', tipJp:'正答率'+MS_GRP_WRONG_BELOW+'%未満（'+MS_GRP_MIN+'回以上回答）', ex:'right'},
  {k:'right',   g:'\u2713', en:'OFTEN RIGHT',   jp:'正解多い',       tipEn:'Accuracy '+MS_GRP_RIGHT_FROM+'% or higher (min. '+MS_GRP_MIN+' answers)', tipJp:'正答率'+MS_GRP_RIGHT_FROM+'%以上（'+MS_GRP_MIN+'回以上回答）', ex:'wrong'},
  {k:'unplayed',g:'\u25CB', en:'NOT PLAYED',    jp:'未プレイ',       tipEn:'No kotoba in this grub has been answered yet', tipJp:'まだ1問も回答していないグループ'},
  {k:'nofinal', g:'\u2606', en:'NO FINAL TEST', jp:'ファイナル未合格', tipEn:'25/50-word grubs that have not cleared the Final Test', tipJp:'ファイナルテスト未合格（25/50語のグループ）', ex:'final', needsKey:true},
  {k:'final',   g:'\u2605', en:'FINAL CLEARED', jp:'ファイナル合格',   tipEn:'Grubs that cleared the Final Test', tipJp:'ファイナルテスト合格済み', ex:'nofinal', needsKey:true},
  {k:'mastered',g:'\u2726', en:'MASTERED',      jp:'習得済み',       tipEn:'Every kotoba in the grub is mastered (100%)', tipJp:'全単語が習得済み（100%）'}
];
function msGrpActive(){ return _msFilter.grp.length>0; }
/* status satu entri {words,start,end}; wordFiltered = filter jenis kata aktif (start/end jadi indeks pool, bukan posisi asli) */
function msGrpStats(en,wordFiltered){
  let c=0,w=0; (en.words||[]).forEach(x=>{ c+=x.correct||0; w+=x.wrong||0; });
  let att=c+w, acc=att?Math.round(c/att*100):null, sz=en.end-en.start;
  let key=currentProfile+'-'+en.start+'-'+en.end;
  let elig=!wordFiltered&&(sz===25||sz===50);
  return {att,acc,
    played: att>0||(!wordFiltered&&!!playedGroups[key]),
    ftEligible:elig, ftCleared:elig&&ftIsCleared(en.start,en.end),
    pct:getPoolProgress(en.words).pct};
}
function msGrpMatch(st,k){
  switch(k){
    case 'wrong':    return st.att>=MS_GRP_MIN&&st.acc<MS_GRP_WRONG_BELOW;
    case 'right':    return st.att>=MS_GRP_MIN&&st.acc>=MS_GRP_RIGHT_FROM;
    case 'unplayed': return !st.played;
    case 'nofinal':  return st.ftEligible&&!st.ftCleared;
    case 'final':    return st.ftCleared;
    case 'mastered': return st.pct>=100;
  }
  return true;
}
/* beri en.st ke tiap entri, hitung jumlah per filter, lalu saring (+ urutkan bila SALAH/BENAR aktif). Mengembalikan {list,counts,total} */
function msGrpApply(entries,wordFiltered){
  let counts={}; MS_GRP_DEFS.forEach(d=>counts[d.k]=0);
  entries.forEach(en=>{ en.st=msGrpStats(en,wordFiltered); MS_GRP_DEFS.forEach(d=>{ if(msGrpMatch(en.st,d.k)) counts[d.k]++; }); });
  let sel=_msFilter.grp, list=entries;
  if(sel.length){
    list=entries.filter(en=>sel.every(k=>msGrpMatch(en.st,k)));
    if(sel.includes('wrong')) list=list.slice().sort((a,b)=>a.st.acc-b.st.acc);
    else if(sel.includes('right')) list=list.slice().sort((a,b)=>b.st.acc-a.st.acc);
  }
  return {list,counts,total:entries.length};
}

function msFilterActive(){ return _msFilter.pos.length>0||_msFilter.simOnly; }
function msMatchWord(w){
  if(_msFilter.simOnly&&!w.sim) return false;
  if(_msFilter.pos.length){ let p=w.pos||[]; if(!p.some(c=>_msFilter.pos.includes(c))) return false; }
  return true;
}
function _msBasePool(){
  let isLPool = !!(currentProfile==='LEARNED POOL'||(profiles[currentProfile]&&profiles[currentProfile].isLearnedPool));
  return (isLPool && Array.isArray(_learnedLvlFilter)) ? words.filter(w=>!w.lvl||_learnedLvlFilter.includes(w.lvl)) : words;
}
function msFilteredWords(){ return _msBasePool().filter(msMatchWord); }
/* Kumpulan kata yang dimainkan oleh DEPLOY/ALL/CUSTOM: hasil filter bila aktif, selain itu semua kata */
function _msPlayPool(){ return msFilterActive()?msFilteredWords():_msBasePool(); }
/* Reset filter bila profil berganti */
function msEnsureFilterScope(){
  if(_msFilterFor!==currentProfile){ _msFilter={pos:[],simOnly:false,grp:[]}; _msFilterFor=currentProfile; window._gsN=GS_PAGE; window._gsSel=new Set(); }
}

/* ── chip jenis kata untuk sebuah kumpulan kata (outline netral; jenis dibedakan lewat kode, bukan warna) ── */
function msTypeChipsHtml(arr,max){
  let c={},sim=0;
  (arr||[]).forEach(w=>{ (w.pos||[]).forEach(p=>{ c[p]=(c[p]||0)+1; }); if(w.sim) sim++; });
  let codes=Object.keys(c).sort((a,b)=>c[b]-c[a]);
  let shown=codes.slice(0,max||6),rest=codes.length-shown.length;
  let h=shown.map(code=>`<span class="mm-chip" title="${ipEsc(wordPosLabel(code,false))} ×${c[code]}">${ipEsc(code.toUpperCase())} ${c[code]}</span>`).join('');
  if(rest>0) h+=`<span class="mm-chip">+${rest}</span>`;
  if(sim) h+=`<span class="mm-chip purple" title="Kode mirip ×${sim}">≈ ${sim}</span>`;
  return h;
}

/* chip akurasi grub (merah = sering salah, hijau = sering benar); hanya muncul setelah cukup jawaban */
function msAccChipHtml(o,isJP){
  if(!(o.att>=MS_GRP_MIN)||o.acc==null) return '';
  let col=o.acc<MS_GRP_WRONG_BELOW?'var(--mm-red)':(o.acc>=MS_GRP_RIGHT_FROM?'#1f7a45':'');
  return `<span class="mm-chip"${col?` style="color:${col};border-color:${col}"`:''} title="${isJP?'正答率':'Accuracy'}">${isJP?'正答':'ACC'} ${o.acc}%</span>`;
}
function _gsAuraClass(pct, cleared){
  return (pct >= 70 ? ' gs-bar-70' : '') + (cleared ? ' gs-ft-done' : '');
}

/* ── kartu blok = tile bernomor (tiles & list memakai markup yang sama; CSS .gs-lv yang membedakan) ──
   o: {action, gid, idx, title, words, pct, avg, played, cleared, filtered} */
function msBlockTile(o){
  let list=missionView==='list', simple=missionView==='simple', isJP=appLang==='jp';
  let auraCls=_gsAuraClass(o.pct, o.cleared);
  let stamp=o.cleared?'<span class="gs-ft-stamp" aria-hidden="true"><i>合格</i><b>FINISH TEST</b></span>':'';
  let attr=`data-action="${o.action}" data-gid="${ipEsc(o.gid||'')}" data-gtitle="${ipEsc(o.title||'')}"`;
  if(simple){
    return ipTile({cls:'gs-blk gs-blk-sm'+(o.played?' played':'')+auraCls,idx:o.idx,label:ipEsc(o.title),lv:o.pct+'%',track:o.pct,dark:false,
      attr,wm:o.pct>=100?'star':'grid',extra:stamp});
  }
  let tags=[];
  if(o.pct>=100) tags.push(isJP?'✦ 全習得':'✦ ALL MASTERED'); else if(o.avg>=38) tags.push(isJP?'✦ 定着':'✦ SOLID');
  if(o.cleared) tags.push(isJP?'★ ファイナル':'★ FINAL TEST');
  let sub=o.words.length+' '+(isJP?'語':'KOTOBA')+(tags.length?' · '+tags.join(' · '):'');
  return ipTile({cls:'gs-blk'+(o.played?' played':'')+auraCls,idx:o.idx,label:ipEsc(o.title),lv:o.pct+'%',sub,track:o.pct,dark:false,
    chips:msAccChipHtml(o,isJP)+msTypeChipsHtml(o.words,list?3:4),attr,wm:o.pct>=100?'star':'grid',
    extra:(list?'':`<span class="gs-mq">${_groupKotobaMarqueeHtml(o.words)}</span>`)+stamp});
}
/* tile pilih-grup (centang). o: {gid, idx, title, words, pct, start, end, on, cleared} */
function msPickTile(o){
  let list=missionView==='list', simple=missionView==='simple', isJP=appLang==='jp';
  let auraCls=_gsAuraClass(o.pct, o.cleared);
  let stamp=o.cleared?'<span class="gs-ft-stamp" aria-hidden="true"><i>合格</i><b>FINISH TEST</b></span>':'';
  let attr=`data-gid="${o.gid}" data-gtitle="${ipEsc(o.title||'')}" aria-pressed="${o.on?'true':'false'}"`;
  if(simple){
    return ipTile({cls:'gs-pick gs-pick-sm'+auraCls,idx:o.idx,label:ipEsc(o.title),lv:o.pct+'%',track:o.pct,dark:!!o.on,
      attr,extra:`<i class="gs-ck${o.on?' on':''}"></i>`+stamp,wm:'grid'});
  }
  return ipTile({cls:'gs-pick'+auraCls,idx:o.idx,label:ipEsc(o.title),sub:o.words.length+' '+(isJP?'語':'KOTOBA')+' · '+o.pct+'%',track:o.pct,dark:!!o.on,
    chips:msTypeChipsHtml(o.words,list?3:4),attr,
    extra:`<i class="gs-ck${o.on?' on':''}"></i>`+stamp,wm:'grid'});
}

/* ── baris kontrol: [ tiles / simple / list ] [ filter ] [ jumlah soal ] ──
   • tiles/simple/list : ketuk = ganti tampilan (teks menunjukkan tampilan yang sedang aktif)
   • filter     : ketuk = popup filter (status grub + jenis kata). Biru = ada filter aktif
   • jumlah soal: ketuk = melebar, pilih 25 / 50 / ALL / CUSTOM / GROUP (sizes = [[nilai,label],…]) */
function msInfoHtml(isJP,poolCount,blockCount,grp){
  let L=(en,jp)=>isJP?jp:en;
  let wordActive=msFilterActive(), grpOn=!!(grp&&grp.avail&&msGrpActive());
  if(!(wordActive||grpOn)) return '';
  return `<div class="st-ins">${L('FILTER ACTIVE','絞込中')}${wordActive?` · <b>${fmtNum(poolCount)}</b> ${L('KOTOBA','語')}${blockCount!==undefined?` → <b>${fmtNum(blockCount)}</b> ${L('BLOCKS','ブロック')}`:''}`:''}${grpOn?` · <b>${fmtNum(grp.shown)}</b> / ${fmtNum(grp.total)} ${L('GRUBS','グループ')}`:''}</div>`;
}
function msControlsHtml(isJP,allWords,poolCount,blockCount,grp,sizes){
  let L=(en,jp)=>isJP?jp:en;
  let active=msFilterActive()||!!(grp&&grp.avail&&msGrpActive());
  sizes=sizes||[]; let cur=sizes.find(s=>s[0]===_missionSize)||sizes[0]||[0,''];
  let opts=sizes.map(([v,lb])=>`<button class="gs-opt${_missionSize===v?' on':''}" id="pill-${v}" data-gs-size="${v}" aria-pressed="${_missionSize===v}">${lb}</button>`).join('');
  let viewLabel=missionView==='tiles'?L('tiles','タイル'):(missionView==='simple'?L('simple','シンプル'):L('list','リスト'));
  let selN=(window._gsSel instanceof Set)?window._gsSel.size:0;
  let playBtnHtml=(_missionSize===-2)
    ?`<div class="gs-play-wrap"><button type="button" class="gs-cgrub-save-btn" id="btn-cgp-save-custom"${selN?'':' disabled'} title="${L3('Save selected groups as Custom Grub shortcut','選択したグループをカスタムショートカットに保存','Simpan kombinasi grup terpilih jadi Custom Grub')}"><span>+ ${L3('GRUB','保存','GRUB')}</span></button><button type="button" class="gs-play-btn" id="btn-cgp-deploy"${selN?'':' disabled'}>${ipIcon('play')}<span id="gs-dep-t">${L3('PLAY','プレイ','PLAY')}${selN?' · '+selN:''}</span></button></div>`
    :'';
  return `<div class="gs-ctl" id="gs-ctl">
      <div class="gs-cb gs-cb-l"><button id="ms-view-toggle" aria-label="${L('Switch view (tiles / simple / list)','表示切替（タイル／シンプル／リスト）')}"><span>${viewLabel}</span></button></div>
      <i class="gs-csep"></i>
      <div class="gs-cb gs-cb-m${active?' on':''}"><button id="ms-filter-btn" aria-label="${L('Filter','フィルター')}"><span>${L('filter','フィルター')}</span></button></div>
      <i class="gs-csep"></i>
      <div class="gs-cb gs-cb-r gs-sz"><button class="gs-cur" id="ms-size-btn" aria-label="${L('Question count','出題数')}" aria-expanded="false"><span>${cur[1]}</span></button><div class="gs-opts">${opts}</div></div>
      ${playBtnHtml}
    </div>${msInfoHtml(isJP,poolCount,blockCount,grp)}`;
}

/* ── POPUP FILTER: status grub + jenis kata. Tetap terbuka saat filter diubah (halaman di belakang ikut diperbarui) ── */
function msFilterBodyHtml(){
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let c=window._msCtx||{}, grp=c.grp;
  let pc={},simN=0;
  _msBasePool().forEach(w=>{ (w.pos||[]).forEach(p=>{ pc[p]=(pc[p]||0)+1; }); if(w.sim) simN++; });
  let order=Object.keys(WORD_POS_TYPES).concat(Object.keys(pc).filter(k=>!(k in WORD_POS_TYPES)));
  let wordActive=msFilterActive(), grpOn=!!(grp&&grp.avail&&msGrpActive()), active=wordActive||grpOn;
  let pills=order.filter(k=>pc[k]).map(k=>`<button class="mm-pill gs-fp${_msFilter.pos.includes(k)?' on':''}" data-pos="${ipEsc(k)}" aria-pressed="${_msFilter.pos.includes(k)}" title="${ipEsc(wordPosLabel(k,isJP))}">${ipEsc(k.toUpperCase())}<b>${fmtNum(pc[k])}</b></button>`).join('');
  if(simN) pills+=`<button class="mm-pill gs-fp${_msFilter.simOnly?' on':''}" data-sim="1" aria-pressed="${_msFilter.simOnly}" title="${L('Only words with a similar-word code','似た語コードを持つ単語のみ')}">≈ ${L('MIRIP','似た語')}<b>${fmtNum(simN)}</b></button>`;
  if(active) pills+=`<button class="mm-pill gs-fp rst" id="ms-f-reset" aria-label="${L('Clear filter','解除')}">✕</button>`;
  if(pills) pills+=`<button class="mm-pill gs-fp gs-help" id="ms-f-help" aria-label="品詞の説明" title="品詞の説明">?</button>`;
  let grpHtml='';
  if(grp&&grp.avail){
    let btns=MS_GRP_DEFS.map(d=>{
      let on=_msFilter.grp.includes(d.k), off=!!(d.needsKey&&wordActive);
      return `<button class="mm-pill gs-fp gs-gp${on?' on':''}" data-grp="${d.k}" aria-pressed="${on}"${off?' disabled':''} title="${ipEsc(off?L('Not available while a word-type filter is on','単語タイプの絞込中は使えません'):L(d.tipEn,d.tipJp))}"><i>${d.g}</i><span>${L(d.en,d.jp)}</span><b>${fmtNum(grp.counts[d.k]||0)}</b></button>`;
    }).join('');
    grpHtml=`<div class="gs-gf"><div class="gs-gf-h"><span>${L('GRUB STATUS','グループ状態')}</span><em>${L('TAP TO COMBINE','タップで組み合わせ')}</em></div><div class="gs-gf-g">${btns}</div></div>`;
  }
  let kLab=pills?`<div class="gs-gf-h gs-kh"><span>${L('KOTOBA TYPE','単語タイプ')}</span></div>`:'';
  return `${grpHtml}${kLab}${pills?`<div class="mm-pills">${pills}</div>`:''}${msInfoHtml(isJP,c.ptotal||0,c.blockCount,grp)}`;
}
function msFilterOpen(){
  if(document.getElementById('ms-filter-overlay')) return;
  let isJP=appLang==='jp', L=(en,jp)=>isJP?jp:en;
  let ov=document.createElement('div'); ov.id='ms-filter-overlay'; ov.className='mm-root kl-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box gs-fbox" role="dialog" aria-modal="true">
    <div class="kl-box-h"><span class="kl-box-t">${L('FILTER','フィルター')}</span><span class="kl-box-s">${ipEsc(String(currentProfile==null?'':currentProfile))}</span></div>
    <div id="ms-fbody">${msFilterBodyHtml()}</div>
    <div class="kl-acts"><button class="mm-btn dark" id="ms-fx">${ipIcon('check')} ${L('DONE','完了')}</button></div>
  </div>`;
  let close=_ktModalAttach(ov,'msfilter');
  ov.querySelector('#ms-fx').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  msFilterWire(ov);
}
/* isi popup diganti ulang setelah filter berubah */
function msFilterRefresh(){
  let ov=document.getElementById('ms-filter-overlay'); if(!ov) return;
  ov.querySelector('#ms-fbody').innerHTML=msFilterBodyHtml(); msFilterWire(ov);
}
function msFilterWire(ov){
  let apply=()=>{ window._gsN=GS_PAGE; window._gsSel=new Set(); msRerender(true); msFilterRefresh(); };
  ov.querySelectorAll('.gs-fp[data-pos]').forEach(b=>b.addEventListener('click',()=>{
    let c=b.dataset.pos,i=_msFilter.pos.indexOf(c);
    if(i>=0) _msFilter.pos.splice(i,1); else _msFilter.pos.push(c);
    apply();
  }));
  let s=ov.querySelector('.gs-fp[data-sim]');
  if(s) s.addEventListener('click',()=>{ _msFilter.simOnly=!_msFilter.simOnly; apply(); });
  ov.querySelectorAll('.gs-gp[data-grp]').forEach(b=>b.addEventListener('click',()=>{
    let k=b.dataset.grp, i=_msFilter.grp.indexOf(k), def=MS_GRP_DEFS.find(d=>d.k===k);
    if(i>=0) _msFilter.grp.splice(i,1);
    else{ _msFilter.grp.push(k); if(def&&def.ex){ let j=_msFilter.grp.indexOf(def.ex); if(j>=0) _msFilter.grp.splice(j,1); } }
    apply();
  }));
  let r=ov.querySelector('#ms-f-reset');
  if(r) r.addEventListener('click',()=>{ _msFilter={pos:[],simOnly:false,grp:[]}; apply(); });
  let hp=ov.querySelector('#ms-f-help');
  if(hp) hp.addEventListener('click',msPosHelp);
}
/* ── Popup penjelasan jenis kata (KK/KB/…): SEMUA berbahasa Jepang, kanji diberi furigana (<ruby>) ──
   Penanda furigana di data: {漢字|かんじ} → <ruby>漢字<rt>かんじ</rt></ruby>.  Tidak mengikuti bahasa aplikasi (selalu Jepang). */
const MS_POS_HELP=[
  {c:'kk',  jp:'{動詞|どうし}',     d:'{動作|どうさ}や{状態|じょうたい}を{表|あらわ}すことば。',                         ex:'{食|た}べる ・ {行|い}く ・ する'},
  {c:'kb',  jp:'{名詞|めいし}',     d:'{人|ひと}・{物|もの}・{事|こと}の{名前|なまえ}を{表|あらわ}すことば。',             ex:'{学校|がっこう} ・ {先生|せんせい} ・ {水|みず}'},
  {c:'ks',  jp:'{形容詞|けいようし}', d:'{物事|ものごと}の{様子|ようす}や{性質|せいしつ}を{表|あらわ}すことば。',           ex:'{大|おお}きい ・ {美味|おい}しい ・ {静|しず}か'},
  {c:'kket',jp:'{副詞|ふくし}',     d:'{動詞|どうし}などを{詳|くわ}しくすることば。',       ex:'とても ・ ゆっくり ・ {必|かなら}ず'},
  {c:'ksb', jp:'{接続詞|せつぞくし}', d:'{文|ぶん}と{文|ぶん}、{言葉|ことば}と{言葉|ことば}をつなぐことば。',               ex:'そして ・ しかし ・ だから'},
  {c:'ung', jp:'{表現|ひょうげん}',   d:'ひとまとまりで{使|つか}う{決|き}まった{言|い}い{方|かた}や{挨拶|あいさつ}。',     ex:'お{願|ねが}いします ・ ありがとう'},
  {c:'hit', jp:'{助数詞|じょすうし}', d:'{物|もの}を{数|かぞ}えるときに{使|つか}うことば。',                               ex:'〜{個|こ} ・ 〜{枚|まい} ・ 〜{冊|さつ}'},
  {c:'≈',   jp:'{似|に}た{語|ご}',    d:'{形|かたち}や{意味|いみ}が{似|に}ていて、{間違|まちが}えやすい{単語|たんご}のグループ。{同|おな}じコードの{語|ご}は{互|たが}いに{似|に}ています。', ex:'{持|も}つ ≈ {待|ま}つ ・ {未|み} ≈ {末|まつ}'}
];
function _msRuby(s){ return ipEsc(s).replace(/\{([^|}]+)\|([^}]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>'); }
function msPosHelp(){
  let ov=document.createElement('div'); ov.className='mm-root mm-jp kl-ov pg-ov';
  let rows=MS_POS_HELP.map(x=>`<div class="gs-pg"><span class="gs-pg-c${x.c==='≈'?' sim':''}">${ipEsc(x.c==='≈'?'≈':x.c.toUpperCase())}</span>
      <div class="gs-pg-m"><div class="gs-pg-top"><span class="gs-pg-n">${_msRuby(x.jp)}</span><span class="gs-pg-e"><span><ruby>例<rt>れい</rt></ruby></span>${_msRuby(x.ex)}</span></div><p class="gs-pg-d">${_msRuby(x.d)}</p></div></div>`).join('');
  ov.innerHTML=`<div class="kl-box gs-pgbox" role="dialog" aria-modal="true" aria-label="品詞の説明">
    <div class="kl-box-h"><span class="kl-box-t">${_msRuby('{品詞|ひんし}ガイド')}</span><span class="kl-box-s">KK · KB · KS …</span></div>
    <div class="gs-pg-list">${rows}</div>
    <div class="kl-acts"><button class="mm-btn dark" id="ms-help-x">${ipIcon('check')} ${_msRuby('{閉|と}じる')}</button></div>
  </div>`;
  let close0=_ktModalAttach(ov,'poshelp');
  /* Muat tanpa scroll di HP (tegak/mendatar): tata letak 1 kolom (sempit) / 2 kolom (lebar) diatur CSS,
     lalu skala huruf (--pgk) dikecilkan bertahap sampai seluruh daftar muat di layar. */
  let box=ov.querySelector('.gs-pgbox'), list=ov.querySelector('.gs-pg-list');
  function fit(){
    if(!ov.isConnected){ window.removeEventListener('resize',fit); return; }
    let k=1; box.style.setProperty('--pgk',k);
    for(let i=0;i<24&&k>.45&&(list.scrollHeight>list.clientHeight+1||list.scrollWidth>list.clientWidth+1);i++){ k=Math.round((k-.03)*100)/100; box.style.setProperty('--pgk',k); }
  }
  let close=()=>{ window.removeEventListener('resize',fit); close0(); };
  window.addEventListener('resize',fit);
  ov.querySelector('#ms-help-x').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  fit(); setTimeout(fit,120);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit);
  setTimeout(()=>{ let b=ov.querySelector('#ms-help-x'); if(b) b.focus({preventScroll:true}); },60);
}
/* render ulang internal (bukan layar baru): scroll dipertahankan; swap = hanya isi di bawah pill yang menyapu */
function msRerender(swap){
  let y=window.scrollY||0; window._msSwapNext=!!swap; renderGroup(); window.scrollTo(0,y);
}
function msWireControls(){
  /* tiles ⇄ simple ⇄ list */
  let v=document.getElementById('ms-view-toggle');
  if(v) v.addEventListener('click',()=>{
    missionView=missionView==='tiles'?'simple':(missionView==='simple'?'list':'tiles');
    saveAll();
    msRerender(true);
  });
  /* filter → popup */
  let f=document.getElementById('ms-filter-btn');
  if(f) f.addEventListener('click',msFilterOpen);
  /* jumlah soal: ketuk = melebar & pilihan muncul; pilih nilai lain = render ulang (lipat otomatis), nilai yang sama = lipat saja */
  let ctl=document.getElementById('gs-ctl'), sb=document.getElementById('ms-size-btn');
  if(sb) sb.addEventListener('click',e=>{ e.stopPropagation(); ctl.classList.add('open'); sb.setAttribute('aria-expanded','true'); });
  document.querySelectorAll('#gs-ctl .gs-opt').forEach(b=>b.addEventListener('click',e=>{
    if(+b.dataset.gsSize===_missionSize){ e.stopPropagation(); ctl.classList.remove('open'); if(sb) sb.setAttribute('aria-expanded','false'); }
  }));
  /* ketuk di luar baris kontrol = lipat kembali (dipasang sekali) */
  if(!window._msOutBound){ window._msOutBound=true;
    document.addEventListener('click',e=>{ let c=document.querySelector('#gs-ctl.open'); if(c&&!e.target.closest('#gs-ctl')) c.classList.remove('open'); });
  }
}

/* ── memulai sesi dari kumpulan kata hasil filter (sesi custom, seperti Group Pick) ── */
function msStartPool(pool){
  if(!pool||!pool.length){ if(typeof _bkNotify==='function') _bkNotify(L3('No words available.','単語がありません。','Tidak ada kata.')); renderGroup(); return; }
  window._skipCustomKotobaOnce=false;
  isCustomMode=true; customPool=[...pool]; sessionPool=[...pool];
  sessionWords=shuffle([...pool]); sessionSourceWords=[...sessionWords];
  currentStepAmount=sessionWords.length; renderMode();
}
function selectPoolBlock(i){ msStartPool((window._msBlocks||[])[i]); }
function startPoolAll(){ msStartPool(msFilteredWords()); }
