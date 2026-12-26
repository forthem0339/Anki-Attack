/* ══════════════════════════════════════════════════════════════
   CRIT SYSTEM
   ══════════════════════════════════════════════════════════════ */
function hasCritEffect(){
  let sp=shopData.specialEffectsOn||{};
  return shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("crit")&&!!sp["crit"];
}
function getCritChance(){
  // Base pool: 1% + 0.1% per level, hard cap 31% (special effect pool only)
  let lv=globalStats.level||0;
  let base=Math.min(0.31, 0.01+lv*0.001);
  // Devil Hunter emblem: +10% as a SEPARATE pool (not capped by base 31%)
  let devilBonus=hasEmblem("devilhunter")?0.10:0;
  // Ascend bonus: +8% while Ascend is active (third separate pool)
  let ascendBoost=(ascendActive&&isAscendMode()&&hasCritEffect())?0.08:0;
  // Lucky Session: +5% CRIT while active
  let luckySpOn=shopData.specialEffectsOn||{};
  let luckyBonus=(shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes("luckysession")&&!!luckySpOn["luckysession"])?0.05:0;
  // Glitch question: +5% CRIT on this word only
  let glitchBonus=glitchWordActive?0.05:0;
  // Rebellion weapon: +5% CRIT while equipped
  let rebellionBonus=hasWeapon("rebellion")?0.05:0;
  return base+devilBonus+ascendBoost+luckyBonus+glitchBonus+rebellionBonus+_wpnChainsawCritBonus+getCritUpgradeBonus();
}
function _fx_critHit(){
  if(isSecretActive())return; // Secret Answer: suppress live feedback
  let vw=window.innerWidth,vh=window.innerHeight;
  if(!document.getElementById("crit-kf")){
    let s=document.createElement("style");s.id="crit-kf";
    s.textContent=`
      @keyframes critFlash{0%{opacity:1;}100%{opacity:0;}}
      @keyframes critText{0%{opacity:0;transform:translate(-50%,-50%) scale(0.3) rotate(-10deg);}15%{opacity:1;transform:translate(-50%,-50%) scale(1.3) rotate(3deg);}50%{opacity:1;transform:translate(-50%,-50%) scale(1.05);}100%{opacity:0;transform:translate(-50%,-60%) scale(0.9);}}
      @keyframes critSpark{0%{opacity:1;transform:translate(0,0) scale(1);}100%{opacity:0;transform:translate(var(--cx),var(--cy)) scale(0);}}
      @keyframes critRing{0%{opacity:1;transform:translate(-50%,-50%) scale(0.1);}100%{opacity:0;transform:translate(-50%,-50%) scale(3);}}
    `;
    document.head.appendChild(s);
  }
  let cx=vw*0.5,cy=vh*0.38;
  // Single flash — gold only
  _fxEl(`inset:0;background:rgba(255,204,0,0.3);animation:critFlash 0.18s ease-out forwards;`,220);
  // 2 expanding rings
  [0,0.1].forEach((delay,i)=>{
    let sz=60+i*40;
    _fxEl(`left:${cx}px;top:${cy}px;width:${sz}px;height:${sz}px;border-radius:50%;
      border:2px solid #ffcc00;
      animation:critRing ${0.45+i*0.1}s ease-out ${delay}s forwards;`,700);
  });
  // 12 gold sparks
  for(let i=0;i<12;i++){
    let ang=(i/12)*Math.PI*2;
    let dist=50+Math.random()*100;
    _fxEl(`left:${cx}px;top:${cy}px;width:${2+Math.random()*4}px;height:${2+Math.random()*4}px;
      border-radius:50%;background:#ffcc00;
      --cx:${Math.cos(ang)*dist}px;--cy:${Math.sin(ang)*dist}px;
      animation:critSpark ${0.25+Math.random()*0.25}s ease-out ${i*0.018}s forwards;`,450);
  }
  // CRIT text
  let txt=document.createElement("div");
  txt.style.cssText=`position:fixed;left:${cx}px;top:${cy-20}px;pointer-events:none;z-index:20005;
    font-family:'Rajdhani',sans-serif;font-size:clamp(48px,13vw,80px);font-weight:900;
    color:#ffcc00;letter-spacing:4px;line-height:1;white-space:nowrap;
    text-shadow:0 0 16px #ffcc00,2px 2px 0 rgba(0,0,0,0.5);
    animation:critText 0.9s cubic-bezier(0.22,1,0.36,1) forwards;`;
  txt.textContent="CRIT!";
  document.body.appendChild(txt);
  setTimeout(()=>txt.remove(),950);
}

