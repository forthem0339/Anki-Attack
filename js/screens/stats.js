/* ══════════════════════════════════════════════════════════
   STATISTIC — "Game Records"
   Gaya "Industrial Instrument Panel" (.mm-root, ip-parts.js + css/theme-stats.css).
   Satu halaman, tiga tab (state di variabel, render ulang internal tidak menambah back-stack):
     window._stTab   'overview' | 'charts' | 'buffs'
     window._stOpen  { xp:true, coin:false, crit:false, cdmg:false }   (bagian buff yang terbuka)
   Ketuk batang grafik / sel heatmap → detail tampil di baris readout (berguna di layar sentuh).
   ══════════════════════════════════════════════════════════ */

/* Hitung semua buff aktif (logika asli, tanpa HTML). */
function _stBuffData(){
  // ── COMPUTE ALL ACTIVE BUFFS ──
  // XP multiplier total
  let xpSources=[];
  let xpMult=1.0;
  let upgXpLv=getUpgradeLevel('xp');
  if(upgXpLv>0){let m=getXpUpgradeMult();xpMult*=m;xpSources.push({label:'⬆ XP Upgrade LV.'+upgXpLv,val:'×'+m,color:'#60c0ff'});}
  if(hasEmblem('veteran')){xpMult*=1.3;xpSources.push({label:'⚜️ Veteran Emblem',val:'+30%',color:'#e8c060'});}
  if(shopData.crownLevel>0){let cb=1+shopData.crownLevel*0.02;xpMult*=cb;xpSources.push({label:'👑 Crown Title LV.'+shopData.crownLevel,val:'+'+(shopData.crownLevel*2)+'%',color:'#ffd700'});}
  if(hasWeapon('keyboard')){xpMult*=1.02;xpSources.push({label:'⌨️ Keyboard',val:'+2%',color:'#7ac8e0'});}
  if(hasWeapon('cutter')){xpMult*=1.01;xpSources.push({label:'✂️ Cutter',val:'+1%',color:'#7ac8e0'});}
  if(hardcoreMode){xpMult*=1.5;xpSources.push({label:'💀 Hardcore',val:'+50%',color:'#c94040'});}
  if(hardcoreMode&&hasWeapon('heart')){xpMult*=2.2;xpSources.push({label:'❤️ Heart (HC)',val:'×2.2',color:'#ff4488'});}
  if(bamboozleMode){xpMult*=1.2;xpSources.push({label:'🎭 Bamboozle',val:'+20%',color:'#c060ff'});}
  else if(randomOptions){xpMult*=1.3;xpSources.push({label:'🎲 Random Distractors',val:'+30%',color:'#9060e0'});}
  // Saber is session-only, note it
  if(hasWeapon('lightsaber'))xpSources.push({label:'⚡ Light Saber (full)',val:'×2 (session)',color:'#c060ff'});
  if(hasWeapon('hammer'))xpSources.push({label:'🪓 Hammer (proc)',val:'20% → +30%',color:'#7ac8e0'});
  if(hasWeapon('shotgun'))xpSources.push({label:'🎯 Shotgun (end)',val:'30% → +30% end',color:'#e0b040'});
  if(hasWeapon('sword'))xpSources.push({label:'🗡️ Sword (end)',val:'25% → +65% end',color:'#e0b040'});
  if(hasWeapon('dualsword'))xpSources.push({label:'⚔️ Dual Sword (end)',val:'30% → +150% end',color:'#e0b040'});
  if(hasWeapon('bomb'))xpSources.push({label:'💣 Bomb (3 bombs)',val:'end ×3 XP',color:'#c060ff'});
  if(typeof getGachaBadgeXpBonusPct==='function'){
    let gbPct=getGachaBadgeXpBonusPct();
    if(gbPct>0){ xpMult*=(1+gbPct/100); xpSources.push({label:`🎴 Gacha Badges (${getGachaUniqueBadgeCount()}/80)`,val:'+'+gbPct.toFixed(1)+'%',color:'#14a8d8'}); }
  }

  // Coin multiplier total
  let coinSources=[];
  let coinMult=1.0;
  let upgCoinLv=getUpgradeLevel('coin');
  if(upgCoinLv>0){let m=getCoinUpgradeMult();coinMult*=m;coinSources.push({label:'⬆ Coin Upgrade LV.'+upgCoinLv,val:'×'+m,color:'#f0c060'});}
  if(hasEmblem('workaholic')){coinMult*=1.5;coinSources.push({label:'💼 Workaholic Emblem',val:'+50%',color:'#60c8e8'});}
  if(shopData.crownLevel>0){coinMult*=1+shopData.crownLevel*0.02;coinSources.push({label:'👑 Crown Title LV.'+shopData.crownLevel,val:'+'+(shopData.crownLevel*2)+'%',color:'#ffd700'});}
  if(hasWeapon('punch')){coinMult*=1.4;coinSources.push({label:'👊 Punch',val:'+40% +2🪙',color:'#e0b040'});}
  if(hardcoreMode&&hasWeapon('heart')){coinMult*=2.2;coinSources.push({label:'❤️ Heart (HC)',val:'×2.2',color:'#ff4488'});}
  // point E — mirror the in-game soft cap so this breakdown panel doesn't overstate the real total
  let coinMultRaw=coinMult;
  coinMult=softCapCoinMultTotal(coinMult);
  if(coinMult<coinMultRaw-0.001){coinSources.push({label:'⬇ Soft Cap',val:'×'+coinMultRaw.toFixed(2)+'→×'+coinMult.toFixed(2),color:'#888'});}
  if(hasWeapon('bonk'))coinSources.push({label:'🔨 Bonk',val:'+1🪙 flat/answer',color:'#7ac8e0'});
  if(hasWeapon('pistol'))coinSources.push({label:'🔫 Pistol',val:'+5🪙 per 3 combo',color:'#7ac8e0'});
  if(hasWeapon('katana'))coinSources.push({label:'⚔️ Katana',val:'30% → +15🪙',color:'#e0b040'});
  if(hasWeapon('ak47'))coinSources.push({label:'💥 AK-47',val:'+25🪙 per 5 combo',color:'#e0b040'});
  // Rebellion flat coin removed
  if(hasWeapon('lightsaber'))coinSources.push({label:'⚡ Light Saber (full)',val:'×2 XP +60%🪙 (session)',color:'#c060ff'});
  if(hasWeapon('bomb'))coinSources.push({label:'💣 Bomb (3–4 bombs)',val:'end ×1.8+ XP & ×2+ coins',color:'#c060ff'});
  if(hasWeapon('laser'))coinSources.push({label:'🔆 Laser',val:'15% → +45🪙 super Q',color:'#c060ff'});
  if(hasEmblem('combomaster'))coinSources.push({label:'🔥 Combo Master',val:'+25🪙 per 10 combo',color:'#ff8c30'});

  // CRIT chance total
  let critSources=[];
  let lv=globalStats.level||0;
  let critBase=Math.min(0.31, 0.01+lv*0.001);
  let critTotal=critBase;
  if(hasCritEffect())critSources.push({label:'💥 CRIT Effect (LV.'+lv+')',val:(critBase*100).toFixed(1)+'% (cap 31%)',color:'#ffcc00'});
  let upgCritLv=getUpgradeLevel('crit');
  if(upgCritLv>0){let b=getCritUpgradeBonus();critTotal+=b;critSources.push({label:'⬆ Crit Upgrade LV.'+upgCritLv,val:'+'+(b*100).toFixed(0)+'%',color:'#ff4060'});}
  if(hasEmblem('devilhunter')){critTotal+=0.10;critSources.push({label:'🔱 Devil Hunter',val:'+10%',color:'#ff4060'});}
  if(hasWeapon('rebellion')){critTotal+=0.05;critSources.push({label:'🗡️ Rebellion',val:'+5%',color:'#e30018'});}
  if(hasWeapon('chainsaw'))critSources.push({label:'⛓️ Chainsaw (build)',val:'+6% per CRIT (stackable)',color:'#c060ff'});
  critSources.push({label:'⚡ Ascend bonus (active)',val:'+8% (while active)',color:'#c060ff'});
  critSources.push({label:'🍀 Lucky Session (active)',val:'+5% (while on)',color:'#3ac864'});
  critSources.push({label:'⚠ Glitch question',val:'+5% (per glitch word)',color:'#ff2060'});

  // CRIT damage multiplier
  let critDmgSources=[];
  let critDmgLv=getUpgradeLevel('critDmg');
  let critDmgMult=getCritDmgMult();
  let critCoinMult=getCritCoinMult();
  if(critDmgLv>0){
    critDmgSources.push({label:'⬆ Crit DMG Upgrade LV.'+critDmgLv,val:'CRIT XP ×'+critDmgMult+' · Coins +'+Math.round(critCoinMult*100)+'%',color:'#ff6060'});
    if(hasWeapon('chainsaw'))critDmgSources.push({label:'⛓️ Super CRIT (50% after CRIT)',val:'Doubles CRIT DMG + Chainsaw bonus',color:'#c060ff'});
  } else {
    critDmgSources.push({label:'⬆ Crit DMG Upgrade',val:'Not purchased (LV.0)',color:'#444'});
  }

  // Active weapons list
  let activeWpns=getActiveWeaponIds();
  return {xpSources,xpMult,coinSources,coinMult,critSources,critTotal,critDmgSources,critDmgLv,critDmgMult,activeWpns};
}

