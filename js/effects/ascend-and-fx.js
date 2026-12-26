/* ══════════════════════════════════════════════════════════════
   ASCEND SYSTEM  (special effect — independent of active effect)
   ══════════════════════════════════════════════════════════════ */
function hasAscendEffect(){
  return shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("ascend");
}
function isAscendMode(){
  let specialsOn=shopData.specialEffectsOn||{};
  return hasAscendEffect()&&!!specialsOn["ascend"];
}
function fillAscendBar(amount){
  if(!isAscendMode()||ascendActive)return;
  ascendBar=Math.min(100,ascendBar+amount);
  updateAscendBarUI();
}
function updateAscendBarUI(){
  let el=document.getElementById("ascend-bar-fill");
  if(el)el.style.width=ascendBar+"%";
  let btn=document.getElementById("ascend-activate-btn");
  if(btn){
    btn.disabled=ascendBar<100||ascendActive;
    btn.textContent=ascendActive?"◈ ASCENDING...":ascendBar>=100?"◈ ASCEND":"◈ ASCEND";
  }
}
function activateAscend(){
  if(ascendBar<100||ascendActive||!isAscendMode())return;
  ascendActive=true;
  ascendBar=0;
  applyAscendOverlay();
  updateAscendBarUI();
  // 10 second duration
  ascendTimer=setTimeout(()=>{
    ascendActive=false;
    removeAscendOverlay();
    updateAscendBarUI();
  },10000);
}
function applyAscendOverlay(){
  removeAscendOverlay();
  /* ASCEND: border ungu tipis mengelilingi kotak soal (statis, tanpa animasi berulang → ringan) + garis waktu tipis + badge kecil.
     Border digambar lewat CSS: body.ascend-active .gm-card (css/theme-game.css). */
  if(!document.getElementById("ascend-style")){
    let s=document.createElement("style");
    s.id="ascend-style";
    s.textContent=`
      @keyframes ascendBadge{0%{opacity:0;transform:translate(-50%,-6px);}15%{opacity:1;transform:translate(-50%,0);}80%{opacity:1;}100%{opacity:0;transform:translate(-50%,-4px);}}
      #ascend-timer-bar{position:fixed;bottom:0;left:0;width:100%;height:2px;background:#9b6bd0;opacity:.85;transform-origin:left center;transform:scaleX(1);transition:transform 10s linear;z-index:20000;pointer-events:none;will-change:transform;}
      .ascend-badge{position:fixed;left:50%;top:50px;transform:translate(-50%,0);padding:5px 14px;background:rgba(18,20,22,.92);border-left:3px solid #9b6bd0;
        font-family:'Share Tech Mono',monospace;font-size:11px;letter-spacing:2px;color:#d9c2f2;white-space:nowrap;pointer-events:none;z-index:20001;animation:ascendBadge 1.6s ease forwards;}
    `;
    document.head.appendChild(s);
  }
  document.body.classList.add("ascend-active");
  let timerBar=document.createElement("div");
  timerBar.id="ascend-timer-bar";
  document.body.appendChild(timerBar);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ timerBar.style.transform="scaleX(0)"; }));
  let badge=document.createElement("div");
  badge.className="ascend-badge";
  badge.textContent="◈ ASCEND · +30% XP · 10s";
  document.body.appendChild(badge);
  setTimeout(()=>badge.remove(),1700);
}
function removeAscendOverlay(){
  let tb=document.getElementById("ascend-timer-bar");
  if(tb)tb.remove();
  document.body.classList.remove("ascend-active");
  _ascendOverlay=null;
}
function _fx_ascendHit(){ /* sengaja kosong: tanpa kilatan per jawaban benar (lebih halus & ringan) */ }

/* ── helper: spawn a fixed DOM particle ── */
/* ── Perf-optimised FX element pool ── */
const _fxPool=[];
const _FX_POOL_MAX=80;
function _fxEl(cssText,removeAfterMs){
  // Reuse a pooled div if available to avoid GC churn
  let e=_fxPool.length?_fxPool.pop():document.createElement("div");
  e.style.cssText="position:fixed;pointer-events:none;z-index:20000;"+cssText;
  document.body.appendChild(e);
  setTimeout(()=>{
    if(e.parentNode)e.parentNode.removeChild(e);
    e.style.cssText=""; // reset
    if(_fxPool.length<_FX_POOL_MAX)_fxPool.push(e);
  },removeAfterMs);
  return e;
}