function _fx_superCrit(){
  if(isSecretActive())return; // Secret Answer: suppress live feedback
  /* SUPER CRIT versi nyaman: tanpa kilat layar penuh; satu cincin tipis + teks kecil di bagian atas yang cepat hilang. */
  let vw=window.innerWidth,vh=window.innerHeight;
  if(!document.getElementById("supercrit-kf2")){
    let s=document.createElement("style");s.id="supercrit-kf2";
    s.textContent=`
      @keyframes scTextS{0%{opacity:0;transform:translate(-50%,-50%) scale(.85);}20%{opacity:1;transform:translate(-50%,-50%) scale(1);}70%{opacity:1;}100%{opacity:0;transform:translate(-50%,-62%) scale(1);}}
      @keyframes scSubS{0%{opacity:0;}30%{opacity:.9;}70%{opacity:.9;}100%{opacity:0;}}
      @keyframes scRingS{0%{opacity:.55;transform:translate(-50%,-50%) scale(.3);}100%{opacity:0;transform:translate(-50%,-50%) scale(1.8);}}
    `;
    document.head.appendChild(s);
  }
  let cx=vw*0.5,cy=Math.max(120,vh*0.2);
  _fxEl(`left:${cx}px;top:${cy}px;width:56px;height:56px;border-radius:50%;
    border:2px solid #ff3b6b;animation:scRingS .5s ease-out forwards;`,560);
  let txt=document.createElement("div");
  txt.style.cssText=`position:fixed;left:${cx}px;top:${cy}px;pointer-events:none;z-index:20010;
    font-family:'Rajdhani',sans-serif;font-size:clamp(26px,7vw,38px);font-weight:700;
    color:#ff3b6b;letter-spacing:3px;line-height:1;white-space:nowrap;
    text-shadow:0 0 8px rgba(255,59,107,.45),1px 1px 0 rgba(0,0,0,.45);
    animation:scTextS .9s ease-out forwards;`;
  txt.textContent="SUPER CRIT";
  document.body.appendChild(txt);
  let sub=document.createElement("div");
  sub.style.cssText=`position:fixed;left:${cx}px;top:${cy+26}px;transform:translateX(-50%);pointer-events:none;z-index:20010;
    font-family:'Share Tech Mono',monospace;font-size:11px;letter-spacing:3px;color:#ffcc00;white-space:nowrap;
    animation:scSubS .9s ease-out forwards;`;
  sub.textContent="CHAIN CRIT";
  document.body.appendChild(sub);
  setTimeout(()=>{txt.remove();sub.remove();},950);
}
function _showCritToast(xpGained, coinsGained, dmgMult, isSuperCrit){
  if(isSecretActive() || window._activeStudyPlanContext) return; // Secret Answer / Study Plan: suppress live feedback
  let mult=dmgMult||1;
  let multLabel=mult>1?` ×${mult}`:'';
  let label=isSuperCrit?'⚡ SUPER CRIT':'💥 CRIT';
  let t=document.createElement("div");
  t.style.cssText=`position:fixed;top:52px;right:12px;
    background:rgba(16,12,0,0.93);border-left:2px solid #ffcc00;
    padding:4px 12px;font-family:'Share Tech Mono',monospace;font-size:9px;color:#ffcc00;
    letter-spacing:1px;z-index:20010;pointer-events:none;white-space:nowrap;`;
  t.textContent=`${label}${multLabel} +${fmtNum(xpGained)}XP`;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition="opacity 0.4s";t.style.opacity="0";setTimeout(()=>t.remove(),400);},1600);
}