/* Label buff lama berisi emoji + warna di luar token → bersihkan; status dibedakan lewat redup/terang. */
function _stClean(s){ return String(s==null?'':s).replace(/^[\p{Extended_Pictographic}️‍\s]+/u,'').replace(/🪙/g,' coin').replace(/[\p{Extended_Pictographic}️]/gu,'').trim(); }

function renderStats(){
  window._stTab='overview';
  window._stOpen={xp:true,coin:false,crit:false,cdmg:false};
  window._stSel=null;
  _stRender();
}


function _stRender(swap){
  const isJP=appLang==='jp';
  const L=(en,jp)=>isJP?jp:en;
  const tab=['overview','charts','buffs'].includes(window._stTab)?window._stTab:'overview';
  const open=window._stOpen||(window._stOpen={});

  /* ── data dasar ── */
  const cp=currentProfile&&profiles[currentProfile]?profiles[currentProfile]:null;
  const ws=cp?(cp.words||[]):[];
  const pXP=cp?(cp.xp||0):0, pLv=calcLevel(pXP), pRank=getRankTitle(pLv);
  const totalWords=ws.length;
  let mastered=0,correct=0,wrong=0;
  ws.forEach(w=>{correct+=(w.correct||0);wrong+=(w.wrong||0);if(isMasteredKotoba(w))mastered++;});
  const learning=ws.filter(w=>!isMasteredKotoba(w)&&(w.correct||0)>0).length;
  const fresh=Math.max(0,totalWords-mastered-learning);
  const sp=n=>totalWords>0?(n/totalWords*100):0;
  const overallAcc=(correct+wrong)>0?Math.round(correct/(correct+wrong)*100):0;
  const pXpCur=xpInCurrentLevel(pXP), pXpNeed=xpForLevel(pLv+1);
  const pXpPct=pXpNeed>0?Math.min(100,Math.floor((pXpCur/pXpNeed)*100)):100;
  const unlocked=getAchievements().filter(a=>achievements[a.id]).length+FIXED_ACHIEVEMENTS.filter(a=>achievements[a.id]).length;
  const totalAchs=getAchievements().length+FIXED_ACHIEVEMENTS.length;
  const recent=(sessionHistory||[]).slice(0,10);
  const avgAcc=recent.length?Math.round(recent.reduce((s,h)=>s+(h.accuracy||0),0)/recent.length):0;
  const bestCombo=recent.length?Math.max(...recent.map(h=>h.combo||0)):0;
  const totalPlayMs=globalStats.totalPlayMs||0;
  const tpH=Math.floor(totalPlayMs/3600000), tpM=Math.floor((totalPlayMs%3600000)/60000);
  const playStr=tpH>0?`${tpH}h ${tpM}m`:(totalPlayMs>0?`${tpM}m`:'—');
  let activeDays=1;
  if(globalStats.firstPlayDate){
    const fp=new Date(globalStats.firstPlayDate+'T00:00:00'), nl=new Date(); nl.setHours(0,0,0,0);
    activeDays=Math.max(1,Math.round((nl-fp)/86400000)+1);
  }

  /* ── komponen kecil ── */
  const accTone=a=>a>=80?'#1f7a45':a>=55?'#0f86ad':'#d42b2b';
  /* sel angka: n = angka yang dihitung naik saat muncul */
  const cell=(l,v,o)=>{o=o||{};return `<div class="mm-stat st-c"><span>${l}</span><b${o.color?` style="color:${o.color}"`:''}${o.n!=null?` data-n="${o.n}" data-suf="${o.suf||''}"`:''}>${v}</b></div>`;};
  const ins=h=>`<div class="st-ins">${h}</div>`;
  const hl=s=>`<b>${s}</b>`;

  let body='';

  /* ══════════ OVERVIEW ══════════ */
  if(tab==='overview'){
    const names=Object.keys(profiles);
    const sw=names.length>1?`<div class="mm-pills">${names.map(n=>`<button class="mm-pill${currentProfile===n?' on':''}" data-st-prof="${ipEsc(n)}">${ipEsc(n)}</button>`).join('')}</div>`:'';

    /* operator + penguasaan kosakata = SATU kartu */
    let opHtml;
    if(cp){
      opHtml=`<div class="mm-cell"><div class="st-op">
          <div class="st-op-top"><span class="st-name">${ipEsc(currentProfile)}</span><span class="st-lv">LV.${pLv}</span></div>
          <div class="st-op-sub"><span class="st-rk" style="--rk:${pRank.color};">${ipEsc(pRank.title)}</span><span>XP ${fmtNum(pXP)} · ${pXpPct}%</span></div>
          <span class="mm-mini"><i class="st-gx" style="width:${pXpPct}%"></i><b></b></span>
          <div class="st-vh"><span>${L('VOCABULARY','語彙')}</span><span><b data-n="${mastered}">${fmtNum(mastered)}</b> / ${fmtNum(totalWords)} ${L('MASTERED','習得')}</span></div>
          <div class="st-stack" role="img" aria-label="${mastered} ${L('mastered','習得')}, ${learning} ${L('learning','学習中')}, ${fresh} ${L('new','未着手')}">
            <i class="s1" style="width:${sp(mastered)}%"></i><i class="s2" style="width:${sp(learning)}%"></i><i class="s3" style="width:${sp(fresh)}%"></i><b></b></div>
          <div class="st-leg"><span class="l1">${L('MASTERED','習得')} <b>${fmtNum(mastered)}</b></span><span class="l2">${L('LEARNING','学習中')} <b>${fmtNum(learning)}</b></span><span class="l3">${L('NEW','未着手')} <b>${fmtNum(fresh)}</b></span></div>
        </div></div>`;
    } else opHtml=`<div class="mm-empty" style="margin-bottom:8px;">${L('NO PROFILE SELECTED','プロフィールなし')}</div>`;

    /* rekor: satu grid padat, angka kecil */
    const rec=`<div class="mm-stats st-g">
        ${cell(L('SESSIONS','セッション'),fmtNum(globalStats.totalSessions||0),{n:globalStats.totalSessions||0})}
        ${cell(L('PLAYTIME','プレイ時間'),playStr,{color:'#0f86ad'})}
        ${cell(L('ACTIVE','活動日数'),activeDays+(isJP?'日':'d'),{n:activeDays,suf:isJP?'日':'d'})}
        ${cell(L('ACHIEVED','実績'),`${unlocked}<span class="st-of">/${totalAchs}</span>`,{n:unlocked,suf:'/'+totalAchs})}
        ${cell(L('AVG ACC','平均正答率'),recent.length?avgAcc+'%':'—',{color:recent.length?accTone(avgAcc):'',n:recent.length?avgAcc:null,suf:'%'})}
        ${cell(L('BEST COMBO','最高コンボ'),recent.length?'×'+bestCombo:'—',{color:'#0f86ad'})}
      </div>`;

    /* review priority: satu kartu, baris satu garis */
    let review='',nRev=0;
    if(cp){
      const used=ws.filter(w=>(w.correct||0)+(w.wrong||0)>0);
      if(used.length){
        ws.forEach(w=>updateLeechStatus(w));
        const scored=used.map(w=>{
          const diff=computeAdaptiveDifficulty(w), leech=!!w.isLeech, fp=computeForgetProbability(w)||0;
          const tot=(w.correct||0)+(w.wrong||0), acc=tot>0?Math.round((w.correct||0)/tot*100):0;
          const k=leech?'miss':fp>=55?'fgt':diff>=60?'weak':'prac';
          return {w,diff,leech,acc,k,priority:diff+(leech?30:0)};
        }).sort((a,b)=>b.priority-a.priority);
        const need=scored.filter(x=>x.diff>=45||x.leech); nRev=need.length;
        const RS={miss:[L('MISSED','連続ミス'),'red'],fgt:[L('FADING','忘却'),'amber'],weak:[L('WEAK','弱点'),'ink'],prac:[L('PRACTICE','要注意'),'dim']};
        const more=!!window._stRvMore, LIM=5;
        const shown=need.slice(0,more?12:LIM);
        const rows=shown.map(x=>`<div class="st-rv"><b class="st-k">${ipEsc(x.w.kanji||'')}</b><span class="st-m">${ipEsc((x.w.arti||'').slice(0,40))}</span><em class="st-tg ${RS[x.k][1]}">${RS[x.k][0]}</em><span class="st-a"><i>${x.acc}%</i><span class="mm-mini${x.acc<50?' lo':''}"><i class="st-gx" style="width:${x.acc}%"></i><b></b></span></span></div>`).join('');
        review=ipSec('03',L('REVIEW','復習'),nRev?`${nRev} ${L('TO FIX','要復習')}`:'')
          +(nRev?ins(L(`${hl(nRev)} words need review · worst: ${hl(ipEsc(need[0].w.kanji||''))} at ${hl(need[0].acc+'%')}`,`${hl(nRev)}語が要復習 · 最弱: ${hl(ipEsc(need[0].w.kanji||''))} ${hl(need[0].acc+'%')}`))
                  +`<div class="mm-cell"><div class="st-list">${rows}</div></div>`
                  +(nRev>LIM?`<button id="btn-rv-more" class="mm-btn ghost st-sm">${more?L('▲ SHOW LESS','▲ 閉じる'):L(`▼ SHOW MORE (+${Math.min(12,nRev)-LIM})`,`▼ もっと見る (+${Math.min(12,nRev)-LIM})`)}</button>`:'')
                  +`<button class="mm-btn dark st-sm" data-action="playReviewPriority">${ipIcon('play')}<span>${L('PLAY REVIEW',' 復習スタート')} · ${nRev}</span></button>`
                :ins(L(`${hl('✓')} nothing to review — accuracy ${hl(overallAcc+'%')}`,`${hl('✓')} 復習なし — 正答率 ${hl(overallAcc+'%')}`)));
      }
    }
    const next=review?'04':'03';
    body=ipSec('01',L('PROFILE','プロフィール'),cp?`${fmtNum(totalWords)} ${L('WORDS','語')}`:'')+sw+opHtml
      +ipSec('02',L('RECORDS','記録'),L('ALL TIME','通算'))+rec
      +review
      +ipSec(next,L('SHORTCUTS','ショートカット'))
      +`<div class="mm-tools">${mmToolTile({action:'renderTodayProgress',icon:'clock',label:L('TODAY','今日'),sub:L('PROGRESS','進捗')})}${mmToolTile({action:'renderAchievements',icon:'target',label:L('ACHIEVEMENT','実績'),sub:`${unlocked} / ${totalAchs}`})}</div>`
      +spWeakCardHtml(next==='04'?'05':'04');
  }

  /* ══════════ CHARTS ══════════ */
  if(tab==='charts'){
    const log=globalStats.studyLog||[];
    const today=new Date(), tKey=localDateKey(today);
    const sel=window._stSel;
    if(!log.length){
      body=ipSec('01',L('STUDY LOG','学習ログ'))+ins(L('No study data yet — play a session to fill the charts.','データなし — セッションをプレイするとグラフが表示されます。'));
    } else {
      const byDay={}; log.forEach(e=>{byDay[e.d]=e;});
      const di=k=>byDay[k]||{x:0,s:0};
      const days30=[]; for(let i=29;i>=0;i--){const d=new Date(today);d.setDate(today.getDate()-i);const k=localDateKey(d);days30.push({d:k,x:di(k).x||0,s:di(k).s||0});}
      const maxXp=Math.max(...days30.map(d=>d.x),1);
      const x30=days30.reduce((s,d)=>s+d.x,0), s30=days30.reduce((s,d)=>s+d.s,0), act=days30.filter(d=>d.x>0);
      const avgXp=act.length?Math.round(x30/act.length):0;
      const best=act.reduce((m,d)=>d.x>(m?m.x:-1)?d:m,null);
      const readOf=d=>`${d.d} · XP ${fmtNum(d.x)}${d.s?` · ${d.s} ${L('SESSIONS','セッション')}`:''}`;
      const defRead=L('TAP A BAR FOR DETAILS','バーをタップで詳細');
      const bars=days30.map((d,i)=>{
        const h=d.x>0?Math.max(4,Math.round(d.x/maxXp*100)):0, tx=readOf(d);
        return `<button class="st-b${d.d===tKey?' today':''}${d.x>0?'':' nil'}${sel==='x:'+d.d?' sel':''}" style="--i:${i}" data-st-tip="x:${d.d}" data-st-txt="${ipEsc(tx)}" aria-label="${ipEsc(tx)}"><i style="height:${h}%"></i></button>`;
      }).join('');

      const heat=[]; for(let i=83;i>=0;i--){const d=new Date(today);d.setDate(today.getDate()-i);const k=localDateKey(d);heat.push({d:k,x:di(k).x||0,s:di(k).s||0,dow:d.getDay()});}
      const maxH=Math.max(...heat.map(d=>d.x),1);
      const cells=[]; for(let p=0;p<heat[0].dow;p++) cells.push(null); heat.forEach(d=>cells.push(d)); while(cells.length%7!==0) cells.push(null);
      const lvl=x=>!x?0:(x/maxH>.75?3:x/maxH>.4?2:1);
      const DOW=isJP?['日','月','火','水','木','金','土']:['S','M','T','W','T','F','S'];
      const act84=heat.filter(d=>d.x>0).length;
      const heatHtml=`<div class="st-heat"><div class="st-dow">${DOW.map(l=>`<span>${l}</span>`).join('')}</div><div class="st-hg" style="--wk:${cells.length/7};">${cells.map((c,i)=>c?`<button class="st-h l${lvl(c.x)}${sel==='h:'+c.d?' sel':''}" style="--i:${i}" data-st-tip="h:${c.d}" data-st-txt="${ipEsc(readOf(c))}" aria-label="${ipEsc(readOf(c))}"></button>`:`<i class="st-h pad"></i>`).join('')}</div></div>`;
      const selH=sel&&sel.startsWith('h:')?heat.find(d=>'h:'+d.d===sel):null;

      const sess=(sessionHistory||[]).slice(0,20).reverse();
      const accHtml=sess.length>=2?sess.map((s,i)=>{
        const a=Math.max(0,Math.min(100,s.accuracy||0));
        const tx=`#${i+1}/${sess.length} · ${L('ACCURACY','正答率')} ${a}%${s.combo?` · ×${s.combo} ${L('COMBO','コンボ')}`:''}`;
        return `<button class="st-b ${a>=80?'g':a>=60?'':'r'}${i===sess.length-1?' today':''}${sel==='a:'+i?' sel':''}" style="--i:${i}" data-st-tip="a:${i}" data-st-txt="${ipEsc(tx)}" aria-label="${ipEsc(tx)}"><i style="height:${Math.max(a>0?4:0,a)}%"></i></button>`;
      }).join(''):'';

      body=ipSec('01',L('30-DAY XP','30日 XP'),`${fmtNum(x30)} XP`)
        +ins(L(`${hl(act.length)}/30 days active · avg ${hl(fmtNum(avgXp))} XP/day`+(best?` · best ${hl(fmtNum(best.x))} (${best.d.slice(5)})`:''),`${hl(act.length)}/30日 活動 · 平均 ${hl(fmtNum(avgXp))} XP/日`+(best?` · 最高 ${hl(fmtNum(best.x))} (${best.d.slice(5)})`:'')))
        +`<div class="mm-cell"><div class="st-card"><div class="st-chart">
            ${avgXp>0?`<span class="st-avg" style="bottom:${Math.min(100,avgXp/maxXp*100)}%"><em>AVG</em></span>`:''}
            <span class="st-max"><em>MAX ${fmtNum(maxXp)}</em></span>${bars}</div>
            <div class="st-axis"><span>30 ${L('D AGO','日前')}</span><span>${L('TODAY','今日')}</span></div>
            <div class="st-read" data-st-read>${(sel&&sel.startsWith('x:')&&days30.find(d=>'x:'+d.d===sel))?ipEsc(readOf(days30.find(d=>'x:'+d.d===sel))):defRead}</div></div></div>`
        +ipSec('02',L('HEATMAP','ヒートマップ'),`12 ${L('WK','週')} · ${act84} ${L('DAYS','日')}`)
        +`<div class="mm-cell"><div class="st-card">${heatHtml}
            <div class="st-legend"><span>${L('LESS','少')}</span><i class="st-h l0"></i><i class="st-h l1"></i><i class="st-h l2"></i><i class="st-h l3"></i><span>${L('MORE','多')}</span></div>
            <div class="st-read" data-st-read>${selH?ipEsc(readOf(selH)):L('TAP A CELL FOR DETAILS','マスをタップで詳細')}</div></div></div>`
        +ipSec('03',L('ACCURACY','正答率'),sess.length?L(`LAST ${sess.length}`,`直近${sess.length}`):'')
        +(accHtml?`<div class="mm-cell"><div class="st-card"><div class="st-chart st-acc">
            <span class="st-avg" style="bottom:80%"><em>80</em></span><span class="st-avg" style="bottom:60%"><em>60</em></span>${accHtml}</div>
            <div class="st-axis"><span>${L('OLDEST','古い')}</span><span class="st-key"><i class="g"></i>≥80 <i></i>≥60 <i class="r"></i>&lt;60</span><span>${L('NEWEST','最新')}</span></div>
            <div class="st-read" data-st-read>${L('BEST COMBO','最高コンボ')} ×${bestCombo} · ${L('AVG','平均')} ${avgAcc}%</div></div></div>`
          :ins(L('Needs 2+ sessions to draw the trend.','2セッション以上で表示されます。')));
    }
  }

  /* ══════════ BUFFS ══════════ */
  if(tab==='buffs'){
    body=_stBuffsTab(L,open,cell,ins,hl);
  }

  const tabs=[['overview',L('OVERVIEW','概要')],['charts',L('CHARTS','グラフ')],['buffs',L('BUFFS','バフ')]];
  const tabsHtml=`<div class="mm-pills" id="st-tabs">${tabs.map(t2=>`<button class="mm-pill${tab===t2[0]?' on':''}" data-st-tab="${t2[0]}">${t2[1]}</button>`).join('')}</div>`;

  const hadRoot=!!document.querySelector('.st-root');
  app.innerHTML=`<div class="mm-root st-root${isJP?' mm-jp':''}${hadRoot?' ip-done':''}"><div class="mm-wrap">
    ${ipHeader({sum:[{v:fmtNum(globalStats.grindDays||0)+(isJP?'日':'d'),l:L('STREAK','連続')},{v:fmtNum(mastered)+'/'+fmtNum(totalWords),l:L('MASTERED','習得')},{v:(correct+wrong>0?overallAcc+'%':'—'),l:L('ACCURACY','正答率')}],crumbL:'ANKI ATTACK / STATISTIC',crumbR:'INDEX',title:mmT('stat'),em:isJP?'記録':'RECORDS',glyph:isJP?'統':'S',backId:'btn-back-stats',
      right:`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`})}
    ${tabsHtml}
    <div class="st-body">${body}</div>
    ${ipFooter('STATISTIC // '+tab.toUpperCase())}
  </div></div>`;
  ipEnter();

  /* animasi ganti tab / profil: blok isi menyapu masuk bergantian, header diam */
  if(swap&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){
    const root=document.querySelector('.st-root'); root.classList.add('st-swap');
    [...root.querySelectorAll('.st-body>*')].forEach((el,i)=>el.style.setProperty('--d',(Math.min(i,9)*45)+'ms'));
    setTimeout(()=>root.classList.remove('st-swap'),900);
  }
  _stCountUp();

  _stBindEvents();
}