/* ────── SLASH ────── */
function _fx_slash(){
  const c={color:"#e8a838",glow:"rgba(232,168,56,0.6)",char:"⁄"};
  let vw=window.innerWidth,vh=window.innerHeight;
  let count=2;
  for(let i=0;i<count;i++){
    let sx=Math.random()*vw*0.6+vw*0.1,sy=Math.random()*vh*0.45+vh*0.1;
    let len=120+Math.random()*180,ang=-45+Math.random()*30;
    _fxEl(`left:${sx}px;top:${sy}px;width:${len}px;height:${3+i}px;
      background:linear-gradient(90deg,transparent,${c.color},transparent);
      box-shadow:0 0 8px ${c.glow},0 0 16px ${c.glow};
      --ang:${ang}deg;transform-origin:left center;
      animation:slashFade ${0.35+i*0.05}s ease-out ${i*0.04}s forwards;`,650+i*60);
  }
  // pop char
  let cx=vw*0.5,cy=vh*0.35;
  _fxEl(`left:${cx}px;top:${cy}px;font-family:'Rajdhani',sans-serif;font-size:48px;font-weight:900;
    color:${c.color};text-shadow:0 0 14px ${c.glow};
    transform:translate(-50%,-50%) scale(0.6) rotate(-8deg);
    animation:slashPop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards;`,700).textContent=c.char;
}

/* ────── EXPLOSION ────── */
function _fx_explosion(){
  let vw=window.innerWidth,vh=window.innerHeight;
  let cx=vw*0.5,cy=vh*0.38;
  // Shockring
  _fxEl(`left:${cx}px;top:${cy}px;width:140px;height:140px;border-radius:50%;
    border:4px solid #ff6030;box-shadow:0 0 24px rgba(255,96,48,0.8),inset 0 0 20px rgba(255,96,48,0.3);
    animation:effectExplode 0.55s ease-out forwards;`,700);
  // Inner ring
  _fxEl(`left:${cx}px;top:${cy}px;width:70px;height:70px;border-radius:50%;
    background:radial-gradient(circle,rgba(255,220,80,0.9),rgba(255,96,48,0.6),transparent);
    animation:effectExplode 0.4s ease-out forwards;`,500);
  // Flash
  _fxEl(`inset:0;background:radial-gradient(circle at 50% 38%,rgba(255,160,60,0.28),transparent 60%);
    animation:effectFlash 0.3s ease-out forwards;`,350);
  // Shards
  const SHARDS=["✸","▲","◆","▸","◀","✦","▴","◂"];
  const COLORS=["#ff6030","#ffaa20","#ffdd60","#ff8040","#ff3010","#ffcc40"];
  for(let i=0;i<14;i++){
    let ang=(i/14)*Math.PI*2, dist=60+Math.random()*90;
    let sx=Math.cos(ang)*dist,sy=Math.sin(ang)*dist;
    let rot=(Math.random()-0.5)*360;
    let col=COLORS[i%COLORS.length];
    _fxEl(`left:${cx}px;top:${cy}px;font-size:${10+Math.random()*12}px;color:${col};
      text-shadow:0 0 6px ${col};--sx:${sx}px;--sy:${sy}px;--sr:${rot}deg;
      animation:effectShard ${0.45+Math.random()*0.25}s ease-out ${i*0.018}s forwards;`,750).textContent=SHARDS[i%SHARDS.length];
  }
}

