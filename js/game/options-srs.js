/* ── UTIL ── */
function updateSRS(word,isCorrect){
  // Always sync seen/mastered regardless of SRS toggle
  word.lastSeenAt=Date.now();
  if(word.kanji){
    globalProfile.seenKotoba[word.kanji]=true;
    if(isMasteredKotoba(word)) globalProfile.masteredKotoba[word.kanji]=true;
  }
  if(!srsEnabled)return; // SRS algorithm disabled — skip ease/interval updates
  if(!word.ease)word.ease=2.5;if(!word.interval)word.interval=1;
  if(isCorrect){word.ease=Math.min(3,word.ease+0.1);word.interval=Math.round(word.interval*word.ease);}
  else{word.ease=Math.max(1.3,word.ease-0.2);word.interval=1;}
  word.nextReview=Date.now()+(word.interval*24*60*60*1000);
}
function getBlockProgress(start,end){ return getPoolProgress(words.slice(start,end)); }
/* Indeks kanji → objek kata untuk satu profil (di-cache; dipakai tiap kartu blok) */
let _profIdx={arr:null,len:-1,map:null};
function _profileWordIndex(cp){
  if(_profIdx.arr!==cp.words||_profIdx.len!==cp.words.length){
    let m=new Map(); cp.words.forEach(x=>{ if(!m.has(x.kanji)) m.set(x.kanji,x); });
    _profIdx={arr:cp.words,len:cp.words.length,map:m};
  }
  return _profIdx.map;
}
/* Progres rata-rata untuk SEBARANG kumpulan kata (blok, grup, hasil filter) */
function getPoolProgress(bw){
  /* Progress starts at 0% for a fresh grub.
     Each kotoba contributes only the score ABOVE the neutral baseline of 20.
     coreScore range: 0–50. Baseline = 20. Useful range = 0–30 above baseline.
     Unseen kotoba (coreScore=20, no correct/wrong) → 0 contribution.
     Score above 20 → mapped linearly: (score-20)/30 per kotoba → avg across grub → 0–100%.
     100% only when ALL kotoba are mastered (all coreScore ≥ 37).
     Color bands still based on avg raw coreScore (0–50):
       0–15 → red, 16–27 → white, 28–37 → blue, 38–50 → green */
  if(!bw||!bw.length)return{pct:0,avg:20};
  let cp=currentProfile&&profiles[currentProfile]?profiles[currentProfile]:null;
  if(!cp||!Array.isArray(cp.words))return{pct:0,avg:20};
  let total=bw.length,idx=_profileWordIndex(cp);
  let totalScore=0,allMastered=true;
  bw.forEach(w=>{
    let o=idx.get(w.kanji);
    let cs=o?getCoreScore(o):20;
    totalScore+=cs;
    if(!o||!isMasteredKotoba(o)) allMastered=false;
  });
  let avg=totalScore/total; // raw avg 0–50
  // Progress: only count above baseline 20, over a range of 30 points
  let aboveBase=Math.max(0,avg-20); // 0–30
  let pct=allMastered?100:Math.min(99,Math.round((aboveBase/30)*100));
  return{pct,avg};
}
/* coreScore color bands:
   0–15  → red    (#e74c3c)
   16–27 → white  (#d4cfc4 / var(--text))
   28–37 → blue   (#2196F3)
   38–50 → green  (#3a9a5c) → purple crown at 100% */
