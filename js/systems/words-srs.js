function makeWordObj(kanji,hira,arti,meta){let w={kanji:kanji.trim(),hira:hira.trim(),arti:arti.trim(),correct:0,wrong:0,mastered:false,interval:1,nextReview:Date.now(),coreScore:20,totalResponseMs:0,responseCount:0,fastestResponseMs:0,slowestResponseMs:0,lastSeenAt:0,leechCount:0,isLeech:false,studyDates:[]};if(meta)setWordMeta(w,meta);return w;}

/* ── ROBUST KOTOBA TEXT/CSV PARSER ──
   Fixes real-world "import tidak jalan di laptop" cases:
   - Windows CRLF line endings (\r left dangling on every field)
   - UTF-8 BOM at the start of a file saved from Notepad/Excel
   - Excel with an Indonesian/EU regional format exports CSV with ";" as the
     delimiter (comma is the decimal separator there), not ",". Detect the
     delimiter instead of hardcoding a comma so those files actually import.
   - Tab-separated paste from a spreadsheet
   - Quoted fields (e.g. "Halo, apa kabar?") that contain the delimiter itself
   - A header row like "kanji,hiragana,arti" — skipped instead of imported as junk data
   Used by createProfileCSV, createProfileText, and parseKotobaText so every
   import path behaves the same way. */
function _detectKotobaDelimiter(text){
  let lines=(text||'').split('\n');
  // Header dikenali (mis. "kanji,furigana,arti,penjelasan,...") → pakai pemisah header itu,
  // jangan dihitung dari isi: kolom penjelasan/arti sering mengandung ";" atau ",".
  let first=lines.find(l=>l.trim())||'';
  for(let d of [',','\t',';']){
    if(first.split(d).length>=3){
      let keys=first.split(d).map(_kotobaHeaderKey).filter(Boolean);
      if(keys.includes('kanji')&&keys.length>=3) return d;
    }
  }
  let sample=lines.slice(0,25).join('\n');
  let counts={'\t':(sample.match(/\t/g)||[]).length,';':(sample.match(/;/g)||[]).length,',':(sample.match(/,/g)||[]).length};
  if(counts['\t']>0) return '\t';
  if(counts[';']>counts[',']) return ';';
  return ',';
}
function _splitKotobaLine(line,delim){
  let out=[],cur='',inQ=false;
  for(let i=0;i<line.length;i++){
    let ch=line[i];
    if(ch==='"'){
      if(inQ&&line[i+1]==='"'){ cur+='"'; i++; }
      else inQ=!inQ;
    } else if(ch===delim&&!inQ){ out.push(cur); cur=''; }
    else cur+=ch;
  }
  out.push(cur);
  return out.map(s=>s.trim().replace(/^"|"$/g,''));
}
/* Nama kolom header → field. Dikenali: kanji, furigana/hira, arti, penjelasan,
   grub kanji/level, jenis, kode mirip (spasi, "_" dan "-" dianggap sama; teks dalam "(...)" diabaikan). */
