/* ══════════════════════════════════════════════════════════════
   PENCOCOKAN JAWABAN MODE KETIK  (dipakai checkTyping di game-core.js; Row Mode memakai checkTyping juga)

   Sebelumnya: val.toLowerCase()===correct.toLowerCase()  → jawaban benar sering dianggap salah.
   Sekarang, jawaban dianggap BENAR bila:
   1. Cocok persis setelah normalisasi (NFKC, huruf kecil, spasi/tanda baca diabaikan).
   2. ARTI ganda: "Anda; kamu", "Bapak/Ibu/Saudara" → mengetik salah satu arti saja sudah benar
      (boleh juga beberapa sekaligus, dipisah ; , atau /). Isi dalam kurung ( ) boleh diabaikan,
      "..." / "〜" di arti diabaikan.
   3. Jawaban JEPANG dengan varian "A / B" atau "A・B" (mis. あく / すく, きす・きする) → salah satu varian benar.
      Tanda baca (、。…) dan spasi diabaikan. Bila jawaban hiragana murni, katakana juga diterima.
   4. TYPO kecil pada ARTI (bukan jawaban Jepang): selisih 1 huruf untuk kata ≥6 huruf, 2 huruf untuk ≥11 huruf.
      Dihitung benar, tapi ejaan yang benar ditampilkan.

   Hasil: matchTypedAnswer(val, correct) → {ok, level:'exact'|'partial'|'typo'|'wrong'}
     partial = benar, tetapi masih ada arti/varian lain (ditampilkan "FULL: …")
     typo    = benar dengan salah ketik kecil (ditampilkan "SPELLING: …")
   Ubah AM_TYPO_TOLERANCE ke false untuk mematikan toleransi typo.
   ══════════════════════════════════════════════════════════════ */
const AM_TYPO_TOLERANCE = true;

const _AM_JP_RE = /[\u3040-\u30ff\u3400-\u9fff]/;

function _amStripParen(s){
  return s.replace(/[（(][^）)]*[）)]/g,' ');
}

/* Normalisasi satu potong teks. kind: 'jp' (kana/kanji) atau 'arti' (Indonesia) */
function _amNorm(s,kind){
  s=String(s==null?'':s).normalize('NFKC').toLowerCase();
  if(kind==='arti'){
    return s.replace(/[.…〜~'"’`!?]/g,'').replace(/\s+/g,' ').trim();
  }
  return s.replace(/[\s、。，,.!?！？「」『』…〜~・/()（）\-]/g,'');
}

function _amKataToHira(s){
  return s.replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60));
}

/* Jarak edit Damerau (tukar dua huruf bersebelahan = 1) */
function _amDist(a,b){
  const n=a.length,m=b.length;
  if(!n)return m; if(!m)return n;
  const d=[];
  for(let i=0;i<=n;i++){d[i]=[i];}
  for(let j=1;j<=m;j++)d[0][j]=j;
  for(let i=1;i<=n;i++){
    for(let j=1;j<=m;j++){
      const cost=a[i-1]===b[j-1]?0:1;
      d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+cost);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
    }
  }
  return d[n][m];
}

function _amNear(t,v){
  const allow=v.length>=11?2:(v.length>=6?1:0);
  if(!allow||Math.abs(t.length-v.length)>allow)return false;
  return _amDist(t,v)<=allow;
}

/* Semua bentuk jawaban yang diterima untuk `correct` */
function _amVariants(correct){
  const c=String(correct==null?'':correct).normalize('NFKC');
  const kind=_AM_JP_RE.test(c)?'jp':'arti';
  const list=[]; const seen=new Set(); const parts=[];
  const add=(t,isPart)=>{
    t=_amNorm(t,kind);
    if(!t)return;
    if(isPart&&kind==='arti'&&t.length<2)return;   // potongan 1 huruf terlalu longgar
    if(!seen.has(t)){seen.add(t);list.push(t);}
    if(isPart&&parts.indexOf(t)<0)parts.push(t);
  };
  add(c,false);                                     // list[0] = jawaban lengkap
  const noParen=_amStripParen(c);
  add(noParen,false);
  const splitter=kind==='jp'?/[\/・]/:/[;,\/]/;
  noParen.split(splitter).forEach(t=>add(t,true));
  if(kind==='arti') c.split(/[;,]/).forEach(t=>add(t,false));   // potongan yang masih membawa kurung
  return {kind:kind,list:list,parts:parts,full:list[0]||''};
}

