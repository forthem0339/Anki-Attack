/* Dipindah dari systems/words-srs.js: dipakai oleh core/state.js saat load, jadi harus dimuat lebih awal.
   (Di file asli semua `function` otomatis ter-hoist; setelah dipecah urutan load jadi penting.) */
/* ── CORE SCORE SYSTEM ──
   Range 0–50, starts at 20 (neutral).
   Correct answer → +1, Wrong answer → -2 (min 0, max 50).
   Score ≥ 37 = "Core Mastered" (kotoba mastered via Core Data), ≤ 10 = "Critical Weakness".
   A word is called "Core Data Kotoba" once it has been seen (coreScore !== 20 initial or has correct/wrong).
   Point multiplier: streak of 3+ correct = ×2; streak of 6+ = ×3. Resets on wrong.
*/
function getCoreScore(w){ return typeof w.coreScore==='number'?w.coreScore:20; }
function isCoreDataKotoba(w){ return (w.correct||0)+(w.wrong||0)>0; }
/* A word is "Mastered" when coreScore reaches 37–50 (Core Data Mastery threshold) */
function isMasteredKotoba(w){ return getCoreScore(w)>=37; }
/* A word is "Easy" once it's out of the struggling zone (SOLID tier, 25–36) but not fully mastered yet */
function isEasyKotoba(w){ let s=getCoreScore(w); return s>=25&&s<37; }
function getCoreLabel(score){
  if(score>=37) return {label:'MASTERED', color:'#3a9a5c',  icon:'◆'}; // green
  if(score>=25) return {label:'SOLID',    color:'#3a72b0',  icon:'◈'}; // blue
  if(score>=15) return {label:'LEARNING', color:'var(--text)', icon:'◇'}; // default
  return              {label:'CRITICAL',  color:'#c94040',  icon:'▼'}; // red
}