/* Pasang semua event layar Statistik (dipisah dari _stRender). */
function _stBindEvents(){
  document.getElementById('btn-back-stats').addEventListener('click',()=>{ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',()=>{ cycleAppLang(); _stRender(false); });
  document.querySelectorAll('[data-st-tab]').forEach(b=>b.addEventListener('click',()=>{
    const n=b.getAttribute('data-st-tab'); if(n===window._stTab) return;
    window._stTab=n; window._stSel=null; _stRender(true);
    const tb=document.getElementById('st-tabs'); if(tb&&window.scrollY>tb.offsetTop) window.scrollTo(0,Math.max(0,tb.offsetTop-8));
  }));
  document.querySelectorAll('[data-st-prof]').forEach(b=>b.addEventListener('click',()=>{
    const n=b.getAttribute('data-st-prof'); if(!profiles[n]||n===currentProfile) return;
    currentProfile=n; words=[...(profiles[n].words||[])]; _stRender(true);
  }));
  /* morph tile TODAY (label .mm-tt b) → judul halaman Today's Progress */
  const _tdBtn=document.querySelector('.mm-tool[data-action="renderTodayProgress"]');
  if(_tdBtn) _tdBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_tdBtn,renderTodayProgress,_tdBtn.querySelector('.mm-tt b')); },true);
  /* morph tile ACHIEVEMENT → judul Progress Hub tab achievement (judul tab = mmT('ach')) */
  const _acBtn=document.querySelector('.mm-tool[data-action="renderAchievements"]');
  if(_acBtn) _acBtn.addEventListener('click',function(e){ e.stopPropagation(); ipMorphNavigate(_acBtn,renderAchievements,_acBtn.querySelector('.mm-tt b')); },true);
  const rm=document.getElementById('btn-rv-more');
  if(rm) rm.addEventListener('click',()=>{ window._stRvMore=!window._stRvMore; const y=window.scrollY; _stRender(false); window.scrollTo(0,y); });
  /* akordeon: tanpa render ulang → tinggi isi beranimasi lewat CSS grid 0fr→1fr */
  document.querySelectorAll('[data-st-grp]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.getAttribute('data-st-grp'), box=b.closest('.st-bs'), on=!box.classList.contains('open');
    box.classList.toggle('open',on); b.setAttribute('aria-expanded',on); window._stOpen[k]=on;
  }));
  /* readout grafik: ketuk batang / sel → pop + detail menyala di baris bawah kartu */
  document.querySelectorAll('[data-st-tip]').forEach(b=>b.addEventListener('click',()=>{
    const card=b.closest('.st-card'); if(!card) return;
    card.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));
    void b.offsetWidth; b.classList.add('sel'); window._stSel=b.getAttribute('data-st-tip');
    const r=card.querySelector('[data-st-read]');
    if(r){ r.textContent=b.getAttribute('data-st-txt')||''; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
  }));
}