/* ────── STARS ────── */
function _fx_stars(){
  let vw=window.innerWidth,vh=window.innerHeight;
  const CHARS=["⭐","✦","★","✫","✬","✭","✮","⊛"];
  const COLS=["#ffe040","#fff0a0","#ffc820","#ffdd80","#fff8c0"];
  for(let i=0;i<22;i++){
    let x=Math.random()*vw*0.85+vw*0.075;
    let y=-(20+Math.random()*80);
    let size=14+Math.random()*22;
    let dur=0.6+Math.random()*0.55;
    let delay=i*0.04;
    let col=COLS[i%COLS.length];
    let end=vh*0.55+Math.random()*vh*0.3;
    _fxEl(`left:${x}px;top:${y}px;font-size:${size}px;color:${col};
      text-shadow:0 0 8px ${col},0 0 16px rgba(255,224,64,0.5);
      --dr:${(Math.random()-0.5)*60}deg;
      animation:effectFall ${dur}s ease-in ${delay}s forwards;`,Math.ceil((dur+delay)*1000)+300).textContent=CHARS[i%CHARS.length];
  }
  // big central star pop
  let cx=vw*0.5,cy=vh*0.34;
  _fxEl(`left:${cx}px;top:${cy}px;font-size:64px;
    text-shadow:0 0 20px #ffe040,0 0 40px rgba(255,224,64,0.6);
    animation:effectPop 0.6s cubic-bezier(0.34,1.56,0.64,1) forwards;`,750).textContent="⭐";
}

/* ────── SAKURA ────── */
function _fx_sakura(){
  let vw=window.innerWidth,vh=window.innerHeight;
  const PETALS=["🌸","❀","✿","🌺","❁","✾"];
  const PINKS=["#ffb7c5","#ff85a0","#ffc8d5","#ff6e8a","#ffaabb"];
  for(let i=0;i<26;i++){
    let x=Math.random()*vw;
    let y=-(10+Math.random()*vh*0.3);
    let size=12+Math.random()*18;
    let drift=(Math.random()-0.5)*vw*0.25;
    let dur=1.0+Math.random()*0.7;
    let delay=i*0.055;
    let col=PINKS[i%PINKS.length];
    let el=document.createElement("div");
    el.style.cssText=`position:fixed;pointer-events:none;z-index:20000;
      left:${x}px;top:${y}px;font-size:${size}px;color:${col};
      text-shadow:0 0 6px rgba(255,183,197,0.5);
      animation:effectFall ${dur}s ease-in ${delay}s forwards;
      --dr:${(Math.random()-0.5)*80}deg;`;
    el.textContent=PETALS[i%PETALS.length];
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),Math.ceil((dur+delay)*1000)+200);
    // Drift horizontally via separate inline transform override
    el.style.setProperty("--sx",`${drift}px`);
  }
  // Soft pink overlay flush
  _fxEl(`inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(255,183,197,0.15),transparent 60%);
    animation:effectFlash 0.7s ease-out forwards;`,800);
}

/* ────── LIGHTNING ────── */
function _fx_lightning(){
  let vw=window.innerWidth,vh=window.innerHeight;
  // Screen flash
  _fxEl(`inset:0;background:rgba(136,221,255,0.18);animation:effectFlash 0.25s ease-out forwards;`,300);
  // Bolt SVG drawn as inline HTML overlay
  let bolt=document.createElement("div");
  bolt.style.cssText=`position:fixed;pointer-events:none;z-index:20000;left:0;top:0;width:100%;height:100%;`;
  let bx=vw*0.45+Math.random()*vw*0.1;
  // Generate jagged bolt path
  let pts=[[bx,0]];
  let y=0;
  while(y<vh*0.75){
    y+=20+Math.random()*30;
    pts.push([bx+(Math.random()-0.5)*60,y]);
  }
  let pathD="M"+pts.map(p=>p[0]+","+p[1]).join(" L");
  // Branch
  let bi=Math.floor(pts.length*0.45);
  let bp=pts[bi];
  let brD=`M${bp[0]},${bp[1]} L${bp[0]+50+Math.random()*40},${bp[1]+40+Math.random()*40}`;
  bolt.innerHTML=`<svg width="100%" height="100%" style="position:absolute;inset:0;">
    <path d="${pathD}" stroke="#88ddff" stroke-width="3" fill="none" opacity="0.9"
      filter="url(#bolt-glow)" style="animation:effectBolt 0.5s ease-out forwards;"/>
    <path d="${brD}" stroke="#aaeeff" stroke-width="1.5" fill="none" opacity="0.6"
      style="animation:effectBolt 0.4s ease-out 0.08s forwards;"/>
    <defs><filter id="bolt-glow"><feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  </svg>`;
  document.body.appendChild(bolt);
  setTimeout(()=>bolt.remove(),600);
  // Spark particles at strike point
  let sp=pts[pts.length-1];
  for(let i=0;i<8;i++){
    let ang=Math.random()*Math.PI*2;
    let d=20+Math.random()*50;
    _fxEl(`left:${sp[0]}px;top:${sp[1]}px;width:3px;height:3px;border-radius:50%;
      background:#88ddff;box-shadow:0 0 6px #88ddff,0 0 12px rgba(136,221,255,0.8);
      --sx:${Math.cos(ang)*d}px;--sy:${Math.sin(ang)*d}px;--sr:${Math.random()*360}deg;
      animation:effectShard 0.4s ease-out ${i*0.02}s forwards;`,500);
  }
}