function matchTypedAnswer(val,correct){
  const A=_amVariants(correct);
  const kind=A.kind;
  // Hiragana murni → katakana yang diketik ikut diterima
  const fold=kind==='jp'&&A.list.length>0&&A.list.every(v=>/^[\u3041-\u3096\u30fc]+$/.test(v));
  const prep=s=>fold?_amKataToHira(s):s;
  const raw=String(val==null?'':val);
  if(!_amNorm(raw,kind))return {ok:false,level:'wrong'};

  if(prep(_amNorm(raw,kind))===A.full)return {ok:true,level:'exact'};

  const v0=raw.normalize('NFKC');
  const splitter=kind==='jp'?/[\/・]/:/[;,\/]/;
  const toks=_amStripParen(v0).split(splitter).map(t=>prep(_amNorm(t,kind))).filter(Boolean);
  if(!toks.length)return {ok:false,level:'wrong'};

  const set=new Set(A.list);
  const matched=new Set();
  let typo=false;
  for(let i=0;i<toks.length;i++){
    const t=toks[i];
    if(set.has(t)){matched.add(t);continue;}
    if(kind==='arti'&&AM_TYPO_TOLERANCE){
      const hit=A.list.find(v=>_amNear(t,v));
      if(hit){typo=true;matched.add(hit);continue;}
    }
    return {ok:false,level:'wrong'};
  }
  if(typo)return {ok:true,level:'typo'};
  const partial=A.parts.length>1&&A.parts.some(p=>!matched.has(p));
  return {ok:true,level:partial?'partial':'exact'};
}

/* Catatan kecil di samping "✓ CORRECT" bila jawabannya benar tapi tidak persis/lengkap */
function _amNoteHtml(m,correct){
  if(!m||!m.ok||m.level==='exact')return '';
  const isJP=(typeof appLang!=='undefined')&&appLang==='jp';
  const esc=(typeof ipEsc==='function')?ipEsc:(x=>String(x));
  const lab=m.level==='typo'?(isJP?'綴り':'SPELLING'):(isJP?'全体':'FULL');
  return ` <span class="gm-am-note">· ${lab}: <b>${esc(correct)}</b></span>`;
}

/* ══════════════════════════════════════════════════════════════
   ROMAJI → KANA (live) untuk soal yang jawabannya hiragana murni (mis. Kanji → Hiragana)
   Ketik "gakusei" → がくせい. IME Jepang tetap bekerja (konversi dilewati saat composing).
   "nn" / "n'" = ん, "n" sebelum konsonan = ん, konsonan ganda = っ, "-" = ー
   ══════════════════════════════════════════════════════════════ */
const _AM_RM=(function(){
  const t={};
  const set=(k,v)=>{t[k]=v;};
  [['a','あ'],['i','い'],['u','う'],['e','え'],['o','お']].forEach(x=>set(x[0],x[1]));
  const rows={
    k:'かきくけこ',s:'さしすせそ',t:'たちつてと',n:'なにぬねの',h:'はひふへほ',m:'まみむめも',r:'らりるれろ',
    g:'がぎぐげご',z:'ざじずぜぞ',d:'だぢづでど',b:'ばびぶべぼ',p:'ぱぴぷぺぽ'
  };
  const V='aiueo';
  Object.keys(rows).forEach(c=>{for(let i=0;i<5;i++)set(c+V[i],rows[c][i]);});
  set('ya','や');set('yu','ゆ');set('yo','よ');set('wa','わ');set('wo','を');
  set('shi','し');set('chi','ち');set('tsu','つ');set('fu','ふ');set('ji','じ');
  set('si','し');set('ti','ち');set('tu','つ');set('hu','ふ');set('zi','じ');
  // yoon: kya, sha, cha, ja, ...
  const yo={k:'き',g:'ぎ',n:'に',h:'ひ',b:'び',p:'ぴ',m:'み',r:'り'};
  Object.keys(yo).forEach(c=>{set(c+'ya',yo[c]+'ゃ');set(c+'yu',yo[c]+'ゅ');set(c+'yo',yo[c]+'ょ');});
  [['sh','し'],['sy','し'],['ch','ち'],['ty','ち'],['cy','ち'],['j','じ'],['jy','じ'],['zy','じ'],['dy','ぢ']].forEach(x=>{
    const a=x[0],k=x[1];
    if(a==='sh'||a==='ch'||a==='j'){set(a+'a',k+'ゃ');set(a+'u',k+'ゅ');set(a+'o',k+'ょ');}
    else{set(a+'a',k+'ゃ');set(a+'u',k+'ゅ');set(a+'o',k+'ょ');}
  });
  set('she','しぇ');set('che','ちぇ');set('je','じぇ');
  // kecil
  [['xa','ぁ'],['xi','ぃ'],['xu','ぅ'],['xe','ぇ'],['xo','ぉ'],['la','ぁ'],['li','ぃ'],['lu','ぅ'],['le','ぇ'],['lo','ぉ'],
   ['xya','ゃ'],['xyu','ゅ'],['xyo','ょ'],['lya','ゃ'],['lyu','ゅ'],['lyo','ょ'],
   ['xtu','っ'],['xtsu','っ'],['ltu','っ'],['ltsu','っ']].forEach(x=>set(x[0],x[1]));
  return t;
})();