/* Tab BUFFS (dipisah dari _stRender). Komponen kecil (cell/ins/hl) dikirim dari pemanggil. */
function _stBuffsTab(L,open,cell,ins,hl){
    const B=_stBuffData();
    const nAct=a=>a.filter(r=>r.color!=='#444').length;
    const total=nAct(B.xpSources)+nAct(B.coinSources)+nAct(B.critSources)+nAct(B.critDmgSources);
    const grp=(key,idx,title,val,rows,emptyMsg)=>{
      const real=nAct(rows), isOpen=!!open[key];
      const list=real?rows:[{label:emptyMsg,val:'—',color:'#444'}];
      return `<div class="mm-cell"><div class="st-bs${real?'':' idle'}${isOpen?' open':''}" data-g="${key}">
          <button class="st-bh" data-st-grp="${key}" aria-expanded="${isOpen}"><span class="st-bi">${idx}</span><span class="st-bt">${title}</span><span class="st-bn">${real}</span><b class="st-bv">${val}</b><span class="st-bc" aria-hidden="true"></span></button>
          <div class="st-bw"><div class="st-bw-i"><div class="st-br-w">${list.map(r=>`<div class="st-br${r.color==='#444'?' off':''}"><span>${ipEsc(_stClean(r.label))}</span><b>${ipEsc(_stClean(r.val))}</b></div>`).join('')}</div></div></div>
        </div></div>`;
    };
    const wp=B.activeWpns.map(id=>{const w=WEAPON_ITEMS.find(i=>i.id===id);return w?`<span class="mm-chip">${ipEsc(_stClean(w.name))}</span>`:'';}).join('');
    return ipSec('01',L3('TOTALS','合計','TOTAL'))
      +`<div class="mm-stats st-g st-g4">
          ${cell('XP','×'+B.xpMult.toFixed(2),{color:'#0f86ad'})}${cell(L3('COIN','コイン','KOIN'),'×'+B.coinMult.toFixed(2),{color:'#0f86ad'})}
          ${cell(L3('CRIT','クリ','KRIT'),(B.critTotal*100).toFixed(1)+'%',{color:'#0f86ad'})}${cell(L3('CRIT DMG','ダメ','DMG KRIT'),B.critDmgLv>0?'×'+B.critDmgMult:'—',{color:B.critDmgLv>0?'#0f86ad':''})}
        </div>`
      +ins(L3(`${hl(total)} active bonuses · ${hl(B.activeWpns.length)} weapons equipped`,`有効ボーナス ${hl(total)} · 装備ウェポン ${hl(B.activeWpns.length)}`,`${hl(total)} bonus aktif · ${hl(B.activeWpns.length)} senjata terpasang`))
      +ipSec('02',L3('BREAKDOWN','内訳','RINCIAN'),L3('TAP TO OPEN','タップで展開','KETUK UNTUK BUKA'))
      +`<div class="mm-list">`
      +grp('xp','A','XP','×'+B.xpMult.toFixed(2),B.xpSources,L3('No XP buffs active','XPバフなし','Tidak ada buff XP aktif'))
      +grp('coin','B',L3('COIN','コイン','KOIN'),'×'+B.coinMult.toFixed(2),B.coinSources,L3('No coin buffs','コインバフなし','Tidak ada buff koin'))
      +grp('crit','C',L3('CRIT','クリ率','PELUANG KRIT'),(B.critTotal*100).toFixed(1)+'%',B.critSources,L3('No crit buffs','クリバフなし','Tidak ada buff krit'))
      +grp('cdmg','D',L3('CRIT DMG','クリダメ','DMG KRIT'),B.critDmgLv>0?'×'+B.critDmgMult:'—',B.critDmgSources,L3('Not purchased','未購入','Belum dibeli'))
      +`</div>`
      +(wp?ipSec('03',L3('WEAPONS','ウェポン','SENJATA'),B.activeWpns.length+'')+`<div class="mm-chips" style="margin:0 0 8px;">${wp}</div>`:'');
}