/* ────── MATRIX ────── */
function _fx_matrix(){
  let vw=window.innerWidth,vh=window.innerHeight;
  const CHARS="ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789アイウエオ";
  const GREEN="#00ff41";
  for(let col=0;col<12;col++){
    let x=Math.random()*vw;
    let charCount=5+Math.floor(Math.random()*8);
    for(let r=0;r<charCount;r++){
      let delay=col*0.04+r*0.035;
      let dur=0.6+Math.random()*0.4;
      let startY=-(30+Math.random()*60);
      let endY=vh*0.55+Math.random()*vh*0.2;
      let alpha=r===0?1:0.4+Math.random()*0.5;
      let size=r===0?18:11+Math.random()*5;
      _fxEl(`left:${x}px;top:${startY}px;font-family:'Share Tech Mono',monospace;font-size:${size}px;
        color:${GREEN};opacity:${alpha};text-shadow:0 0 8px ${GREEN};
        --mstart:${startY}px;--mend:${endY}px;
        animation:effectMatrix ${dur}s ease-in ${delay}s forwards;`,
        Math.ceil((delay+dur)*1000)+100).textContent=CHARS[Math.floor(Math.random()*CHARS.length)];
    }
  }
}

/* ────── CONFETTI ────── */
function _fx_confetti(){
  let vw=window.innerWidth,vh=window.innerHeight;
  const COLS=["#ff4dff","#4dffff","#ffff4d","#ff4d4d","#4dff88","#ff884d","#884dff","#4daaff"];
  const SHAPES=["■","▲","●","◆","★","▪"];
  for(let i=0;i<40;i++){
    let x=Math.random()*vw;
    let y=-(10+Math.random()*vh*0.2);
    let size=7+Math.random()*10;
    let col=COLS[i%COLS.length];
    let dur=0.8+Math.random()*0.6;
    let delay=i*0.028;
    let rot=(Math.random()-0.5)*900;
    _fxEl(`left:${x}px;top:${y}px;font-size:${size}px;color:${col};
      text-shadow:0 0 3px ${col};--dr:${rot}deg;
      animation:effectFall ${dur}s ease-in ${delay}s forwards;`,
      Math.ceil((delay+dur)*1000)+200).textContent=SHAPES[i%SHAPES.length];
  }
  // burst ring of color
  let cx=vw*0.5,cy=vh*0.36;
  _fxEl(`left:${cx}px;top:${cy}px;width:100px;height:100px;border-radius:50%;
    border:3px solid #ff4dff;box-shadow:0 0 20px rgba(255,77,255,0.6);
    animation:effectExplode 0.45s ease-out forwards;`,550);
}

/* ────── SHOCKWAVE ────── */
function _fx_shockwave(){
  let vw=window.innerWidth,vh=window.innerHeight;
  let cx=vw*0.5,cy=vh*0.4;
  const WAVE_COLOR="rgba(160,200,255,0.7)";
  // Three expanding rings at slight time offsets
  for(let w=0;w<3;w++){
    let delay=w*0.1;
    let size=60+w*20;
    _fxEl(`left:${cx}px;top:${cy}px;width:${size}px;height:${size}px;border-radius:50%;
      border:${3-w}px solid ${WAVE_COLOR};
      box-shadow:0 0 ${12+w*6}px rgba(160,200,255,0.5),inset 0 0 ${8+w*4}px rgba(160,200,255,0.2);
      animation:effectShock 0.65s ease-out ${delay}s forwards;`,900);
  }
  // Center impact glow
  _fxEl(`left:${cx}px;top:${cy}px;width:20px;height:20px;border-radius:50%;
    background:radial-gradient(circle,rgba(255,255,255,0.9),rgba(160,200,255,0.6),transparent);
    animation:effectPop 0.35s ease-out forwards;`,450);
  // Radial lines
  for(let i=0;i<10;i++){
    let ang=(i/10)*360;
    let len=50+Math.random()*60;
    _fxEl(`left:${cx}px;top:${cy}px;width:${len}px;height:2px;
      background:linear-gradient(90deg,rgba(160,200,255,0.8),transparent);
      transform-origin:left center;transform:rotate(${ang}deg);
      animation:effectFlash 0.5s ease-out ${0.05+i*0.02}s forwards;`,650);
  }
}

