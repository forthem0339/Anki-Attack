/* ══════════════════════════════════════════════════════════════════════
   SHOP — gaya "industrial instrument panel" (.mm- / .sp-), lihat KOTOBA-UI-GUIDE.md
   Tata letak: rail tab di KIRI (sticky) + panel isi di kanan. Skin/tema UI sudah dihapus.
   Gaya: css/theme-shop.css · helper bersama: js/screens/ip-parts.js
   ══════════════════════════════════════════════════════════════════════ */

const SP_TABS=[
  {id:'effect', icon:'spark', en:'EFFECT',  jp:'効果',   indo:'EFEK'},
  {id:'sfx',    icon:'sound', en:'SFX',     jp:'効果音', indo:'SFX'},
  {id:'diamond',icon:'gem',   en:'DIAMOND', jp:'ダイヤ', indo:'BERLIAN'},
  {id:'weapon', icon:'sword', en:'WEAPON',  jp:'武器',   indo:'SENJATA'},
  {id:'upgrade',icon:'up',    en:'UPGRADE', jp:'強化',   indo:'UPGRADE'},
  {id:'gacha',  icon:'cards', en:'GACHA',   jp:'ガチャ', indo:'GACHA'}
];
const SP_UPGRADES=[
  {id:'coin',   name:'COIN BOOST',   base:300,  max:20, wm:'coin',   desc:'Lv1–10: +15%/level, Lv11–20: +10%/level — max +250% at lv20. Stacks with all bonuses.',
   effect:lv=>{ if(lv===0) return 'No bonus yet'; let b=(typeof getUpgradeTotalBonus==='function')?getUpgradeTotalBonus('coin'):(lv<=10?lv*15:150+(lv-10)*10); return `+${b}% coin (×${(1+b/100).toFixed(2)})`; }},
  {id:'xp',     name:'XP AMPLIFIER', base:300,  max:20, wm:'chart',  desc:'Lv1–10: +25%/level, Lv11–20: +12%/level — max +370% at lv20. Stacks with all sources.',
   effect:lv=>{ if(lv===0) return 'No bonus yet'; let b=(typeof getUpgradeTotalBonus==='function')?getUpgradeTotalBonus('xp'):(lv<=10?lv*25:250+(lv-10)*12); return `+${b}% XP (×${(1+b/100).toFixed(2)})`; }},
  {id:'crit',   name:'CRIT CHANCE',  base:2500, max:10, wm:'target', desc:'Each level adds +2% CRIT chance. Works even without the CRIT special effect.',
   effect:lv=>lv===0?'No bonus yet':`+${lv*2}% crit chance`},
  {id:'critDmg',name:'CRIT DAMAGE',  base:3000, max:10, wm:'sword',  desc:'Each CRIT hit: +200% XP & +15% coins per level (base CRIT +50% coins). Super CRIT doubles CRIT bonus.',
   effect:lv=>lv===0?'Base CRIT: ×1 XP · +50% coin':`CRIT XP ×${lv*2} · Coin +${50+lv*15}% (Super ×2)`}
];
const SP_TIER_ORDER=['C','B','A','S','U'];
/* warna headline per tier (versi gelap dari WEAPON_TIERS agar terbaca di latar terang) */
const SP_TIER_COL={C:'#4f8a52',B:'#2a62a8',A:'#7a3fb0',S:'#d42b2b',U:'#c81e52'};
const SP_TIER_LT={C:'#86d68f',B:'#62adf5',A:'#c996f5',S:'#ff7070',U:'#ff7aa2'};
const SP_TIER_JP={C:'コモン',B:'レア',A:'エピック',S:'レジェンド',U:'ユニーク'};
const SP_TIER_ID={C:'BIASA',B:'LANGKA',A:'EPIK',S:'LEGENDA',U:'UNIQUE'};
function spTierBanner(tier,own,total,items,isJP){
  let tc=WEAPON_TIERS[tier], col=SP_TIER_COL[tier]||'#121416';
  let segs=items.map(i=>`<i class="${(shopData.ownedWeapons||[]).includes(i.id)?'on':''}"></i>`).join('');
  let closed=!!(shopData.wpnTierCollapsed||{})[tier];
  /* banner ringkas: NAMA + OWNED n/m + segmen · kotak huruf tier di kanan */
  return `<div class="mm-list one"><div class="mm-cell"><div class="sp-t2 sp-tier-tg${closed?' closed':''}" role="button" tabindex="0" aria-expanded="${!closed}" data-action="toggleWpnTier:${tier}" style="--tc:${col};--tl:${SP_TIER_LT[tier]}">
    <span class="sp-t2-bar" aria-hidden="true"></span>
    <div class="sp-t2-main">
      <div class="sp-t2-row">
        <span class="sp-t2-n">${L3(tc.name,SP_TIER_JP[tier],SP_TIER_ID[tier])}</span>
        <span class="sp-t2-own"><span class="sp-t2-ot">${L3('OWNED','所持','DIMILIKI')} <b>${own}/${total}</b></span><span class="sp-t2-segs">${segs}</span></span>
      </div>
    </div>
    <span class="sp-t2-l" aria-hidden="true"><em>${tier}</em><u>▾</u></span>
  </div></div></div>`;
}

/* ── helper kecil ── */
function spN(n){ return Number(n||0).toLocaleString('en-US'); }
function spPad(n){ return String(n).padStart(2,'0'); }
function spPrice(price,coins){ return `<span class="sp-price${coins<price?' short':''}">${ipIcon('coin')}${spN(price)}</span>`; }
/* Ilustrasi item (assets/shop/<weapon|effect>/<id>.webp): garis hitam + alpha, diletakkan di belakang teks, sisi kanan, transparan.
   Kartu/tile gelap membalik warnanya lewat CSS (.sp-art). File tidak ada → gambar dibuang, tampilan tetap utuh. */
function spArt(kind,id){ return `<img class="sp-art" data-id="${id}" src="assets/shop/${kind}/${id}.webp" alt="" decoding="async" loading="lazy" draggable="false" onerror="this.remove()">`; }
/* Praload + decode semua ilustrasi shop sekali saja (dipanggil dari boot saat loading). Objek Image disimpan di memori supaya
   render ulang shop (beli / ganti tab) langsung memakai gambar yang sudah ter-decode — tidak ada lagi gambar yang telat muncul. */
function spPreloadArt(){
  if(window._spArtP) return window._spArtP;
  let jobs=[];
  window._spArtCache=window._spArtCache||[];
  try{
    [['weapon',typeof WEAPON_ITEMS!=='undefined'?WEAPON_ITEMS:[]],['effect',typeof EFFECT_ITEMS!=='undefined'?EFFECT_ITEMS:[]]].forEach(function(g){
      g[1].forEach(function(it){
        let im=new Image(); im.decoding='async'; im.src='assets/shop/'+g[0]+'/'+it.id+'.webp';
        window._spArtCache.push(im);
        jobs.push((im.decode?im.decode():Promise.resolve()).catch(function(){}));
      });
    });
  }catch(e){}
  window._spArtP=Promise.race([Promise.all(jobs),new Promise(function(r){ setTimeout(r,2500); })]);
  return window._spArtP;
}
/* label harga di pojok kanan atas item (hitam, sudut terpotong): putih = koin cukup, merah = kurang */
function spTag(price,coins){ return `<span class="sp-tag${coins<price?' short':''}">${spN(price)}</span>`; }
function spPulse(key){ return window._spFlashKey&&window._spFlashKey===key?'<i class="sp-pulse"></i>':''; }
function spSwitch(on){ return `<span class="sp-sw${on?' on':''}" aria-hidden="true"><i></i></span>`; }
function spAct(action){ return action?`data-action="${action}"`:''; }
function getShopViewMode(){ return (typeof shopData!=='undefined'&&shopData.shopViewMode==='tiles')?'tiles':'list'; }
function setShopViewMode(mode){
  if(typeof shopData==='undefined') return;
  let nextMode=(mode==='tiles')?'tiles':'list';
  if(nextMode===getShopViewMode()) return;
  shopData.shopViewMode=nextMode;
  window._spViewSwap=(nextMode==='tiles')?'to-tiles':'to-list';
  if(typeof saveAll==='function') saveAll();
  renderShop(window._spTab||'effect');
}
function toggleWpnTier(tier){
  if(typeof shopData==='undefined'||!tier) return;
  if(!shopData.wpnTierCollapsed) shopData.wpnTierCollapsed={};
  let nextClosed=!shopData.wpnTierCollapsed[tier];
  shopData.wpnTierCollapsed[tier]=nextClosed;
  if(typeof saveAll==='function') saveAll();
  let acc=document.querySelector&&document.querySelector(`.sp-tier-acc[data-tier-acc="${tier}"]`);
  if(!acc){ renderShop('weapon'); return; }
  acc.classList.toggle('closed',nextClosed);
  let tg=acc.querySelector('.sp-tier-tg');
  if(tg){ tg.classList.toggle('closed',nextClosed); tg.setAttribute('aria-expanded',String(!nextClosed)); }
  if(!nextClosed){
    let lazyList=acc.querySelector(`.mm-list[data-lazy-tier="${tier}"]`);
    if(lazyList&&!lazyList.firstElementChild){
      let items=WEAPON_ITEMS.filter(i=>i.tier===tier);
      let startIdx=0;
      for(let k=0;k<SP_TIER_ORDER.indexOf(tier);k++) startIdx+=WEAPON_ITEMS.filter(i=>i.tier===SP_TIER_ORDER[k]).length;
      lazyList.innerHTML=items.map((it,idx)=>spWeaponCard(it,spPad(startIdx+idx+1),shopData.coins||0,appLang==='jp')).join('');
    }
    acc.querySelectorAll('.sp-tier-i .mm-cell').forEach((el,i)=>el.style.setProperty('--d',Math.min(i,10)*24+'ms'));
    acc.classList.remove('opening'); void acc.offsetWidth; acc.classList.add('opening');
    setTimeout(()=>{ if(acc&&acc.isConnected) acc.classList.remove('opening'); },450);
  } else {
    acc.classList.remove('opening');
  }
}

/* item terkunci / koin kurang: getar + bunyi wrong; penyebabnya sudah tampil di toast (bukan modal). Dipanggil dari showShopToast(...,"#cc4444") */
function spDeny(){
  if(!document.querySelector('.sp-root')) return;
  if(typeof _SFX!=='undefined'&&_SFX.wrong) _SFX.wrong();
  let el=window._spLastEl; if(!el||!document.body.contains(el)) return;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  el.classList.remove('sp-shake'); void el.offsetWidth; el.classList.add('sp-shake');
  setTimeout(function(){ el.classList.remove('sp-shake'); },460);
}

/* tangkap item yang baru diklik (fase capture) supaya render ulang bisa memberi sapuan cyan di item itu */
if(!window._spClickBound){
  window._spClickBound=true;
  document.addEventListener('click',function(e){
    if(!document.querySelector('.sp-root')) return;
    let b=e.target.closest&&e.target.closest('[data-action]'); if(!b) return;
    window._spLastEl=b;
    let p=b.getAttribute('data-action').split(':');
    if(/^(buy|equip|toggleSpecialEffect|toggleEmblem|upgrade|evolve|unlock|do)/.test(p[0])){
      window._spFlashKey=p[1]||p[0];
      setTimeout(function(){ window._spFlashKey=null; },0);
    }
  },true);
}