function _showSuperCritDmgToast(xpGained, coinsGained, mult){
  if(isSecretActive() || window._activeStudyPlanContext) return; // Secret Answer / Study Plan: suppress live feedback
  let t=document.createElement("div");
  t.style.cssText=`position:fixed;top:72px;right:12px;
    background:rgba(16,0,10,0.93);border-left:2px solid #ff0080;
    padding:4px 12px;font-family:'Share Tech Mono',monospace;font-size:9px;color:#ff80c0;
    letter-spacing:1px;z-index:20011;pointer-events:none;white-space:nowrap;`;
  t.textContent=`⚡ DMG ×${mult} +${fmtNum(xpGained)}XP`;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition="opacity 0.4s";t.style.opacity="0";setTimeout(()=>t.remove(),400);},1800);
}

/* ── Lucky question toast helpers ── */
function _showLuckyXPToast(xpGained){
  if(isSecretActive() || window._activeStudyPlanContext) return; // Secret Answer / Study Plan: suppress live feedback
  let t=document.createElement("div");
  t.style.cssText=`position:fixed;top:52px;left:12px;
    background:rgba(6,16,10,0.93);border-left:2px solid #3ac864;
    padding:4px 12px;font-family:'Share Tech Mono',monospace;font-size:9px;color:#3ac864;
    letter-spacing:1px;z-index:20010;pointer-events:none;white-space:nowrap;`;
  t.textContent=`🍀 LUCKY +${fmtNum(xpGained)}XP`;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition="opacity 0.4s";t.style.opacity="0";setTimeout(()=>t.remove(),400);},1200);
}
function _showLuckyBonusToast(){
  let t=document.createElement("div");
  t.style.cssText=`position:fixed;top:72px;left:12px;
    background:rgba(6,16,10,0.93);border-left:2px solid #ffe040;
    padding:4px 12px;font-family:'Share Tech Mono',monospace;font-size:9px;color:#ffe040;
    letter-spacing:1px;z-index:20010;pointer-events:none;white-space:nowrap;`;
  t.textContent=`✦ BONUS KOTOBA`;
  document.body.appendChild(t);
  setTimeout(()=>{t.style.transition="opacity 0.4s";t.style.opacity="0";setTimeout(()=>t.remove(),400);},1400);
}

/* ══════════════════════════════════════════════════════════════
   LUCKY SESSION OVERLAY  — shown when 35% roll triggers
   ══════════════════════════════════════════════════════════════ */