/* ────── FIRE ────── */
function _fx_fire(){
  let vw=window.innerWidth,vh=window.innerHeight;
  const EMBERS=["🔥","∴","⁖","✦","▲","◆"];
  const FIRE_COLS=["#ff4400","#ff7700","#ffaa00","#ff2200","#ff8800","#ffcc00"];
  for(let i=0;i<28;i++){
    let x=vw*0.3+Math.random()*vw*0.4;
    let y=vh*0.7+Math.random()*vh*0.2;
    let size=12+Math.random()*18;
    let col=FIRE_COLS[i%FIRE_COLS.length];
    let dur=0.55+Math.random()*0.45;
    let delay=i*0.03;
    let sway=(Math.random()-0.5)*40;
    let el=_fxEl(`left:${x}px;top:${y}px;font-size:${size}px;color:${col};
      text-shadow:0 0 10px ${col},0 0 20px rgba(255,100,0,0.5);
      --sx:${sway}px;--sy:${-(80+Math.random()*120)}px;--sr:${(Math.random()-0.5)*180}deg;
      animation:effectShard ${dur}s ease-out ${delay}s forwards;`,
      Math.ceil((delay+dur)*1000)+100);
    el.textContent=i<8?"🔥":EMBERS[i%EMBERS.length];
  }
  // Base glow
  _fxEl(`inset:0;background:radial-gradient(ellipse at 50% 80%,rgba(255,80,0,0.22),transparent 55%);
    animation:effectFlash 0.6s ease-out forwards;`,700);
}

/* ────── ICE ────── */
function _fx_ice(){
  let vw=window.innerWidth,vh=window.innerHeight;
  let cx=vw*0.5,cy=vh*0.38;
  const ICE_COLS=["#80e8ff","#aaf4ff","#c8f8ff","#40d0f0","#ffffff"];
  const CRYSTALS=["❄","✦","◆","⬟","⬡","✧","❋"];
  // Central freeze burst
  _fxEl(`left:${cx}px;top:${cy}px;font-size:56px;color:#80e8ff;
    text-shadow:0 0 20px rgba(128,232,255,0.9),0 0 40px rgba(128,232,255,0.4);
    animation:effectPop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards;`,650).textContent="❄";
  // Crystal shards fly out
  for(let i=0;i<18;i++){
    let ang=(i/18)*Math.PI*2;
    let dist=50+Math.random()*100;
    let sx=Math.cos(ang)*dist,sy=Math.sin(ang)*dist;
    let col=ICE_COLS[i%ICE_COLS.length];
    let size=10+Math.random()*14;
    _fxEl(`left:${cx}px;top:${cy}px;font-size:${size}px;color:${col};
      text-shadow:0 0 8px ${col},0 0 16px rgba(128,232,255,0.6);
      --sx:${sx}px;--sy:${sy}px;--sr:${(Math.random()-0.5)*360}deg;
      animation:effectShard ${0.4+Math.random()*0.25}s ease-out ${i*0.022}s forwards;`,750)
      .textContent=CRYSTALS[i%CRYSTALS.length];
  }
  // Frost overlay
  _fxEl(`inset:0;background:radial-gradient(circle at 50% 38%,rgba(128,232,255,0.18),transparent 55%);
    animation:effectFlash 0.5s ease-out forwards;`,600);
}


