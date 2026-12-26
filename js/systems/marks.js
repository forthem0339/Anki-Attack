/* ══════════════════════════════════════════════════════════
   MARKS (4 MODELS: MARK · MEDIUM · HARD · SIMILAR) + TOAST
   Bisa diatur saat In-Game, di Word List (Step Select),
   dan di Kotoba List (Vocab Database).
   ══════════════════════════════════════════════════════════ */

const MARK_TYPES = {
  mark:    { id: 'mark',    icon: '★', short: 'MARK', en: 'MARK',    jp: 'マーク', cls: 'mk-mark',    color: '#d48a10' },
  medium:  { id: 'medium',  icon: '◈', short: 'MED',  en: 'MEDIUM',  jp: '中級',   cls: 'mk-medium',  color: '#0f86ad' },
  hard:    { id: 'hard',    icon: '▲', short: 'HARD', en: 'HARD',    jp: '難語',   cls: 'mk-hard',    color: '#c93838' },
  similar: { id: 'similar', icon: '≈', short: 'SIM',  en: 'SIMILAR', jp: '類似',   cls: 'mk-similar', color: '#7a42b8' }
};
const MARK_ORDER = ['mark', 'medium', 'hard', 'similar'];

function normalizeMark(val){
  if(!val) return false;
  if(val === true || val === 'mark') return 'mark';
  if(MARK_TYPES[val]) return val;
  return 'mark';
}

function getMarkInfo(val){
  const k = normalizeMark(val);
  return k ? MARK_TYPES[k] : null;
}

function getWordMark(kanji){
  if(!kanji) return false;
  if(typeof currentWord !== 'undefined' && currentWord && currentWord.kanji === kanji && currentWord.mark){
    return normalizeMark(currentWord.mark);
  }
  for(let pn of Object.keys(profiles || {})){
    let p = profiles[pn];
    let w = (p && p.words || []).find(x => x.kanji === kanji);
    if(w && w.mark) return normalizeMark(w.mark);
  }
  return false;
}

function isWordMarked(kanji, specificType){
  const m = getWordMark(kanji);
  if(!m) return false;
  if(specificType && specificType !== 'all') return m === specificType;
  return true;
}

function setWordMark(kanji, markVal){
  const norm = normalizeMark(markVal);
  let changed = false;
  for(let pn of Object.keys(profiles || {})){
    let p = profiles[pn];
    let w = (p && p.words || []).find(x => x.kanji === kanji);
    if(w){ w.mark = norm; changed = true; }
  }
  if(typeof currentWord !== 'undefined' && currentWord && currentWord.kanji === kanji){
    currentWord.mark = norm;
  }
  if(changed && typeof saveAll === 'function') saveAll();
  return norm;
}

function toggleWordMark(kanji, targetType){
  const want = normalizeMark(targetType || 'mark');
  const cur = getWordMark(kanji);
  const next = (cur === want) ? false : want;
  setWordMark(kanji, next);
  return next;
}

/* Badge kecil di samping kanji pada baris daftar kata */
function markBadgeHtml(markVal){
  const info = getMarkInfo(markVal);
  if(!info) return '';
  return `<em class="bf-star ${info.cls}" title="${info.en}">${info.icon}<i>${info.short}</i></em>`;
}

/* Deret 4 tombol pilihan mark untuk detail kata (Word List & Kotoba List) */
function markSelectorHtml(kanji, extraCls){
  const cur = getWordMark(kanji);
  const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
  const kEsc = String(kanji || '').replace(/"/g, '&quot;');
  return `<div class="mk-bar ${extraCls || ''}" data-mk-kanji="${kEsc}" role="group" aria-label="${isJP ? 'マーク種別' : 'Mark type'}">`
    + MARK_ORDER.map(k => {
        const m = MARK_TYPES[k];
        const on = cur === k;
        return `<button type="button" class="mk-pill ${m.cls}${on ? ' on' : ''}" data-mk-type="${k}" aria-pressed="${on}">`
          + `<b>${m.icon}</b><span>${isJP ? m.jp : m.en}</span></button>`;
      }).join('')
    + `</div>`;
}

/* Toast industrial gelap bergaya panel (.kl-toast) */
function _showToast(msg, color){
  document.querySelectorAll('.kl-toast').forEach(el => el.remove());
  const isLong = String(msg || '').length > 26;
  const t = document.createElement('div');
  t.className = 'kl-toast' + (isLong ? ' bk-long' : '');
  t.textContent = msg;
  if(color){
    if(/d42b2b|c93838|cc4444|red/i.test(String(color))) t.setAttribute('data-tone', 'err');
    else t.style.borderLeftColor = color;
  }
  document.body.appendChild(t);
  setTimeout(() => { if(t.parentNode) t.remove(); }, isLong ? 4250 : 2050);
}