function showLuckySessionOverlay(){
  if(!document.getElementById("lucky-kf")){
    let s=document.createElement("style");s.id="lucky-kf";
    s.textContent=`
      @keyframes luckyIn{from{opacity:0;transform:scale(0.85);}to{opacity:1;transform:scale(1);}}
      @keyframes luckyShine{0%{left:-80px;}100%{left:110%;}}
      @keyframes luckyStar{0%{opacity:0;transform:translate(var(--sx,0px),var(--sy,0px)) scale(0) rotate(0deg);}50%{opacity:1;transform:translate(var(--sx,0px),var(--sy,0px)) scale(1.2) rotate(180deg);}100%{opacity:0;transform:translate(var(--sx,0px),calc(var(--sy,0px) + 40px)) scale(0.5) rotate(360deg);}}
      @keyframes luckyPulse{0%,100%{text-shadow:0 0 20px rgba(58,200,100,0.8),0 0 40px rgba(58,200,100,0.4);}50%{text-shadow:0 0 40px rgba(58,200,100,1),0 0 80px rgba(58,200,100,0.6),0 0 120px rgba(58,200,100,0.3);}}
      @keyframes luckyExit{to{opacity:0;transform:scale(1.05);}}
    `;
    document.head.appendChild(s);
  }
  let ov=document.createElement("div");
  ov.id="lucky-session-overlay";
  ov.style.cssText=`position:fixed;inset:0;z-index:99998;background:rgba(0,8,4,0.96);display:flex;flex-direction:column;align-items:center;justify-content:center;animation:luckyIn 0.3s cubic-bezier(0.22,1,0.36,1) forwards;pointer-events:none;`;
  ov.innerHTML=`
    <div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(58,200,100,0.12) 0%,transparent 65%);"></div>
    <div style="position:relative;z-index:2;text-align:center;max-width:400px;padding:0 24px;">
      <div style="font-size:72px;line-height:1;margin-bottom:8px;filter:drop-shadow(0 0 20px rgba(58,200,100,0.9));animation:luckyPulse 1.2s ease-in-out infinite;">🍀</div>
      <div style="font-family:'Rajdhani',sans-serif;font-size:clamp(40px,10vw,68px);font-weight:900;color:#3ac864;letter-spacing:4px;line-height:1;
        text-shadow:0 0 20px rgba(58,200,100,0.8),0 0 40px rgba(58,200,100,0.4);animation:luckyPulse 1.2s ease-in-out infinite;">
        LUCKY
      </div>
      <div style="font-family:'Share Tech Mono',monospace;font-size:14px;color:#3ac864;letter-spacing:8px;margin-bottom:18px;opacity:0.8;">SESSION</div>
      <div style="height:1px;background:linear-gradient(90deg,transparent,#3ac864,transparent);margin-bottom:18px;position:relative;overflow:hidden;">
        <div style="position:absolute;top:-1px;width:60px;height:3px;background:linear-gradient(90deg,transparent,#fff,transparent);animation:luckyShine 1.5s linear infinite;"></div>
      </div>
      <div style="background:rgba(58,200,100,0.08);border:1px solid rgba(58,200,100,0.35);border-left:3px solid #3ac864;padding:12px 16px;margin-bottom:12px;">
        <div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:#3ac864;letter-spacing:3px;margin-bottom:6px;">BONUS ACTIVE THIS SESSION</div>
        <div style="font-family:'Rajdhani',sans-serif;font-size:28px;font-weight:700;color:#fff;letter-spacing:2px;">+50% XP</div>
      </div>
      <div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:rgba(58,200,100,0.5);letter-spacing:2px;">Fortune favors the bold</div>
    </div>
  `;
  document.body.appendChild(ov);
  // Spawn floating stars
  for(let i=0;i<12;i++){
    setTimeout(()=>{
      let star=document.createElement("div");
      let x=(Math.random()-0.5)*window.innerWidth*0.7;
      let y=(Math.random()-0.5)*window.innerHeight*0.7;
      star.style.cssText=`position:fixed;left:50%;top:50%;font-size:${14+Math.random()*20}px;pointer-events:none;z-index:99999;
        --sx:${x}px;--sy:${y}px;
        animation:luckyStar ${0.8+Math.random()*0.6}s ease-out forwards;`;
      star.textContent=["⭐","✦","★","✧","🌟"][Math.floor(Math.random()*5)];
      document.body.appendChild(star);
      setTimeout(()=>star.remove(),1500);
    },i*80);
  }
  // Auto-dismiss after 2s
  setTimeout(()=>{
    ov.style.animation="luckyExit 0.4s ease forwards";
    setTimeout(()=>ov.remove(),420);
  },2000);
}

/* ══════════════════════════════════════════════════════════════
   GLITCH MODE OVERLAY  — shown when 20% roll triggers
   ══════════════════════════════════════════════════════════════ */
