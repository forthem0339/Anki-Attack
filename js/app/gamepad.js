/* ══════════════════════════════════════════════════════════════
   GAMEPAD SUPPORT
   The app re-renders whole screens via app.innerHTML and uses plain
   <button>/<input> elements, so instead of hooking every screen we do
   generic spatial-navigation directly on the live DOM each frame:
   D-pad / left stick moves focus to the nearest element in that
   direction, A confirms (click / toggle checkbox), B goes back,
   left stick / D-pad left-right nudges a focused range slider.
   ══════════════════════════════════════════════════════════════ */
(function(){
  let gamepadIndex=null;
  let lastMoveTime=0;
  let lastBtn={a:false,b:false};
  const MOVE_REPEAT_MS=170;
  const DEADZONE=0.5;
  const BTN={A:0,B:1,UP:12,DOWN:13,LEFT:14,RIGHT:15};

  function focusableEls(){
    let root=document.getElementById('app');
    if(!root) return [];
    let overlay=document.getElementById('exit-warning-overlay');
    let scope=overlay||root;
    let sel='button:not([disabled]), input:not([disabled])';
    return Array.from(scope.querySelectorAll(sel)).filter(el=>{
      let r=el.getBoundingClientRect();
      return r.width>0 && r.height>0 && getComputedStyle(el).visibility!=='hidden';
    });
  }

  function scrollIntoViewIfNeeded(el){
    let r=el.getBoundingClientRect();
    if(r.top<60 || r.bottom>window.innerHeight-20) el.scrollIntoView({block:'center',behavior:'smooth'});
  }

  function moveFocus(dir){
    let els=focusableEls();
    if(!els.length) return;
    let cur=document.activeElement;
    if(!els.includes(cur)){
      els[0].focus({preventScroll:true});
      scrollIntoViewIfNeeded(els[0]);
      return;
    }
    let curRect=cur.getBoundingClientRect();
    let cx=curRect.left+curRect.width/2, cy=curRect.top+curRect.height/2;
    let best=null,bestScore=Infinity;
    els.forEach(el=>{
      if(el===cur) return;
      let r=el.getBoundingClientRect();
      let ex=r.left+r.width/2, ey=r.top+r.height/2;
      let dx=ex-cx, dy=ey-cy, ok,primary,secondary;
      if(dir==='down'){ok=dy>4;primary=dy;secondary=Math.abs(dx);}
      else if(dir==='up'){ok=dy<-4;primary=-dy;secondary=Math.abs(dx);}
      else if(dir==='right'){ok=dx>4;primary=dx;secondary=Math.abs(dy);}
      else {ok=dx<-4;primary=-dx;secondary=Math.abs(dy);}
      if(!ok) return;
      let score=primary+secondary*2.2;
      if(score<bestScore){bestScore=score;best=el;}
    });
    if(best){best.focus({preventScroll:true});scrollIntoViewIfNeeded(best);}
  }

  function nudgeRange(el,dir){
    let step=parseFloat(el.step)||1;
    let val=parseFloat(el.value)||0;
    let min=parseFloat(el.min)||0, max=parseFloat(el.max)||100;
    val=Math.max(min,Math.min(max,val+dir*step));
    el.value=val;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function activateFocused(){
    let el=document.activeElement;
    if(!el||el===document.body){let els=focusableEls();if(els.length)els[0].focus({preventScroll:true});return;}
    if(el.tagName==='INPUT'){
      if(el.type==='checkbox'){el.checked=!el.checked;el.dispatchEvent(new Event('change',{bubbles:true}));return;}
      if(el.type==='range') return; // adjusted via left/right instead of A
    }
    el.click();
  }

  function pressBack(){
    let overlay=document.getElementById('exit-warning-overlay');
    if(overlay){let cancel=document.getElementById('exit-cancel-btn');if(cancel){cancel.click();return;}}
    let root=document.getElementById('app');
    if(!root) return;
    let btn=root.querySelector('button.back, button[data-action="exitGame"], button[data-action="goBack"]');
    if(btn) btn.click();
  }

  function pollGamepad(){
    let pads=(navigator.getGamepads&&navigator.getGamepads())||[];
    let gp=(gamepadIndex!=null)?pads[gamepadIndex]:null;
    if(!gp){for(let i=0;i<pads.length;i++){if(pads[i]){gp=pads[i];gamepadIndex=i;break;}}}
    if(gp){
      let now=performance.now();
      let ax=gp.axes[0]||0, ay=gp.axes[1]||0;
      let up=(gp.buttons[BTN.UP]&&gp.buttons[BTN.UP].pressed)||ay<-DEADZONE;
      let down=(gp.buttons[BTN.DOWN]&&gp.buttons[BTN.DOWN].pressed)||ay>DEADZONE;
      let left=(gp.buttons[BTN.LEFT]&&gp.buttons[BTN.LEFT].pressed)||ax<-DEADZONE;
      let right=(gp.buttons[BTN.RIGHT]&&gp.buttons[BTN.RIGHT].pressed)||ax>DEADZONE;
      let onRange=document.activeElement&&document.activeElement.tagName==='INPUT'&&document.activeElement.type==='range';
      if(now-lastMoveTime>MOVE_REPEAT_MS){
        if(onRange&&(left||right)){
          if(left){nudgeRange(document.activeElement,-1);lastMoveTime=now;}
          else{nudgeRange(document.activeElement,1);lastMoveTime=now;}
        }else if(up){moveFocus('up');lastMoveTime=now;}
        else if(down){moveFocus('down');lastMoveTime=now;}
        else if(left){moveFocus('left');lastMoveTime=now;}
        else if(right){moveFocus('right');lastMoveTime=now;}
      }
      let aPressed=!!(gp.buttons[BTN.A]&&gp.buttons[BTN.A].pressed);
      let bPressed=!!(gp.buttons[BTN.B]&&gp.buttons[BTN.B].pressed);
      if(aPressed&&!lastBtn.a) activateFocused();
      if(bPressed&&!lastBtn.b) pressBack();
      lastBtn.a=aPressed;lastBtn.b=bPressed;
    }
    if(gp) requestAnimationFrame(pollGamepad); else _padLoop=false;   // tanpa gamepad: loop berhenti (hemat CPU)
  }
  let _padLoop=false;
  function startPadLoop(){ if(_padLoop) return; _padLoop=true; requestAnimationFrame(pollGamepad); }

  function gamepadToast(connected){
    let el=document.createElement('div');
    el.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(8,10,16,0.95);border:1px solid '+(connected?'var(--green)':'var(--red)')+';padding:6px 16px;font-family:"Share Tech Mono",monospace;font-size:10px;letter-spacing:2px;color:'+(connected?'#5ecf8a':'#ff6060')+';pointer-events:none;';
    el.textContent=connected?(appLang==='jp'?'🎮 ゲームパッド接続':'🎮 GAMEPAD CONNECTED'):(appLang==='jp'?'🎮 ゲームパッド切断':'🎮 GAMEPAD DISCONNECTED');
    document.body.appendChild(el);
    setTimeout(()=>{el.style.transition='opacity 0.5s';el.style.opacity='0';setTimeout(()=>el.remove(),500);},2200);
  }
  window.addEventListener('gamepadconnected',function(e){gamepadIndex=e.gamepad.index;gamepadToast(true);startPadLoop();});
  window.addEventListener('gamepaddisconnected',function(e){if(gamepadIndex===e.gamepad.index)gamepadIndex=null;gamepadToast(false);});

  try{ let _p=(navigator.getGamepads&&navigator.getGamepads())||[]; for(let i=0;i<_p.length;i++){ if(_p[i]){ startPadLoop(); break; } } }catch(e){}
})();

/* ── BOOT ──
   In a plain browser this behaves exactly like before (renders immediately from
   localStorage). On Android (Capacitor), we first try to pull the native save file —
   if one exists (e.g. after a fresh install, or after the app's storage was cleared
   but the Documents/KotobaTrainer file survived) it overrides the in-memory state
   before the first render, via the same _applyFullBackupPayload used by manual restore. */
