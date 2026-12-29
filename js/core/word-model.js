/* ══════════════════════════════════════════════════════════
   WORD MODEL v2 — satu kata menyimpan banyak informasi
   ──────────────────────────────────────────────────────────
   Field dasar (sudah ada sejak dulu):  kanji, hira, arti + data belajar
   Field baru dari CSV:
     expl : penjelasan (teks bebas; pengganti sistem "note")
     lvl  : grub kanji / level, huruf kecil, mis. "n3"
     pos  : jenis kosakata, array kode, mis. ["kk"] atau ["kb","kket"]
     sim  : kode kotoba mirip, huruf besar, mis. "SP024"
   (Nama `jenis`/`penjelasan` sengaja TIDAK dipakai di level kata karena
    sistem quiz lama memakainya untuk hal lain; sistem itu sudah dihapus.)
   File ini hanya berisi data + helper murni; UI-nya ada di
   systems/word-info.js. Dimuat sebelum state.js, jadi tidak boleh
   memanggil fungsi dari file yang dimuat belakangan saat load.
   ══════════════════════════════════════════════════════════ */

/* kode jenis → label. kk/kb/ks/ung dari spesifikasi; kket/ksb/hit ada di CSV N3. */
const WORD_POS_TYPES={
  kk:  {label:'Verb',        id:'Kata Kerja',      jp:'動詞',   color:'#e8a838'},
  kb:  {label:'Noun',        id:'Kata Benda',      jp:'名詞',   color:'#3a9ad0'},
  ks:  {label:'Adjective',   id:'Kata Sifat',      jp:'形容詞', color:'#3a9a5c'},
  kket:{label:'Adverb',      id:'Kata Keterangan', jp:'副詞',   color:'#9c55d0'},
  ksb: {label:'Conjunction', id:'Kata Sambung',    jp:'接続詞', color:'#d06a9c'},
  ung: {label:'Expression',  id:'Ungkapan',        jp:'表現',   color:'#c98a3a'},
  hit: {label:'Counter',     id:'Hitungan',        jp:'助数詞', color:'#4ab8b0'}
};

function _wmClean(s){ return String(s==null?'':s).trim(); }

/* "kk" | "kk+kb" | "kk, kb" | ["kk","kb"] → ["kk","kb"] */
function normPosList(v){
  let arr=Array.isArray(v)?v:String(v==null?'':v).split(/[+,;/|\s]+/);
  let out=[];
  arr.forEach(x=>{ x=_wmClean(x).toLowerCase(); if(x&&!out.includes(x)) out.push(x); });
  return out;
}
function normSimCode(v){ return _wmClean(v).replace(/\s+/g,'').toUpperCase(); }
function normLevelLabel(v){ return _wmClean(v).toLowerCase(); }

function wordPosLabel(code,isJP){
  let t=WORD_POS_TYPES[code];
  if(!t) return String(code||'').toUpperCase();
  if(isJP||(typeof appLang!=='undefined'&&appLang==='jp')) return t.jp;
  if(typeof appLang!=='undefined'&&appLang==='id') return t.id||t.label;
  return t.label;
}
function wordPosColor(code){ return (WORD_POS_TYPES[code]&&WORD_POS_TYPES[code].color)||'#8a94a6'; }

/* Isi / ubah meta sebuah kata.
   Key yang TIDAK ada di `meta` dibiarkan; key yang ada tapi kosong = dihapus. */
function setWordMeta(w,meta){
  if(!w||!meta) return w;
  if('expl' in meta){ let v=_wmClean(meta.expl); if(v) w.expl=v; else delete w.expl; }
  if('lvl'  in meta){ let v=normLevelLabel(meta.lvl); if(v) w.lvl=v; else delete w.lvl; }
  if('pos'  in meta){ let a=normPosList(meta.pos); if(a.length) w.pos=a; else delete w.pos; }
  if('sim'  in meta){ let v=normSimCode(meta.sim); if(v) w.sim=v; else delete w.sim; }
  return w;
}

/* Semua objek kata unik dari sebuah profil (words + isi groups, tanpa duplikat referensi) */
function _allWordObjects(p){
  let seen=new Set(),out=[];
  let add=w=>{ if(w&&typeof w==='object'&&!seen.has(w)){ seen.add(w); out.push(w); } };
  (p&&p.words||[]).forEach(add);
  (p&&p.groups||[]).forEach(g=>{ if(Array.isArray(g)) g.forEach(add); });
  return out;
}

