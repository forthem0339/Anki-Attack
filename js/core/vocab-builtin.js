/* ══════════════════════════════════════════════════════════
   KOSAKATA BAWAAN (N5–N1)
   ──────────────────────────────────────────────────────────
   • Isi kata (kanji, furigana, arti, penjelasan, grub kanji, jenis, kode mirip)
     adalah bagian APP: dibaca dari data/vocab-bundle.js dan bersifat tetap (read-only).
   • Yang disimpan di save hanyalah PROGRES per kata (benar/salah, SRS, coreScore,
     ★, dll) dengan kunci "kanji|furigana" → wordProgress, dan data tingkat-profil
     (xp, dst) → builtinMeta. Jadi save kecil, dan perbaikan data di update app
     tidak merusak progres.
   • Saat app dibuka, tiap level menjadi profil biasa (profiles["N3"], builtin:true),
     sehingga semua mode permainan yang ada tetap jalan tanpa ditulis ulang.
   • Kosakata buatan sendiri = profil biasa (Custom Grub), disimpan utuh seperti dulu.
   Dimuat setelah core/state.js (memakai lsGet & profiles); fungsi lain
   (parseKotobaLines, dst) hanya dipanggil saat boot.
   ══════════════════════════════════════════════════════════ */

const BUILTIN_LEVELS=['n5','n4','n3','n2','n1'];                    // urutan dari paling mudah
const BUILTIN_STATIC_KEYS=['kanji','hira','arti','artiId','artiEn','_defArtiId','_defArtiEn','expl','lvl','pos','sim','_lv2'];   // dari bundel, tidak disimpan di save
const BUILTIN_EDIT_KEYS=['artiUserId','artiUserIdAt','artiUserEn','artiUserEnAt','explUser','explUserAt'];   // editan pemain untuk kotoba utama (ikut sync lintas HP)
const BUILTIN_META_SKIP=['words','groups','builtin','level'];       // field profil yang diturunkan, tidak disimpan
const REMOVED_WORD_KEYS=['quiz','example','note'];   // fitur sudah dihapus — jangan dibawa/disimpan lagi

let wordProgress=lsGet('wordProgress',{});   // "kanji|hira" → {correct,wrong,interval,nextReview,coreScore,mark,...}
let builtinMeta=lsGet('builtinMeta',{});     // "N3" → {xp, group, finalTest, customGroups, ...}

function builtinProfileName(level){ return String(level).toUpperCase(); }
function isBuiltinProfile(name){ return !!(name&&profiles[name]&&profiles[name].builtin); }
function isReservedProfileName(name){ return BUILTIN_LEVELS.includes(String(name||'').trim().toLowerCase()); }
function builtinWordId(w){ return (w.kanji||'')+'|'+(w.hira||''); }
function builtinLevelsAvailable(){
  let csv=window.BUILTIN_VOCAB_CSV||{};
  return BUILTIN_LEVELS.filter(l=>typeof csv[l]==='string'&&csv[l].trim());
}

/* kata dianggap "punya progres" bila pernah dimainkan / diberi ★ / diedit arti atau penjelasan / diberi data tambahan */
function _wordTouched(w){
  return (w.correct||0)+(w.wrong||0)>0 || !!w.mark || (w.lastSeenAt||0)>0 || (w.leechCount||0)>0 || !!w.mastered ||
         typeof w.explUser==='string' || (w.explUserAt||0)>0 ||
         typeof w.artiUserId==='string' || (w.artiUserIdAt||0)>0 ||
         typeof w.artiUserEn==='string' || (w.artiUserEnAt||0)>0 ||
         (Array.isArray(w.studyDates)&&w.studyDates.length>0);
}

function _resolveBuiltinWordDisplay(w){
  if(!w) return;
  let enDict=(typeof window!=='undefined'&&window.BUILTIN_VOCAB_EN)||{};
  if(w._defArtiId===undefined) w._defArtiId=(w.artiId!==undefined?w.artiId:(w.arti||''));
  if(w._defArtiEn===undefined) w._defArtiEn=(w.artiEn!==undefined&&w.artiEn!=='')?w.artiEn:(enDict[builtinWordId(w)]||'');
  w.artiId=(typeof w.artiUserId==='string'&&w.artiUserId.trim())?w.artiUserId.trim():w._defArtiId;
  w.artiEn=(typeof w.artiUserEn==='string'&&w.artiUserEn.trim())?w.artiUserEn.trim():w._defArtiEn;
  let useEn=(typeof vocabLang!=='undefined'&&vocabLang==='en');
  w.arti=(useEn&&w.artiEn)?w.artiEn:w.artiId;
}

