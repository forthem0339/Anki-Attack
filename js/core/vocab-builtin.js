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
const BUILTIN_STATIC_KEYS=['kanji','hira','arti','artiId','artiEn','expl','lvl','pos','sim','_lv2'];   // dari bundel, tidak disimpan di save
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

/* kata dianggap "punya progres" bila pernah dimainkan / diberi ★ / diberi data tambahan */
function _wordTouched(w){
  return (w.correct||0)+(w.wrong||0)>0 || !!w.mark || (w.lastSeenAt||0)>0 || (w.leechCount||0)>0 || !!w.mastered || typeof w.explUser==='string' ||
         (Array.isArray(w.studyDates)&&w.studyDates.length>0);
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
      w.artiId=w.arti||'';
      w.artiEn=enDict[wid]||'';
      w.arti=(typeof vocabLang!=='undefined'&&vocabLang==='en'&&w.artiEn)?w.artiEn:w.artiId;
      let prog=wordProgress[wid];
      if(prog) Object.keys(prog).forEach(k=>{ if(!BUILTIN_STATIC_KEYS.includes(k)&&!REMOVED_WORD_KEYS.includes(k)) w[k]=prog[k]; });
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
  let useEn=(typeof vocabLang!=='undefined'&&vocabLang==='en');
  Object.keys(profiles||{}).forEach(n=>{
    let p=profiles[n]; if(!p||!p.builtin) return;
    (p.words||[]).forEach(w=>{
      if(!w) return;
      if(w.artiId===undefined) w.artiId=w.arti||'';
      if(w.artiEn===undefined||!w.artiEn) w.artiEn=enDict[builtinWordId(w)]||'';
      w.arti=(useEn&&w.artiEn)?w.artiEn:w.artiId;
    });
  });
  if(typeof currentProfile!=='undefined'&&currentProfile&&profiles[currentProfile]&&profiles[currentProfile].builtin){
    if(typeof words!=='undefined') words=[...(profiles[currentProfile].words||[])];
  }
}
function setVocabLang(lang){
  vocabLang=(lang==='en')?'en':'id';
  applyVocabLangToBuiltins();
  if(typeof saveAllNow==='function') saveAllNow();
  return vocabLang;
}