/* hitung mundur saldo koin (meaningful: menunjukkan uang berkurang/bertambah) */
function spCountBalance(){
  let els=document.querySelectorAll('#sp-bal-n, .sp-bal-n');
  if(!els.length) return;
  els.forEach(el=>{
    let from=Number(el.getAttribute('data-from')), to=Number(el.getAttribute('data-to'));
    if(!isFinite(from)||from===to||(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches)){ el.textContent=spN(to); return; }
    let t0=performance.now(), dur=460;
    (function step(t){
      let k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3);
      el.textContent=spN(Math.round(from+(to-from)*e));
      if(k<1&&document.body.contains(el)) requestAnimationFrame(step); else el.textContent=spN(to);
    })(t0);
  });
}

/* ── Compact Tile Helper for Shop TILES View ── */
function spCompactTile(o){
  return `<div class="mm-cell"><button class="sp-compact-tile${o.dark?' dark':''}${o.reb?' reb':''}" style="--tc:${o.tc||'var(--mm-ink)'}" data-action="${o.action}" aria-label="${ipEsc(o.aria||o.name)}">
    <div class="sp-ct-top"><span>${o.idx}</span>${o.chip||''}</div>
    <div class="sp-ct-art">${o.art}</div>
    <span class="sp-ct-name">${o.name}</span>
    ${o.bar!=null?`<span class="sp-ct-bar"><i style="width:${o.bar}%"></i></span>`:''}
    <span class="sp-ct-foot ${o.footCls||''}">${o.foot}</span>
    ${o.pulse||''}
  </button></div>`;
}

/* ══════════ TAB: EFFECT ══════════ */
function spEffectHtml(coins,isJP){
  let owned=shopData.ownedEffects||['highlight'];
  let normals=EFFECT_ITEMS.filter(i=>!i.special), specials=EFFECT_ITEMS.filter(i=>i.special);
  let nOwn=normals.filter(i=>owned.includes(i.id)||i.auto).length;
  let isTiles=getShopViewMode()==='tiles';

  let tiles=normals.map((it,i)=>{
    let has=owned.includes(it.id)||it.auto, act=shopData.activeEffect===it.id;
    if(isTiles){
      let chip=it.gachaOnly?'<span class="sp-ct-chip gacha">GACHA</span>':(it.auto?'<span class="sp-ct-chip">BASE</span>':'');
      let foot=act?`${L3('EQUIPPED','装備中','TERPASANG')} ✓`:has?L3('OWNED · EQUIP','所持済み','DIMILIKI'):(it.gachaOnly?'GACHA':spN(it.price));
      let footCls=act?'eq':has?'own':(it.gachaOnly?'gacha':(coins<it.price?'short':''));
      let art=`<img src="assets/shop/effect/${it.id}.webp" alt="" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span class="sp-ct-prev" style="display:none">${it.preview.join(' ')}</span>`;
      return spCompactTile({idx:spPad(i+1),name:ipEsc(it.name.toUpperCase()),tc:it.color||'var(--mm-ink)',dark:act,chip,art,foot,footCls,action:`openShopItemPopup:effect:${it.id}`,pulse:spPulse(it.id)});
    }
    let action=act?'':has?`equipEffect:${it.id}`:(it.gachaOnly?'renderShop:gacha':`buyEffect:${it.id}`);
    let tagHtml=act?`<span class="sp-tag static">${L3('EQUIPPED','装備中','TERPASANG')} ✓</span>`
      :has?`<span class="sp-tag">${L3('EQUIP','装備','PASANG')} ▸</span>`
      :(it.gachaOnly?'<span class="sp-tag static">GACHA</span>':spTag(it.price,coins));
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),wide:true,
      sub:'',
      chips:it.gachaOnly?'<span class="mm-chip purple">GACHA</span>':'',
      extra:spArt('effect',it.id)+tagHtml+`<span class="sp-r2"><span class="sp-prev">${it.preview.join(' ')}</span></span>${spPulse(it.id)}`});
  }).join('');
  let nSpec=specials.filter(i=>(shopData.ownedSpecialEffects||[]).includes(i.id)).length;
  let critBase=(Math.min(0.31,0.01+(globalStats.level||0)*0.001)*100).toFixed(1);
  let specTiles=specials.map((it,i)=>{
    let has=(shopData.ownedSpecialEffects||[]).includes(it.id);
    let on=has&&!!(shopData.specialEffectsOn||{})[it.id];
    if(isTiles){
      let foot=has?(on?`${L3('ACTIVE','有効','AKTIF')} ✓`:'OFF'):spN(it.price);
      let footCls=has?(on?'eq':'off'):(coins<it.price?'short':'');
      let art=`<img src="assets/shop/effect/${it.id}.webp" alt="" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span class="sp-ct-prev" style="display:none">${it.preview.join(' ')}</span>`;
      return spCompactTile({idx:spPad(i+1),name:ipEsc(it.name.toUpperCase()),tc:it.color||'#7a3fb0',dark:on,chip:'<span class="sp-ct-chip spec">SPECIAL</span>',art,foot,footCls,action:`openShopItemPopup:special:${it.id}`,pulse:spPulse(it.id)});
    }
    let note=it.id==='ascend'?'<br>▸ Works with any effect · fill bar → press ASCEND · +30% XP'
      :it.id==='glitchmode'?'<br>▸ 15% base · 30% to +5% per answer · resets on trigger'
      :it.id==='crit'?`<br>▸ Base <b>${critBase}%</b> (max 31%) · with Ascend <b>+8%</b>`:'';
    let action=has?`toggleSpecialEffect:${it.id}`:`buySpecialEffect:${it.id}`;
    let specTag=has?`<span class="sp-tag${on?' static':''}">${on?L3('ACTIVE','有効','AKTIF')+' ✓':'OFF'}</span>`:spTag(it.price,coins);
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),wide:true,
      chips:'<span class="mm-chip purple">SPECIAL</span>',
      extra:spArt('effect',it.id)+`<span class="sp-desc">${ipEsc(it.desc)}${note}</span>`+specTag+spPulse(it.id)});
  }).join('');
  return ipSec('01',L3('VISUAL EFFECTS','ビジュアルエフェクト','EFEK VISUAL'),`${nOwn}/${normals.length}`)
    +`<div class="mm-list ${isTiles?'sp-tiles-grid':'two'}">${tiles}</div>`
    +ipSec('02',L3('SPECIAL MODULES','スペシャル','MODUL SPESIAL'),`${nSpec}/${specials.length}`)
    +`<div class="mm-list ${isTiles?'sp-tiles-grid':'one'}">${specTiles}</div>`;
}

/* ══════════ TAB: SFX (9 Varied Click Sound Models: 6 Shop + 3 Gacha + Default) ══════════ */
function spSfxHtml(coins,isJP){
  let owned=Array.isArray(shopData.ownedSfx)?shopData.ownedSfx:['sfx_default'];
  let active=shopData.activeSfx||'sfx_default';
  let all=(typeof SFX_ITEMS!=='undefined')?SFX_ITEMS:[];
  let shopList=all.filter(i=>!i.gachaOnly);
  let gachaList=all.filter(i=>i.gachaOnly);
  let nOwnShop=shopList.filter(i=>owned.includes(i.id)||i.auto).length;
  let nOwnGacha=gachaList.filter(i=>owned.includes(i.id)).length;
  let isTiles=getShopViewMode()==='tiles';

  const renderCard=(it,i)=>{
    let has=owned.includes(it.id)||!!it.auto, act=active===it.id;
    let col=it.color||'var(--mm-ink)';
    if(isTiles){
      let chip=it.gachaOnly?`<span class="sp-ct-chip gacha">T${it.gachaTier||1}</span>`:`<span class="sp-ct-chip">${ipEsc(it.model||'SFX')}</span>`;
      let art=`<span class="sp-ct-icon" style="--tc:${col}">${ipIcon('sound')}</span>`;
      let foot=act?`${L3('EQUIPPED','装備中','TERPASANG')} ✓`:has?L3('OWNED · EQUIP','所持済み','DIMILIKI'):(it.gachaOnly?'GACHA':spN(it.price));
      let footCls=act?'eq':has?'own':(it.gachaOnly?'gacha':(coins<it.price?'short':''));
      return spCompactTile({idx:spPad(i+1),name:ipEsc(it.name.toUpperCase()),tc:col,dark:act,chip,art,foot,footCls,action:`openShopItemPopup:sfx:${it.id}`,pulse:spPulse(it.id)});
    }
    let tagHtml=act?`<span class="sp-tag static">${L3('EQUIPPED','装備中','TERPASANG')} ✓</span>`
      :has?`<button type="button" class="sp-tag" data-action="equipSfx:${it.id}" aria-label="${L3('EQUIP','装備','PASANG')} ${ipEsc(it.name)}">${L3('EQUIP','装備','PASANG')} ▸</button>`
      :(it.gachaOnly?`<button type="button" class="sp-tag static" data-action="renderShop:gacha">GACHA ▸</button>`
        :`<button type="button" class="sp-tag${coins<it.price?' short':''}" data-action="buySfx:${it.id}" aria-label="${L3('BUY','購入','BELI')} ${ipEsc(it.name)}">${spN(it.price)}</button>`);
    return `<div class="mm-cell"><div class="sp-card sp-sfx-card${act?' dark':''}" style="--tc:${col}">`
      +`<span class="mm-idx">${spPad(i+1)} /</span><span class="mm-tbar"></span>${tagHtml}`
      +`<div class="sp-info" data-action="openShopItemPopup:sfx:${it.id}" role="button" tabindex="0">`
      +`<div class="sp-hd"><span class="sp-name">${ipEsc(it.name.toUpperCase())}</span>`
      +`<span class="sp-meta"><span class="mm-chip">${ipEsc(it.model||'SFX')}</span>${it.gachaOnly?`<span class="mm-chip purple">GACHA T${it.gachaTier||1}</span>`:''}</span></div>`
      +`<span class="sp-desc">${ipEsc(it.desc)}</span></div>`
      +`<div class="sp-sfx-foot"><span class="sp-prev">${(it.preview||[]).join(' ')}</span>`
      +`<button type="button" class="sp-sfx-test" data-action="previewSfx:${it.id}" aria-label="${L3('TEST','試聴','UJI')} ${ipEsc(it.name)}">▶ ${L3('TEST','試聴','TES')}</button></div>`
      +`${spPulse(it.id)}</div></div>`;
  };

  return ipSec('01',L3('CLICK SFX STORE','クリック効果音','SFX KLIK TOKO'),`${nOwnShop}/${shopList.length}`)
    +`<div class="mm-note2">${L3('Customize UI tap & button click sounds across 9 acoustic/synth models (6 in Shop + 3 in Gacha). Tap ▶ TEST to preview before buying.','ボタン操作のクリック音を9種類のモデル（ショップ6種＋ガチャ限定3種）に変更できます。「▶ 試聴」で事前に確認可能。','Ganti suara klik tombol dengan 9 model unik (6 di Shop + 3 eksklusif Gacha). Ketuk ▶ TES untuk pratinjau suara sebelum membeli.')}</div>`
    +`<div class="mm-list ${isTiles?'sp-tiles-grid':'two'}">${shopList.map(renderCard).join('')}</div>`
    +ipSec('02',L3('GACHA EXCLUSIVE SFX','ガチャ限定効果音','SFX EKSKLUSIF GACHA'),`${nOwnGacha}/${gachaList.length}`)
    +`<div class="mm-list ${isTiles?'sp-tiles-grid':'two'}">${gachaList.map((it,i)=>renderCard(it,shopList.length+i)).join('')}</div>`;
}