/* final=true: "n" di ujung juga jadi ん (dipakai saat jawaban dikirim) */
function _amRomaji(s,final){
  s=String(s==null?'':s).normalize('NFKC');
  const n=s.length; let out='',i=0;
  const isV=ch=>!!ch&&/[aiueo]/i.test(ch);
  while(i<n){
    const c=s[i], l=c.toLowerCase();
    if(!/[a-z'\-]/i.test(c)){out+=c;i++;continue;}
    if(l==='-'){out+='ー';i++;continue;}
    if(l==="'"){out+=c;i++;continue;}
    if(l==='n'){
      const nx=s[i+1];
      if(nx===undefined){ if(final){out+='ん';}else{out+=c;} i++; continue; }
      const nl=nx.toLowerCase();
      if(nl==="'"){out+='ん';i+=2;continue;}
      if(nl==='n'){ if(isV(s[i+2])||(s[i+2]&&s[i+2].toLowerCase()==='y')){out+='ん';i++;} else {out+='ん';i+=2;} continue; }
      if(!isV(nx)&&nl!=='y'){out+='ん';i++;continue;}
    }
    if(/[bcdfghjklmpqrstvwxyz]/.test(l)&&l!=='n'&&s[i+1]&&s[i+1].toLowerCase()===l){out+='っ';i++;continue;}
    let hit=false;
    for(let len=4;len>=1;len--){
      const sub=s.substr(i,len).toLowerCase();
      if(sub.length===len&&_AM_RM[sub]){out+=_AM_RM[sub];i+=len;hit=true;break;}
    }
    if(!hit){out+=c;i++;}
  }
  return out;
}

/* Jawaban hiragana murni (semua varian)? → romaji aktif */
function _amWantsKana(correct){
  const A=_amVariants(correct);
  return A.kind==='jp'&&A.list.length>0&&A.list.every(v=>/^[\u3041-\u3096\u30fc]+$/.test(v));
}
function amAttachRomaji(input,correct){
  if(!input||!_amWantsKana(correct))return;
  input.setAttribute('autocapitalize','none');input.setAttribute('autocorrect','off');input.setAttribute('spellcheck','false');
  input.addEventListener('input',e=>{
    if(e.isComposing)return;
    const v=input.value, nv=_amRomaji(v,false);
    if(nv!==v){ const atEnd=input.selectionStart===v.length; input.value=nv; if(atEnd){try{input.setSelectionRange(nv.length,nv.length);}catch(_){}} }
  });
}
/* Saat dikirim: sisa "n" di ujung → ん */
function _amPrepareInput(val,correct){
  return _amWantsKana(correct)?_amRomaji(val,true):val;
}

/* ══ Jawaban salah: penjelasan kata langsung terbuka (kesempatan belajar terbaik), tombol ≈ MIRIP disorot ══ */
function _amOnWrong(){
  try{
    if(typeof isSecretActive==='function'&&isSecretActive())return;
    if(typeof window._gmSetNoteOpen==='function'&&document.getElementById('gm-note-box')){
      window._gmSetNoteOpen(true);
    }
    const box=document.getElementById('wi-expl'), b=document.getElementById('wi-expl-btn');
    if(box){
      box.style.display='flex';
      if(b){ if(typeof _wiSetExplBtn==='function') _wiSetExplBtn(b,true); else b.classList.add('on'); }
    }
    const sim=document.getElementById('wi-sim-btn'); if(sim)sim.classList.add('wi-attn');
  }catch(e){}
}
/* Tambahan jeda sebelum soal berikutnya bila salah dan ada penjelasan (tekan tombol apa saja = lanjut) */
function _amWrongExtra(isCorrect){
  try{
    if(isCorrect)return 0;
    if(typeof isSecretActive==='function'&&isSecretActive())return 0;
    if(typeof hardcoreMode!=='undefined'&&hardcoreMode)return 0;
    return (document.getElementById('wi-expl')||document.querySelector('#gm-note-box[data-has-note="1"]'))?1800:0;
  }catch(e){return 0;}
}
