/* ══════════════════════════════════════════════════════════════
   ANSWER EFFECT SYSTEM  — injected keyframes once, then dispatched
   ══════════════════════════════════════════════════════════════ */
function _ensureEffectKeyframes(){
  if(document.getElementById("effect-keyframes"))return;
  let s=document.createElement("style");s.id="effect-keyframes";
  s.textContent=`
    @keyframes slashFade{0%{opacity:1;transform:rotate(var(--ang,-45deg)) scaleX(0);}35%{opacity:1;transform:rotate(var(--ang,-45deg)) scaleX(1);}100%{opacity:0;transform:rotate(var(--ang,-45deg)) scaleX(1.3);}}
    @keyframes slashPop{0%{opacity:0;transform:translate(-50%,-50%) scale(0.4) rotate(-15deg);}60%{opacity:1;transform:translate(-50%,-50%) scale(1.2) rotate(5deg);}100%{opacity:0;transform:translate(-50%,-70%) scale(0.8) rotate(-5deg);}}
    @keyframes effectRise{0%{opacity:1;transform:translateY(0) scale(1);}100%{opacity:0;transform:translateY(-90px) scale(0.5);}}
    @keyframes effectFall{0%{opacity:1;transform:translateY(0) rotate(0deg);}100%{opacity:0;transform:translateY(120px) rotate(720deg);}}
    @keyframes effectExplode{0%{opacity:1;transform:translate(-50%,-50%) scale(0);}50%{opacity:1;transform:translate(-50%,-50%) scale(1);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6);}}
    @keyframes effectShock{0%{opacity:0.9;transform:translate(-50%,-50%) scale(0.1);}70%{opacity:0.6;transform:translate(-50%,-50%) scale(1);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.15);}}
    @keyframes effectPop{0%{opacity:0;transform:translate(-50%,-50%) scale(0.3);}55%{opacity:1;transform:translate(-50%,-50%) scale(1.15);}100%{opacity:0;transform:translate(-50%,-50%) scale(0.9);}}
    @keyframes effectDrift{0%{opacity:1;transform:translateY(0) rotate(var(--dr,0deg));}100%{opacity:0;transform:translateY(60px) rotate(calc(var(--dr,0deg) + 180deg));}}
    @keyframes effectShard{0%{opacity:1;transform:translate(0,0) rotate(0deg) scale(1);}100%{opacity:0;transform:translate(var(--sx,40px),var(--sy,-60px)) rotate(var(--sr,120deg)) scale(0);}}
    @keyframes effectFlash{0%{opacity:0.22;}100%{opacity:0;}}
    @keyframes effectBolt{0%{opacity:0;clip-path:inset(100% 0 0 0);}20%{opacity:1;clip-path:inset(0 0 0 0);}70%{opacity:1;}100%{opacity:0;}}
    @keyframes effectMatrix{0%{opacity:1;transform:translateY(var(--mstart,0));}100%{opacity:0;transform:translateY(var(--mend,200px));}}
    @keyframes stylishIn{0%{opacity:0;transform:translate(-50%,-50%) scale(2.5) skewX(-12deg);}40%{opacity:1;transform:translate(-50%,-50%) scale(0.92) skewX(4deg);}65%{transform:translate(-50%,-50%) scale(1.06) skewX(-2deg);}100%{opacity:1;transform:translate(-50%,-50%) scale(1) skewX(0);}}
    @keyframes stylishOut{0%{opacity:1;transform:translate(-50%,-50%) scale(1);}60%{opacity:1;transform:translate(-50%,-55%) scale(1.05);}100%{opacity:0;transform:translate(-50%,-70%) scale(0.8);}}
    @keyframes stylishFlash{0%{opacity:0.18;}100%{opacity:0;}}
    @keyframes stylishRankChange{0%{transform:translate(-50%,-50%) scale(1.8) rotate(-6deg);opacity:0;}50%{opacity:1;transform:translate(-50%,-50%) scale(0.95) rotate(2deg);}100%{transform:translate(-50%,-50%) scale(1) rotate(0deg);opacity:1;}}
  `;
  document.head.appendChild(s);
}


/* ══════════════════════════════════════════════════════════
   WEAPON TOUCH ANIMATIONS
   Each weapon fires its own visual effect on correct answer.
   ══════════════════════════════════════════════════════════ */

function _ensureWeaponKeyframes(){
  // Keyframe CSS lama dihapus: efek senjata sekarang digambar di kanvas (weapon-fx.js).
  if(typeof _wpnEnsureTagKf==="function")_wpnEnsureTagKf();
}

/* ── Weapon FX pointer tracking ── */
let _lastPX=window.innerWidth*0.5, _lastPY=window.innerHeight*0.38;

