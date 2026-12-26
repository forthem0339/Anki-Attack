/* ══════════════════════════════════════════════════════════════
   NATIVE (Android / Capacitor) — penyesuaian khusus APK. Dimuat sebelum boot.js.
   Di browser biasa semuanya diam (tidak ada yang berubah).
   - Simpan data otomatis saat aplikasi masuk latar belakang / ditutup (Android bisa mematikan app tanpa 'pagehide')
   - Jeda animasi CSS saat di latar belakang (hemat baterai)
   - Matikan menu long-press bawaan WebView di luar kolom input
   ══════════════════════════════════════════════════════════════ */
(function(){
  var cap=window.Capacitor, native=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());
  var root=document.documentElement;
  if(native){ root.classList.add('ak-native'); root.classList.add('ak-tablet'); }

  function flush(){
    try{ if(typeof saveAllNow==='function') saveAllNow(); }catch(e){}
    try{ if(typeof queueNativeSaveSync==='function') queueNativeSaveSync(true); }catch(e){}
  }
  function setBg(bg){ root.classList.toggle('ak-bg',!!bg); if(bg) flush(); }

  document.addEventListener('visibilitychange',function(){ setBg(document.hidden); });

  if(native && cap.Plugins && cap.Plugins.App && cap.Plugins.App.addListener){
    cap.Plugins.App.addListener('appStateChange',function(s){
      setBg(!s.isActive);
      if(s.isActive && typeof consumeAndroidWidgetRewards==='function'){
        consumeAndroidWidgetRewards().then(function(){ if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool(); });
      }
    });
    cap.Plugins.App.addListener('pause',function(){ setBg(true); });
    cap.Plugins.App.addListener('resume',function(){
      setBg(false);
      if(typeof consumeAndroidWidgetRewards==='function'){
        consumeAndroidWidgetRewards().then(function(){ if(typeof syncAndroidWidgetPool==='function') syncAndroidWidgetPool(); });
      }
    });
  }

  if(native){
    document.addEventListener('contextmenu',function(e){
      var t=e.target; if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable)) return;
      e.preventDefault();
    });
  }
})();

/* ══════════════════════════════════════════════════════════════
   ANDROID 2×2 DAILY KOTOBA WIDGET BRIDGE
   - syncAndroidWidgetPool(): pushes Mastered Kanji->Hiragana words + daily target
   - consumeAndroidWidgetRewards(): silently applies widget answers -> XP/Coins/coreScore
   ══════════════════════════════════════════════════════════════ */
function collectWidgetMasteredPool(){
  if(typeof profiles==='undefined'||!profiles) return [];
  var seen=new Set(), mastered=[], fallback=[];
  Object.keys(profiles).forEach(function(pn){
    var p=profiles[pn];
    if(!p||!Array.isArray(p.words)) return;
    p.words.forEach(function(w){
      if(!w||!w.kanji||!w.hira) return;
      var k=String(w.kanji).trim(), h=String(w.hira).trim();
      if(!k||!h||k===h||seen.has(k)) return;
      seen.add(k);
      if(typeof isMasteredKotoba==='function'&&isMasteredKotoba(w)) mastered.push({k:k,h:h});
      else if(fallback.length<60 && (w.correct||0)+(w.wrong||0)>0) fallback.push({k:k,h:h});
    });
  });
  var out=mastered;
  if(out.length<8){
    out=mastered.concat(fallback);
    if(out.length<8){
      Object.keys(profiles).some(function(pn){
        var p=profiles[pn]; if(!p||!Array.isArray(p.words)) return false;
        p.words.forEach(function(w){
          if(out.length>=40||!w||!w.kanji||!w.hira) return;
          var k=String(w.kanji).trim(), h=String(w.hira).trim();
          if(!k||!h||k===h||seen.has(k)) return;
          seen.add(k); out.push({k:k,h:h});
        });
        return out.length>=40;
      });
    }
  }
  if(out.length>400){
    var cp=out.slice();
    for(var i=cp.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var tmp=cp[i]; cp[i]=cp[j]; cp[j]=tmp; }
    out=cp.slice(0,400);
  }
  return out;
}