/* Migrasi data lama → model v2. Aman dipanggil berulang (idempotent).
   - note lama dipindah ke expl bila expl masih kosong, lalu field note dibuang
   - pos/sim/lvl dirapikan formatnya */
function migrateWordModel(){
  let changed=false;
  try{
    Object.keys(profiles||{}).forEach(pn=>{
      _allWordObjects(profiles[pn]).forEach(w=>{
        if('note' in w){
          let n=_wmClean(w.note);
          if(n&&!_wmClean(w.expl)) w.expl=n;
          delete w.note; changed=true;
        }
        // fitur quiz & contoh kalimat sudah dihapus → buang datanya supaya save tidak membengkak
        if('quiz' in w){ delete w.quiz; changed=true; }
        if('example' in w){ delete w.example; changed=true; }
        if(typeof w.arti==='string'&&w.arti.includes(';')){ let cleanArti=w.arti.replace(/\s*;\s*/g,', ').replace(/\s*,\s*,\s*/g,', ').trim(); if(cleanArti!==w.arti){ w.arti=cleanArti; changed=true; } }
        if(typeof w.pos==='string'){ let a=normPosList(w.pos); if(a.length) w.pos=a; else delete w.pos; changed=true; }
        if(w.sim&&w.sim!==normSimCode(w.sim)){ w.sim=normSimCode(w.sim); changed=true; }
        if(w.lvl&&w.lvl!==normLevelLabel(w.lvl)){ w.lvl=normLevelLabel(w.lvl); changed=true; }
      });
    });
  }catch(e){ console.warn('[Kotoba] migrateWordModel:',e); }
  if(changed&&typeof saveAll==='function') saveAll();
  return changed;
}

/* ══════════ ROMAJI ↔ HIRAGANA & UNIVERSAL SEARCH ══════════ */
const _ROM_TO_HIRA = {
  a:'あ', i:'い', u:'う', e:'え', o:'お',
  ka:'か', ki:'き', ku:'く', ke:'け', ko:'こ',
  sa:'さ', shi:'し', si:'し', su:'す', se:'せ', so:'そ',
  ta:'た', chi:'ち', ti:'ち', tsu:'つ', tu:'つ', te:'て', to:'と',
  na:'な', ni:'に', nu:'ぬ', ne:'ね', no:'の',
  ha:'は', hi:'ひ', fu:'ふ', hu:'ふ', he:'へ', ho:'ほ',
  ma:'ま', mi:'み', mu:'む', me:'め', mo:'も',
  ya:'や', yu:'ゆ', yo:'よ',
  ra:'ら', ri:'り', ru:'る', re:'れ', ro:'ろ',
  wa:'わ', wo:'を', nn:'ん', n:'ん',
  ga:'が', gi:'ぎ', gu:'ぐ', ge:'げ', go:'ご',
  za:'ざ', ji:'じ', zi:'じ', zu:'ず', ze:'ぜ', zo:'ぞ',
  da:'だ', di:'ぢ', du:'づ', de:'デ', do:'ど',
  ba:'ば', bi:'び', bu:'ぶ', be:'べ', bo:'ぼ',
  pa:'ぱ', pi:'ぴ', pu:'ぷ', pe:'ぺ', po:'ぽ',
  kya:'きゃ', kyu:'きゅ', kyo:'きょ',
  sha:'しゃ', shu:'しゅ', sho:'しょ', sya:'しゃ', syu:'しゅ', syo:'しょ',
  cha:'ちゃ', chu:'ちゅ', cho:'ちょ', tya:'ちゃ', tyu:'ちゅ', tyo:'ちょ',
  nya:'にゃ', nyu:'にゅ', nyo:'にょ',
  hya:'ひゃ', hyu:'ひゅ', hyo:'ひょ',
  mya:'みゃ', myu:'みゅ', myo:'みょ',
  rya:'りゃ', ryu:'りゅ', ryo:'りょ',
  gya:'ぎゃ', gyu:'ぎゅ', gyo:'ぎょ',
  ja:'じゃ', ju:'じゅ', jo:'じょ', jya:'じゃ', jyu:'じゅ', jyo:'じょ', zya:'じゃ', zyu:'じゅ', zyo:'じょ',
  bya:'びゃ', byu:'びゅ', byo:'びょ',
  pya:'ぴゃ', pyu:'ぴゅ', pyo:'ぴょ',
  fa:'ふぁ', fi:'ふぃ', fe:'ふぇ', fo:'ふぉ'
};