/* ────── CRACK ────── */
function _fx_crack(){
  let vw=window.innerWidth,vh=window.innerHeight;
  // Make sure crack keyframes exist
  if(!document.getElementById("crack-kf")){
    let s=document.createElement("style");s.id="crack-kf";
    s.textContent=`
      @keyframes crackAppear{0%{opacity:0;stroke-dashoffset:var(--len);}10%{opacity:1;}60%{opacity:1;stroke-dashoffset:0;}100%{opacity:0;stroke-dashoffset:0;}}
      @keyframes crackGlow{0%,100%{filter:drop-shadow(0 0 2px #d0c0a0);}50%{filter:drop-shadow(0 0 8px #fff) drop-shadow(0 0 16px #d0c0a0);}}
      @keyframes crackChip{0%{opacity:1;transform:translate(0,0) rotate(0deg);}100%{opacity:0;transform:translate(var(--cx),var(--cy)) rotate(var(--cr,90deg));}}
    `;
    document.head.appendChild(s);
  }
  // SVG crack overlay
  let svg=document.createElement("div");
  svg.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:20000;";
  // Origin near center
  let ox=vw*0.4+Math.random()*vw*0.2, oy=vh*0.3+Math.random()*vh*0.2;
  // Generate branching crack paths
  function crackPath(sx,sy,angle,depth,len){
    if(depth<=0||len<20)return"";
    let ex=sx+Math.cos(angle)*len, ey=sy+Math.sin(angle)*len;
    let pathLen=Math.hypot(ex-sx,ey-sy);
    let color=depth===3?"#ffffff":"#d0c0a0";
    let width=depth===3?2.5:depth===2?1.5:0.8;
    let str=`<path d="M${sx},${sy} L${ex},${ey}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" style="stroke-dasharray:${pathLen};stroke-dashoffset:${pathLen};--len:${pathLen};animation:crackAppear ${0.35+depth*0.06}s ease-out forwards,crackGlow 0.4s ease-in-out ${0.1*depth}s forwards;" opacity="0"/>`;
    // Branch off
    let branches=depth===3?3:depth===2?2:1;
    for(let b=0;b<branches;b++){
      let bAngle=angle+(Math.random()-0.5)*(Math.PI*0.6)*(1.2-depth*0.2);
      let bLen=len*(0.5+Math.random()*0.3);
      str+=crackPath(ex,ey,bAngle,depth-1,bLen);
    }
    return str;
  }
  // 3-5 main crack arms from origin
  let arms=3+Math.floor(Math.random()*3);
  let paths="";
  for(let a=0;a<arms;a++){
    let ang=(a/arms)*Math.PI*2+Math.random()*0.4;
    paths+=crackPath(ox,oy,ang,3,60+Math.random()*80);
  }
  svg.innerHTML=`<svg width="100%" height="100%" style="position:absolute;inset:0;overflow:visible;">${paths}</svg>`;
  document.body.appendChild(svg);
  setTimeout(()=>svg.remove(),900);
  // Screen flash at impact
  _fxEl(`inset:0;background:rgba(255,248,240,0.2);animation:effectFlash 0.18s ease-out forwards;`,250);
  // Debris chips fly from origin
  for(let i=0;i<14;i++){
    let ang=Math.random()*Math.PI*2;
    let dist=30+Math.random()*80;
    _fxEl(`left:${ox}px;top:${oy}px;width:${3+Math.random()*5}px;height:${2+Math.random()*4}px;
      background:#c0b090;opacity:0.9;transform-origin:center;
      --cx:${Math.cos(ang)*dist}px;--cy:${Math.sin(ang)*dist}px;--cr:${(Math.random()-0.5)*240}deg;
      animation:crackChip ${0.3+Math.random()*0.3}s ease-out ${i*0.015}s forwards;`,700);
  }
  // Dust cloud
  _fxEl(`left:${ox-40}px;top:${oy-40}px;width:80px;height:80px;border-radius:50%;
    background:radial-gradient(circle,rgba(200,180,140,0.3),transparent 70%);
    animation:effectShock 0.5s ease-out forwards;`,600);
}