/* ══════════ TAB: DIAMOND (emblem + crown) ══════════ */
function spCrownHtml(coins,isJP){
  let ownedCount=(shopData.ownedEmblems||[]).filter(id=>EMBLEM_ITEMS.some(e=>e.id===id)).length, total=EMBLEM_ITEMS.length;
  if(!isCrownSectionUnlocked()){
    return ipSec('02','CROWN TITLE',L3('LOCKED','ロック中','TERKUNCI'))+`<div class="mm-list one">${ipTile({attr:'data-action="upgradeCrown"',label:'CROWN TITLE',locked:true,wide:true,wm:'crown',
      sub:L3('OWN ALL EMBLEMS TO UNLOCK','全てのダイヤエンブレムで解放','MILIKI SEMUA EMBLEM UNTUK BUKA'),extra:`<span class="sp-lockline">${ownedCount}/${total} EMBLEM</span>`})}</div>`;
  }
  let lv=shopData.crownLevel||0, cost=crownUpgradeCost(lv), bank=shopData.crownKotobaBank||0;
  let okC=coins>=cost.coin, okK=bank>=cost.kotoba, can=okC&&okK;
  let pC=Math.min(100,Math.round(coins/cost.coin*100)), pK=Math.min(100,Math.round(bank/cost.kotoba*100));
  let atMax=cost.coin>=CROWN_MAX_COIN&&cost.kotoba>=CROWN_MAX_KOTOBA;
  return ipSec('02','CROWN TITLE'+(lv>0?` · LV.${lv}`:''),lv>0?`+${lv*2}% XP · +${lv*2}% ${L3('COIN','コイン','KOIN')}`:'+2% / LV')
    +`<div class="mm-panel">
      <div class="mm-note2" style="margin:0 0 10px;">${atMax?L3('MAX COST REACHED — STILL UPGRADABLE','最大コスト到達・強化可能','BIAYA MAKSIMAL — TETAP BISA DI-UPGRADE'):L3('NEXT LEVEL COST','次のレベル費用','BIAYA LEVEL BERIKUTNYA')} · ${L3('PERMANENT, STACKS FOREVER','永続・無限に重なる','PERMANEN, MENUMPUK TANPA BATAS')}</div>
      <div class="sp-need"><div class="sp-need-h"><span>${L3('COIN','コイン','KOIN')}</span><b class="${okC?'ok':'short'}">${spN(coins)} / ${spN(cost.coin)}</b></div><span class="mm-mini"><i style="width:${pC}%"></i><b></b></span></div>
      <div class="sp-need"><div class="sp-need-h"><span>${L3('CORRECT WORDS','正解単語数','KOTOBA BENAR')}</span><b class="${okK?'ok':'short'}">${spN(bank)} / ${spN(cost.kotoba)}</b></div><span class="mm-mini"><i style="width:${pK}%"></i><b></b></span></div>
      <button class="mm-btn ${can?'dark':'ghost'} sp-panel-btn" data-action="upgradeCrown" style="margin-bottom:0;">${ipIcon('crown')} ${L3('UPGRADE CROWN','クラウン強化','UPGRADE MAHKOTA')}</button>
      ${spPulse('upgradeCrown')}
    </div>`;
}
function spDiamondGuide(isJP){
  let n=EMBLEM_ITEMS.length, open=!!window._spDiamondGuideOpen;
  let steps=appLang==='jp'?[
    ['解放',`${spN(DIAMOND_UNLOCK_PRICE)}コインで一度だけダイヤセクションを解放します（永続）。`],
    ['エンブレム',`コインで${n}種のエンブレムを購入。XP・コイン・CRIT・ライフ・コンボの永続バフが得られ、購入と同時に自動発動します。`],
    ['クラウン',`全エンブレムを集めるとクラウン称号が解放。コインと正解数で強化するとレベルごとにXP+2%・コイン+2%（無限に重なる）。`]
  ]:appLang==='id'?[
    ['BUKA AKSES',`Bayar ${spN(DIAMOND_UNLOCK_PRICE)} koin sekali saja untuk membuka bagian Berlian secara permanen.`],
    ['EMBLEM',`Beli ${n} emblem dengan koin. Tiap emblem memberi buff permanen (XP, koin, CRIT, +1 nyawa, kombo lebih cepat) dan langsung aktif otomatis.`],
    ['MAHKOTA',`Miliki semua emblem untuk membuka Gelar Mahkota. Upgrade dengan koin + jawaban benar: tiap level menambah +2% XP dan +2% koin tanpa batas.`]
  ]:[
    ['UNLOCK',`Pay ${spN(DIAMOND_UNLOCK_PRICE)} coins once to open the Diamond section. It stays open forever.`],
    ['EMBLEMS',`Buy ${n} emblems with coins. Each gives a permanent buff (XP, coins, CRIT, +1 life, earlier combo) and activates automatically upon purchase.`],
    ['CROWN',`Own every emblem to unlock the Crown Title. Upgrade it with coins + correct answers: each level gives +2% XP and +2% coins, stacking with no limit.`]
  ];
  return `<div class="mm-panel sp-guide${open?' open':''}" id="sp-diamond-guide">
    <button type="button" class="sp-guide-h" data-action="toggleDiamondGuide" aria-expanded="${open}">
      <span class="sp-guide-ht">
        <span class="sp-guide-t">${L3('WHAT IS THE DIAMOND SECTION?','ダイヤセクションとは？','APA ITU BAGIAN BERLIAN?')}</span>
        <span class="sp-guide-sub">${L3('INFO & GUIDE','説明・ガイド','INFO & PANDUAN')}</span>
      </span>
      <span class="sp-guide-chev" aria-hidden="true">▾</span>
    </button>
    <div class="sp-guide-w"><div class="sp-guide-i">
      <div class="sp-gd-lead">${L3('A late-game shop that turns coins into permanent power — buffs stay even after you close the app.','コインを永続的な強さに変える、上級者向けの長期ショップです。','Toko tahap lanjut yang mengubah koin menjadi kekuatan permanen — buff tetap aktif selamanya.')}</div>
      <ol class="sp-steps">${steps.map((st,i)=>`<li><span class="sp-st-n">${spPad(i+1)}</span><div><b>${st[0]}</b><span>${ipEsc(st[1])}</span></div></li>`).join('')}</ol>
    </div></div>
  </div>`;
}
function toggleDiamondGuide(){
  window._spDiamondGuideOpen=!window._spDiamondGuideOpen;
  let el=document.getElementById('sp-diamond-guide');
  if(!el) return;
  let on=!!window._spDiamondGuideOpen;
  el.classList.toggle('open',on);
  let btn=el.querySelector('.sp-guide-h');
  if(btn) btn.setAttribute('aria-expanded',on?'true':'false');
}
function spDiamondHtml(coins,isJP){
  if(!shopData.diamondUnlocked){
    let pct=Math.min(100,Math.round(coins/DIAMOND_UNLOCK_PRICE*100));
    return ipSec('01',L3('DIAMOND ACCESS','ダイヤモンドアクセス','AKSES BERLIAN'),L3('LOCKED','ロック中','TERKUNCI'))+spDiamondGuide(isJP)
      +`<div class="mm-list one">${ipTile({label:L3('DIAMOND SECTION','ダイヤセクション','BAGIAN BERLIAN'),locked:true,wide:true,wm:'gem',sub:L3('EXCLUSIVE EMBLEMS · PERMANENT BUFFS','限定エンブレム・永続バフ','EMBLEM EKSKLUSIF · BUFF PERMANEN'),
        extra:`<span class="mm-mini" style="margin-top:10px;"><i style="width:${pct}%"></i><b></b></span><span class="sp-lockline">${spN(coins)} / ${spN(DIAMOND_UNLOCK_PRICE)}</span>`})}</div>`
      +`<div class="mm-panel"><ul class="sp-list">${EMBLEM_ITEMS.map(e=>`<li><span>${ipEsc(e.name.toUpperCase())}</span><b>${ipEsc(e.buff)}</b></li>`).join('')}</ul></div>`
      +`<div class="mm-list one">${ipTile({attr:'data-action="unlockDiamond"',label:L3('UNLOCK DIAMOND','ダイヤ解放','BUKA BERLIAN'),dark:true,wide:true,wm:'gem',extra:spTag(DIAMOND_UNLOCK_PRICE,coins)+spPulse('unlockDiamond')})}</div>`;
  }
  let nOwn=(shopData.ownedEmblems||[]).length;
  let isTiles=getShopViewMode()==='tiles';
  let tiles=EMBLEM_ITEMS.map((it,i)=>{
    let has=(shopData.ownedEmblems||[]).includes(it.id);
    if(isTiles){
      let chip=`<span class="sp-ct-chip" style="--tc:${it.color}">${ipEsc(it.tag)}</span>`;
      let art=`<span class="sp-ct-icon" style="--tc:${it.color}">${ipIcon('gem')}</span>`;
      let foot=has?`${L3('OWNED','所持','DIMILIKI')} ✓`:spN(it.price);
      let footCls=has?'eq':(coins<it.price?'short':'');
      return spCompactTile({idx:spPad(i+1),name:ipEsc(it.name.toUpperCase()),tc:it.color||'var(--mm-cyan)',dark:has,chip,art,foot,footCls,action:`openShopItemPopup:emblem:${it.id}`,pulse:spPulse(it.id)});
    }
    let action=has?'':`buyEmblem:${it.id}`;
    return ipTile({attr:spAct(action),idx:spPad(i+1),label:ipEsc(it.name.toUpperCase()),wide:true,wm:'gem',
      chips:`<span class="mm-chip amber">${ipEsc(it.tag)}</span><span class="mm-chip">${ipEsc(it.buff)}</span>`,
      extra:`<span class="sp-desc">${ipEsc(it.desc)}</span>`+(has?'<span class="sp-tag static">BUYED ✓</span>':spTag(it.price,coins))+spPulse(it.id)});
  }).join('');
  return spDiamondGuide(isJP)+ipSec('01',L3('EMBLEMS','エンブレム','EMBLEM'),`${nOwn}/${EMBLEM_ITEMS.length}`)+`<div class="mm-list ${isTiles?'sp-tiles-grid':'two'}">${tiles}</div>`+spCrownHtml(coins,isJP);
}

