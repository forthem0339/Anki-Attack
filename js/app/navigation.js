/* ══════════════════════════════════════════════════════════════
   BACK BUTTON / HARDWARE BACK NAVIGATION SYSTEM v4
   ─ Internal stack is the single source of truth for navigation
   ─ Browser history is FIXED at exactly 2 entries forever:
       [0] base  (replaceState, _kotoba:"base")
       [1] guard (pushState,    _kotoba:"guard")
   ─ Every popstate fires from guard→base, we immediately
     re-push guard so the 2-entry structure is always restored.
   ─ UI back buttons also pop the stack (same as hardware back)
     so pressing back always goes to the real previous screen.
   ─ No drift, no accumulation, works forever.
   ══════════════════════════════════════════════════════════════ */
(function(){

  /* ── Internal nav stack [{name, args}, …] last = current ── */
  let _navStack = [];
  let _inPopstate = false;
  let _inUIBack  = false;

  /* ── Store originals before wrapping ── */
  const _origFns = {};
  const _screenNames = [
    "renderMenu","renderGlobalProfile","renderProfile","renderStats",
    "renderAchievements","renderDailyMissions","renderProgressHub","renderDailyReviewSelect",
    "renderKotoba","renderHistory","renderShare","renderGroup",
    "renderManageGrub","renderManageKotoba","renderMode","renderCustomAmount",
    "renderCustomGroupPick","renderCustomBlock","renderCurrentStepKotoba",
    "renderShop","renderAdvStats","renderBenkyouAnalyst",
    "renderManageGrubFree","renderManageKotobaFree","renderBenkyouAnalystProfile",
    "renderFinalTestHub","renderTodayProgress","renderHowToPlay","renderTutorial",
    "renderStudyPlanProfiles","renderStudyPlanHub","renderStudyPlanAnalytic"
  ];
  _screenNames.forEach(n => {
    if(typeof window[n] === "function") _origFns[n] = window[n];
  });

  /* ── Wrap: push to stack only when navigating FORWARD (not back) ── */
  _screenNames.forEach(n => {
    if(!_origFns[n]) return;
    window[n] = function(...a){
      if(!_inPopstate && !_inUIBack){
        // Same screen re-invoked (e.g. switching pills/tabs) updates args in place —
        // it should not grow the back-stack. Only a genuinely different screen pushes.
        let last = _navStack[_navStack.length - 1];
        if(!last || last.name !== n){
          _navStack.push({name:n, args:a.slice()});
        } else {
          last.args = a.slice();
        }
      }
      _origFns[n].apply(this, a);
    };
  });

  /* scroll dipulihkan manual oleh ipBackNavigate — cegah browser menimpa posisi scroll saat hardware back */
  try{ history.scrollRestoration = "manual"; }catch(e){}

  /* ── Fix browser history to exactly 2 entries ── */
  history.replaceState({_kotoba:"base"}, "");
  history.pushState({_kotoba:"guard"}, "");

  /* ── Seed stack with initial menu ── */
  _navStack.push({name:"renderMenu", args:[]});

  /* ── Shared go-back logic (used by both hardware back & UI back buttons) ── */
  function _goBack(){
    /* Pop current screen off our stack (this also pops game-session markers —
       see _kotobaPushGameMarker below — so returning from gameplay/summary
       always lands correctly on the screen that was active before it, i.e.
       the game config screen, without skipping past it or drifting into
       unrelated history entries.) */
    if(_navStack.length > 1) _navStack.pop();

    /* Render the screen now at the top of the stack */
    let target = _navStack[_navStack.length - 1] || {name:"renderMenu", args:[]};
    let fn = _origFns[target.name];
    if(fn){
      fn.apply(null, target.args || []);
    } else {
      _origFns["renderMenu"]();
      _navStack = [{name:"renderMenu", args:[]}];
    }
  }

  /* ── Info halaman saat ini + back beranimasi (kebalikan morph masuk, lihat ip-parts.js ipBackNavigate) ── */
  window._kotobaNavInfo = function(){
    let last = _navStack[_navStack.length - 1];
    return last ? {depth:_navStack.length, name:last.name} : null;
  };
  function _backAnimated(){
    if(typeof ipBackNavigate === "function"){
      try{ if(ipBackNavigate(_goBack)) return; }catch(e){ console.warn("[Kotoba] ipBackNavigate:", e); }
    }
    _goBack();
  }

  /* ── Game-session marker: pushed once when a game session starts, so that
     back navigation (hardware or UI) from any in-game/summary/game-over
     screen — none of which are part of the tracked screen list — pops
     exactly back to the config screen beneath it, instead of skipping past
     it into whatever was open before that. ── */
  window._kotobaPushGameMarker = function(){
    let last = _navStack[_navStack.length - 1];
    if(!last || last.name !== "__gameSession__"){
      _navStack.push({name:"__gameSession__", args:[]});
    }
  };

  /* ── Skip-back-to helper: pops repeatedly until the named screen is on top (or the
     stack bottoms out at the root menu), then renders once — instead of the normal
     single-level _goBack(). Used after a Daily Review Mission finishes so "back"
     jumps straight to the main menu instead of stepping back through the now-stale
     Game Settings / finished-game screens, which would otherwise let the player
     wander back in and re-trigger an already-completed daily mission. ── */
  window._kotobaResetTo = function(name){
    _inUIBack = true;
    while(_navStack.length > 1 && _navStack[_navStack.length - 1].name !== name){
      _navStack.pop();
    }
    if(_navStack.length === 0) _navStack.push({name:"renderMenu", args:[]});
    let target = _navStack[_navStack.length - 1];
    let fn = _origFns[target.name];
    if(fn) fn.apply(null, target.args || []); else _origFns["renderMenu"]();
    _inUIBack = false;
  };

  /* ── popstate: fires whenever hardware back is pressed (guard→base) ── */
  window.addEventListener("popstate", function(e){
    /* If a modal is currently open and handling its own back, skip nav logic. */
    if(window._kotobaModalOpen){
      /* Modal's own _modalPopstate handles closing + re-pushing guard */
      return;
    }

    /* Always immediately re-push guard to restore the 2-entry structure. */
    history.pushState({_kotoba:"guard"}, "");

    /* While a game session is actively in progress (not yet finished),
       hardware back should show the same "abandon mission" confirmation
       as the on-screen EXIT button, rather than silently discarding
       progress. Once the session has ended (summary/game-over screen),
       it behaves like a normal back press. */
    if(window._spExamActive && window.StudyPlanExam && typeof window.StudyPlanExam.exitExam === "function"){
      window.StudyPlanExam.exitExam();
      return;
    }

    if(window._gameActive && typeof window.exitGame === "function"){
      window.exitGame();
      return;
    }

    /* Just finished a Daily Review Mission — hardware back should behave the same
       as the on-screen "MAIN MENU" button: skip straight to the main menu instead
       of stepping back into the now-locked-for-today Game Settings screen. */
    if(typeof _dailyReviewJustFinished!=="undefined" && _dailyReviewJustFinished){
      _dailyReviewJustFinished = false;
      window._kotobaResetTo("renderMenu");
      return;
    }

    if(window._studyPlanJustFinished){
      window._studyPlanJustFinished = false;
      window._kotobaResetTo("renderStudyPlanHub");
      return;
    }

    _inPopstate = true;
    _backAnimated();
    _inPopstate = false;
  });

  /* ── Expose goBack so UI back buttons can call it ── */
  window._kotobaGoBack = function(){
    if(window._ttrActive && typeof ttrClose==="function"){ ttrClose(false); return; }   // tutorial aktif: back = tutup tutorial
    _inUIBack = true;
    _backAnimated();
    _inUIBack = false;
  };

  /* ── Expose a way to check if we're at the root menu (nothing left to go back to) —
     used by the hardware back button handler to decide "go back a screen" vs "exit app" ── */
  window._kotobaIsAtRoot = function(){
    return _navStack.length<=1 && (!_navStack[0] || _navStack[0].name==="renderMenu");
  };

})();