function getAvgScoreColor(avg,pct){
  if(pct>=100)return{color:"#b060e8",glow:"0 0 10px rgba(176,96,232,0.55)"};
  if(avg>=38)return{color:"#3a9a5c",glow:"0 0 6px rgba(58,154,92,0.35)"};
  if(avg>=28)return{color:"#2196F3",glow:"none"};
  if(avg>=16)return{color:"#d4cfc4",glow:"none"};
  return{color:"#e74c3c",glow:"none"};
}
function getRankStyle(pctOrObj){
  // Accept both old number calls and new {pct,avg} objects
  if(typeof pctOrObj==='object'&&pctOrObj!==null){
    let{pct,avg}=pctOrObj;
    let c=getAvgScoreColor(avg,pct);
    let emoji=pct>=100?" 👑":avg>=38?" ✦":avg>=28?" ◈":"";
    return{color:c.color,emoji,glow:c.glow};
  }
  // Legacy numeric fallback
  let pct=pctOrObj;
  if(pct>=100)return{color:"#b060e8",emoji:" 👑",glow:"0 0 10px rgba(176,96,232,0.55)"};
  if(pct>=76)return{color:"#3a9a5c",emoji:" ✦",glow:"0 0 6px rgba(58,154,92,0.35)"};
  if(pct>=56)return{color:"#2196F3",emoji:" ◈",glow:"none"};
  if(pct>=32)return{color:"#d4cfc4",emoji:"",glow:"none"};
  return{color:"#e74c3c",emoji:"",glow:"none"};
}
/* ── BAMBOOZLE: mutate a string into a convincing fake ── */
// Hiragana/Katakana confusion maps — visually/phonetically similar pairs
const HIRA_CONFUSABLES={
  'あ':['ぁ','ぉ'], 'い':['ぃ','え'], 'う':['ぅ','ぬ'], 'え':['い','ぇ'], 'お':['あ','ぉ','を'],
  'か':['が','な'], 'き':['ぎ','さ'], 'く':['ぐ','つ'], 'け':['げ','は'], 'こ':['ご','さ'],
  'さ':['ざ','き'], 'し':['じ','ち'], 'す':['ず','つ'], 'せ':['ぜ','さ'], 'そ':['ぞ','お'],
  'た':['だ','な'], 'ち':['じ','し'], 'つ':['づ','す','っ'], 'て':['で','に'], 'と':['ど','こ'],
  'な':['た','は'], 'に':['て','り'], 'ぬ':['め','む'], 'ね':['れ','め'], 'の':['め','ぬ'],
  'は':['ば','ぱ','け'], 'ひ':['び','ぴ','り'], 'ふ':['ぶ','ぷ'], 'へ':['べ','ぺ'], 'ほ':['ぼ','ぽ'],
  'ま':['も','な'], 'み':['に','り'], 'む':['も','め'], 'め':['ぬ','ね'], 'も':['む','ま'],
  'や':['ゃ','ゆ'], 'ゆ':['ゅ','よ'], 'よ':['ょ','ゆ'],
  'ら':['ら','た'], 'り':['に','ひ'], 'る':['ゐ','ろ'], 'れ':['ね','ろ'], 'ろ':['る','れ'],
  'わ':['は','ば'], 'を':['お','を'],
  'が':['か','ざ'], 'ぎ':['き','じ'], 'ぐ':['く','ず'], 'げ':['け','べ'], 'ご':['こ','ぞ'],
  'ざ':['さ','が'], 'じ':['し','ち'], 'ず':['す','づ'], 'ぜ':['せ','で'], 'ぞ':['そ','ご'],
  'だ':['た','ば'], 'ぢ':['じ','ち'], 'づ':['ず','つ'], 'で':['て','べ'], 'ど':['と','ぞ'],
  'ば':['は','ぱ','だ'], 'び':['ひ','ぴ'], 'ぶ':['ふ','ぷ'], 'べ':['へ','で'], 'ぼ':['ほ','ど'],
  'ぱ':['は','ば'], 'ぴ':['ひ','び'], 'ぷ':['ふ','ぶ'], 'ぺ':['へ','べ'], 'ぽ':['ほ','ぼ'],
  'っ':['つ','っ'], 'ん':['ん','む'],
  'う゛':['ぶ','ぷ'],
};
// Small kana elongation tricks
const SMALL_TO_BIG={'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お','っ':'つ','ゃ':'や','ゅ':'ゆ','ょ':'よ','ゎ':'わ'};
const BIG_TO_SMALL={'あ':'ぁ','い':'ぃ','う':'ぅ','え':'ぇ','お':'ぉ','つ':'っ','や':'ゃ','ゆ':'ゅ','よ':'ょ'};