/* ══════════ TAB: WEAPON ══════════ */
function spWeaponCard(item,idx,coins,isJP){
  let owned=shopData.ownedWeapons.includes(item.id), eq=shopData.equippedWeapon===item.id;
  let inCrystal=(shopData.crystalSlots||[]).includes(item.id), tc=WEAPON_TIERS[item.tier], reb=item.id==='rebellion';
  if(getShopViewMode()==='tiles'){
    let lvl=wpnLevel(item.id), evolved=wpnEvolved(item.id);
    let col=SP_TIER_COL[item.tier]||'#121416';
    let chip=evolved?'<span class="sp-ct-chip evo">★ EVO</span>'
      :owned?`<span class="sp-ct-chip">LV.${lvl}</span>`
      :item.gachaOnly?'<span class="sp-ct-chip gacha">GACHA</span>'
      :`<span class="sp-ct-chip">${item.tier}</span>`;
    let art=`<img src="assets/shop/weapon/${item.id}.webp" alt="" decoding="async" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex'"><span class="sp-ct-icon" style="display:none">${ipIcon('sword')}</span>`;
    let foot=eq?`${L3('EQUIPPED','装備中','TERPASANG')} ✓`:owned?L3('OWNED','所持','DIMILIKI'):(item.gachaOnly?'GACHA':spN(item.price));
    let footCls=eq?'eq':owned?'own':(item.gachaOnly?'gacha':(coins<item.price?'short':''));
    return spCompactTile({idx:idx,name:ipEsc(item.name),tc:col,dark:eq,reb,chip,art,foot,footCls,action:`openShopItemPopup:weapon:${item.id}`,pulse:spPulse(item.id)});
  }
  /* label aksi di pojok kanan atas: belum punya → harga (beli) · punya → EQUIP · terpasang → EQUIPPED */
  let tag=!owned?(item.gachaOnly?`<button class="sp-tag static" data-action="renderShop:gacha" aria-label="GACHA">GACHA ▸</button>`:`<button class="sp-tag${coins<item.price?' short':''}" data-action="buyWeapon:${item.id}" aria-label="${L3('BUY','購入','BELI')} ${ipEsc(item.name)}">${spN(item.price)}</button>`)
    :eq?`<span class="sp-tag static">${L3('EQUIPPED','装備中','TERPASANG')} ✓</span>`
    :`<button class="sp-tag" data-action="equipWeapon:${item.id}" aria-label="${L3('EQUIP','装備','PASANG')} ${ipEsc(item.name)}">${L3('EQUIP','装備','PASANG')} ▸</button>`;
  let h=`<div class="mm-cell"><div class="sp-card${reb?' reb':''}" style="--tc:${SP_TIER_COL[item.tier]||'#121416'}">`
    +spArt('weapon',item.id)
    +`<span class="mm-idx">${idx} /</span><span class="mm-tbar"></span>${tag}`
    +`<div class="sp-info" data-action="openWpnDetail:${item.id}" role="button" tabindex="0" aria-label="${ipEsc(item.name)} · ${L3('View Evolve Passive','進化スキル詳細','Lihat Pasif Evolve')}"><div class="sp-hd"><span class="sp-name">${ipEsc(item.name)}</span>`
    +`<span class="sp-meta"><span class="mm-chip sp-tierchip">${item.tier} · ${L3(tc.name,SP_TIER_JP[item.tier],SP_TIER_ID[item.tier])}</span>${item.gachaOnly?'<span class="mm-chip purple">GACHA</span>':''}${inCrystal?'<span class="mm-chip purple">CRYSTAL</span>':''}${reb?'<span class="mm-chip red">DMC</span>':''}</span></div>`
    +`<span class="sp-desc">${ipEsc(item.desc)}</span>`;
  if(reb){
    h+=`<span class="sp-meta">${[['C','+15%'],['B','+40%'],['A','+90%'],['S','+150%'],['SS','+220%'],['SSS','+300%']].map(x=>`<span class="mm-chip red">${x[0]} ${x[1]}</span>`).join('')}</span>`;
  }
  if(owned){
    let lvl=wpnLevel(item.id), evolved=wpnEvolved(item.id);
    let pctNow=item.id==='crystal'?(lvl*10):Math.round((wpnMult(item.id)-1)*100);
    let pctSuf=item.id==='crystal'?'% SLOT':'%';
    let up='';
    if(!evolved){
      if(lvl<3) up=`<button class="sp-up" data-action="upgradeWeaponLevel:${item.id}"><span>${L3('UPGRADE','強化','UPGRADE')} LV.${lvl+1}</span>${spPrice(wpnUpgradeCost(item),coins)}</button>`;
      else {
        h+=`<span class="sp-evohint">✦ ${L3('Tap to view Evolve skill','タップで進化スキル確認','Tekan untuk lihat skill Evolve')}</span>`;
        up=`<button class="sp-up" data-action="evolveWeaponNow:${item.id}"><span>${L3('EVOLVE','進化','EVOLVE')}</span>${spPrice(wpnEvolveCost(item),coins)}</button>`;
      }
    }
    h+=`<div class="sp-lvrow"><span class="sp-segs">${[0,1,2].map(i=>`<i class="${i<lvl?'on':''}"></i>`).join('')}<em>LV.${lvl}/3${pctNow>0?' · +'+pctNow+pctSuf:''}</em></span>${up}</div>`;
  }
  return h+`</div>${spPulse(item.id)}</div></div>`;
}
function _spRenderWpnDetailBox(ov,close,id){
  let item=WEAPON_ITEMS.find(i=>i.id===id); if(!item) return;
  let tc=WEAPON_TIERS[item.tier], col=SP_TIER_COL[item.tier]||'#121416';
  let owned=shopData.ownedWeapons.includes(id), eq=shopData.equippedWeapon===id;
  let lvl=wpnLevel(id), evolved=wpnEvolved(id), ev=WEAPON_EVOLVE_DEF[id];
  let pctNow=id==='crystal'?(lvl*10):Math.round((wpnMult(id)-1)*100);
  let pctSuf=id==='crystal'?'% SLOT':'%';
  let coins=shopData.coins||0;
  let nextCostHtml='';
  if(!owned && !item.gachaOnly){
    nextCostHtml=`<div class="sp-det-cost"><span>${L3('PURCHASE PRICE','購入価格','HARGA BELI')}</span><b>${spPrice(item.price,coins)}</b></div>`;
  } else if(owned&&!evolved){
    if(lvl<3){
      let c=wpnUpgradeCost(item);
      nextCostHtml=`<div class="sp-det-cost"><span>${L3('NEXT UPGRADE','次の強化','UPGRADE BERIKUTNYA')} (LV.${lvl+1})</span><b>${spPrice(c,coins)}</b></div>`;
    } else {
      let c=wpnEvolveCost(item);
      nextCostHtml=`<div class="sp-det-cost"><span>${L3('EVOLVE COST','進化コスト','BIAYA EVOLVE')}</span><b>${spPrice(c,coins)}</b></div>`;
    }
  }
  let rebChips=id==='rebellion'?`<div class="sp-det-chips" style="margin-top:6px;">${[['C','+15%'],['B','+40%'],['A','+90%'],['S','+150%'],['SS','+220%'],['SSS','+300%']].map(x=>`<span class="mm-chip" style="color:var(--mm-red);border-color:var(--mm-red);">${x[0]} ${x[1]}</span>`).join('')}</div>`:'';
  let acts='';
  if(!owned){
    if(item.gachaOnly){
      acts+=`<button class="mm-btn dark" id="wpn-det-gacha">${ipIcon('cards')} ${L3('GO TO GACHA','ガチャへ','KE GACHA')}</button>`;
    } else {
      acts+=`<button class="mm-btn ${coins>=item.price?'dark':'ghost'}" id="wpn-det-buy">${ipIcon('coin')} ${L3('BUY','購入','BELI')} · ${spN(item.price)}</button>`;
    }
  } else {
    acts+=`<button class="mm-btn dark" id="wpn-det-eq">${eq?L3('UNEQUIP','外す','LEPAS'):L3('EQUIP','装備','PASANG')}</button>`;
    if(!evolved&&lvl<3){
      let uc=wpnUpgradeCost(item);
      acts+=`<button class="mm-btn ${coins>=uc?'dark':'ghost'}" id="wpn-det-up">${ipIcon('up')} ${L3('UPGRADE','強化','UPGRADE')} LV.${lvl+1} (${spN(uc)})</button>`;
    } else if(!evolved&&lvl>=3){
      let ec=wpnEvolveCost(item);
      acts+=`<button class="mm-btn ${coins>=ec?'dark':'ghost'}" id="wpn-det-evolve">✦ ${L3('EVOLVE','進化','EVOLVE')} (${spN(ec)})</button>`;
    }
  }
  acts+=`<button class="mm-btn ghost" id="wpn-det-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button>`;

  ov.innerHTML=`<div class="kl-box sp-det-box" role="dialog" aria-modal="true" style="--tc:${col};">
    <div class="kl-box-h">
      <span class="kl-box-t">${ipEsc(item.name.toUpperCase())}</span>
      <span class="kl-box-s">${item.tier} · ${L3(tc.name,SP_TIER_JP[item.tier],SP_TIER_ID[item.tier])}</span>
    </div>
    <div class="sp-det-hero">
      <div class="sp-det-art"><img src="assets/shop/weapon/${item.id}.webp" alt="" onerror="this.style.display='none'"></div>
      <div class="sp-det-meta">
        <div class="sp-det-chips">
          <span class="mm-chip">${owned?(eq?L3('EQUIPPED','装備中','TERPASANG'):L3('OWNED','所持','DIMILIKI')):L3('LOCKED','未所持','TERKUNCI')}</span>
          ${owned?`<span class="mm-chip cyan">LV.${lvl}/3${pctNow>0?' · +'+pctNow+pctSuf:''}</span>`:''}
          ${item.gachaOnly?'<span class="mm-chip purple">GACHA</span>':''}
        </div>
        <p class="sp-det-desc">${ipEsc(item.desc)}</p>
        ${rebChips}
      </div>
    </div>
    ${ev?`<div class="sp-det-evo${evolved?' on':''}">
      <div class="sp-det-evoh">
        <b>✦ ${ipEsc(ev.name)}</b>
        <span class="mm-chip ${evolved?'green':'amber'}">${evolved?L3('EVOLVED ✓','進化済み ✓','EVOLVED ✓'):L3('PASSIVE · LV.3 EVOLVE','パッシブ · LV.3進化','PASIF · EVOLVE LV.3')}</span>
      </div>
      <p>${ipEsc(ev.desc)}</p>
    </div>`:''}
    ${nextCostHtml}
    <div class="kl-acts">${acts}</div>
  </div>`;
  let q=s=>ov.querySelector(s);
  if(q('#wpn-det-gacha')) q('#wpn-det-gacha').addEventListener('click',()=>{ close(); renderShop('gacha'); });
  if(q('#wpn-det-buy')) q('#wpn-det-buy').addEventListener('click',()=>{ buyWeapon(id); _spRenderWpnDetailBox(ov,close,id); });
  if(q('#wpn-det-eq')) q('#wpn-det-eq').addEventListener('click',()=>{ if(eq) unequipWeapon(); else equipWeapon(id); _spRenderWpnDetailBox(ov,close,id); });
  if(q('#wpn-det-up')) q('#wpn-det-up').addEventListener('click',()=>{ upgradeWeaponLevel(id); _spRenderWpnDetailBox(ov,close,id); });
  if(q('#wpn-det-evolve')) q('#wpn-det-evolve').addEventListener('click',()=>{ evolveWeaponNow(id); _spRenderWpnDetailBox(ov,close,id); });
  q('#wpn-det-close').addEventListener('click',close);
}
function openWpnDetailPopup(id){
  let item=WEAPON_ITEMS.find(i=>i.id===id); if(!item) return;
  let old=document.getElementById('wpn-det-ov'); if(old) old.remove();
  let isJP=appLang==='jp';
  let ov=document.createElement('div');
  ov.id='wpn-det-ov';
  ov.className='mm-root kl-ov sp-det-ov'+(isJP?' mm-jp':'');
  let close=_ktModalAttach(ov,'wpndet');
  _spRenderWpnDetailBox(ov,close,id);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

/* ── Interactive Item Popup (TILES mode & detail inspection across Effect / Special / Emblem / Upgrade) ── */
function _spRenderItemPopupBox(ov,close,kind,id){
  let coins=shopData.coins||0;
  let title='', sub='', col='#121416', artHtml='', chipsHtml='', descHtml='', extraHtml='', actsHtml='';
  let onPrimary=null;

  if(kind==='effect'){
    let it=EFFECT_ITEMS.find(i=>i.id===id&&!i.special); if(!it){ close(); return; }
    let owned=shopData.ownedEffects||['highlight'];
    let has=owned.includes(it.id)||!!it.auto, act=shopData.activeEffect===it.id;
    title=it.name.toUpperCase();
    sub=L3('VISUAL EFFECT','ビジュアルエフェクト','EFEK VISUAL');
    col=it.color||'#121416';
    artHtml=`<img src="assets/shop/effect/${it.id}.webp" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span style="display:none;font-family:'Share Tech Mono',monospace;font-size:15px;">${it.preview.join(' ')}</span>`;
    chipsHtml=`<span class="mm-chip">${act?L3('EQUIPPED ✓','装備中 ✓','TERPASANG ✓'):has?L3('OWNED','所持','DIMILIKI'):L3('LOCKED','未所持','TERKUNCI')}</span>`
      +(it.gachaOnly?'<span class="mm-chip purple">GACHA</span>':'');
    descHtml=ipEsc(it.desc)+`<div class="sp-prev" style="margin-top:6px;">${it.preview.join(' ')}</div>`;
    if(!has&&!it.gachaOnly) extraHtml=`<div class="sp-det-cost"><span>${L3('PURCHASE PRICE','購入価格','HARGA BELI')}</span><b>${spPrice(it.price,coins)}</b></div>`;
    if(act){
      actsHtml=`<button class="mm-btn ghost" disabled>${ipIcon('check')} ${L3('EQUIPPED','装備中','TERPASANG')}</button>`;
    } else if(has){
      actsHtml=`<button class="mm-btn dark" id="sp-pop-pri">${L3('EQUIP EFFECT','装備する','PASANG EFEK')}</button>`;
      onPrimary=()=>{ equipEffect(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    } else if(it.gachaOnly){
      actsHtml=`<button class="mm-btn dark" id="sp-pop-pri">${ipIcon('cards')} ${L3('GO TO GACHA','ガチャへ','KE GACHA')}</button>`;
      onPrimary=()=>{ close(); renderShop('gacha'); };
    } else {
      actsHtml=`<button class="mm-btn ${coins>=it.price?'dark':'ghost'}" id="sp-pop-pri">${ipIcon('coin')} ${L3('BUY','購入','BELI')} · ${spN(it.price)}</button>`;
      onPrimary=()=>{ buyEffect(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    }
  } else if(kind==='sfx'){
    let it=(typeof SFX_ITEMS!=='undefined'?SFX_ITEMS:[]).find(i=>i.id===id); if(!it){ close(); return; }
    let owned=Array.isArray(shopData.ownedSfx)?shopData.ownedSfx:['sfx_default'];
    let has=owned.includes(it.id)||!!it.auto, act=(shopData.activeSfx||'sfx_default')===it.id;
    title=it.name.toUpperCase();
    sub=L3('CLICK SFX','クリック効果音','SFX KLIK');
    col=it.color||'#121416';
    artHtml=`<span style="display:inline-flex;width:36px;height:36px;color:${col};">${ipIcon('sound')}</span>`;
    chipsHtml=`<span class="mm-chip">${ipEsc(it.model||'SFX')}</span><span class="mm-chip">${act?L3('EQUIPPED ✓','装備中 ✓','TERPASANG ✓'):has?L3('OWNED','所持','DIMILIKI'):L3('LOCKED','未所持','TERKUNCI')}</span>`
      +(it.gachaOnly?`<span class="mm-chip purple">GACHA T${it.gachaTier||1}</span>`:'');
    descHtml=ipEsc(it.desc)+`<div class="sp-prev" style="margin-top:6px;">${(it.preview||[]).join(' ')}</div>`;
    if(!has&&!it.gachaOnly) extraHtml=`<div class="sp-det-cost"><span>${L3('PURCHASE PRICE','購入価格','HARGA BELI')}</span><b>${spPrice(it.price,coins)}</b></div>`;
    actsHtml=`<button type="button" class="mm-btn ghost" id="sp-pop-test">${ipIcon('sound')} ${L3('TEST SFX','試聴','TES SFX')}</button>`;
    if(act){
      actsHtml+=`<button class="mm-btn ghost" disabled>${ipIcon('check')} ${L3('EQUIPPED','装備中','TERPASANG')}</button>`;
    } else if(has){
      actsHtml+=`<button class="mm-btn dark" id="sp-pop-pri">${L3('EQUIP SFX','装備する','PASANG SFX')}</button>`;
      onPrimary=()=>{ equipSfx(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    } else if(it.gachaOnly){
      actsHtml+=`<button class="mm-btn dark" id="sp-pop-pri">${ipIcon('cards')} ${L3('GO TO GACHA','ガチャへ','KE GACHA')}</button>`;
      onPrimary=()=>{ close(); renderShop('gacha'); };
    } else {
      actsHtml+=`<button class="mm-btn ${coins>=it.price?'dark':'ghost'}" id="sp-pop-pri">${ipIcon('coin')} ${L3('BUY','購入','BELI')} · ${spN(it.price)}</button>`;
      onPrimary=()=>{ buySfx(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    }
  } else if(kind==='special'){
    let it=EFFECT_ITEMS.find(i=>i.id===id&&i.special); if(!it){ close(); return; }
    let has=(shopData.ownedSpecialEffects||[]).includes(it.id);
    let on=has&&!!(shopData.specialEffectsOn||{})[it.id];
    let critBase=(Math.min(0.31,0.01+(globalStats.level||0)*0.001)*100).toFixed(1);
    let note=it.id==='ascend'?'▸ Works with any effect · fill bar → press ASCEND · +30% XP'
      :it.id==='glitchmode'?'▸ 15% base · 30% to +5% per answer · resets on trigger'
      :it.id==='crit'?`▸ Base ${critBase}% (max 31%) · with Ascend +8%`:'';
    title=it.name.toUpperCase();
    sub=L3('SPECIAL MODULE','スペシャルモジュール','MODUL SPESIAL');
    col=it.color||'#7a3fb0';
    artHtml=`<img src="assets/shop/effect/${it.id}.webp" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='block'"><span style="display:none;font-family:'Share Tech Mono',monospace;font-size:15px;">${it.preview.join(' ')}</span>`;
    chipsHtml=`<span class="mm-chip purple">SPECIAL</span><span class="mm-chip">${has?(on?L3('ACTIVE · ON','有効 · ON','AKTIF · ON'):L3('OFF','無効','NONAKTIF')):L3('LOCKED','未所持','TERKUNCI')}</span>`;
    descHtml=ipEsc(it.desc)+(note?`<div class="sp-det-evo" style="margin:8px 0 0;"><p>${ipEsc(note)}</p></div>`:'');
    if(!has) extraHtml=`<div class="sp-det-cost"><span>${L3('PURCHASE PRICE','購入価格','HARGA BELI')}</span><b>${spPrice(it.price,coins)}</b></div>`;
    if(has){
      actsHtml=`<button class="mm-btn dark" id="sp-pop-pri">${on?L3('DISABLE MODULE','オフにする','MATIKAN'):L3('ENABLE MODULE','オンにする','AKTIFKAN')}</button>`;
      onPrimary=()=>{ toggleSpecialEffect(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    } else {
      actsHtml=`<button class="mm-btn ${coins>=it.price?'dark':'ghost'}" id="sp-pop-pri">${ipIcon('coin')} ${L3('BUY','購入','BELI')} · ${spN(it.price)}</button>`;
      onPrimary=()=>{ buySpecialEffect(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    }
  } else if(kind==='emblem'){
    let it=EMBLEM_ITEMS.find(i=>i.id===id); if(!it){ close(); return; }
    let has=(shopData.ownedEmblems||[]).includes(it.id);
    title=it.name.toUpperCase();
    sub=L3('DIAMOND EMBLEM','ダイヤエンブレム','EMBLEM BERLIAN');
    col=it.color||'var(--mm-cyan)';
    artHtml=`<span style="display:inline-flex;width:36px;height:36px;color:${col};">${ipIcon('gem')}</span>`;
    chipsHtml=`<span class="mm-chip amber">${ipEsc(it.tag)}</span><span class="mm-chip">${ipEsc(it.buff)}</span><span class="mm-chip ${has?'green':''}">${has?L3('OWNED ✓','所持 ✓','DIMILIKI ✓'):L3('LOCKED','未所持','TERKUNCI')}</span>`;
    descHtml=ipEsc(it.desc);
    if(!has) extraHtml=`<div class="sp-det-cost"><span>${L3('PURCHASE PRICE','購入価格','HARGA BELI')}</span><b>${spPrice(it.price,coins)}</b></div>`;
    if(has){
      actsHtml=`<button class="mm-btn ghost" disabled>${ipIcon('check')} ${L3('PERMANENTLY ACTIVE','永久有効','AKTIF PERMANEN')}</button>`;
    } else {
      actsHtml=`<button class="mm-btn ${coins>=it.price?'dark':'ghost'}" id="sp-pop-pri">${ipIcon('coin')} ${L3('BUY','購入','BELI')} · ${spN(it.price)}</button>`;
      onPrimary=()=>{ buyEmblem(it.id); _spRenderItemPopupBox(ov,close,kind,id); };
    }
  } else if(kind==='upgrade'){
    let cfg=SP_UPGRADES.find(i=>i.id===id); if(!cfg){ close(); return; }
    let lvl=(shopData.upgrades&&shopData.upgrades[cfg.id])||0, maxed=lvl>=cfg.max;
    let price=maxed?0:(typeof getUpgradePrice==='function'?getUpgradePrice(cfg.id):upgradePrice(cfg.base,lvl));
    title=cfg.name;
    sub=L3('PERMANENT UPGRADE','永続アップグレード','UPGRADE PERMANEN');
    col='var(--mm-cyan)';
    artHtml=`<span style="display:inline-flex;width:36px;height:36px;color:var(--mm-ink);">${ipIcon(cfg.wm)}</span>`;
    chipsHtml=`<span class="mm-chip cyan">LV.${lvl}/${cfg.max}</span>${maxed?'<span class="mm-chip amber">★ MAX</span>':''}`;
    descHtml=ipEsc(cfg.desc);
    extraHtml=`<span class="mm-mini" style="margin:6px 0 8px;"><i style="width:${Math.round(lvl/cfg.max*100)}%"></i><b></b></span>`
      +`<div class="sp-pop-statrow">
        <div class="sp-pop-stat"><span>${L3('CURRENT','現在','SAAT INI')}</span><b>${ipEsc(cfg.effect(lvl))}</b></div>
        <div class="sp-pop-stat"><span>${L3('NEXT LEVEL','次のレベル','LEVEL BERIKUTNYA')}</span><b>${maxed?L3('MAXED','最大','MAKSIMAL'):ipEsc(cfg.effect(lvl+1))}</b></div>
      </div>`
      +(maxed?'':`<div class="sp-det-cost"><span>${L3('UPGRADE COST','強化コスト','BIAYA UPGRADE')}</span><b>${spPrice(price,coins)}</b></div>`);
    if(maxed){
      actsHtml=`<button class="mm-btn ghost" disabled>★ MAX</button>`;
    } else {
      actsHtml=`<button class="mm-btn ${coins>=price?'dark':'ghost'}" id="sp-pop-pri">${ipIcon('up')} ${L3('UPGRADE','強化','UPGRADE')} LV.${lvl+1} (${spN(price)})</button>`;
      onPrimary=()=>{ doUpgrade(cfg.id); _spRenderItemPopupBox(ov,close,kind,id); };
    }
  }

  ov.innerHTML=`<div class="kl-box sp-det-box" role="dialog" aria-modal="true" style="--tc:${col};">
    <div class="kl-box-h"><span class="kl-box-t">${title}</span><span class="kl-box-s">${sub}</span></div>
    <div class="sp-det-hero">
      <div class="sp-det-art">${artHtml}</div>
      <div class="sp-det-meta">
        <div class="sp-det-chips">${chipsHtml}</div>
        <div class="sp-det-desc">${descHtml}</div>
      </div>
    </div>
    ${extraHtml}
    <div class="kl-acts">
      ${actsHtml}
      <button class="mm-btn ghost" id="sp-pop-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button>
    </div>
  </div>`;
  let pri=ov.querySelector('#sp-pop-pri');
  if(pri&&onPrimary) pri.addEventListener('click',onPrimary);
  let tst=ov.querySelector('#sp-pop-test');
  if(tst) tst.addEventListener('click',()=>{ if(typeof previewSfx==='function') previewSfx(id); });
  ov.querySelector('#sp-pop-close').addEventListener('click',close);
}

function openShopItemPopup(kind,id){
  if(kind==='weapon'){ openWpnDetailPopup(id); return; }
  let old=document.getElementById('sp-item-popup-ov'); if(old) old.remove();
  let isJP=appLang==='jp';
  let ov=document.createElement('div');
  ov.id='sp-item-popup-ov';
  ov.className='mm-root kl-ov sp-det-ov'+(isJP?' mm-jp':'');
  let close=_ktModalAttach(ov,'spitem');
  _spRenderItemPopupBox(ov,close,kind,id);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
}

function jumpWpnTier(tier){
  if(!tier) return;
  if(shopData&&shopData.wpnTierCollapsed&&shopData.wpnTierCollapsed[tier]){
    toggleWpnTier(tier);
  }
  document.querySelectorAll('.sp-tn-btn').forEach(b=>b.classList.toggle('active',b.getAttribute('data-tn')===tier));
  let sec=document.getElementById('sp-tier-sec-'+tier);
  let right=document.getElementById('sp-wpn-right');
  if(!sec) return;
  if(right&&right.scrollHeight>right.clientHeight+4){
    let top=Math.max(0,sec.offsetTop-right.offsetTop);
    if(right.scrollTo) right.scrollTo({top,behavior:'smooth'});
    else right.scrollTop=top;
  } else if(sec.scrollIntoView){
    sec.scrollIntoView({behavior:'smooth',block:'start'});
  }
}
function spWeaponHtml(coins,isJP){
  let eq=shopData.equippedWeapon, owned=shopData.ownedWeapons;
  let crystalEquipped=eq==='crystal'&&owned.includes('crystal'), slots=shopData.crystalSlots||[];
  // — 01 ARSENAL: senjata terpasang —
  let crystalHtml=''; if(crystalEquipped){ for(let si=0;si<(wpnEvolved('crystal')?4:3);si++) crystalHtml+=_crystalSlotHtml(si,slots,owned); }
  let eItem=eq?WEAPON_ITEMS.find(i=>i.id===eq):null, top='';
  if(eItem){
    /* passive evolve: HANYA tampil di sini (Arsenal) */
    let ev=WEAPON_EVOLVE_DEF[eItem.id], evolved=wpnEvolved(eItem.id), lvl=wpnLevel(eItem.id);
    let evoHtml=ev?`<span class="sp-evo ${evolved?'on':'off'}"><b>✦ ${ipEsc(ev.name)}<i>${evolved?(isJP?'進化済み':'EVOLVED'):(isJP?'未解放':'LOCKED')}</i></b>${ipEsc(ev.desc)}`
      +(evolved?'':`<br>▸ ${isJP?'LV.3まで強化 → 進化で解放':'Upgrade to LV.3, then EVOLVE to unlock'}`)+`</span>`:'';
    top=`<div class="mm-cell"><div class="sp-card">${spArt('weapon',eItem.id)}<span class="mm-idx">EQ /</span><span class="mm-tbar"></span>
      <button class="sp-tag" data-action="unequipWeapon" aria-label="${L3('UNEQUIP','外す','LEPAS')}">${L3('UNEQUIP','外す','LEPAS')} ✕</button>
      <div class="sp-info" data-action="openWpnDetail:${eItem.id}" role="button" tabindex="0"><div class="sp-hd"><span class="sp-name">${ipEsc(eItem.name)}</span>
      <span class="sp-meta"><span class="mm-chip cyan">${L3('EQUIPPED','装備中','TERPASANG')} ✓</span><span class="mm-chip">LV.${lvl}/3</span>${crystalEquipped?`<span class="mm-chip">FX · SLOT 1–2</span>`:''}</span></div>
      <span class="sp-desc">${ipEsc(eItem.buff)}</span>${evoHtml}</div>
      ${crystalEquipped?`<div class="sp-cs-list">${crystalHtml}</div>`:''}</div></div>`;
  } else {
    top=ipTile({label:isJP?'未装備':'NO WEAPON',locked:true,wide:true,wm:'sword',sub:isJP?'武器を1つ装備できます':'ONE WEAPON CAN BE EQUIPPED'});
  }
  /* tombol setting (gear) di pojok kanan bawah kolom Arsenal → membuka popup FX CONTROL */
  let gear=`<button class="sp-gear" id="wpn-fx-open" data-action="openWpnFxPopup" aria-label="${L3('FX SETTINGS','FX設定','PENGATURAN FX')}">${ipIcon('gear')}</button>`;
  // — 03.. TIER —
  let isTiles=getShopViewMode()==='tiles';
  let n=0, tierNavBtns=[], tiers=SP_TIER_ORDER.map((tier,ti)=>{
    let items=WEAPON_ITEMS.filter(i=>i.tier===tier);
    let own=items.filter(i=>owned.includes(i.id)).length;
    let tc=WEAPON_TIERS[tier];
    tierNavBtns.push(`<button type="button" class="sp-tn-btn${ti===0?' active':''}" data-action="jumpWpnTier:${tier}" data-tn="${tier}" style="--tc:${SP_TIER_COL[tier]||'#121416'}"><b>${tier}</b><span>${L3(tc.name,SP_TIER_JP[tier],SP_TIER_ID[tier])}</span><em>${own}/${items.length}</em></button>`);
    let closed=!!(shopData.wpnTierCollapsed||{})[tier];
    let list=closed?'':items.map((it,idx)=>spWeaponCard(it,spPad(n+idx+1),coins,isJP)).join('');
    n+=items.length;
    return `<div class="sp-tier-acc${closed?' closed':''}" id="sp-tier-sec-${tier}" data-tier-acc="${tier}">`
      +spTierBanner(tier,own,items.length,items,isJP)
      +`<div class="sp-tier-w"><div class="sp-tier-i"><div class="mm-list ${isTiles?'sp-tiles-grid':'two'}" data-lazy-tier="${tier}">${list}</div></div></div>`
      +`</div>`;
  }).join('');
  return `<div class="sp-wpn-layout">
    <div class="sp-wpn-left">
      ${ipSec('01',L3('ARSENAL','アーセナル','ARSENAL'),`${owned.length}/${WEAPON_ITEMS.length}`)}
      <div class="mm-list one sp-ars">${top}${gear}</div>
      <div class="sp-wpn-tier-nav" role="navigation" aria-label="Weapon tiers">${tierNavBtns.join('')}</div>
    </div>
    <div class="sp-wpn-right" id="sp-wpn-right">${tiers}</div>
  </div>`;
}

/* ══════════ TAB: UPGRADE ══════════ */
function spUpgradeHtml(coins,isJP){
  let isTiles=getShopViewMode()==='tiles';
  let tiles=SP_UPGRADES.map((cfg,i)=>{
    let lvl=(shopData.upgrades&&shopData.upgrades[cfg.id])||0, maxed=lvl>=cfg.max;
    let price=maxed?0:(typeof getUpgradePrice==='function'?getUpgradePrice(cfg.id):upgradePrice(cfg.base,lvl));
    if(isTiles){
      let pct=Math.round(lvl/cfg.max*100);
      let chip=`<span class="sp-ct-chip">LV.${lvl}/${cfg.max}</span>`;
      let art=`<span class="sp-ct-icon">${ipIcon(cfg.wm)}</span>`;
      let foot=maxed?'★ MAX':spN(price);
      let footCls=maxed?'max':(coins<price?'short':'');
      return spCompactTile({idx:spPad(i+1),name:cfg.name,tc:'var(--mm-cyan)',dark:maxed,chip,art,bar:pct,foot,footCls,action:`openShopItemPopup:upgrade:${cfg.id}`,pulse:spPulse(cfg.id)});
    }
    return ipTile({attr:maxed?'':`data-action="doUpgrade:${cfg.id}"`,idx:spPad(i+1),label:cfg.name,wide:true,wm:cfg.wm,lv:`${lvl}/${cfg.max}`,
      sub:cfg.effect(lvl),track:Math.round(lvl/cfg.max*100),
      extra:`<span class="sp-desc">${ipEsc(cfg.desc)}</span>`+(maxed?'<span class="sp-tag static">★ MAX</span>':spTag(price,coins))+spPulse(cfg.id)});
  }).join('');
  return ipSec('01',L3('PERMANENT UPGRADES','永続アップグレード','UPGRADE PERMANEN'),`${spN(coins)}`)
    +`<div class="mm-note2">${isTiles
      ?L3('Permanent — stacks with all bonuses. Tap a tile for full stats & upgrades.','永続・全ボーナスと重複。タイルをタップして強化と詳細を表示。','Permanen — menumpuk dengan semua bonus. Ketuk tile untuk detail & naik level.')
      :L3('Permanent — stacks with all bonuses. Price doubles each level. Tap a block to buy the next level.','永続・全ボーナスと重複。レベルごとに価格が2倍。','Permanen — menumpuk dengan semua bonus. Harga berlipat 2x tiap level. Ketuk blok untuk naik level.')}</div>`
    +`<div class="mm-list ${isTiles?'sp-tiles-grid':'two'}">${tiles}</div>`;
}

/* ══════════ RENDER ══════════ */
function _spCancelSwap(){
  if(window._spTabSwapTid){ clearTimeout(window._spTabSwapTid); window._spTabSwapTid=null; }
  if(window._spViewSwapTid){ clearTimeout(window._spViewSwapTid); window._spViewSwapTid=null; }
  if(window._spSwapRaf&&typeof cancelAnimationFrame==='function'){ cancelAnimationFrame(window._spSwapRaf); window._spSwapRaf=null; }
}
function _spRunSwap(prepCls, activeCls, extraRemove, dur, tidKey){
  let rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=()=>{
    let r=document.querySelector('.sp-root');
    if(!r) return;
    r.classList.remove(prepCls);
    if(rm){ if(extraRemove&&extraRemove.length) r.classList.remove(...extraRemove); return; }
    void r.offsetWidth;
    r.classList.add(activeCls);
    window[tidKey]=setTimeout(function(){
      window[tidKey]=null;
      let r2=document.querySelector('.sp-root');
      if(!r2) return;
      r2.classList.remove(activeCls);
      if(extraRemove&&extraRemove.length) r2.classList.remove(...extraRemove);
    },dur);
  };
  if(rm||typeof requestAnimationFrame!=='function'){ start(); return; }
  window._spSwapRaf=requestAnimationFrame(function(){
    window._spSwapRaf=requestAnimationFrame(function(){
      window._spSwapRaf=null;
      start();
    });
  });
}
function renderShop(tab){
  if(!tab||tab==='ui') tab='effect';
  if(!SP_TABS.some(t=>t.id===tab)) tab='effect';
  let isJP=appLang==='jp', coins=shopData.coins||0;
  let still=!!document.querySelector('.sp-root');   // render ulang di dalam shop (beli, ganti tab, bahasa)
  let swap=still&&window._spTab!==tab;
  let vswap=!swap&&still&&window._spViewSwap; window._spViewSwap=null;
  let prevY=(document.getElementById('sp-body')||{}).scrollTop||0;   // hanya katalog yang menggulir; header/HUD/rail tetap diam
  window._spTab=tab;

  let body=tab==='sfx'?spSfxHtml(coins,isJP):tab==='diamond'?spDiamondHtml(coins,isJP):tab==='weapon'?spWeaponHtml(coins,isJP):tab==='upgrade'?spUpgradeHtml(coins,isJP):tab==='gacha'?(typeof spGachaHtml==='function'?spGachaHtml(coins,isJP):''):spEffectHtml(coins,isJP);

  let sfxList=(typeof SFX_ITEMS!=='undefined')?SFX_ITEMS:[];
  let ownedSfxCount=(shopData.ownedSfx||['sfx_default']).filter(id=>sfxList.some(s=>s.id===id)).length;
  let owned=(shopData.ownedEffects||['slash']).filter(id=>EFFECT_ITEMS.some(e=>e.id===id&&!e.special)).length
    +(shopData.ownedSpecialEffects||[]).length+(shopData.ownedEmblems||[]).length+(shopData.ownedWeapons||[]).length+ownedSfxCount;
  let total=EFFECT_ITEMS.length+EMBLEM_ITEMS.length+WEAPON_ITEMS.length+sfxList.length;
  let upLv=Object.keys(shopData.upgrades||{}).reduce((s,k)=>s+(shopData.upgrades[k]||0),0);
  let tabInfo=SP_TABS.find(t=>t.id===tab);
  let viewMode=getShopViewMode();

  let rail=SP_TABS.map((t,i)=>`<div class="mm-cell"><button class="mm-tile sp-tab${t.id===tab?' dark':''}" data-sp-tab="${t.id}" data-action="renderShop:${t.id}" aria-label="${t.en}" aria-pressed="${t.id===tab}">`
    +`<span class="mm-idx">${spPad(i+1)}</span><span class="mm-tbar"></span><span class="mm-ti sp-ti">${ipIcon(t.icon)}</span><span class="mm-label">${L3(t.en,t.jp,t.indo)}</span></button></div>`).join('');

  let from=(window._spBal==null||!still)?coins:window._spBal;
  let viewToggle=(tab!=='gacha')?`<div class="mm-seg sp-view-seg" role="group" aria-label="view mode">`
    +`<button class="${viewMode==='list'?'on':''}" data-action="setShopViewMode:list" aria-pressed="${viewMode==='list'}">${ipIcon('list')} ${L3('LIST','リスト','DAFTAR')}</button>`
    +`<button class="${viewMode==='tiles'?'on':''}" data-action="setShopViewMode:tiles" aria-pressed="${viewMode==='tiles'}">${ipIcon('grid')} ${L3('TILES','タイル','TILES')}</button>`
    +`</div>`:'';
  let hudInline=`<div class="sp-hud-inline" aria-label="${L3('Shop status','ショップ情報','Status toko')}">`
    +`<span class="sp-hi-chip dark">${ipIcon('coin')}<b class="sp-bal-n" data-from="${from}" data-to="${coins}">${spN(from)}</b></span>`
    +`<span class="sp-hi-chip"><span>${L3('OWN','所持','MILIK')}</span><b>${owned}<em>/${total}</em></b></span>`
    +`<span class="sp-hi-chip"><span>${L3('UPG','強化','UPG')}</span><b>LV.${fmtNum(upLv)}</b></span>`
    +`</div>`;
  let right=`<div class="sp-tools">${hudInline}${viewToggle}<div class="mm-seg"><button onclick="openAdminPanel()" aria-label="admin">ADM</button></div>`
    +`<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div></div>`;
  let balHtml=`<span id="sp-bal-n" class="sp-bal-n" data-from="${from}" data-to="${coins}">${spN(from)}</span>`;

  _spCancelSwap();
  let spRootEl=still&&swap?document.querySelector('.sp-root'):null;
  let spBodyEl=spRootEl?document.getElementById('sp-body'):null;
  if(spRootEl&&spBodyEl&&document.querySelector('.sp-rail')){
    // Ganti tab di tempat tanpa merobohkan header/rail (jauh lebih ringan & mulus 90 FPS)
    spRootEl.classList.add('ip-done','sp-tabswap-prep');
    spRootEl.classList.toggle('sp-mode-tiles',viewMode==='tiles');
    document.querySelectorAll('.sp-tab').forEach(btn=>{
      let on=btn.getAttribute('data-sp-tab')===tab;
      btn.classList.toggle('dark',on);
      btn.setAttribute('aria-pressed',on?'true':'false');
    });
    let vSeg=document.querySelector('.sp-view-seg');
    if(vSeg) vSeg.style.display=(tab==='gacha')?'none':'';
    spBodyEl.innerHTML=body;
    spBodyEl.scrollTop=0;
    let tk=spRootEl.querySelector('.mm-ticker');
    if(tk) tk.textContent='// PROCUREMENT // '+tabInfo.en+' //';
    window._spBal=coins;
    spBodyEl.querySelectorAll('.mm-cell,.mm-sec,.mm-panel').forEach((el,i)=>el.style.setProperty('--d',Math.min(i,9)*44+'ms'));
    _spRunSwap('sp-tabswap-prep','sp-tabswap',null,900,'_spTabSwapTid');
    window._spFlashKey=null;
    if(tab==='weapon'&&typeof _wireWeaponShopControls==='function') _wireWeaponShopControls();
    if(tab==='gacha'&&typeof _wireGachaRoster==='function') _wireGachaRoster();
    if(tab==='weapon'){
      let wpnRight=document.getElementById('sp-wpn-right');
      if(wpnRight){
        wpnRight.addEventListener('scroll',()=>{
          let curTop=wpnRight.scrollTop+wpnRight.offsetTop+24, active=SP_TIER_ORDER[0];
          SP_TIER_ORDER.forEach(tr=>{
            let sec=document.getElementById('sp-tier-sec-'+tr);
            if(sec&&sec.offsetTop<=curTop) active=tr;
          });
          document.querySelectorAll('.sp-tn-btn').forEach(b=>b.classList.toggle('active',b.getAttribute('data-tn')===active));
        },{passive:true});
      }
    }
    return;
  }
  app.innerHTML=`<div class="mm-root sp-root${isJP?' mm-jp':''}${still?' ip-done':''}${swap?' sp-tabswap-prep':''}${vswap?' sp-viewswap-prep '+vswap:''}${viewMode==='tiles'?' sp-mode-tiles':''}"><div class="mm-wrap">
    ${ipHeader({crumbL:'ANKI ATTACK / SHOP',crumbR:'INDEX',title:mmT('shop'),em:L3('ITEMS','アイテム','ITEM'),glyph:isJP?'店':'S',backId:'btn-back-shop',right:right})}
    <div class="sp-hud">
      <div class="mm-cell"><div class="sp-hc dark"><span class="mm-idx">01 /</span><span class="mm-tbar"></span><span class="sp-hn">${balHtml}</span><span class="sp-hl">${L3('COINS','コイン','KOIN')}</span><span class="mm-wm">${ipIcon('coin')}</span></div></div>
      <div class="mm-cell"><div class="sp-hc"><span class="mm-idx">02 /</span><span class="mm-tbar"></span><span class="sp-hn">${owned}<em>/${total}</em></span><span class="sp-hl">${L3('OWNED','所持','DIMILIKI')}</span><span class="mm-mini sp-hm"><i style="width:${Math.round(owned/Math.max(1,total)*100)}%"></i><b></b></span></div></div>
      <div class="mm-cell"><div class="sp-hc"><span class="mm-idx">03 /</span><span class="mm-tbar"></span><span class="sp-hn">${fmtNum(upLv)}</span><span class="sp-hl">${L3('UPGRADE LV','強化Lv','LV UPGRADE')}</span><span class="mm-wm">${ipIcon('up')}</span></div></div>
    </div>
    <div class="sp-shell"><nav class="sp-rail" aria-label="shop">${rail}</nav><section class="sp-body" id="sp-body">${body}</section></div>
    ${ipFooter('PROCUREMENT // '+tabInfo.en)}
  </div></div>`;
  window._spBal=coins;

  document.getElementById('btn-back-shop').addEventListener('click',function(){ if(typeof window._kotobaGoBack==='function') window._kotobaGoBack(); else renderMenu(); });
  document.getElementById('btn-lang-toggle').addEventListener('click',function(){ cycleAppLang(); renderShop(window._spTab); });
  ipEnter();
  spCountBalance();
  if(swap){
    document.querySelectorAll('#sp-body .mm-cell,#sp-body .mm-sec,#sp-body .mm-panel').forEach((el,i)=>el.style.setProperty('--d',Math.min(i,9)*45+'ms'));
    let sb=document.getElementById('sp-body'); if(sb) sb.scrollTop=0;   // ganti tab → katalog baru mulai dari atas
    _spRunSwap('sp-tabswap-prep','sp-tabswap',null,900,'_spTabSwapTid');
  } else if(vswap){
    document.querySelectorAll('#sp-body .mm-cell').forEach((el,i)=>el.style.setProperty('--d',Math.min(i,15)*22+'ms'));
    let sb=document.getElementById('sp-body'); if(sb) sb.scrollTop=prevY;
    _spRunSwap('sp-viewswap-prep','sp-viewswap',['to-tiles','to-list'],520,'_spViewSwapTid');
  } else if(still){ let sb=document.getElementById('sp-body'); if(sb) sb.scrollTop=prevY; }
  window._spFlashKey=null;

  if(tab==='weapon'&&typeof _wireWeaponShopControls==='function') _wireWeaponShopControls();
  if(tab==='gacha'&&typeof _wireGachaRoster==='function') _wireGachaRoster();
  if(tab==='weapon'){
    let wpnRight=document.getElementById('sp-wpn-right');
    if(wpnRight){
      wpnRight.addEventListener('scroll',()=>{
        let curTop=wpnRight.scrollTop+wpnRight.offsetTop+24, active=SP_TIER_ORDER[0];
        SP_TIER_ORDER.forEach(tr=>{
          let sec=document.getElementById('sp-tier-sec-'+tr);
          if(sec&&sec.offsetTop<=curTop) active=tr;
        });
        document.querySelectorAll('.sp-tn-btn').forEach(b=>b.classList.toggle('active',b.getAttribute('data-tn')===active));
      },{passive:true});
    }
  }
}


/* ══════════ POPUP FX CONTROL (dibuka dari tombol gear di Arsenal) ══════════ */
function openWpnFxPopup(){
  if(document.getElementById('wf-overlay')) return;
  let isJP=appLang==='jp', owned=shopData.ownedWeapons||[];
  let op=Math.round((shopData.weaponFxOpacity??1)*100), sz=Math.round((shopData.weaponFxSize??1)*100);
  let pos=v=>Math.round((v-50)/150*100);
  let fxEnabled=shopData.weaponFxEnabled||{};
  let pills=owned.length?`<div class="mm-note2" style="margin:8px 0 6px;">FX TOGGLE — ${isJP?'武器ごとに切替':'PER WEAPON'}</div><div class="mm-pills" style="margin:0 0 6px;">${owned.map(id=>{
      let w=WEAPON_ITEMS.find(x=>x.id===id);
      return `<button class="mm-pill${fxEnabled[id]!==false?' on':''}" data-wf-fx="${id}">${w?ipEsc(w.name.toUpperCase()):id}</button>`;}).join('')}</div>`:'';
  let ov=document.createElement('div'); ov.id='wf-overlay'; ov.className='mm-root kl-ov wf-ov'+(isJP?' mm-jp':'');
  ov.innerHTML=`<div class="kl-box wf-box" role="dialog" aria-modal="true" aria-label="FX CONTROL">
    <div class="kl-box-h"><span class="kl-box-t">FX CONTROL</span><span class="kl-box-s">${L3('WEAPON EFFECTS','武器エフェクト','EFEK SENJATA')}</span></div>
    <div class="sp-fxrow"><span>OPACITY</span><input type="range" class="sp-range" id="wpn-opacity-slider" min="10" max="100" value="${op}" style="background:linear-gradient(90deg,#14a8d8 ${op}%,#c1c4c1 ${op}%)"><b id="wpn-opacity-val">${op}%</b></div>
    <div class="sp-fxrow"><span>SIZE</span><input type="range" class="sp-range" id="wpn-size-slider" min="50" max="200" value="${sz}" style="background:linear-gradient(90deg,#14a8d8 ${pos(sz)}%,#c1c4c1 ${pos(sz)}%)"><b id="wpn-size-val">${sz}%</b></div>
    <button id="wpn-preview-btn" class="sp-btn sp-panel-btn"><span>${L3('PREVIEW FX','プレビュー','PRATINJAU EFEK')}</span><span>▶</span></button>
    ${pills}
    <div class="kl-acts"><button class="mm-btn dark" id="wf-close">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button></div>
  </div>`;
  let close=_ktModalAttach(ov,'wpnfx');
  let q=id=>ov.querySelector(id);
  q('#wpn-opacity-slider').addEventListener('input',function(){
    let v=parseInt(this.value); shopData.weaponFxOpacity=v/100;
    document.documentElement.style.setProperty('--wpn-fx-opacity',v/100);
    q('#wpn-opacity-val').textContent=v+'%';
    this.style.background='linear-gradient(90deg,#14a8d8 '+v+'%,#c1c4c1 '+v+'%)'; saveAll();
  });
  q('#wpn-size-slider').addEventListener('input',function(){
    let v=parseInt(this.value); shopData.weaponFxSize=v/100;
    q('#wpn-size-val').textContent=v+'%';
    this.style.background='linear-gradient(90deg,#14a8d8 '+pos(v)+'%,#c1c4c1 '+pos(v)+'%)'; saveAll();
  });
  ['mouseup','touchend','keyup'].forEach(ev=>{ ['#wpn-opacity-slider','#wpn-size-slider'].forEach(sel=>q(sel).addEventListener(ev,()=>{ if(typeof _triggerWeaponShopPreview==='function') _triggerWeaponShopPreview(); })); });
  q('#wpn-preview-btn').addEventListener('click',e=>{ e.stopPropagation(); if(typeof _triggerWeaponShopPreview==='function') _triggerWeaponShopPreview(); });
  ov.querySelectorAll('[data-wf-fx]').forEach(b=>b.addEventListener('click',()=>{
    let id=b.dataset.wfFx; if(!shopData.weaponFxEnabled) shopData.weaponFxEnabled={};
    shopData.weaponFxEnabled[id]=(shopData.weaponFxEnabled[id]===false); saveAll();
    b.classList.toggle('on',shopData.weaponFxEnabled[id]!==false);
  }));
  q('#wf-close').addEventListener('click',close);
  ov.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  setTimeout(()=>{ let b=q('#wf-close'); if(b) b.focus({preventScroll:true}); },60);
}

/* ══════════ AKSI BELI / PASANG ══════════ */
function buyEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id); if(!item) return;
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price;
  if(!shopData.ownedEffects) shopData.ownedEffects=["highlight"];
  if(!shopData.ownedEffects.includes(id)) shopData.ownedEffects.push(id);
  if(id==="slash") shopData.slashBought=true;
  shopData.activeEffect=id; saveAll();
  showShopToast(`✓ ${item.name} EQUIPPED`);
  setTimeout(()=>showSlashEffect(),200);
  renderShop("effect");
}
function equipEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id); if(!item) return;
  shopData.activeEffect=id; saveAll();
  showShopToast(`✓ ${item.name} EQUIPPED`);
  setTimeout(()=>showSlashEffect(),200);
  renderShop("effect");
}
function previewSfx(id){
  if(typeof _SFX!=='undefined'&&_SFX.previewClick) _SFX.previewClick(id||'sfx_default');
}
function buySfx(id){
  let list=(typeof SFX_ITEMS!=='undefined')?SFX_ITEMS:[];
  let item=list.find(i=>i.id===id); if(!item||item.gachaOnly) return;
  if(!Array.isArray(shopData.ownedSfx)) shopData.ownedSfx=["sfx_default"];
  if(shopData.ownedSfx.includes(id)){ equipSfx(id); return; }
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price;
  shopData.ownedSfx.push(id);
  shopData.activeSfx=id; saveAll();
  previewSfx(id);
  showShopToast(`✓ ${item.name} EQUIPPED`);
  renderShop("sfx");
}
function equipSfx(id){
  let list=(typeof SFX_ITEMS!=='undefined')?SFX_ITEMS:[];
  let item=list.find(i=>i.id===id); if(!item) return;
  if(!item.auto&&(!Array.isArray(shopData.ownedSfx)||!shopData.ownedSfx.includes(id))) return;
  shopData.activeSfx=id; saveAll();
  previewSfx(id);
  showShopToast(`✓ ${item.name} EQUIPPED`);
  renderShop("sfx");
}
function buySpecialEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id&&i.special); if(!item) return;
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price;
  if(!shopData.ownedSpecialEffects) shopData.ownedSpecialEffects=[];
  if(!shopData.ownedSpecialEffects.includes(id)) shopData.ownedSpecialEffects.push(id);
  if(!shopData.specialEffectsOn) shopData.specialEffectsOn={};
  shopData.specialEffectsOn[id]=true;
  shopData.activeSpecialEffect=id; shopData.specialEffectOn=true; // legacy compat
  saveAll();
  showShopToast(`◈ ${item.name} UNLOCKED`);
  renderShop("effect");
}
function toggleSpecialEffect(id){
  let item=EFFECT_ITEMS.find(i=>i.id===id&&i.special); if(!item) return;
  if(!(shopData.ownedSpecialEffects&&shopData.ownedSpecialEffects.includes(id))) return;
  if(!shopData.specialEffectsOn) shopData.specialEffectsOn={};
  shopData.specialEffectsOn[id]=!shopData.specialEffectsOn[id];
  shopData.specialEffectOn=!!shopData.specialEffectsOn["ascend"]; // sinkronkan field lama
  saveAll();
  showShopToast(`◈ ${item.name} ${shopData.specialEffectsOn[id]?'ENABLED':'DISABLED'}`);
  renderShop("effect");
}
function unlockDiamond(){
  if(shopData.diamondUnlocked){ renderShop("diamond"); return; }
  if(shopData.coins<DIAMOND_UNLOCK_PRICE){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=DIAMOND_UNLOCK_PRICE; shopData.diamondUnlocked=true; saveAll();
  showShopToast("◈ DIAMOND SECTION UNLOCKED");
  renderShop("diamond");
}
function upgradeCrown(){
  if(!isCrownSectionUnlocked()){ showShopToast("⚠ UNLOCK ALL DIAMOND EMBLEMS FIRST","#cc4444"); return; }
  let cost=crownUpgradeCost(shopData.crownLevel||0);
  if((shopData.coins||0)<cost.coin){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  if((shopData.crownKotobaBank||0)<cost.kotoba){ showShopToast("⚠ NOT ENOUGH CORRECT ANSWERS BANKED","#cc4444"); return; }
  shopData.coins-=cost.coin; shopData.crownKotobaBank-=cost.kotoba;
  shopData.crownLevel=(shopData.crownLevel||0)+1; saveAll();
  showShopToast(`◈ CROWN TITLE — LV.${shopData.crownLevel}`);
  renderShop("diamond");
}
function buyEmblem(id){
  let item=EMBLEM_ITEMS.find(i=>i.id===id); if(!item) return;
  if(!shopData.diamondUnlocked){ showShopToast("⚠ UNLOCK DIAMOND FIRST","#cc4444"); return; }
  if(shopData.ownedEmblems.includes(id)){ showShopToast("◈ ALREADY OWNED"); return; }
  if(shopData.coins<item.price){ showShopToast("⚠ NOT ENOUGH COINS","#cc4444"); return; }
  shopData.coins-=item.price; shopData.ownedEmblems.push(id);
  shopData.activeEmblems[id]=true; // aktif otomatis saat dibeli
  saveAll();
  showShopToast(`◈ ${item.name} ACQUIRED`);
  renderShop("diamond");
}
function toggleEmblem(id){
  let item=EMBLEM_ITEMS.find(i=>i.id===id);
  if(!item||!shopData.ownedEmblems.includes(id)) return;
  if(!shopData.activeEmblems) shopData.activeEmblems={};
  shopData.activeEmblems[id]=!shopData.activeEmblems[id]; saveAll();
  showShopToast(`◈ ${item.name} ${shopData.activeEmblems[id]?'ENABLED':'DISABLED'}`);
  renderShop("diamond");
}