function showGlitchModeOverlay(onComplete){
  // Inject glitch keyframes once
  if(!document.getElementById("glitch-mode-kf")){
    let s=document.createElement("style");s.id="glitch-mode-kf";
    s.textContent=`
      @keyframes gmBlink{0%,48%,52%,98%,100%{opacity:1;}50%{opacity:0;}}
      @keyframes gmScan{0%{transform:translateY(-100%);}100%{transform:translateY(110vh);}}
      @keyframes gmShake{0%,100%{transform:translate(0,0);}10%{transform:translate(-8px,2px);}20%{transform:translate(6px,-4px);}30%{transform:translate(-4px,6px);}40%{transform:translate(8px,-2px);}50%{transform:translate(-6px,4px);}60%{transform:translate(4px,-6px);}70%{transform:translate(-8px,2px);}80%{transform:translate(6px,4px);}90%{transform:translate(-4px,-2px);}}
      @keyframes gmRgbR{0%,100%{transform:translate(0,0);}33%{transform:translate(4px,-2px);}66%{transform:translate(-3px,1px);}}
      @keyframes gmRgbB{0%,100%{transform:translate(0,0);}33%{transform:translate(-4px,2px);}66%{transform:translate(3px,-1px);}}
      @keyframes gmBarFill{0%{width:0%;}100%{width:100%;}}
      @keyframes gmFadeIn{from{opacity:0;}to{opacity:1;}}
      @keyframes gmSlideIn{from{transform:translateY(20px);opacity:0;}to{transform:translateY(0);opacity:1;}}
      @keyframes gmFlicker{0%,100%{opacity:1;}25%{opacity:0.4;}50%{opacity:0.9;}75%{opacity:0.2;}}
      @keyframes gmExit{0%{opacity:1;filter:none;}40%{opacity:1;filter:hue-rotate(180deg) saturate(3);}100%{opacity:0;filter:hue-rotate(360deg) saturate(0) brightness(3);}}
    `;
    document.head.appendChild(s);
  }

  const MODE_LABELS={
    "kanji-hira":"漢 → ひら",
    "kanji-arti":"漢 → MEANING",
    "hira-kanji":"ひら → 漢",
    "arti-kanji":"MEANING → 漢",
  };
  const MODE_NAMES={choice:"MULTI-CHOICE",typing:"MANUAL INPUT",sort:"WORD SORT",row:"BARIS KOTOBA"};
  let modeLabel=MODE_NAMES[gameMode]||gameMode.toUpperCase();
  let typeLabel=MODE_LABELS[gameType]||gameType.toUpperCase();

  // Random glitch error codes for flavor
  const ERR_CODES=["0xDEAD_MODE","ERR_REALITY_OVERFLOW","SIGSEGV: GAMEMODE","NullRef: SESSION_TYPE","FATAL: RANDOM_INJECT","KERN_PANIC: 0xFF3A","ACCESS_VIOLATION_7B","STACK_CORRUPTED"];
  const randErr=()=>ERR_CODES[Math.floor(Math.random()*ERR_CODES.length)];

  let overlay=document.createElement("div");
  overlay.id="glitch-mode-overlay";
  overlay.style.cssText=`position:fixed;inset:0;z-index:99998;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:gmFadeIn 0.12s ease forwards;`;

  // RGB split copies of the main text
  overlay.innerHTML=`
    <!-- Scanlines -->
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(255,32,96,0.04) 2px,rgba(255,32,96,0.04) 4px);pointer-events:none;z-index:2;"></div>
    <!-- Moving scan beam -->
    <div style="position:absolute;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,rgba(255,32,96,0.6),transparent);animation:gmScan 0.9s linear infinite;z-index:3;pointer-events:none;"></div>

    <!-- RGB red channel ghost -->
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:1;animation:gmRgbR 0.18s step-end infinite;">
      <div style="font-family:'Share Tech Mono',monospace;font-size:clamp(32px,8vw,64px);font-weight:900;color:rgba(255,0,60,0.5);letter-spacing:4px;mix-blend-mode:screen;">⚠ GLITCH MODE</div>
    </div>
    <!-- RGB blue channel ghost -->
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:1;animation:gmRgbB 0.18s step-end infinite;">
      <div style="font-family:'Share Tech Mono',monospace;font-size:clamp(32px,8vw,64px);font-weight:900;color:rgba(0,200,255,0.5);letter-spacing:4px;mix-blend-mode:screen;">⚠ GLITCH MODE</div>
    </div>

    <!-- Main content -->
    <div style="position:relative;z-index:4;text-align:center;animation:gmShake 0.6s ease-out;max-width:480px;padding:0 20px;">
      <!-- Error badge -->
      <div style="font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:3px;color:#ff2060;margin-bottom:16px;animation:gmBlink 1.2s step-end infinite;">
        ██ SYSTEM ERROR ██ GLITCH ██
      </div>

      <!-- Main title -->
      <div style="font-family:'Rajdhani',sans-serif;font-size:clamp(36px,10vw,72px);font-weight:900;color:#fff;letter-spacing:6px;line-height:1;
        text-shadow:0 0 20px rgba(255,32,96,0.9),0 0 40px rgba(255,32,96,0.5),0 0 80px rgba(255,32,96,0.2);
        animation:gmFlicker 0.25s step-end 3;">
        ⚠ GLITCH
      </div>
      <div style="font-family:'Share Tech Mono',monospace;font-size:clamp(12px,3vw,18px);font-weight:700;color:#ff2060;letter-spacing:8px;margin-bottom:20px;
        text-shadow:0 0 10px rgba(255,32,96,0.8);">
        MODE
      </div>

      <!-- Divider -->
      <div style="height:1px;background:linear-gradient(90deg,transparent,#ff2060,transparent);margin-bottom:20px;"></div>

      <!-- Mode info box -->
      <div style="background:rgba(255,32,96,0.07);border:1px solid rgba(255,32,96,0.4);border-left:3px solid #ff2060;padding:14px 18px;margin-bottom:16px;text-align:left;animation:gmSlideIn 0.3s ease 0.1s both;">
        <div style="font-family:'Share Tech Mono',monospace;font-size:8px;color:#ff2060;letter-spacing:3px;margin-bottom:8px;">SESSION CONFIG OVERRIDDEN</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-family:'Share Tech Mono',monospace;font-size:8px;color:#6e7a8a;letter-spacing:2px;">MODE</div>
            <div style="font-family:'Rajdhani',sans-serif;font-size:20px;font-weight:700;color:#ff6080;letter-spacing:2px;">${modeLabel}</div>
          </div>
          <div>
            <div style="font-family:'Share Tech Mono',monospace;font-size:8px;color:#6e7a8a;letter-spacing:2px;">TYPE</div>
            <div style="font-family:'Rajdhani',sans-serif;font-size:20px;font-weight:700;color:#ff6080;letter-spacing:2px;">${typeLabel}</div>
          </div>
        </div>
      </div>

      <!-- Error log lines -->
      <div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:rgba(255,32,96,0.5);text-align:left;line-height:2;animation:gmSlideIn 0.3s ease 0.2s both;">
        &gt; ${randErr()}<br>
        &gt; ${randErr()}<br>
        &gt; INJECTING RANDOM_SESSION... <span style="color:#ff2060;">OK</span>
      </div>

      <!-- Loading bar -->
      <div style="margin-top:20px;height:3px;background:rgba(255,32,96,0.15);position:relative;overflow:hidden;animation:gmSlideIn 0.3s ease 0.3s both;">
        <div id="glitch-progress-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#7020c0,#ff2060);box-shadow:0 0 8px #ff2060;animation:gmBarFill 1.8s linear forwards;"></div>
      </div>
      <div style="font-family:'Share Tech Mono',monospace;font-size:8px;color:rgba(255,32,96,0.6);margin-top:6px;letter-spacing:2px;animation:gmBlink 0.8s step-end infinite;">
        LOADING CORRUPTED SESSION...
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Screen shake the app container briefly
  let appEl=document.getElementById("app");
  if(appEl){appEl.style.animation="gmShake 0.5s ease";setTimeout(()=>appEl.style.animation="",520);}

  // After 2.2s — exit glitch and start game
  setTimeout(()=>{
    overlay.style.animation="gmExit 0.4s ease forwards";
    setTimeout(()=>{
      overlay.remove();
      onComplete();
    },420);
  },2200);
}

/* ══════════════════════════════════════════════════════════════
   SECRET ANSWER MODIFIER  — hides all live correct/wrong indicators
   during play; everything is revealed in the Session Result instead.
   ══════════════════════════════════════════════════════════════ */
function isSecretActive(){
  return !!secretAnswerMode && !!window._gameActive;
}