function mutateBamboozle(str, seed){
  // Different mutation strategies — chosen based on seed to get variety
  let chars=[...str]; // split properly for multi-byte
  let mutations=[...chars];
  let len=chars.length;
  if(len===0) return str;

  // Pick 1-3 positions to mutate, weighted towards middle chars (not position 0)
  let positions=[];
  for(let i=1;i<len;i++) positions.push(i); // skip first char so start looks right
  shuffle(positions);
  let mutCount=Math.min(len<=3?1:len<=6?2:3, positions.length);
  let toMutate=positions.slice(0,mutCount);

  toMutate.forEach(i=>{
    let c=chars[i];
    let roll=(seed+i)%5; // deterministic-ish per position+seed

    if(roll===0 && HIRA_CONFUSABLES[c]){
      // Swap with visually similar char
      let opts=HIRA_CONFUSABLES[c];
      mutations[i]=opts[(seed+i)%opts.length];
    } else if(roll===1 && BIG_TO_SMALL[c]){
      // Shrink a normal kana to small version (e.g. う→ぅ)
      mutations[i]=BIG_TO_SMALL[c];
    } else if(roll===2 && SMALL_TO_BIG[c]){
      // Grow a small kana to big (e.g. っ→つ)
      mutations[i]=SMALL_TO_BIG[c];
    } else if(roll===3 && i<len-1){
      // Delete one character (shorter word)
      mutations.splice(i,1);
    } else if(roll===4 && i<len){
      // Duplicate a character (longer word)
      mutations.splice(i,0,c);
    } else if(HIRA_CONFUSABLES[c]){
      let opts=HIRA_CONFUSABLES[c];
      mutations[i]=opts[0];
    }
    // If no mutation matched, leave char as-is (still counts as a mutation attempt)
  });

  return mutations.join('');
}

function getBamboozleOptions(correct, needed){
  let results=new Set();
  let attempts=0;
  // Try different seeds to get needed unique mutations
  while(results.size<needed && attempts<needed*20){
    let fake=mutateBamboozle(correct, attempts);
    if(fake && fake!==correct && ![...results].includes(fake)) results.add(fake);
    attempts++;
  }
  // If we couldn't get enough unique mutations (e.g. very short word), pad with confusable swaps
  let arr=[...results];
  if(arr.length<needed){
    // Last resort: append/prepend small kana or repeat last char
    let extras=[correct+'ー', correct.slice(0,-1), correct+'っ', 'お'+correct.slice(1)];
    extras.forEach(e=>{if(e!==correct&&!arr.includes(e)&&arr.length<needed)arr.push(e);});
  }
  return arr.slice(0,needed);
}


function similarityScore(a, b){
  if(!a||!b) return 0;
  a=a.toLowerCase(); b=b.toLowerCase();
  // Shared starting characters (prefix match)
  let prefix=0;
  for(let i=0;i<Math.min(a.length,b.length);i++){if(a[i]===b[i])prefix++;else break;}
  // Shared ending characters (suffix match)
  let suffix=0;
  for(let i=1;i<=Math.min(a.length,b.length);i++){if(a[a.length-i]===b[b.length-i])suffix++;else break;}
  // Character overlap (unordered shared chars)
  let setA=new Set(a.split('')), setB=new Set(b.split(''));
  let shared=[...setA].filter(c=>setB.has(c)).length;
  let union=new Set([...setA,...setB]).size;
  let jaccardChar=union>0?shared/union:0;
  // Length similarity (penalise very different lengths)
  let lenSim=1-Math.abs(a.length-b.length)/Math.max(a.length,b.length,1);
  // Shared word tokens (for meaning/arti strings like "to eat")
  let tokA=a.split(/\s+/), tokB=b.split(/\s+/);
  let tokShared=tokA.filter(t=>t.length>1&&tokB.includes(t)).length;
  let tokMax=Math.max(tokA.length,tokB.length,1);
  let tokenSim=tokShared/tokMax;
  // Weighted total
  return (prefix*1.5 + suffix*1.0 + jaccardChar*2.0 + lenSim*1.0 + tokenSim*3.0);
}