/* ────── BLACK HOLE ────── */
function _fx_blackhole(){
  let vw=window.innerWidth,vh=window.innerHeight;
  let cx=vw*0.5,cy=vh*0.38;
  // Inject black hole keyframes once
  if(!document.getElementById("bh-kf")){
    let s=document.createElement("style");s.id="bh-kf";
    s.textContent=`
      @keyframes bhSpin{from{transform:translate(-50%,-50%) rotate(0deg) scale(0);}40%{transform:translate(-50%,-50%) rotate(180deg) scale(1.1);}80%{transform:translate(-50%,-50%) rotate(340deg) scale(0.95);}100%{transform:translate(-50%,-50%) rotate(400deg) scale(0);opacity:0;}}
      @keyframes bhPull{0%{transform:translate(0,0) scale(1);opacity:1;}100%{transform:translate(var(--px),var(--py)) scale(0.05);opacity:0;}}
      @keyframes bhRing{0%{transform:translate(-50%,-50%) scale(0.2);opacity:0.9;box-shadow:0 0 0 0 rgba(112,64,255,0.6);}60%{transform:translate(-50%,-50%) scale(1);opacity:0.7;}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0;}}
      @keyframes bhLens{0%{transform:translate(-50%,-50%) scale(0);opacity:0;}30%{opacity:1;}70%{opacity:0.6;}100%{transform:translate(-50%,-50%) scale(1.8);opacity:0;}}
    `;
    document.head.appendChild(s);
  }
  // Gravitational lens distortion (dark disc + glow rings)
  let disc=document.createElement("div");
  disc.style.cssText=`position:fixed;left:${cx}px;top:${cy}px;width:70px;height:70px;border-radius:50%;pointer-events:none;z-index:20002;
    background:radial-gradient(circle,#000 40%,rgba(60,0,120,0.8) 70%,transparent 100%);
    box-shadow:0 0 30px 10px rgba(80,20,200,0.6),0 0 60px 20px rgba(112,64,255,0.3);
    animation:bhSpin 0.9s cubic-bezier(0.22,1,0.36,1) forwards;`;
  document.body.appendChild(disc);
  setTimeout(()=>disc.remove(),950);
  // Accretion rings
  for(let r=0;r<3;r++){
    let size=50+r*40;
    let el=document.createElement("div");
    el.style.cssText=`position:fixed;left:${cx}px;top:${cy}px;width:${size}px;height:${size*0.35}px;border-radius:50%;pointer-events:none;z-index:20001;
      border:${2-r*0.5}px solid rgba(${r===0?'180,80,255':r===1?'120,60,220':'80,40,180'},${0.8-r*0.2});
      box-shadow:0 0 ${10+r*8}px rgba(112,64,255,0.4);
      animation:bhRing 0.8s ease-out ${r*0.1}s forwards;`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),900+r*100);
  }
  // Particles sucked into the hole
  for(let i=0;i<20;i++){
    let ang=Math.random()*Math.PI*2;
    let dist=80+Math.random()*140;
    let sx=cx+Math.cos(ang)*dist, sy=cy+Math.sin(ang)*dist*0.5;
    let el=document.createElement("div");
    el.style.cssText=`position:fixed;left:${sx}px;top:${sy}px;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;border-radius:50%;pointer-events:none;z-index:20000;
      background:rgba(${140+Math.random()*115},${Math.random()*80},255,0.9);
      --px:${cx-sx}px;--py:${cy-sy}px;
      animation:bhPull ${0.4+Math.random()*0.35}s ease-in ${i*0.025}s forwards;`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),800+i*30);
  }
  // Gravitational lens flash
  _fxEl(`inset:0;background:radial-gradient(circle at ${cx}px ${cy}px, rgba(80,20,200,0.25) 0%, transparent 40%);
    animation:effectFlash 0.6s ease-out forwards;`,700);
}