function syncAndroidWidgetPool(){
  try{
    var cap=window.Capacitor;
    if(!cap||!cap.Plugins||!cap.Plugins.WidgetBridge) return Promise.resolve(false);
    var pool=collectWidgetMasteredPool();
    var target=(typeof widgetDailyCount==='number')?Math.max(5,Math.min(50,widgetDailyCount)):20;
    return cap.Plugins.WidgetBridge.syncData({
      pool: JSON.stringify(pool),
      dailyTarget: target
    }).catch(function(){ return false; });
  }catch(e){ return Promise.resolve(false); }
}

var _widgetConsumeBusy=false;
async function consumeAndroidWidgetRewards(){
  if(_widgetConsumeBusy) return false;
  var cap=window.Capacitor;
  if(!cap||!cap.Plugins||!cap.Plugins.WidgetBridge) return false;
  _widgetConsumeBusy=true;
  try{
    var res=await cap.Plugins.WidgetBridge.consumePending();
    var raw=(res&&res.results)?res.results:'';
    if(!raw) return false;
    var items=JSON.parse(raw);
    if(!Array.isArray(items)||!items.length) return false;

    var okCount=0, wrongCount=0;
    var byKanji={};
    Object.keys(profiles||{}).forEach(function(pn){
      var p=profiles[pn]; if(!p||!Array.isArray(p.words)) return;
      p.words.forEach(function(w){
        if(!w||!w.kanji) return;
        if(!byKanji[w.kanji]) byKanji[w.kanji]=[];
        byKanji[w.kanji].push(w);
      });
    });

    items.forEach(function(ev){
      if(!ev||!ev.k) return;
      var isOk=!!ev.ok;
      if(isOk) okCount++; else wrongCount++;
      var matches=byKanji[ev.k]||[];
      matches.forEach(function(w){
        if(typeof w.coreScore!=='number') w.coreScore=20;
        if(isOk){
          w.correct=(w.correct||0)+1;
          w.coreScore=Math.min(50,w.coreScore+1);
          if(typeof trackWordSeenToday==='function') trackWordSeenToday(w.kanji);
          if(typeof isMasteredKotoba==='function'&&isMasteredKotoba(w)&&typeof trackWordMasteredToday==='function') trackWordMasteredToday(w.kanji);
        } else {
          w.wrong=(w.wrong||0)+1;
          w.coreScore=Math.max(0,w.coreScore-2);
          if(typeof trackWordSeenToday==='function') trackWordSeenToday(w.kanji);
        }
      });
      if(globalProfile){
        if(!globalProfile.seenKotoba) globalProfile.seenKotoba={};
        globalProfile.seenKotoba[ev.k]=true;
        if(!globalProfile.masteredKotoba) globalProfile.masteredKotoba={};
        if(matches.some(function(w){ return typeof isMasteredKotoba==='function'&&isMasteredKotoba(w); })) globalProfile.masteredKotoba[ev.k]=true;
      }
    });

    var xpGain=okCount*8+wrongCount*2;
    var coinGain=okCount*3;
    if(xpGain>0&&globalStats){
      globalStats.xp=(globalStats.xp||0)+xpGain;
      if(typeof calcLevel==='function') globalStats.level=calcLevel(globalStats.xp);
      globalStats.totalCorrect=(globalStats.totalCorrect||0)+okCount;
      if(typeof localDateKey==='function'){
        var dk=localDateKey(new Date());
        if(!Array.isArray(globalStats.studyLog)) globalStats.studyLog=[];
        var le=globalStats.studyLog.find(function(x){ return x.d===dk; });
        if(le) le.x=(le.x||0)+xpGain; else globalStats.studyLog.push({d:dk,x:xpGain,s:0});
      }
    }
    if(typeof getDailyEntry==='function'&&typeof todayKey==='function'){
      var de=getDailyEntry(todayKey());
      de.xp=(de.xp||0)+xpGain;
      de.coins=(de.coins||0)+coinGain;
    }
    if(shopData){
      shopData.coins=(shopData.coins||0)+coinGain;
      shopData.crownKotobaBank=(shopData.crownKotobaBank||0)+okCount;
    }
    if(typeof saveAllNow==='function') saveAllNow();
    if(typeof _bkToast==='function'){
      _bkToast('WIDGET · +'+xpGain+' XP · +'+coinGain+' 🪙 ('+okCount+'/'+items.length+')');
    }
    return true;
  }catch(e){
    return false;
  }finally{
    _widgetConsumeBusy=false;
  }
}