const _KOTOBA_HEADER_MAP={
  kanji:'kanji','漢字':'kanji','単語':'kanji',word:'kanji',kotoba:'kanji',
  furigana:'hira',hiragana:'hira',hira:'hira',yomi:'hira','読み':'hira',baca:'hira',bacaan:'hira',reading:'hira',kana:'hira',
  arti:'arti',meaning:'arti',makna:'arti','意味':'arti',
  penjelasan:'expl',expl:'expl',explanation:'expl',keterangan:'expl','解説':'expl',
  grub_kanji:'lvl',grub:'lvl',level:'lvl',jlpt:'lvl',grup_kanji:'lvl',grup:'lvl',
  jenis:'pos',jenis_kosakata:'pos',tipe:'pos',type:'pos',pos:'pos',
  kode_mirip:'sim',kode_kotoba_mirip:'sim',kode:'sim',similar:'sim',kode_kosakata_mirip:'sim'
};
function _kotobaHeaderKey(cell){
  let k=String(cell||'').replace(/\(.*$/,'').trim().toLowerCase().replace(/[\s\-]+/g,'_').replace(/^_+|_+$/g,'');
  return _KOTOBA_HEADER_MAP[k]||'';
}
const _KOTOBA_POSITIONAL=['kanji','hira','arti','expl','lvl','pos','sim'];

/* Gabungkan kata yang kanji + bacaannya sama dalam satu impor (mis. この間 kb & kket):
   jenis digabung, arti berbeda digabung dengan "; ", penjelasan berbeda digabung per baris. */
function _mergeDuplicateImported(list){
  let byKey=new Map(),out=[];
  list.forEach(w=>{
    let key=w.kanji+'\u0000'+(w.hira||'');
    let ex=byKey.get(key);
    if(!ex){ byKey.set(key,w); out.push(w); return; }
    let pos=normPosList([].concat(ex.pos||[],w.pos||[]));
    if(pos.length) ex.pos=pos;
    if(w.arti&&!ex.arti.includes(w.arti)) ex.arti=ex.arti?(ex.arti+', '+w.arti):w.arti;
    if(w.expl&&!ex.expl) ex.expl=w.expl; else if(w.expl&&ex.expl&&!ex.expl.includes(w.expl)) ex.expl+='\n'+w.expl;
    if(w.sim&&!ex.sim) ex.sim=w.sim;
    if(w.lvl&&!ex.lvl) ex.lvl=w.lvl;
  });
  return out;
}

function parseKotobaLines(text){
  let clean=(text||'').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\r/g,'\n');
  let delim=_detectKotobaDelimiter(clean);
  let data=[];
  let colMap=null;           // index kolom → field, diisi kalau ada baris header
  let headerChecked=false;
  clean.split('\n').forEach(raw=>{
    let line=raw.trim();
    if(!line) return;
    let parts=_splitKotobaLine(line,delim);
    // Baris pertama yang berisi sesuatu: cek apakah itu header
    if(!headerChecked){
      headerChecked=true;
      let keys=parts.map(_kotobaHeaderKey);
      // header = minimal 2 nama kolom dikenali (supaya baris data "単語,たんご,kata" tidak salah dikira header)
      if(keys.includes('kanji')&&keys.filter(Boolean).length>=2&&parts.length>1){
        colMap={}; keys.forEach((k,i)=>{ if(k&&!Object.values(colMap).includes(k)) colMap[i]=k; });
        return;
      }
    }
    let rec={};
    if(colMap){ Object.keys(colMap).forEach(i=>{ rec[colMap[i]]=(parts[i]||'').trim(); }); }
    else if(parts.length>=4){ _KOTOBA_POSITIONAL.forEach((f,i)=>{ rec[f]=(parts[i]||'').trim(); }); }
    else { rec.kanji=(parts[0]||'').trim(); rec.hira=(parts[1]||'').trim(); rec.arti=(parts[2]||'').trim(); }
    let k=rec.kanji||'', h=rec.hira||'', a=rec.arti||'';
    if(!k) return;
    // Baris header yang terselip lagi (mis. file digabung). Harus kolom ke-2 juga nama kolom,
    // karena 「単語」 dan 「漢字」 adalah kosakata sungguhan.
    if(parts.length>1 && /^(kanji|word|漢字|単語)$/i.test(k) && _kotobaHeaderKey(parts[1])) return;
    let meta={expl:rec.expl||'',lvl:rec.lvl||'',pos:rec.pos||'',sim:rec.sim||''};
    if(a){ data.push(makeWordObj(k,h,a,meta)); }
    else if(h){ data.push(makeWordObj(k,'',h,meta)); }
  });
  return _mergeDuplicateImported(data);
}

/* ── LEECH / PROBLEM WORD SYSTEM ──
   A word becomes a Leech when wrong >= LEECH_THRESHOLD and accuracy < 40%.
   leechCount tracks consecutive wrong streaks. */
const LEECH_THRESHOLD=8;
function updateLeechStatus(word){
  if((word.wrong||0)>=LEECH_THRESHOLD){
    let total=(word.correct||0)+(word.wrong||0);
    let acc=total>0?(word.correct||0)/total:0;
    if(acc<0.4){ word.isLeech=true; }
  }
  if((word.correct||0)>=(word.wrong||0)*2&&(word.correct||0)>=5){ word.isLeech=false; }
}
function getLeechWords(words){ return words.filter(w=>w.isLeech); }
function getLeechSeverity(word){
  let w=word.wrong||0;
  if(w>=20) return {label:'SEVERE',color:'#ff2040',icon:'☠'};
  if(w>=14) return {label:'HIGH',color:'#c94040',icon:'⚠'};
  return {label:'LEECH',color:'#e87040',icon:'⛓'};
}

/* ── INTELLIGENCE ANALYTICS HELPERS ── */
function recordResponseTime(word, ms){
  if(ms<=0||ms>120000)return; // ignore <0 or >2min (skip/auto-advance)
  word.totalResponseMs=(word.totalResponseMs||0)+ms;
  word.responseCount=(word.responseCount||0)+1;
  if(!word.fastestResponseMs||ms<word.fastestResponseMs) word.fastestResponseMs=ms;
  if(!word.slowestResponseMs||ms>word.slowestResponseMs) word.slowestResponseMs=ms;
  word.lastSeenAt=Date.now();
}
function getWordAvgResponseMs(word){
  if(!word||!(word.responseCount||0)) return null;
  return Math.round((word.totalResponseMs||0)/(word.responseCount||1));
}
/* Ebbinghaus-style forgetting curve.
   Returns 0–100 probability of forgetting (higher = more likely forgotten).
   P_forget = 1 - e^(-t / S) where:
     t = hours since last seen
     S = stability (hours) estimated from coreScore + SRS interval */