/* angka menghitung naik saat muncul (data-n); satu rAF loop terbatch agar mulus 90 FPS */
function _stCountUp(){
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const jobs=[];
  document.querySelectorAll('.st-root [data-n]').forEach(el=>{
    const n=parseFloat(el.getAttribute('data-n')); if(!isFinite(n)||n<=0) return;
    const suf=el.getAttribute('data-suf')||'', final=el.innerHTML;
    const plain=final.indexOf('<')<0;
    if(plain) el.textContent=fmtNum(0)+suf; else el.innerHTML=fmtNum(0)+suf;
    jobs.push({el,n,suf,final,plain,done:false});
  });
  if(!jobs.length) return;
  const t0=performance.now(), D=420;
  const tick=now=>{
    const p=Math.min(1,(now-t0)/D), e=1-Math.pow(1-p,3);
    let alive=0;
    for(let i=0;i<jobs.length;i++){
      const j=jobs[i];
      if(j.done) continue;
      if(!j.el.isConnected){ j.done=true; continue; }
      if(p<1){
        const txt=fmtNum(Math.round(j.n*e))+j.suf;
        if(j.plain) j.el.textContent=txt; else j.el.innerHTML=txt;
        alive++;
      } else {
        if(j.plain) j.el.textContent=j.final; else j.el.innerHTML=j.final;
        j.done=true;
      }
    }
    if(alive) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Helper: get current XP bar percentage for global stats
function renderXpPct(){
  let lv=globalStats.level||0;
  let xp=globalStats.xp||0;
  let cur=xpInCurrentLevel(xp);
  let need=xpForLevel(lv+1);
  return need>0?Math.min(100,Math.floor((cur/need)*100)):100;
}
function calcXpForLevel(lv){ return lv<=0?0:(_xpTable[Math.min(lv,500)]||0); }