/* ── GLOBAL ACTION DISPATCHER ── */
/* ── NAV COOLDOWN: prevents ghost-tap triggering the new screen's buttons ── */
let _navCooldown=false, _navCooldownT=0;
function _setNavCooldown(){ _navCooldown=true; clearTimeout(_navCooldownT); _navCooldownT=setTimeout(()=>{ _navCooldown=false; },100); }

app.addEventListener("click", function(e){
  let btn=e.target.closest("[data-action]");
  if(!btn) return;
  if(_navCooldown) return; // ghost-tap guard
  let parts=btn.getAttribute("data-action").split(":");
  let action=parts[0], args=parts.slice(1);
  if(action!=='previewSfx'&&action!=='buySfx'&&action!=='equipSfx') _SFX.click(); // ── UI click sound ──
  // Set cooldown for any action that causes a screen transition
  const navActions=new Set(["goBack","renderMenu","renderGlobalProfile","renderProfile","renderStats","renderTodayProgress","renderAchievements","renderDailyMissions","renderProgressHub","renderDailyReviewSelect","renderKotoba","renderHistory","renderShare","renderGroup","renderMode","renderCustomAmount","renderCustomGroupPick","renderCustomBlock","renderCurrentStepKotoba","startAll","startCustomAmount","startCustomBlock","playReviewPriority","startDailyReviewMission","exitGame","deleteProfileMenu","chooseStep","chooseStepBack","selectMode","startGame","stepAmt","selectBlock","renderShop","renderManageGrub","renderManageKotoba","renderFinalTestHub","startFinalTest","ftExitTest","ftViewHistory","renderStudyPlanProfiles","renderStudyPlanHub","renderStudyPlanAnalytic"]);
  if(navActions.has(action)) _setNavCooldown();
  switch(action){
    case "goBack":
      if(typeof window._kotobaGoBack === "function") window._kotobaGoBack();
      break;
    case "renderStudyPlanProfiles":
      if(typeof renderStudyPlanProfiles === "function") renderStudyPlanProfiles();
      break;
    case "renderStudyPlanHub":
      if(typeof renderStudyPlanHub === "function") renderStudyPlanHub();
      break;
    case "renderStudyPlanAnalytic":
      if(typeof renderStudyPlanAnalytic === "function") renderStudyPlanAnalytic();
      break;
    case "advStartHiddenBoss":       advStartHiddenBoss(); break;    case "advPickProfile":          advPickProfile(args.slice(0).join(":")); break;
    case "advSelectChar":          advSelectChar(args[0]); break;
    case "advChangeProfile":       advChangeProfile(); break;
    case "advNewGame":             advNewGame(); break;
    case "advBuyChar":             advBuyChar(args[0]); break;
    case "advStartRun":            advStartRun(); break;    case "advCombatAction":        advCombatAction(args.join(":")); break;
    case "advSubmitAnswer":        advSubmitAnswer(); break;
    case "advContinueMap":         advContinueMap(); break;
    case "advOpenShop":            advOpenShop(); break;
    case "advBuyItem":             advBuyItem(args[0]); break;
    case "advCloseShop":           advCloseShop(); break;
    case "advCombatChoice":        advCombatChoice(args[0]); break;
    case "advSortSubmit":          advSortSubmit(); break;
    case "advSortTile":            advSortTile(args[0]+":"+args[1]); break;
    case "advUseInventory":        advUseInventory(parseInt(args[0])); break;    case "advOpenCustomizeMenu":   advOpenCustomizeMenu(args[0]||"stats"); break;
    case "advStatUpgrade":         advStatUpgrade(args[0]); break;
    case "advBuyWeapon":           advBuyWeapon(args[0]); break;
    case "advEquipWeapon":         advEquipWeapon(args[0]); break;
    case "advBuyArmor":            advBuyArmor(args[0]); break;
    case "advEquipArmor":          advEquipArmor(args[0]); break;
    case "advStoreBuy":            advStoreBuy(args[0]); break;
    case "advUpgradeGear":         advUpgradeGear(args[0]); break;
    case "advUpgradeGearPassive":  advUpgradeGearPassive(args[0]); break;
    case "advScreenCharSelect":    advScreenCharSelect(); break;
    case "advCharDetail":          advCharDetail(args[0]); break;
    case "advAlmanac":             advAlmanac(); break;
    case "renderAdvStats":         renderAdvStats(); break;
    case "advEnemyDetail":         advEnemyDetail(args[0]); break;
    case "renderShop":         renderShop(args[0]||"effect"); break;
    case "setShopViewMode":    if(typeof setShopViewMode==='function') setShopViewMode(args[0]||'list'); break;
    case "openShopItemPopup":  if(typeof openShopItemPopup==='function') openShopItemPopup(args[0],args[1]); break;
    case "buyEffect":          buyEffect(args[0]); break;
    case "equipEffect":        equipEffect(args[0]); break;
    case "previewSfx":         if(typeof previewSfx==='function') previewSfx(args[0]); break;
    case "buySfx":             if(typeof buySfx==='function') buySfx(args[0]); break;
    case "equipSfx":           if(typeof equipSfx==='function') equipSfx(args[0]); break;
    case "buySpecialEffect":   buySpecialEffect(args[0]); break;
    case "toggleSpecialEffect":toggleSpecialEffect(args[0]); break;
    case "doUpgrade":          doUpgrade(args[0]); break;
    case "toggleWpnFx":        {let fid=args[0];if(!shopData.weaponFxEnabled)shopData.weaponFxEnabled={};shopData.weaponFxEnabled[fid]=(shopData.weaponFxEnabled[fid]===false)?true:false;saveAll();renderShop("weapon");setTimeout(_wireWeaponShopControls,0);} break;
    case "unlockDiamond":      unlockDiamond(); break;
    case "toggleDiamondGuide": if(typeof toggleDiamondGuide==='function') toggleDiamondGuide(); break;
    case "upgradeCrown":       upgradeCrown(); break;
    case "toggleBonusPanel":   toggleBonusPanel(); break;
    case "buyEmblem":          buyEmblem(args[0]); break;
    case "toggleEmblem":       toggleEmblem(args[0]); break;
    case "buyWeapon":          buyWeapon(args[0]); break;
    case "equipWeapon":        equipWeapon(args[0]); break;
    case "unequipWeapon":      unequipWeapon(); break;
    case "openWpnFxPopup":     openWpnFxPopup(); break;
    case "openWpnDetail":      if(typeof openWpnDetailPopup==='function') openWpnDetailPopup(args[0]); break;
    case "upgradeWeaponLevel": upgradeWeaponLevel(args[0]); break;
    case "evolveWeaponNow":    evolveWeaponNow(args[0]); break;
    case "setCrystalSlot":     setCrystalSlot(parseInt(args[0]),args[1]||null); break;
    case "toggleWpnTier":      if(typeof toggleWpnTier==='function') toggleWpnTier(args[0]); break;
    case "jumpWpnTier":        if(typeof jumpWpnTier==='function') jumpWpnTier(args[0]); break;
    case "toggleCrystalSlotPicker": toggleCrystalSlotPicker(parseInt(args[0])); break;
    case "setGachaTab":          if(typeof setGachaTab==='function') setGachaTab(args[0]||'summon'); break;
    case "shiftGachaPack":       if(typeof shiftGachaPack==='function') shiftGachaPack(parseInt(args[0],10)||1); break;
    case "setGachaPackIdx":      if(typeof setGachaPackIdx==='function') setGachaPackIdx(parseInt(args[0],10)||0); break;
    case "setGachaFilter":       if(typeof setGachaFilter==='function') setGachaFilter(args[0]||'all'); break;
    case "openGachaPackInfo":    if(typeof openGachaPackInfo==='function') openGachaPackInfo(args[0]); break;
    case "openGachaItemModal":   if(typeof openGachaItemModal==='function') openGachaItemModal(args[0]); break;
    case "openGachaPull":        if(typeof openGachaPull==='function') openGachaPull(args[0],parseInt(args[1],10)||1); break;
    case "unlockGachaPassiveSlot": if(typeof unlockGachaPassiveSlot==='function') unlockGachaPassiveSlot(parseInt(args[0],10)); break;
    case "openGachaPassivePicker": if(typeof openGachaPassivePicker==='function') openGachaPassivePicker(parseInt(args[0],10)); break;
    case "gachaPrevPack":      if(typeof shiftGachaPack==='function') shiftGachaPack(-1); break;
    case "gachaNextPack":      if(typeof shiftGachaPack==='function') shiftGachaPack(1); break;
    case "gachaSelectPack":    if(typeof setGachaPackIdx==='function') setGachaPackIdx(parseInt(args[0],10)||0); break;
    case "gachaPull":          if(typeof openGachaPull==='function') openGachaPull((GACHA_PACKS[parseInt(args[0],10)||0]||GACHA_PACKS[0]).id,parseInt(args[1],10)||1); break;
    case "gachaView":          if(typeof setGachaTab==='function') setGachaTab(args[0]||'summon'); break;
    case "gachaFilter":        if(typeof setGachaFilter==='function') setGachaFilter(args[0]||'all'); break;
    case "gachaPackInfo":      if(typeof openGachaPackInfo==='function') openGachaPackInfo((GACHA_PACKS[parseInt(args[0],10)||0]||GACHA_PACKS[0]).id); break;
    case "gachaInspect":       if(typeof openGachaItemModal==='function') openGachaItemModal(args[0]); break;
    case "renderMenu":           renderMenu(); break;
    case "renderGlobalProfile":  renderGlobalProfile(); break;
    case "renderProfile":        renderProfile(); break;
    case "renderStats":          renderStats(); break;
    case "renderTodayProgress":  renderTodayProgress(); break;
    case "renderAchievements":   renderAchievements(); break;
    case "renderDailyMissions":  renderDailyMissions(); break;
    case "renderProgressHub":    renderProgressHub(); break;
    case "renderDailyReviewSelect": renderDailyReviewSelect(); break;
    case "startDailyReviewMission": startDailyReviewMission(); break;
    case "renderKotoba":         renderKotoba(); break;
    case "renderHistory":        renderHistory(); break;
    case "renderShare":          renderShare(); break;
    case "renderGroup":          renderGroup(); break;
    case "renderManageGrub":     (currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode)?renderManageGrubFree():renderManageGrub(); break;
    case "renderManageKotoba":   (currentProfile&&profiles[currentProfile]&&profiles[currentProfile].freeMode)?renderManageKotobaFree(parseInt(args[0]||0)):renderManageKotoba(parseInt(args[0]||0)); break;
    case "renderMode":           renderMode(); break;
    case "renderCustomAmount":   renderCustomAmount(); break;
    case "renderCustomGroupPick": renderCustomGroupPick(); break;
    case "renderCustomBlock":    renderCustomBlock(); break;
    case "renderCurrentStepKotoba": renderCurrentStepKotoba(); break;
    case "startAll":             startAll(); break;
    case "playReviewPriority":   playReviewPriority(); break;
    case "startCustomAmount":    startCustomAmount(); break;
    case "startCustomBlock":     startCustomBlock(); break;
    case "exitGame":             exitGame(); break;
    case "deleteProfileMenu":    deleteProfileMenu(); break;
    case "revealFurigana":       {let fg=document.getElementById("furigana");if(fg)fg.style.display="block";} break;
    case "chooseStep":           chooseStep(parseInt(args[0])); break;
    case "chooseStepBack":       chooseStep(stepSize); break;
    case "selectMode":           selectMode(args[0]); break;
    case "startGame":            startGame(args[0]); break;
    case "stepAmt":              stepAmt(parseInt(args[0])); break;
    case "selectBlock":          selectBlock(parseInt(args[0]),parseInt(args[1])); break;
    case "selectPoolBlock":      selectPoolBlock(parseInt(args[0])); break;
    case "startPoolAll":         startPoolAll(); break;
    case "clearHistory":
      if(confirm(t('confirmClearHist'))){sessionHistory=[];saveAll();renderHistory();}
      break;
    case "resetAllProgress": resetAllProgress(); break;
    case "renderFinalTestHub": renderFinalTestHub(parseInt(args[0]),parseInt(args[1])); break;
    case "startFinalTest":     startFinalTest(parseInt(args[0]),parseInt(args[1]),args[2]); break;
    case "ftExitTest":         ftExitTest(); break;
    case "ftViewHistory":      ftViewHistory(args[0]); break;
  }
});