let _wpnFxLastTime=0;
const _WPN_FX_THROTTLE=80; // ms minimum between FX fires (prevents spam)
function _isInGame(){
  // Returns true only when an active game session is running
  return !!(
    document.getElementById("timerFill")||
    document.getElementById("btnTyping")||
    document.querySelector(".choiceBtn")||
    document.getElementById("sort-submit-btn")||
    document.getElementById("ascend-bar-wrap")
  );
}

function showWeaponTouchAnim(px,py){
  if(uiMode==="simple")return; // effects disabled in Simple mode
  if(isSecretActive())return; // Secret Answer: suppress live feedback
  if(window._activeStudyPlanContext && window._activeStudyPlanContext.effectsEnabled === false) return; // Study plan effects toggle off
  _ensureWeaponKeyframes();
  _ensureEffectKeyframes();
  let ids=getFxWeaponIds(); // crystal: hanya 2 slot pertama
  if(!ids.length)return;
  let now=performance.now();
  if(now-_wpnFxLastTime<_WPN_FX_THROTTLE)return; // throttle
  _wpnFxLastTime=now;
  let cx=(px!=null)?px:_lastPX;
  let cy=(py!=null)?py:_lastPY;
  let fxOp=shopData.weaponFxOpacity!=null?Number(shopData.weaponFxOpacity):1.0;
  document.documentElement.style.setProperty("--wpn-fx-opacity",fxOp);
  // Fire each slot weapon staggered — respects per-weapon FX toggle
  let fxEnabled=shopData.weaponFxEnabled||{};
  let visibleIds=ids.filter(id=>fxEnabled[id]!==false);
  if(!visibleIds.length)return;
  visibleIds.forEach((id,i)=>{
    if(i===0) _wpnTouchFx(id,cx,cy);
    else setTimeout(()=>_wpnTouchFx(id,cx,cy),i*140);
  });
}

function _wpnOpacityChange(val){
  let pct=Math.max(10,Math.min(100,parseInt(val)));
  shopData.weaponFxOpacity=pct/100;
  document.documentElement.style.setProperty("--wpn-fx-opacity",pct/100);
  let display=document.getElementById("wpn-opacity-val");
  if(display)display.textContent=pct+"%";
  let slider=document.getElementById("wpn-opacity-slider");
  if(slider)slider.style.background=`linear-gradient(90deg,#ffc83c ${pct}%,#2a3344 ${pct}%)`;
  saveAll();
}
function _wpnPreview(){
  let ids=getFxWeaponIds();
  if(!ids.length){showShopToast("⚠ No weapon equipped","#cc4444");return;}
  let cx=window.innerWidth*0.5,cy=window.innerHeight*0.42;
  _ensureWeaponKeyframes();_ensureEffectKeyframes();
  // Preview shows ALL slot weapons regardless of toggle (so user can see what they have)
  ids.forEach((id,i)=>{
    if(i===0)_wpnTouchFx(id,cx,cy);
    else setTimeout(()=>_wpnTouchFx(id,cx,cy),i*140);
  });
}

/* ── Safe FX append: applies opacity/size to an FX element without monkey-patching ── */
function _wpnFxAppend(el){
  if(el&&el.style){
    let op=shopData.weaponFxOpacity!=null?Number(shopData.weaponFxOpacity):1.0;
    let sz=shopData.weaponFxSize!=null?Number(shopData.weaponFxSize):1.0;
    if(op!==1.0) el.style.filter=(el.style.filter?el.style.filter+" ":"")+"opacity("+op+")";
    if(sz!==1.0){
      var fs=el.style.fontSize;
      if(fs&&fs.endsWith("px")){el.style.fontSize=(parseFloat(fs)*sz)+"px";}
      var w=el.style.width,h=el.style.height;
      if(w&&w.endsWith("px")){el.style.width=(parseFloat(w)*sz)+"px";}
      if(h&&h.endsWith("px")){el.style.height=(parseFloat(h)*sz)+"px";}
    }
  }
  document.body.appendChild(el);
  return el;
}
function _wpnTouchFx(id,cx,cy){
  // Efek senjata kini digambar oleh WpnFX (js/effects/weapon-fx.js): slash berbasis kanvas ala Fruit Ninja.
  if((shopData.weaponFxEnabled||{})[id]===false)return;
  let vw=window.innerWidth, vh=window.innerHeight;
  if(cx==null)cx=vw*0.5; if(cy==null)cy=vh*0.38;
  let def=(typeof WPN_FX_DEFS!=="undefined")?WPN_FX_DEFS[id]:null;
  if(def)def(cx,cy);
}

