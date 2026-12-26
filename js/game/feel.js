/* ══════════════════════════════════════════════════════════════
   RASA GAME: getar (haptic) + shortcut keyboard pilihan ganda
   - kotobaHaptic(benar?) dipanggil dari checkTyping/checkChoice. Matikan: KOTOBA_HAPTIC=false.
   - Pilihan ganda: tekan 1–9 atau A–F untuk memilih jawaban (diabaikan saat mengetik di kolom input).
   ══════════════════════════════════════════════════════════════ */
const KOTOBA_HAPTIC = true;
let _lastHapticAt = 0;

function kotobaHaptic(ok){
  if(!KOTOBA_HAPTIC)return;
  const now = performance.now ? performance.now() : Date.now();
  if(now - _lastHapticAt < 55) return; // cegah antrean bridge haptic saat tap cepat
  _lastHapticAt = now;
  try{
    const H=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.Haptics;
    if(H&&H.impact){ H.impact({style:ok?'LIGHT':'MEDIUM'}); return; }
    if(navigator.vibrate) navigator.vibrate(ok?12:[30,40,30]);
  }catch(e){}
}

document.addEventListener('keydown',function(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!window._gameActive||(typeof isLocked!=='undefined'&&isLocked))return;
  const t=e.target; if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
  const btns=Array.from(document.querySelectorAll('.choiceBtn')).filter(b=>!b.disabled);
  if(!btns.length)return;
  const wrap=document.getElementById('choice-options-wrap'); if(wrap&&wrap.classList.contains('hidden'))return;
  let idx=-1; const k=e.key.toLowerCase();
  if(/^[1-9]$/.test(k))idx=parseInt(k,10)-1; else if(/^[a-f]$/.test(k))idx=k.charCodeAt(0)-97;
  const b=btns.find(x=>parseInt(x.getAttribute('data-idx'),10)===idx);
  if(b){e.preventDefault();b.click();}
});