/* ── SKIP ANSWER DELAY ON ANY KEY / TAP ── */
function _isSkipBlockedTarget(target){
  if(window._kotobaModalOpen) return true;
  if(document.querySelector(".kl-ov, .kt-modal-overlay, #exit-warning-overlay, .levelup-overlay")) return true;
  if(Date.now()-(window._gmLockedAt||0)<280) return true;
  if(!target||!target.closest) return false;
  return !!target.closest("button[data-action], .choiceBtn, .gm-skip, #btn-dont-know, #btn-dont-know-typ, #btnTyping, #ans, #sort-submit-btn, #sort-clear-btn, #sort-dk-btn, .gm-tile, .gm-split, .gm-meta-panel, .gm-note-box, .gm-tbar, #wi-bar, .gm-mk-wrap, .gm-mk-pop, [data-copy-q], .gm-sm, #ascend-activate-btn, .kl-ov, .kt-modal-overlay, #exit-warning-overlay, .levelup-overlay");
}
document.addEventListener("keydown", function(e){
  // Skip on any key except Tab/Shift/Ctrl/Alt/Meta (modifiers), and never while a modal/input is active
  if(isLocked && _delayTimer !== null && !_skipCooldown){
    if(window._kotobaModalOpen || document.querySelector(".kl-ov, .kt-modal-overlay, #exit-warning-overlay, .levelup-overlay")) return;
    if(Date.now()-(window._gmLockedAt||0)<280) return;
    let tgt=e.target;
    if(tgt&&(tgt.tagName==="INPUT"||tgt.tagName==="TEXTAREA"||tgt.isContentEditable)) return;
    const skip=["Tab","Shift","Control","Alt","Meta","CapsLock","Escape"].indexOf(e.key)===-1;
    if(skip){ e.preventDefault(); skipDelay(); }
  }
});
/* ── Pointer tracking: always follow mouse/touch for weapon FX origin ── */
document.addEventListener("mousemove",function(e){
  _lastPX=e.clientX; _lastPY=e.clientY;
},{passive:true});