function getOptions(correct){
  let needed=choiceCount-1;

  // BAMBOOZLE MODE: all distractors are mutations of the correct answer
  if(bamboozleMode){
    return getBamboozleOptions(correct, needed);
  }

  // RANDOM DISTRACTORS MODE — merged with the old "Intense Benkyou" modifier since
  // both did the same job (harder distractors pulled from a wider pool); now one
  // toggle. Pulls distractors from ALL words across all profiles, ranked by kanji+hira
  // structural similarity (shared kanji chars, similar reading), with a slice of pure
  // randomness mixed in so choices aren't 100% predictable every time.
  if(randomOptions){
    // Collect all words from every profile (deduplicated by kanji)
    let allWordsMap=new Map();
    Object.values(profiles).forEach(p=>{
      (p.words||[]).forEach(w=>{
        if(w&&w.kanji&&!allWordsMap.has(w.kanji)) allWordsMap.set(w.kanji,w);
      });
    });
    // Also include current session words
    (isCustomMode?customPool:words).forEach(w=>{
      if(w&&w.kanji&&!allWordsMap.has(w.kanji)) allWordsMap.set(w.kanji,w);
    });
    let allWordsList=[...allWordsMap.values()];

    function getAns(w){
      if(gameType==="kanji-hira") return w.hira;
      if(gameType==="kanji-arti") return w.arti;
      return w.kanji;
    }

    // Kanji character overlap score (for kanji-based game types)
    function kanjiCharSim(a, b){
      if(!a||!b) return 0;
      let setA=new Set([...a]), setB=new Set([...b]);
      let shared=[...setA].filter(c=>setB.has(c)&&/[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(c)).length;
      let union=new Set([...setA,...setB]).size;
      return union>0?shared/union:0;
    }

    // Hira/reading similarity — levenshtein-based normalized score
    function hiraSim(a, b){
      if(!a||!b) return 0;
      let dist=levenshtein(a,b);
      let maxLen=Math.max(a.length,b.length,1);
      return 1-dist/maxLen;
    }

    // Combined similarity: kanji structure + reading/answer similarity
    function intenseSim(candidate, sourceWord){
      let ansSim=similarityScore(correct,candidate);
      let ks=kanjiCharSim(currentWord.kanji||'', sourceWord.kanji||'');
      let hs=hiraSim(currentWord.hira||'', sourceWord.hira||'');
      // Weight: kanji char overlap ×3, reading sim ×2, answer sim ×1 (ensures high structural sim)
      return ks*3 + hs*2 + ansSim*0.5;
    }

    let candidates=allWordsList
      .filter(w=>getAns(w)&&getAns(w)!==correct&&w.kanji!==currentWord.kanji)
      .map(w=>({w, ans:getAns(w), score:intenseSim(getAns(w),w)}));

    // Sort descending by score — most similar first
    candidates.sort((a,b)=>b.score-a.score);

    // Deduplicate by answer string
    let seenAns=new Set(), rankedPool=[];
    for(let c of candidates){ if(!seenAns.has(c.ans)){ seenAns.add(c.ans); rankedPool.push(c.ans); } }

    // Mix: 70% hardest/most-similar + 30% pure random from the same wide pool —
    // keeps the modifier tough without every session looking identical
    let similarCount=Math.ceil(needed*0.7);
    let randomCount=needed-similarCount;
    let chosenSimilar=rankedPool.slice(0,similarCount);
    let remainder=rankedPool.slice(similarCount).filter(x=>!chosenSimilar.includes(x));
    let chosenRandom=shuffle(remainder).slice(0,randomCount);
    let result=[...new Set([...chosenSimilar,...chosenRandom])];

    // Pad if still not enough
    if(result.length<needed){
      let allAns=[...new Set(allWordsList.map(getAns))].filter(x=>x&&x!==correct&&!result.includes(x));
      result=[...result,...shuffle(allAns)].slice(0,needed);
    }
    return shuffle(result).slice(0,needed);
  }

  // Default (no distractor modifier): pull from the current group/block only
  let groupPool=isCustomMode?customPool:words.slice(currentBlockStart,currentBlockEnd);
  let basePool=groupPool.length>=choiceCount?groupPool:words;

  // Extract the answer string for each word in the pool
  function getAns(w){
    if(gameType==="kanji-hira") return w.hira;
    if(gameType==="kanji-arti") return w.arti;
    return w.kanji;
  }

  // Build candidate list (unique, not the correct answer)
  let candidates=[...new Set(basePool.map(getAns))].filter(x=>x&&x!==correct);
  return shuffle(candidates).slice(0,needed);
}
