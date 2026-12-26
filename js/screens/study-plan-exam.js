/* ══════════════════════════════════════════════════════════════════
   STUDY PLAN EXAM ENGINE — ANKI ATTACK (Industrial Instrument Panel)
   - Exam Hub dengan 3 Test Bertahap:
     Test 1 (Kanji ➔ Hiragana), Test 2 (Hiragana ➔ Kanji), Test 3 (Kanji ➔ Arti)
   - Tiap Test ditekan membuka animasi Daftar Bagian per 100 soal:
     Bagian 1 (1–100), Bagian 2 (101–200), dst.
   - Bagian selesai ➔ kembali ke menu Exam Hub, Bagian 1 dikunci, lanjut Bagian 2.
   - Semua bagian di Test 1 selesai & akumulasi ≥ 70% ➔ Test 1 dikunci/selesai,
     lanjut membuka Test 2, dst. Jika < 70% ➔ langsung dinyatakan gagal (Survival Zone).
   - THE LAST BOSS: 75% total kosakata, jenis soal acak, dibagi per 100 bagian (Blind Mode).
   ══════════════════════════════════════════════════════════════════ */

(function(window){
  'use strict';

  const PART_SIZE = 100;
  let _activeQuiz = null; // state sesi pengerjaan 1 bagian

  function _exL(en, jp){
    return (typeof appLang !== 'undefined' && appLang === 'jp') ? jp : en;
  }

  function _resolveWordMap(plan){
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    const map = new Map();
    if(p && Array.isArray(p.words)){
      p.words.forEach(w => { if(w && w.kanji) map.set(w.kanji, w); });
    }
    return map;
  }

  function _buildExamProgress(plan, milestone){
    const isFinalBoss = !!milestone.isFinalBoss;
    const words = window.StudyPlanCore.getExamWords(plan, isFinalBoss);
    const kanjiList = words.map(w => w.kanji);

    function makeParts(list){
      const parts = [];
      for(let i = 0; i < list.length; i += PART_SIZE){
        const slice = list.slice(i, i + PART_SIZE);
        parts.push({
          idx: parts.length,
          startNum: i + 1,
          endNum: i + slice.length,
          words: slice,
          completed: false,
          correct: 0,
          total: slice.length
        });
      }
      return parts;
    }

    if(isFinalBoss){
      return {
        milestoneId: milestone.id,
        isFinalBoss: true,
        totalWords: kanjiList.length,
        openTestIdx: 0,
        tests: [
          {
            id: 1,
            type: 'mixed',
            titleEn: 'FINAL TEST · BLIND EVALUATION',
            titleJp: '最終試験 · ブラインド評価',
            subEn: '75% of all plan kotoba · Mixed Game Types (Score revealed at the end)',
            subJp: '全単語の75%からランダム出題 · ブラインドモード（結果は最後に発表）',
            status: 'active', // 'locked' | 'active' | 'passed' | 'failed'
            scorePct: null,
            parts: makeParts(kanjiList)
          }
        ]
      };
    }

    function shuffleCopy(arr){
      const a = [...arr];
      for(let i = a.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    return {
      milestoneId: milestone.id,
      isFinalBoss: false,
      totalWords: kanjiList.length,
      openTestIdx: 0,
      tests: [
        {
          id: 1,
          type: 'kanji-hira',
          titleEn: 'SUB-TEST 1 · KANJI ➔ HIRAGANA',
          titleJp: 'サブテスト 1 · 漢字 ➔ ひらがな',
          subEn: 'Multiple Choice · Minimum 70% accumulated score to pass',
          subJp: '四択問題 · 合計70%以上で合格',
          status: 'active',
          scorePct: null,
          parts: makeParts(shuffleCopy(kanjiList))
        },
        {
          id: 2,
          type: 'hira-kanji',
          titleEn: 'SUB-TEST 2 · HIRAGANA ➔ KANJI',
          titleJp: 'サブテスト 2 · ひらがな ➔ 漢字',
          subEn: 'Multiple Choice · Unlocks after Sub-Test 1 passes (≥70%)',
          subJp: '四択問題 · サブテスト1合格後に解放 (≥70%)',
          status: 'locked',
          scorePct: null,
          parts: makeParts(shuffleCopy(kanjiList))
        },
        {
          id: 3,
          type: 'kanji-arti',
          titleEn: 'SUB-TEST 3 · KANJI ➔ MEANING',
          titleJp: 'サブテスト 3 · 漢字 ➔ 意味',
          subEn: 'Multiple Choice · Unlocks after Sub-Test 2 passes (≥70%)',
          subJp: '四択問題 · サブテスト2合格後に解放 (≥70%)',
          status: 'locked',
          scorePct: null,
          parts: makeParts(shuffleCopy(kanjiList))
        }
      ]
    };
  }

  /* ──────────────────────────────────────────────────────────
     ENTRY POINT: BUKA EXAM HUB (DAFTAR 3 TEST & BAGIAN PER 100)
     ────────────────────────────────────────────────────────── */

  function startExam(plan, milestone){
    if(!plan || !milestone) return;

    const words = window.StudyPlanCore.getExamWords(plan, !!milestone.isFinalBoss);
    if(words.length === 0){
      if(typeof _showToast === 'function'){
        _showToast(_exL('No words available for exam yet!', '試験用の単語がまだありません！'), '#d42b2b');
      }
      return;
    }

    if(!milestone.examProgress || !Array.isArray(milestone.examProgress.tests) || milestone.examProgress.totalWords !== words.length){
      const prog = _buildExamProgress(plan, milestone);
      window.StudyPlanCore.saveMilestoneExamProgress(plan.id, milestone.id, prog);
    }

    if(typeof window._kotobaPushGameMarker === 'function'){
      window._kotobaPushGameMarker();
    }
    window._spExamActive = true;
    _activeQuiz = null;

    renderExamHub(plan.id, milestone.id);
  }

  /* ──────────────────────────────────────────────────────────
     RENDER EXAM HUB (3 TEST ACCORDION + BAGIAN PER 100 SOAL)
     ────────────────────────────────────────────────────────── */

  function renderExamHub(planId, milestoneId){
    const core = window.StudyPlanCore;
    const plan = core.getAllPlans().find(p => p.id === planId) || core.getActivePlan();
    if(!plan) return;
    const milestone = plan.milestones.find(m => m.id === milestoneId);
    if(!milestone || !milestone.examProgress) return;

    const prog = milestone.examProgress;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';

    const head = ipHeader({
      crumbL: 'ANKI ATTACK / STUDY PLAN / EXAM HUB',
      crumbR: `${plan.levelKey.toUpperCase()} · ${milestone.isFinalBoss ? 'FINAL TEST' : milestone.percent + '%'}`,
      title: milestone.isFinalBoss ? _exL('FINAL', '最終') : _exL('TEST', 'テスト'),
      em: milestone.isFinalBoss ? _exL('TEST', '試験') : `${milestone.id}`,
      glyph: milestone.isFinalBoss ? 'F' : 'T',
      backId: 'btn-spex-back',
      right: `<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
    });

    const testsHtml = prog.tests.map((tst, tIdx) => {
      const isLocked = tst.status === 'locked';
      const isPassed = tst.status === 'passed';
      const isActive = tst.status === 'active';
      const isOpen = prog.openTestIdx === tIdx && !isLocked;

      const doneParts = tst.parts.filter(p => p.completed).length;
      const totalParts = tst.parts.length;

      // Cari bagian aktif pertama yang belum selesai
      const firstUnfinishedIdx = tst.parts.findIndex(p => !p.completed);

      let badgeHtml = '';
      if(isPassed){
        badgeHtml = `<span class="mm-chip green">✓ ${_exL('PASSED', '合格')} · ${tst.scorePct}%</span>`;
      } else if(isLocked){
        badgeHtml = `<span class="mm-chip">🔒 ${_exL('LOCKED', 'ロック')}</span>`;
      } else {
        badgeHtml = `<span class="mm-chip cy">${doneParts}/${totalParts} ${_exL('PARTS', 'パート')}</span>`;
      }

      const partsHtml = isOpen ? `
        <div class="spex-parts">
          ${tst.parts.map((pt, pIdx) => {
            const pCompleted = pt.completed;
            const pCurrent = (pIdx === firstUnfinishedIdx) && isActive;
            const pLocked = !pCompleted && !pCurrent;
            const partTitle = _exL(
              `PART ${pIdx + 1} (${pt.startNum}–${pt.endNum})`,
              `パート ${pIdx + 1} (${pt.startNum}–${pt.endNum})`
            );
            const partSub = pCompleted
              ? (prog.isFinalBoss
                  ? _exL('Completed · Score hidden (Blind Mode)', '完了 · スコア非表示（ブラインド）')
                  : _exL(`Completed · ${pt.correct}/${pt.total} Correct (${Math.round((pt.correct / Math.max(1, pt.total)) * 100)}%)`, `完了 · ${pt.correct}/${pt.total} 正解 (${Math.round((pt.correct / Math.max(1, pt.total)) * 100)}%)`))
              : (pCurrent
                  ? _exL(`${pt.total} Questions · Ready to start`, `${pt.total}問 · 開始可能`)
                  : _exL(`Finish Part ${pIdx} first to unlock`, `先にパート${pIdx}を完了してください`));

            return `
              <button type="button" class="spex-part ${pCompleted ? 'done' : ''} ${pCurrent ? 'cur' : ''} ${pLocked ? 'locked' : ''}" data-tidx="${tIdx}" data-pidx="${pIdx}" style="--i:${pIdx}">
                <span class="spex-pn">${String(pIdx + 1).padStart(2, '0')}</span>
                <span class="spex-pm">
                  <b>${ipEsc(partTitle)}</b>
                  <i>${ipEsc(partSub)}</i>
                </span>
                <span class="spex-ps">
                  ${pCompleted
                    ? `🔒 ${_exL('LOCKED · DONE', '完了・ロック')}`
                    : (pCurrent ? `▶ ${_exL('START', '開始')}` : `🔒 ${_exL('LOCKED', 'ロック')}`)}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      ` : '';

      return `
        <div class="mm-cell">
          <div class="spex-card ${isPassed ? 'passed' : ''} ${isLocked ? 'locked' : ''} ${isOpen ? 'open' : ''}">
            <button type="button" class="spex-head" data-tidx="${tIdx}" aria-expanded="${isOpen}">
              <div class="spex-hl">
                <div class="spex-hk">${prog.isFinalBoss ? 'FT / FINAL TEST' : `ST${tIdx + 1} / SUB-TEST ${tIdx + 1} OF 3`}</div>
                <div class="spex-ht">${ipEsc(isJP ? tst.titleJp : tst.titleEn)}</div>
                <div class="spex-hs">${ipEsc(isJP ? tst.subJp : tst.subEn)}</div>
              </div>
              <div class="spex-hr">
                ${badgeHtml}
                <span class="spex-chev">${isLocked ? '' : (isOpen ? '▾' : '▸')}</span>
              </div>
            </button>
            ${partsHtml}
          </div>
        </div>
      `;
    }).join('');

    const app = document.getElementById('app') || document.body;
    app.innerHTML = `<div class="mm-root ip-root${isJP ? ' mm-jp' : ''}"><div class="mm-wrap">
      ${head}
      <div class="mm-callout">
        <b>⚡ ${ipEsc(milestone.title.toUpperCase())} (${prog.totalWords} ${_exL('WORDS', '語')})</b><br>
        ${prog.isFinalBoss
          ? _exL('Complete all parts in order. Each completed part is locked as a rest checkpoint. Pass threshold: 70%.', 'すべてのパートを順番に完了してください。完了したパートはロックされます。合格基準：70%。')
          : _exL('Tap the active Test to view its 100-word parts. Each finished part is locked. Reach ≥70% across all parts of a Test to unlock the next Test!', 'アクティブなテストをタップして100問ごとのパートを表示します。完了したパートはロックされます。合計70%以上で次のテストが解放されます！')}
      </div>
      ${ipSec('01', _exL('EXAM STAGES & PARTS', '試験ステージ＆パート'), `${prog.tests.filter(x => x.status === 'passed').length}/${prog.tests.length} ${_exL('CLEARED', 'クリア')}`)}
      <div class="spex-list">${testsHtml}</div>
      ${ipFooter('STUDY PLAN // EXAM HUB')}
    </div></div>`;

    if(typeof ipEnter === 'function') ipEnter();

    document.getElementById('btn-spex-back').addEventListener('click', () => {
      window._spExamActive = false;
      _activeQuiz = null;
      if(typeof window._kotobaResetTo === 'function') window._kotobaResetTo('renderStudyPlanHub');
      else if(typeof renderStudyPlanHub === 'function') renderStudyPlanHub();
    });

    document.getElementById('btn-lang-toggle').addEventListener('click', () => {
      cycleAppLang();
      renderExamHub(planId, milestoneId);
    });

    app.querySelectorAll('.spex-head').forEach(btn => {
      btn.addEventListener('click', function(){
        const tIdx = parseInt(this.getAttribute('data-tidx'), 10);
        const tst = prog.tests[tIdx];
        if(!tst) return;
        if(tst.status === 'locked'){
          if(typeof _showToast === 'function'){
            _showToast(_exL(`Locked! Finish Test ${tIdx} with ≥70% first.`, `ロック中！先にテスト${tIdx}を70%以上でクリアしてください。`), '#d42b2b');
          }
          return;
        }
        prog.openTestIdx = (prog.openTestIdx === tIdx) ? -1 : tIdx;
        core.saveMilestoneExamProgress(plan.id, milestone.id, prog);
        renderExamHub(plan.id, milestone.id);
      });
    });

    app.querySelectorAll('.spex-part').forEach(btn => {
      btn.addEventListener('click', function(){
        const tIdx = parseInt(this.getAttribute('data-tidx'), 10);
        const pIdx = parseInt(this.getAttribute('data-pidx'), 10);
        const tst = prog.tests[tIdx];
        if(!tst) return;
        const pt = tst.parts[pIdx];
        if(!pt) return;

        if(pt.completed){
          if(typeof _showToast === 'function'){
            _showToast(_exL('This part is already completed and locked!', 'このパートは完了済みのためロックされています！'), '#4d5250');
          }
          return;
        }
        if(tst.status === 'passed'){
          if(typeof _showToast === 'function'){
            _showToast(_exL('This test is already passed!', 'このテストは既に合格しています！'), '#1f7a45');
          }
          return;
        }
        const firstUnfinishedIdx = tst.parts.findIndex(p => !p.completed);
        if(pIdx !== firstUnfinishedIdx){
          if(typeof _showToast === 'function'){
            _showToast(_exL(`Locked! Complete Part ${firstUnfinishedIdx + 1} first.`, `ロック中！先にパート${firstUnfinishedIdx + 1}を完了してください。`), '#d42b2b');
          }
          return;
        }
        startPartQuiz(plan, milestone, tIdx, pIdx);
      });
    });
  }

  /* ──────────────────────────────────────────────────────────
     MULAI PENGERJAAN 1 BAGIAN (MAKS 100 SOAL)
     ────────────────────────────────────────────────────────── */

  function startPartQuiz(plan, milestone, testIdx, partIdx){
    const prog = milestone.examProgress;
    const tst = prog.tests[testIdx];
    const pt = tst.parts[partIdx];
    const wordMap = _resolveWordMap(plan);
    const allExamWords = window.StudyPlanCore.getExamWords(plan, !!milestone.isFinalBoss);

    const gameTypes = ['kanji-hira', 'hira-kanji', 'kanji-arti'];
    const questions = [];

    pt.words.forEach((kanji, idx) => {
      const w = wordMap.get(kanji);
      if(!w) return;
      const qType = tst.type === 'mixed' ? gameTypes[Math.floor(Math.random() * gameTypes.length)] : tst.type;
      questions.push({
        word: w,
        type: qType,
        userAnswer: null,
        isCorrect: false
      });
    });

    if(questions.length === 0){
      if(typeof _showToast === 'function') _showToast(_exL('No questions in this part.', '問題がありません。'), '#d42b2b');
      return;
    }

    _activeQuiz = {
      planId: plan.id,
      milestoneId: milestone.id,
      testIdx: testIdx,
      partIdx: partIdx,
      partLabel: `PART ${partIdx + 1} (${pt.startNum}–${pt.endNum})`,
      testTitle: _exL(tst.titleEn, tst.titleJp),
      blindMode: !!prog.isFinalBoss,
      allWordsPool: allExamWords,
      questions: questions,
      currentIndex: 0
    };

    renderQuestionScreen();
  }

  function getTargetAnswer(w, type){
    if(!w) return '';
    if(type === 'kanji-hira') return w.hira || w.kanji;
    if(type === 'hira-kanji') return w.kanji;
    if(type === 'kanji-arti') return w.arti || w.hira;
    return w.arti || w.kanji;
  }

  function getPromptText(w, type){
    if(!w) return '';
    if(type === 'kanji-hira') return w.kanji;
    if(type === 'hira-kanji') return w.hira;
    if(type === 'kanji-arti') return w.kanji;
    return w.kanji;
  }

  function getOptionsForQuestion(q, allWords){
    const correct = getTargetAnswer(q.word, q.type);
    const options = [correct];
    const pool = (allWords || []).filter(w => w && w.kanji !== q.word.kanji);
    for(let i = pool.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for(let w of pool){
      if(options.length >= 4) break;
      const ans = getTargetAnswer(w, q.type);
      if(ans && !options.includes(ans)) options.push(ans);
    }
    for(let i = options.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return options;
  }

  function renderQuestionScreen(){
    const qz = _activeQuiz;
    if(!qz) return;

    const q = qz.questions[qz.currentIndex];
    const totalQ = qz.questions.length;
    const curNum = qz.currentIndex + 1;
    const options = getOptionsForQuestion(q, qz.allWordsPool);
    const prompt = getPromptText(q.word, q.type);

    const typeDesc = q.type === 'kanji-hira'
      ? _exL('KANJI ➔ HIRAGANA', '漢字 ➔ ひらがな')
      : (q.type === 'hira-kanji' ? _exL('HIRAGANA ➔ KANJI', 'ひらがな ➔ 漢字') : _exL('KANJI ➔ MEANING', '漢字 ➔ 意味'));

    const pct = Math.round(((curNum - 1) / Math.max(1, totalQ)) * 100);
    const segHtml = totalQ <= 40
      ? '<span class="gm-segs">' + Array.from({length: totalQ}, (_, i) => `<i class="${i < curNum - 1 ? 'on' : (i === curNum - 1 ? 'cur' : '')}"></i>`).join('') + '</span>'
      : `<span class="mm-mini gm-prog"><i style="width:${pct}%"></i><b></b></span>`;

    const two = (typeof _gmTwoCols === 'function') ? _gmTwoCols(options.length) : (options.length >= 2 && options.length % 2 === 0);
    const btnsHtml = options.map((opt, i) => `
      <div class="mm-cell" style="--i:${i}">
        <button class="choiceBtn gm-opt sp-exam-opt-btn" data-ans="${encodeURIComponent(opt)}" data-k="${'ABCD'[i]}" style="font-size:${typeof choiceFontSize === 'function' ? choiceFontSize(opt.length, two) : '18px'};">${ipEsc(opt)}</button>
      </div>
    `).join('');

    const app = document.getElementById('app') || document.body;
    app.innerHTML = `<div class="mm-root gm-root ip-done gm-live"><div class="mm-wrap">
      <div class="mm-crumb"><span>ANKI ATTACK / EXAM / ${ipEsc(qz.partLabel)}</span><span>PASS ≥70%</span></div>
      <div class="gm-hud mm-toolbar">
        <div class="mm-seg"><button class="back" id="btn-abort-part">◄ ${_exL('BACK TO EXAM HUB', '試験メニューへ')}</button></div>
        <div class="gm-cnt"><b>${String(curNum).padStart(2, '0')}</b><span>/ ${totalQ}</span></div>
        <div class="gm-lvl"><b>${ipEsc(qz.partLabel)}</b><span>${qz.blindMode ? 'BLIND MODE' : 'TEST ' + (qz.testIdx + 1)}</span></div>
      </div>
      ${segHtml}
      <div class="gm-board">
        <div class="mm-cell gm-cellq">
          <div class="gm-card">
            <div class="gm-st-top">
              <span class="gm-k">01 / ${ipEsc(typeDesc)}</span>
              <span class="gm-st-chips">
                <span class="mm-chip ${qz.blindMode ? 'red' : 'cy'}">${ipEsc(qz.partLabel)}</span>
              </span>
            </div>
            <div class="gm-q">${ipEsc(prompt)}</div>
            <span class="mm-wm">${ipIcon('target')}</span>
          </div>
        </div>
        <div class="gm-ans">
          <div class="gm-opts${two ? ' two' : ''}">${btnsHtml}</div>
        </div>
      </div>
      ${ipFooter(`${qz.testTitle} // ${qz.partLabel}`)}
    </div></div>`;

    if(typeof _gmFitAll === 'function') _gmFitAll();

    document.getElementById('btn-abort-part').addEventListener('click', exitExam);

    document.querySelectorAll('.sp-exam-opt-btn').forEach(btn => {
      btn.addEventListener('click', function(){
        if(typeof _SFX !== 'undefined' && _SFX.click) _SFX.click();
        const selected = decodeURIComponent(this.getAttribute('data-ans'));
        handlePartAnswer(selected);
      });
    });
  }

  function handlePartAnswer(ans){
    const qz = _activeQuiz;
    if(!qz) return;

    const q = qz.questions[qz.currentIndex];
    const correct = getTargetAnswer(q.word, q.type);
    q.userAnswer = ans;
    q.isCorrect = (ans === correct);

    qz.currentIndex++;

    if(qz.currentIndex >= qz.questions.length){
      finishPartQuiz();
    } else {
      renderQuestionScreen();
    }
  }

  /* ──────────────────────────────────────────────────────────
     SELESAI 1 BAGIAN ➔ KUNCI BAGIAN, EVALUASI TEST JIKA SEMUA BAGIAN SELESAI
     ────────────────────────────────────────────────────────── */

  function finishPartQuiz(){
    const qz = _activeQuiz;
    if(!qz) return;
    _activeQuiz = null;

    const core = window.StudyPlanCore;
    const plan = core.getAllPlans().find(p => p.id === qz.planId) || core.getActivePlan();
    if(!plan) return;
    const milestone = plan.milestones.find(m => m.id === qz.milestoneId);
    if(!milestone || !milestone.examProgress) return;

    const prog = milestone.examProgress;
    const tst = prog.tests[qz.testIdx];
    const pt = tst.parts[qz.partIdx];

    const correctCount = qz.questions.filter(q => q.isCorrect).length;
    pt.completed = true;
    pt.correct = correctCount;
    pt.total = qz.questions.length;

    // Cek apakah masih ada bagian yang belum selesai di Test ini
    const hasMoreParts = tst.parts.some(p => !p.completed);
    if(hasMoreParts){
      prog.openTestIdx = qz.testIdx;
      core.saveMilestoneExamProgress(plan.id, milestone.id, prog);
      if(typeof _showToast === 'function'){
        _showToast(
          _exL(
            `✓ Part ${qz.partIdx + 1} completed & locked! Continue to Part ${qz.partIdx + 2}.`,
            `✓ パート${qz.partIdx + 1}完了＆ロック！パート${qz.partIdx + 2}へ進んでください。`
          ),
          '#14a8d8'
        );
      }
      renderExamHub(plan.id, milestone.id);
      return;
    }

    // Seluruh bagian di Test ini telah selesai ➔ hitung nilai akumulasi
    const totCorrect = tst.parts.reduce((s, p) => s + (p.correct || 0), 0);
    const totQuestions = Math.max(1, tst.parts.reduce((s, p) => s + (p.total || 0), 0));
    const testPct = Math.round((totCorrect / totQuestions) * 100);
    tst.scorePct = testPct;

    if(prog.isFinalBoss){
      // Final Boss selesai semua bagian
      const scores = { test1: testPct, test2: testPct, test3: testPct, avg: testPct };
      core.handleExamResult(plan.id, milestone.id, scores);
      renderExamSummaryScreen(plan.id, milestone.id, testPct >= 70, scores, true);
      return;
    }

    // Milestone Exam (3 Test)
    if(testPct < 70){
      // Gagal mencapai 70% pada Test ini ➔ tidak bisa lanjut ke Test berikutnya
      tst.status = 'failed';
      const s1 = prog.tests[0].scorePct || 0;
      const s2 = prog.tests[1].scorePct || 0;
      const s3 = prog.tests[2].scorePct || 0;
      const scores = { test1: s1, test2: s2, test3: s3, avg: Math.round((s1 + s2 + s3) / 3) };
      core.handleExamResult(plan.id, milestone.id, scores);
      renderExamSummaryScreen(plan.id, milestone.id, false, scores, false);
      return;
    }

    // Lulus Test ini (≥ 70%)
    tst.status = 'passed';
    if(qz.testIdx + 1 < prog.tests.length){
      // Buka Test berikutnya & kembali ke Exam Hub
      prog.tests[qz.testIdx + 1].status = 'active';
      prog.openTestIdx = qz.testIdx + 1;
      core.saveMilestoneExamProgress(plan.id, milestone.id, prog);
      if(typeof _showToast === 'function'){
        _showToast(
          _exL(
            `✓ Test ${qz.testIdx + 1} PASSED (${testPct}%)! Test ${qz.testIdx + 2} is now unlocked!`,
            `✓ テスト${qz.testIdx + 1}合格 (${testPct}%)！テスト${qz.testIdx + 2}が解放されました！`
          ),
          '#1f7a45'
        );
      }
      renderExamHub(plan.id, milestone.id);
      return;
    }

    // Ketiga Test (Test 1, 2, 3) sudah lulus semua!
    const s1 = prog.tests[0].scorePct || 70;
    const s2 = prog.tests[1].scorePct || 70;
    const s3 = prog.tests[2].scorePct || 70;
    const scores = { test1: s1, test2: s2, test3: s3, avg: Math.round((s1 + s2 + s3) / 3) };
    core.handleExamResult(plan.id, milestone.id, scores);
    renderExamSummaryScreen(plan.id, milestone.id, true, scores, false);
  }

  function exitExam(){
    if(_activeQuiz){
      if(typeof ipConfirm === 'function'){
        ipConfirm({
          title: _exL('LEAVE CURRENT PART?', 'このパートを中断しますか？'),
          sub: _activeQuiz.partLabel,
          warn: _exL('Progress in this unfinished part will not be saved. Completed parts stay locked.', '未完了のこのパートの進捗は保存されません（完了済みパートは保持されます）。'),
          ok: _exL('LEAVE PART', '中断する'),
          cancel: _exL('CONTINUE', '続ける'),
          danger: true,
          onOk: () => {
            const pId = _activeQuiz.planId, mId = _activeQuiz.milestoneId;
            _activeQuiz = null;
            renderExamHub(pId, mId);
          }
        });
      } else {
        const pId = _activeQuiz.planId, mId = _activeQuiz.milestoneId;
        _activeQuiz = null;
        renderExamHub(pId, mId);
      }
      return;
    }
    window._spExamActive = false;
    if(typeof window._kotobaResetTo === 'function') window._kotobaResetTo('renderStudyPlanHub');
    else if(typeof renderStudyPlanHub === 'function') renderStudyPlanHub();
  }

  function renderExamSummaryScreen(planId, milestoneId, isPassed, scores, isFinalBoss){
    const allPlans = window.StudyPlanCore.getAllPlans();
    const plan = allPlans.find(p => p.id === planId) || window.StudyPlanCore.getActivePlan();
    window._spExamActive = false;

    const app = document.getElementById('app') || document.body;
    const statsItems = isFinalBoss
      ? [{ l: 'FINAL BOSS SCORE', v: scores.avg + '%', color: scores.avg >= 70 ? 'var(--green)' : 'var(--mm-red)' },
         { l: _exL('THRESHOLD', '合格基準'), v: '70%' },
         { l: 'STATUS', v: isPassed ? 'PASSED' : 'FAILED', color: isPassed ? 'var(--green)' : 'var(--mm-red)' }]
      : [{ l: 'TEST 1 (K➔H)', v: scores.test1 + '%', color: scores.test1 >= 70 ? 'var(--green)' : 'var(--mm-red)' },
         { l: 'TEST 2 (H➔K)', v: scores.test2 + '%', color: scores.test2 >= 70 ? 'var(--green)' : 'var(--mm-red)' },
         { l: 'TEST 3 (K➔A)', v: scores.test3 + '%', color: scores.test3 >= 70 ? 'var(--green)' : 'var(--mm-red)' },
         { l: 'AVERAGE', v: scores.avg + '%', color: isPassed ? 'var(--green)' : 'var(--mm-red)' }];

    app.innerHTML = `<div class="mm-root ip-root"><div class="mm-wrap">
      ${ipHeader({
        crumbL: 'ANKI ATTACK / STUDY PLAN / RESULT',
        crumbR: isPassed ? 'PASSED' : 'FAILED',
        title: 'EXAM',
        em: isPassed ? 'PASSED' : 'FAILED',
        glyph: isPassed ? 'S' : 'F',
        noBack: true
      })}
      <div class="mm-hero">
        <div class="mm-hero-l">
          <div class="mm-hero-rank">
            <span class="mm-rk-name" style="--rk:${isPassed ? 'var(--green)' : 'var(--mm-red)'};">${isPassed ? _exL('MILESTONE CLEARED', '試験合格') : _exL('THRESHOLD NOT MET', '不合格')}</span>
          </div>
          ${mmXpBarHtml(scores.avg, scores.avg, 100)}
          <div class="mm-note2" style="margin-top:6px;">
            ${isPassed
              ? _exL('Congratulations! You passed the 70% threshold across all tests.', 'おめでとうございます！すべてのテストで70%以上を達成しました。')
              : _exL('Accumulated score did not reach the required 70% minimum.', '合計スコアが合格基準の70%に届きませんでした。')}
          </div>
        </div>
        <div class="mm-hero-r">${mmRingHtml(scores.avg + '%', scores.avg)}</div>
      </div>
      ${ipSec('01', _exL('TEST BREAKDOWN', 'テスト結果内訳'), 'MIN 70%')}
      ${ipStats(statsItems)}
      ${!isPassed && plan && plan.survivalZone && plan.survivalZone.active ? `
        <div class="mm-guide danger">
          <p class="mm-p"><b>⚠ ${_exL('ENTERING SURVIVAL ZONE!', 'サバイバルゾーン突入！')}</b> ${_exL(`Remedial study time granted for ${plan.survivalZone.totalDays} days until ${window.StudyPlanCore.formatYMDReadable(plan.survivalZone.endDate)}.`, `${window.StudyPlanCore.formatYMDReadable(plan.survivalZone.endDate)}まで${plan.survivalZone.totalDays}日間の補習期間が与えられます。`)}</p>
        </div>
      ` : ''}
      ${plan && plan.status === 'completed' ? `
        <div class="mm-guide" style="border-left:3px solid var(--mm-amber);">
          <p class="mm-p"><b>🏆 ${_exL('ROADMAP COMPLETED · SPECIAL ACHIEVEMENT!', 'ロードマップ完全制覇 · 特別実績！')}</b></p>
        </div>
      ` : ''}
      <button id="btn-back-to-hub" class="mm-btn dark">${ipIcon('check')} <span>${_exL('RETURN TO STUDY PLAN', 'スタディプランへ戻る')}</span></button>
      ${ipFooter('EXAM EVALUATION COMPLETE')}
    </div></div>`;

    if(typeof ipEnter === 'function') ipEnter();

    document.getElementById('btn-back-to-hub').addEventListener('click', () => {
      if(plan && plan.status === 'active'){
        if(typeof window._kotobaResetTo === 'function') window._kotobaResetTo('renderStudyPlanHub');
        else if(typeof renderStudyPlanHub === 'function') renderStudyPlanHub();
      } else {
        if(typeof window._kotobaResetTo === 'function') window._kotobaResetTo('renderStudyPlanProfiles');
        else if(typeof renderStudyPlanProfiles === 'function') renderStudyPlanProfiles();
      }
    });
  }

  window.StudyPlanExam = {
    startExam,
    exitExam
  };

})(window);
