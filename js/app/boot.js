async function _kotobaBoot(){
  const B=window.AkBoot||{set(){},frame:()=>Promise.resolve(),done:()=>Promise.resolve()};
  await B.frame(60);
  B.set(24,'READING SAVE DATA');
  if(HAS_CAPACITOR){
    try{
      let decoded=await readNativeSave();
      if(decoded) _applyFullBackupPayload(decoded, appLang==='jp');
    }catch(e){ console.warn("[Kotoba] native save restore failed:",e); }
  }
  try{ localStorage.removeItem('kotobaRollbackSlots'); }catch(e){}
  B.set(40,'OPTIMIZING DATA','SAVE DATA READ'); await B.frame(90);
  migrateWordModel(); // data lama: note → penjelasan, rapikan format meta
  B.set(58,'BUILDING WORD INDEX','DATA STRUCTURE OPTIMIZED'); await B.frame(90);
  buildBuiltinProfiles(); // kosakata bawaan N5–N1 (isi dari bundel, progres dari save)
  if(typeof rebuildGlobalKotobaMaps==='function') rebuildGlobalKotobaMaps(); // bersihkan seenKotoba/masteredKotoba lama yang bengkak
  if(typeof initDriveSync==='function') initDriveSync();
  if(typeof initSaveSlots==='function') await initSaveSlots();
  B.set(72,'LOADING IMAGES','VOCABULARY INDEXED'); if(typeof spPreloadArt==='function') await spPreloadArt();
  B.set(86,'PREPARING INTERFACE','SHOP IMAGES CACHED'); await B.frame(80);
  renderMenu();
  applyAppSettings();
  B.set(96,'ALMOST READY','INTERFACE READY'); await B.frame(60);
  await B.done();
  if(typeof ipEnter==='function'){ window._ipEnterNext=true; try{ ipEnter(); }catch(e){} }   // sapuan masuk menu setelah loading selesai
  // Save lama (profil hasil impor) → tawarkan migrasi sekali; instalasi baru langsung ditandai selesai
  if(needsVocabMigration()) showVocabMigrationPrompt(()=>renderMenu());
  else if(!localStorage.getItem('vocabV3')) localStorage.setItem('vocabV3','1');
  if('serviceWorker' in navigator){
    navigator.serviceWorker.getRegistrations().then(regs=>{
      regs.forEach(r=>r.unregister());
    }).catch(()=>{});
  }
  if(HAS_CAPACITOR) queueNativeSaveSync(true); // make sure a save file exists right away (e.g. very first run)
  if(HAS_CAPACITOR && typeof consumeAndroidWidgetRewards==='function'){
    consumeAndroidWidgetRewards().then(function(){ if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool(); });
  }

  /* ── Hardware / gesture back button (Android) ──
     Registering a JS listener via @capacitor/app makes Capacitor hand back-button
     presses to us instead of its own default (which otherwise just closes the app
     the moment WebView history runs out — exactly the "back exits instead of going
     to the previous screen" behavior). We reuse the same logic as the on-screen
     back buttons: if a game session is active, show the same abandon-mission
     confirmation as the EXIT button; if we're at the root main menu, exit the app;
     otherwise, go back one screen. No-op in a plain browser (App plugin absent). */
  if(HAS_CAPACITOR && window.Capacitor.Plugins.App){
    window.Capacitor.Plugins.App.addListener('backButton', ()=>{
      if(window._gameActive && typeof window.exitGame==="function"){
        window.exitGame();
        return;
      }
      if(typeof window._kotobaIsAtRoot==="function" && window._kotobaIsAtRoot()){
        window.Capacitor.Plugins.App.exitApp();
        return;
      }
      if(typeof window._kotobaGoBack==="function") window._kotobaGoBack();
    });
  }
}
_kotobaBoot();