function computeForgetProbability(word){
  if(!word||(word.lastSeenAt||0)===0) return null;
  let hoursElapsed=(Date.now()-(word.lastSeenAt||0))/(1000*3600);
  if(hoursElapsed<0) return 0;
  let cs=getCoreScore(word)||20;
  // Stability: coreScore range 0-50, interval adds more stability
  // coreScore=20 (baseline) → ~24h stable; coreScore=50 → ~168h (7d); interval multiplies
  let sBase=Math.max(2, (cs/50)*168); // 2h to 168h
  let interval=Math.max(1,(word.interval||1));
  let stability=sBase*Math.sqrt(interval);
  let retainProb=Math.exp(-hoursElapsed/stability);
  return Math.round((1-retainProb)*100);
}
function computeMemoryStrength(word){
  // 0-100 score: combines coreScore, recency, and response speed
  let cs=getCoreScore(word)||0;
  let csPct=(cs/50)*60; // up to 60 pts from mastery
  let recencyPts=0;
  if((word.lastSeenAt||0)>0){
    let hoursAgo=(Date.now()-(word.lastSeenAt||0))/(1000*3600);
    recencyPts=Math.max(0,20*(1-hoursAgo/168)); // up to 20 pts, decays over 7d
  }
  let speedPts=0;
  let avgMs=getWordAvgResponseMs(word);
  if(avgMs!==null){
    // Fast (<2s) = 20 pts; 10s+ = 0 pts
    speedPts=Math.max(0,20*(1-Math.max(0,avgMs-500)/9500));
  }
  return Math.round(Math.min(100,csPct+recencyPts+speedPts));
}

/* ── ADAPTIVE DIFFICULTY SCORE ──
   Returns 0–100. Higher = harder for this user.
   Formula: wrongRate(40%) + slowResponseRate(30%) + forgetRate(30%) */
function computeAdaptiveDifficulty(word){
  let total=(word.correct||0)+(word.wrong||0);
  // Wrong rate component (0-40)
  let wrongRate=total>0?((word.wrong||0)/total):0.5; // default 50% if unseen
  let wrongPts=wrongRate*40;
  // Slow response component (0-30)
  let speedPts=0;
  let avgMs=getWordAvgResponseMs(word);
  if(avgMs!==null){
    // <1s=0, 5s=15, 10s+=30
    speedPts=Math.min(30,(avgMs/10000)*30);
  } else {
    speedPts=15; // unknown = medium difficulty
  }
  // Forget probability component (0-30)
  let fp=computeForgetProbability(word);
  let forgetPts=fp!==null?(fp/100)*30:10; // unknown = mild risk
  return Math.round(Math.min(100,wrongPts+speedPts+forgetPts));
}

/* ── PER-MODE ANALYTICS ──
   Track correct/wrong per gameMode per word.
   word.modeStats = { choice:{c:0,w:0}, typing:{c:0,w:0}, sort:{c:0,w:0} } */
function recordModeResult(word, mode, isCorrect){
  if(!word.modeStats) word.modeStats={};
  if(!word.modeStats[mode]) word.modeStats[mode]={c:0,w:0};
  if(isCorrect) word.modeStats[mode].c++;
  else word.modeStats[mode].w++;
}
function getModeAccuracy(words, mode){
  let correct=0,total=0;
  words.forEach(w=>{
    let ms=w.modeStats&&w.modeStats[mode];
    if(ms){correct+=(ms.c||0);total+=(ms.c||0)+(ms.w||0);}
  });
  return total>0?{acc:Math.round((correct/total)*100),correct,total}:null;
}
function getWeakestMode(words){
  let modes=['choice','typing','sort'];
  let results=modes.map(m=>({mode:m,...(getModeAccuracy(words,m)||{acc:null,correct:0,total:0})}));
  let tested=results.filter(r=>r.total>=3);
  if(!tested.length)return null;
  return tested.reduce((min,r)=>r.acc<min.acc?r:min, tested[0]);
}

/* ── WEAKNESS CATEGORY ANALYTICS ──
   Auto-detect word categories from kanji/hira/arti patterns.
   word.catStats = {verb:{c,w}, adj:{c,w}, noun:{c,w}, short:{c,w}, long:{c,w}, kanji:{c,w}, kana:{c,w}} */