/* Bangun (ulang) semua profil bawaan dari bundel + progres tersimpan.
   Aman dipanggil berulang (boot, restore backup, reset). Profil custom tidak disentuh. */
function buildBuiltinProfiles(){
  let csv=window.BUILTIN_VOCAB_CSV||{};
  Object.keys(profiles).forEach(n=>{ if(profiles[n]&&profiles[n].builtin) delete profiles[n]; });
  let claimed=new Set(), claimedMap=new Map(), summary={levels:{},total:0,skippedDup:0};
  BUILTIN_LEVELS.forEach(lv=>{
    if(typeof csv[lv]!=='string'||!csv[lv].trim()) return;
    let name=builtinProfileName(lv);
    // profil custom yang kebetulan bernama "N3" dsb → beri nama lain supaya tidak bentrok
    if(profiles[name]&&!profiles[name].builtin){
      let alt=name+' (Custom)',i=2; while(profiles[alt]) alt=name+' (Custom '+(i++)+')';
      profiles[alt]=profiles[name]; profiles[alt]._renamedFrom=name; delete profiles[name];   // ingat nama asli (untuk migrasi)
      if(typeof currentProfile!=='undefined'&&currentProfile===name) currentProfile=alt;
    }
    let list=parseKotobaLines(csv[lv]).filter(w=>{
      let id=builtinWordId(w);
      if(claimed.has(id)){ summary.skippedDup++; let w0=claimedMap.get(id); if(w0&&w0.lvl!==lv&&!(w0._lv2||[]).includes(lv)) (w0._lv2=w0._lv2||[]).push(lv); return false; }   // catat level lain (chip JLPT bisa 2 level)   // kata yang sama di level lain: pakai yang paling mudah
      claimed.add(id); claimedMap.set(id,w); return true;
    });
    let enDict=(typeof window!=='undefined'&&window.BUILTIN_VOCAB_EN)||{};
    list.forEach(w=>{
      if(!w.lvl) w.lvl=lv;
      let wid=builtinWordId(w);
      w._defArtiId=w.arti||'';
      w._defArtiEn=enDict[wid]||'';
      let prog=wordProgress[wid];
      if(prog) Object.keys(prog).forEach(k=>{ if(!BUILTIN_STATIC_KEYS.includes(k)&&!REMOVED_WORD_KEYS.includes(k)) w[k]=prog[k]; });
      _resolveBuiltinWordDisplay(w);
      // penjelasan yang diedit pemain menimpa penjelasan bawaan (string kosong = sengaja dihapus)
      if(typeof w.explUser==='string'){ if(w.explUser) w.expl=w.explUser; else delete w.expl; }
    });
    let p={builtin:true,level:lv,words:list,xp:0};
    let meta=builtinMeta[name]; if(meta) Object.keys(meta).forEach(k=>{ if(!BUILTIN_META_SKIP.includes(k)) p[k]=meta[k]; });
    profiles[name]=p;
    summary.levels[lv]=list.length; summary.total+=list.length;
  });
  return summary;
}

/* Hanya profil custom (yang disimpan utuh) */
function customProfilesOnly(){
  let o={};
  Object.keys(profiles).forEach(n=>{ if(profiles[n]&&!profiles[n].builtin) o[n]=profiles[n]; });
  return o;
}

/* Ambil progres + meta dari profil bawaan yang sedang di memori → siap disimpan.
   Progres kata yang tidak ada lagi di bundel (mis. level belum terpasang) dipertahankan. */
function collectBuiltinState(){
  let prog={},meta={},live=new Set();
  Object.keys(profiles).forEach(n=>{
    let p=profiles[n]; if(!p||!p.builtin) return;
    let m={}; Object.keys(p).forEach(k=>{ if(!BUILTIN_META_SKIP.includes(k)) m[k]=p[k]; }); meta[n]=m;
    (p.words||[]).forEach(w=>{
      let id=builtinWordId(w); live.add(id);
      if(!_wordTouched(w)) return;
      let o={}; Object.keys(w).forEach(k=>{ if(!BUILTIN_STATIC_KEYS.includes(k)&&!REMOVED_WORD_KEYS.includes(k)) o[k]=w[k]; });
      prog[id]=o;
    });
  });
  Object.keys(wordProgress||{}).forEach(id=>{ if(!live.has(id)) prog[id]=wordProgress[id]; });
  Object.keys(builtinMeta||{}).forEach(n=>{ if(!meta[n]) meta[n]=builtinMeta[n]; });
  return {wordProgress:prog,builtinMeta:meta};
}