document.addEventListener("touchstart",function(e){
  if(e.touches&&e.touches.length>0){
    _lastPX=e.touches[0].clientX;
    _lastPY=e.touches[0].clientY;
  }
  let willSkip=isLocked&&_delayTimer!==null&&!_skipCooldown&&!_isSkipBlockedTarget(e.target);
  // Fire weapon FX only when NOT skipping and NOT in skip cooldown
  if(!willSkip&&!_skipCooldown&&getActiveWeaponIds().length&&uiMode!=="simple"){
    showWeaponTouchAnim(_lastPX,_lastPY);
  }
  if(willSkip){skipDelay();}
},{passive:true});

document.addEventListener("click",function(e){
  _lastPX=e.clientX; _lastPY=e.clientY;
  let willSkip=isLocked&&_delayTimer!==null&&!_skipCooldown&&!_isSkipBlockedTarget(e.target);
  // Fire weapon FX — but NOT during skip cooldown, not on answer buttons, not on skip-advance
  if(!willSkip&&!_skipCooldown&&getActiveWeaponIds().length&&uiMode!=="simple"){
    let isAnswerBtn=e.target.closest(".choiceBtn")||e.target.closest("#btnTyping")||e.target.closest("#sort-submit-btn")||e.target.closest(".gm-skip");
    if(!isAnswerBtn){
      showWeaponTouchAnim(e.clientX,e.clientY);
    }
  }
  if(willSkip){ skipDelay(); }
},{passive:true});