// Detect grammatical / structural category of a word
function detectWordCategory(word){
  let cats=[];
  let k=word.kanji||'', h=word.hira||'', a=(word.arti||'').toLowerCase();
  // ── Grammar category from hira ending ──
  let verbEndings=['る','う','く','ぐ','す','つ','ぬ','ぶ','む','くる','する'];
  let isVerb=verbEndings.some(e=>h.endsWith(e))||a.includes('to ')||a.match(/\b(do|go|come|eat|drink|see|hear|say|speak|write|read|run|walk|make|take|give|get|put|know|think|feel|want)\b/);
  let isIAdj=h.endsWith('い')&&!h.endsWith('きい')&&k.length>0;
  let isNaAdj=a.includes('na-adj')||a.includes('な adj')||a.endsWith('な');
  if(isVerb) cats.push('verb');
  else if(isIAdj) cats.push('i-adj');
  else if(isNaAdj) cats.push('na-adj');
  else cats.push('noun');
  // ── Length category ──
  let len=k.length||h.length;
  if(len<=2) cats.push('short');
  else if(len>=5) cats.push('long');
  // ── Script category ──
  let hasKanji=/[\u4e00-\u9faf\u3400-\u4dbf]/.test(k);
  if(hasKanji) cats.push('kanji');
  else cats.push('kana-only');
  return cats;
}

function recordCategoryResult(word, isCorrect){
  if(!word.catStats) word.catStats={};
  let cats=detectWordCategory(word);
  cats.forEach(cat=>{
    if(!word.catStats[cat]) word.catStats[cat]={c:0,w:0};
    if(isCorrect) word.catStats[cat].c++; else word.catStats[cat].w++;
  });
}

function getCategoryStats(words){
  // Aggregate catStats across all words
  let agg={};
  words.forEach(w=>{
    if(!w.catStats)return;
    Object.entries(w.catStats).forEach(([cat,stat])=>{
      if(!agg[cat])agg[cat]={c:0,w:0};
      agg[cat].c+=(stat.c||0);
      agg[cat].w+=(stat.w||0);
    });
  });
  return agg;
}

/* ── CONFIDENCE SCORE ──
   Measures HOW SURE the user actually is — detects "setengah hafal".
   Range 0–100. Low confidence = hesitant or inconsistent despite being "correct".
   Formula:
     - Speed score (40pts): fast = confident
     - Consistency score (40pts): low variance in response times = consistent
     - Accuracy score (20pts): recent correct rate
   "Half-memorized" = high accuracy but low speed/consistency */
function computeConfidenceScore(word){
  let correct=word.correct||0, wrong=word.wrong||0;
  let total=correct+wrong;
  if(total===0) return null;
  // Accuracy component (0-20)
  let accPts=(correct/total)*20;
  // Speed component (0-40): avg response time
  let avgMs=getWordAvgResponseMs(word);
  let speedPts=0;
  if(avgMs!==null){
    // <800ms=40, 2s=20, 5s=5, 8s+=0
    speedPts=Math.max(0, 40-Math.max(0,(avgMs-800)/180));
  } else {
    speedPts=20; // no data = neutral
  }
  // Consistency component (0-40): based on fastest vs slowest spread
  let consistencyPts=20; // default neutral
  if((word.responseCount||0)>=3&&word.fastestResponseMs&&word.slowestResponseMs){
    let spread=word.slowestResponseMs-word.fastestResponseMs;
    let avgSpread=avgMs||1000;
    let varianceRatio=spread/Math.max(avgSpread,1);
    // Low variance (ratio<1) = consistent = more pts; high variance = erratic
    consistencyPts=Math.max(0, 40*(1-Math.min(1,varianceRatio/4)));
  }
  return Math.round(Math.min(100,accPts+speedPts+consistencyPts));
}

function getConfidenceLabel(score){
  if(score===null) return {label:'NO DATA',color:'var(--text-dim)',icon:'—'};
  if(score>=80) return {label:'CONFIDENT',color:'var(--green)',icon:'✦'};
  if(score>=60) return {label:'SOLID',color:'var(--blue)',icon:'◈'};
  if(score>=40) return {label:'UNSURE',color:'var(--accent)',icon:'◇'};
  return {label:'HESITANT',color:'var(--red)',icon:'⚠'};
}

// Detect "setengah hafal": correct rate OK (>50%) but confidence low (<40)
function isHalfMemorized(word){
  let total=(word.correct||0)+(word.wrong||0);
  if(total<3) return false;
  let accRate=(word.correct||0)/total;
  let conf=computeConfidenceScore(word);
  return accRate>=0.5&&conf!==null&&conf<45;
}