function showSlashEffect(){
  if(uiMode==="simple")return; // effects disabled in Simple mode
  if(isSecretActive())return; // Secret Answer: suppress live feedback
  if(window._activeStudyPlanContext && window._activeStudyPlanContext.effectsEnabled === false) return; // Study plan effects toggle off
  _ensureEffectKeyframes();
  let eff=shopData.activeEffect||"highlight";
  if(eff==="none"||eff==="highlight")return; // Default highlight only (no slash/canvas effect)
  // Efek jawaban benar kini digambar di kanvas, berpusat pada tombol yang ditekan (weapon-fx.js)
  playAnswerFx(eff);
  window._fxAnchorEl=null;
  // ALSO run ascend hit effect on top if ascend is active
  if(ascendActive&&isAscendMode()){ _fx_ascendHit(); }
}

/* ── Quick lucky flash (fires when lucky/bonus word is up next) ── */
function _fx_luckyFlash(onDone){
  // Green shimmer sweep
  let fl=document.createElement("div");
  fl.style.cssText=`position:fixed;inset:0;background:rgba(58,200,100,0.10);pointer-events:none;z-index:19998;
    animation:gfFade 0.22s ease-out forwards;`;
  document.body.appendChild(fl);
  setTimeout(()=>fl.remove(),240);
  // Floating clover sparks
  for(let i=0;i<5;i++){
    let sp=document.createElement("div");
    let x=Math.random()*window.innerWidth, y=Math.random()*window.innerHeight*0.6;
    sp.style.cssText=`position:fixed;left:${x}px;top:${y}px;font-size:${12+Math.random()*10}px;
      pointer-events:none;z-index:19999;animation:gfFade ${0.3+Math.random()*0.2}s ease-out ${i*0.03}s forwards;`;
    sp.textContent=["🍀","✦","★","⭐"][Math.floor(Math.random()*4)];
    document.body.appendChild(sp);
    setTimeout(()=>sp.remove(),500);
  }
  setTimeout(onDone,150);
}

/* ── Quick in-session glitch flash (fires when mode switches mid-session) ── */
function _fx_glitchFlash(onDone){
  if(!document.getElementById("glitch-flash-kf")){
    let s=document.createElement("style");s.id="glitch-flash-kf";
    s.textContent=`
      @keyframes gfSlice{0%{clip-path:inset(0 0 100% 0);opacity:1;}30%{clip-path:inset(30% 0 20% 0);opacity:1;}60%{clip-path:inset(10% 0 60% 0);opacity:0.7;}100%{clip-path:inset(0 0 0 0);opacity:0;}}
      @keyframes gfRgb{0%{transform:translateX(0);}25%{transform:translateX(-6px);}50%{transform:translateX(5px);}75%{transform:translateX(-3px);}100%{transform:translateX(0);}}
      @keyframes gfScan{0%{top:-10px;}100%{top:110%;}}
      @keyframes gfFade{0%{opacity:0.8;}100%{opacity:0;}}
    `;
    document.head.appendChild(s);
  }
  let vw=window.innerWidth,vh=window.innerHeight;
  // Red flash
  let fl=document.createElement("div");
  fl.style.cssText=`position:fixed;inset:0;background:rgba(255,20,60,0.18);pointer-events:none;z-index:19998;animation:gfFade 0.18s ease-out forwards;`;
  document.body.appendChild(fl);
  setTimeout(()=>fl.remove(),200);
  // Horizontal slice lines
  for(let i=0;i<4;i++){
    let h=2+Math.random()*6, y=Math.random()*vh;
    let sl=document.createElement("div");
    sl.style.cssText=`position:fixed;left:0;top:${y}px;width:100%;height:${h}px;background:rgba(255,32,96,0.5);pointer-events:none;z-index:19999;
      transform:translateX(${(Math.random()-0.5)*30}px);
      animation:gfFade ${0.1+Math.random()*0.12}s ease-out ${i*0.025}s forwards;`;
    document.body.appendChild(sl);
    setTimeout(()=>sl.remove(),250);
  }
  // RGB text ghost on app
  let app=document.getElementById("app");
  if(app){app.style.animation="gfRgb 0.15s step-end";setTimeout(()=>app.style.animation="",180);}
  // Scan line
  let scan=document.createElement("div");
  scan.style.cssText=`position:fixed;left:0;width:100%;height:4px;background:linear-gradient(90deg,transparent,#ff2060,transparent);pointer-events:none;z-index:19999;animation:gfScan 0.2s linear forwards;`;
  document.body.appendChild(scan);
  setTimeout(()=>scan.remove(),220);
  // Call onDone quickly
  setTimeout(onDone,160);
}