/* ── SAFETY WATCHDOG: recover from frozen game state ── */
(function(){
  let _watchdogTimer=null;
  setInterval(function(){
    if(!window._gameActive||window._gameAbandoned) return;
    if(isLocked&&_delayTimer===null&&!document.querySelector(".levelup-overlay")&&!document.getElementById("exit-warning-overlay")){
      if(!_watchdogTimer){
        _watchdogTimer=setTimeout(function(){
          _watchdogTimer=null;
          if(!isLocked||!window._gameActive||window._gameAbandoned)return;
          if(_delayTimer!==null||document.querySelector(".levelup-overlay")||document.getElementById("exit-warning-overlay"))return;
          console.warn("[Kotoba] Watchdog: frozen game detected, forcing nextWord()");
          isLocked=false;_skipCooldown=false;
          // Sweep all stale FX
          document.querySelectorAll("div[style*='position:fixed']").forEach(el=>{
            if(el.style.pointerEvents==="none"&&!el.className&&!el.id&&Object.keys(el.dataset).length===0){
              try{el.remove();}catch(e){}
            }
          });
          if(sessionWords&&sessionWords.length>0){nextWord();}
          else if(typeof renderSummary==="function"){renderSummary();}
        },8000);
      }
    }else{
      if(_watchdogTimer){clearTimeout(_watchdogTimer);_watchdogTimer=null;}
    }
  },2000);
})();