const _HIRA_TO_ROM = {
  'あ':'a','い':'i','う':'u','え':'e','お':'o',
  'か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
  'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so',
  'た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
  'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no',
  'は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
  'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo',
  'や':'ya','ゆ':'yu','よ':'yo',
  'ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro',
  'わ':'wa','を':'wo','ん':'n',
  'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go',
  'ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo',
  'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do',
  'ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
  'ぱ':'pa','pi':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po',
  'きゃ':'kya','きゅ':'kyu','きょ':'kyo',
  'しゃ':'sha','しゅ':'shu','しょ':'sho',
  'ちゃ':'cha','ちゅ':'chu','ちょ':'cho',
  'にゃ':'nya','にゅ':'nyu','にょ':'nyo',
  'ひゃ':'hya','ひゅ':'hyu','ひょ':'hyo',
  'みゃ':'mya','みゅ':'myu','みょ':'myo',
  'りゃ':'rya','りゅ':'ryu','りょ':'ryo',
  'ぎゃ':'gya','ぎゅ':'gyu','ぎょ':'gyo',
  'じゃ':'ja','じゅ':'ju','じょ':'jo',
  'びゃ':'bya','びゅ':'byu','びょ':'byo',
  'ぴゃ':'pya','ぴゅ':'pyu','ぴょ':'pyo',
  'ふぁ':'fa','ふぃ':'fi','ふぇ':'fe','ふぉ':'fo'
};

function romajiToHiragana(str){
  if(!str) return '';
  let s=String(str).toLowerCase().trim(), res='', i=0;
  while(i<s.length){
    if(i+1<s.length && s[i]===s[i+1] && /[bcdfghjklmpqrstvwxyz]/.test(s[i]) && s[i]!=='n'){
      res+='っ'; i++; continue;
    }
    if(s.slice(i,i+3)==='tch'){ res+='っ'; i++; continue; }
    let s3=s.slice(i,i+3); if(_ROM_TO_HIRA[s3]){ res+=_ROM_TO_HIRA[s3]; i+=3; continue; }
    let s2=s.slice(i,i+2); if(_ROM_TO_HIRA[s2]){ res+=_ROM_TO_HIRA[s2]; i+=2; continue; }
    let s1=s.slice(i,i+1); if(_ROM_TO_HIRA[s1]){ res+=_ROM_TO_HIRA[s1]; i+=1; continue; }
    res+=s[i]; i++;
  }
  return res;
}

function hiraganaToRomaji(str){
  if(!str) return '';
  let s=String(str).replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60));
  let res='', i=0;
  while(i<s.length){
    if(s[i]==='っ'){
      let next2=s.slice(i+1,i+3), next1=s.slice(i+1,i+2);
      let rom=_HIRA_TO_ROM[next2]||_HIRA_TO_ROM[next1]||'';
      if(rom) res+=rom[0];
      i++; continue;
    }
    let s2=s.slice(i,i+2); if(_HIRA_TO_ROM[s2]){ res+=_HIRA_TO_ROM[s2]; i+=2; continue; }
    let s1=s.slice(i,i+1); if(_HIRA_TO_ROM[s1]){ res+=_HIRA_TO_ROM[s1]; i+=1; continue; }
    res+=s[i]; i++;
  }
  return res;
}

function wordMatchesQuery(w, q){
  if(!w) return false;
  q=String(q==null?'':q).trim().toLowerCase();
  if(!q) return true;
  let qHira=q.replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60));
  let wk=(w.kanji||'').toLowerCase();
  let wh=(w.hira||'').toLowerCase();
  let wa=(w.arti||'').toLowerCase();
  let waId=(w.artiId||'').toLowerCase();
  let waEn=(w.artiEn||'').toLowerCase();
  let we=(w.expl||'').toLowerCase();

  if(wk.includes(q) || wh.includes(q) || wa.includes(q) || waId.includes(q) || waEn.includes(q) || we.includes(q)) return true;
  if(qHira!==q && (wk.includes(qHira) || wh.includes(qHira))) return true;

  if(/[a-z]/.test(q)){
    let qFromRom=romajiToHiragana(q);
    if(qFromRom && (wh.includes(qFromRom) || wk.includes(qFromRom))) return true;
    if(wh){
      let wRom=hiraganaToRomaji(wh);
      if(wRom.includes(q)) return true;
    }
  }
  return false;
}