/* ────── DRAGON ────── */
function _fx_dragon(){
  let vw=window.innerWidth,vh=window.innerHeight;
  // Inject dragon keyframes once
  if(!document.getElementById("dragon-kf")){
    let s=document.createElement("style");s.id="dragon-kf";
    s.textContent=`
      @keyframes dragonFly{0%{transform:translateX(-120px) translateY(10px) scaleX(1);opacity:0;}8%{opacity:1;}70%{opacity:1;transform:translateX(${vw*1.15}px) translateY(-30px) scaleX(1);}100%{transform:translateX(${vw*1.3}px) translateY(-40px) scaleX(1);opacity:0;}}
      @keyframes dragonFireball{0%{transform:translate(-50%,-50%) scale(0);opacity:1;}50%{transform:translate(-50%,-50%) scale(1.2);opacity:0.9;}100%{transform:translate(-50%,-50%) scale(2.5);opacity:0;}}
      @keyframes dragonEmber{0%{opacity:1;transform:translate(0,0) scale(1);}100%{opacity:0;transform:translate(var(--ex),var(--ey)) scale(0);}}
      @keyframes dragonRoar{0%{opacity:0;transform:translate(-50%,-50%) scale(0.3);}20%{opacity:1;transform:translate(-50%,-50%) scale(1.2);}80%{opacity:1;transform:translate(-50%,-50%) scale(1);}100%{opacity:0;transform:translate(-50%,-50%) scale(0.8);}}
    `;
    document.head.appendChild(s);
  }
  // Dragon SVG body sweeping across screen
  let dragonEl=document.createElement("div");
  let startY=vh*0.25+Math.random()*vh*0.2;
  dragonEl.style.cssText=`position:fixed;left:0;top:${startY}px;pointer-events:none;z-index:20003;font-size:64px;line-height:1;
    filter:drop-shadow(0 0 12px rgba(255,60,0,0.9)) drop-shadow(0 0 24px rgba(255,140,0,0.6));
    animation:dragonFly 0.85s cubic-bezier(0.25,0.1,0.4,1) forwards;`;
  dragonEl.textContent="🐉";
  document.body.appendChild(dragonEl);
  setTimeout(()=>dragonEl.remove(),900);

  // Fire breath — stream of fireballs expanding from dragon's path
  for(let f=0;f<6;f++){
    setTimeout(()=>{
      let prog=0.12+f*0.1;
      let fx=vw*prog+20, fy=startY+10-f*8;
      let fireball=document.createElement("div");
      fireball.style.cssText=`position:fixed;left:${fx}px;top:${fy}px;width:${40+f*8}px;height:${28+f*5}px;border-radius:50% 60% 60% 50%;pointer-events:none;z-index:20002;
        background:radial-gradient(ellipse at 30% 50%,#fff 0%,#ffee00 20%,#ff8800 50%,#ff3300 75%,transparent 100%);
        box-shadow:0 0 20px rgba(255,140,0,0.8),0 0 40px rgba(255,60,0,0.4);
        animation:dragonFireball 0.45s ease-out forwards;`;
      document.body.appendChild(fireball);
      setTimeout(()=>fireball.remove(),500);
    },f*55);
  }

  // Embers raining from the dragon's path
  for(let i=0;i<30;i++){
    setTimeout(()=>{
      let ex=Math.random()*vw*0.7, ey=startY+(Math.random()-0.5)*60;
      let col=["#ff4400","#ff8800","#ffcc00","#ff2200","#ffee44"][i%5];
      let el=document.createElement("div");
      el.style.cssText=`position:fixed;left:${ex}px;top:${ey}px;width:${3+Math.random()*5}px;height:${3+Math.random()*5}px;border-radius:50%;pointer-events:none;z-index:20001;
        background:${col};box-shadow:0 0 6px ${col};
        --ex:${(Math.random()-0.5)*60}px;--ey:${40+Math.random()*80}px;
        animation:dragonEmber ${0.4+Math.random()*0.5}s ease-out forwards;`;
      document.body.appendChild(el);
      setTimeout(()=>el.remove(),950);
    },i*20);
  }

  // Screen fire glow sweep
  _fxEl(`inset:0;background:linear-gradient(90deg,transparent,rgba(255,80,0,0.2) 40%,rgba(255,160,0,0.15) 60%,transparent);
    animation:effectFlash 0.7s ease-out forwards;`,800);

  // "ROAR" text flash
  let roar=document.createElement("div");
  roar.style.cssText=`position:fixed;left:50%;top:40%;pointer-events:none;z-index:20004;
    font-family:'Rajdhani',sans-serif;font-size:48px;font-weight:900;color:#ff4400;
    text-shadow:0 0 20px #ff8800,0 0 40px rgba(255,60,0,0.8);letter-spacing:6px;
    animation:dragonRoar 0.7s ease-out forwards;`;
  roar.textContent="ROAR";
  document.body.appendChild(roar);
  setTimeout(()=>roar.remove(),750);
}