/* Bahasa arti kosakata utama (terpisah dari bahasa UI `appLang`): 'id' | 'en' */
function getArti(w){
  if(!w) return '';
  if(typeof vocabLang!=='undefined'&&vocabLang==='en'&&w.artiEn) return w.artiEn;
  return (w.artiId!==undefined&&w.artiId!=='')?w.artiId:(w.arti||'');
}
function applyVocabLangToBuiltins(){
  let enDict=(typeof window!=='undefined'&&window.BUILTIN_VOCAB_EN)||{};
  Object.keys(profiles||{}).forEach(n=>{
    let p=profiles[n]; if(!p||!p.builtin) return;
    (p.words||[]).forEach(w=>{
      if(!w) return;
      if(w._defArtiId===undefined) w._defArtiId=(w.artiId!==undefined?w.artiId:(w.arti||''));
      if(w._defArtiEn===undefined||!w._defArtiEn) w._defArtiEn=enDict[builtinWordId(w)]||'';
      _resolveBuiltinWordDisplay(w);
    });
  });
  if(typeof currentProfile!=='undefined'&&currentProfile&&profiles[currentProfile]&&profiles[currentProfile].builtin){
    if(typeof words!=='undefined') words=[...(profiles[currentProfile].words||[])];
  }
}
function setBuiltinWordEdits(word,edits){
  if(!word||!edits||typeof edits!=='object') return null;
  let wid=builtinWordId(word);
  let m=null;
  Object.keys(profiles||{}).some(n=>{
    let p=profiles[n]; if(!p||!p.builtin||!Array.isArray(p.words)) return false;
    let found=p.words.find(x=>x===word||builtinWordId(x)===wid);
    if(found){ m=found; return true; }
    return false;
  });
  if(!m) return null;
  let now=Date.now();
  if(m._defArtiId===undefined) m._defArtiId=(m.artiId!==undefined?m.artiId:(m.arti||''));
  if(m._defArtiEn===undefined) m._defArtiEn=((typeof window!=='undefined'&&window.BUILTIN_VOCAB_EN)||{})[wid]||'';
  let changed=false;
  if(edits.artiId!==undefined){
    let v=String(edits.artiId==null?'':edits.artiId).trim();
    let nextVal=(!v||v===m._defArtiId)?'':v;
    if(nextVal!==(typeof m.artiUserId==='string'?m.artiUserId:'')){
      m.artiUserId=nextVal;
      m.artiUserIdAt=now;
      changed=true;
    }
  }
  if(edits.artiEn!==undefined){
    let v=String(edits.artiEn==null?'':edits.artiEn).trim();
    let nextVal=(!v||v===m._defArtiEn)?'':v;
    if(nextVal!==(typeof m.artiUserEn==='string'?m.artiUserEn:'')){
      m.artiUserEn=nextVal;
      m.artiUserEnAt=now;
      changed=true;
    }
  }
  if(edits.expl!==undefined){
    let v=String(edits.expl==null?'':edits.expl).trim();
    if(v!==(typeof m.explUser==='string'?m.explUser:(m.expl||''))){
      m.explUser=v;
      m.explUserAt=now;
      if(typeof setWordMeta==='function') setWordMeta(m,{expl:v});
      else { if(v) m.expl=v; else delete m.expl; }
      changed=true;
    }
  }
  _resolveBuiltinWordDisplay(m);
  const copyLive=(target)=>{
    if(!target||target===m||builtinWordId(target)!==wid) return;
    ['_defArtiId','_defArtiEn','artiId','artiEn','arti','artiUserId','artiUserIdAt','artiUserEn','artiUserEnAt','explUser','explUserAt'].forEach(k=>{
      if(m[k]!==undefined) target[k]=m[k];
    });
    if(typeof m.expl==='string'&&m.expl) target.expl=m.expl; else delete target.expl;
  };
  copyLive(word);
  if(typeof currentWord!=='undefined'&&currentWord) copyLive(currentWord);
  if(typeof sessionWords!=='undefined'&&Array.isArray(sessionWords)) sessionWords.forEach(copyLive);
  if(typeof words!=='undefined'&&Array.isArray(words)) words.forEach(copyLive);
  if(changed){
    if(typeof saveAllNow==='function') saveAllNow();
    else if(typeof saveAll==='function') saveAll();
  }
  return m;
}
function setVocabLang(lang){
  vocabLang=(lang==='en')?'en':'id';
  applyVocabLangToBuiltins();
  if(typeof saveAllNow==='function') saveAllNow();
  return vocabLang;
}
