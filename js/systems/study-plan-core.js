/* ══════════════════════════════════════════════════════════════════
   STUDY PLAN CORE ENGINE — ANKI ATTACK
   Sistem Manajemen Roadmap Belajar, Penjadwalan Mingguan,
   Tracking Milestone 25%/50%/75%, Survival Zone, & The Last Boss.
   ══════════════════════════════════════════════════════════════════ */

(function(window){
  'use strict';

  const STORAGE_KEY = 'anki_attack_study_plans_v1';

  // State penyimpanan default
  let _store = {
    activePlanId: null,
    plans: [],
    autoDeletedNotices: []
  };

  function loadStore(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if(raw){
        const parsed = JSON.parse(raw);
        if(parsed && Array.isArray(parsed.plans)){
          _store = Object.assign({ activePlanId: null, plans: [], autoDeletedNotices: [] }, parsed);
          if(!Array.isArray(_store.autoDeletedNotices)) _store.autoDeletedNotices = [];
        }
      }
    } catch(e){
      console.error('[StudyPlan] Error loading store:', e);
    }
  }

  function saveStore(){
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_store));
    } catch(e){
      console.error('[StudyPlan] Error saving store:', e);
    }
  }

  // Load saat script diinisialisasi
  loadStore();

  /* ──────────────────────────────────────────────────────────
     HELPER PERHITUNGAN TANGGAL & MINGGU
     ────────────────────────────────────────────────────────── */

  function getTodayYMD(){
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysToYMD(ymdStr, days){
    const d = new Date(ymdStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function daysBetween(ymd1, ymd2){
    const d1 = new Date(ymd1 + 'T00:00:00');
    const d2 = new Date(ymd2 + 'T00:00:00');
    const diffTime = d2.getTime() - d1.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  function formatYMDReadable(ymdStr){
    if(!ymdStr) return '-';
    const parts = ymdStr.split('-');
    if(parts.length !== 3) return ymdStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${parseInt(parts[2], 10)} ${months[mIdx] || parts[1]} ${parts[0]}`;
  }

  /* ──────────────────────────────────────────────────────────
     FILTER KOSAKATA TARGET
     ────────────────────────────────────────────────────────── */

  function getEligibleWordsForPlan(levelKey, filterType){
    // levelKey: 'n5', 'n4', 'n3', 'n2', 'n1' atau nama custom grub
    let profName = levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(levelKey).toLowerCase())){
      if(typeof builtinProfileName === 'function'){
        profName = builtinProfileName(levelKey);
      } else {
        profName = String(levelKey).toUpperCase();
      }
    }

    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    if(!p || !Array.isArray(p.words)) return [];

    let rawList = p.words.filter(w => w && w.kanji);

    if(filterType === 'unlearned'){
      return rawList.filter(w => (w.correct || 0) === 0 && (w.wrong || 0) === 0);
    } else if(filterType === 'unmastered'){
      return rawList.filter(w => {
        if(typeof isMasteredKotoba === 'function') return !isMasteredKotoba(w);
        return (w.correct || 0) < 5;
      });
    }

    // Default: 'all'
    return [...rawList];
  }

  /* ──────────────────────────────────────────────────────────
     PEMBUATAN & PENGELOLAAN PROFIL STUDY PLAN
     ────────────────────────────────────────────────────────── */

  function hasActivePlan(){
    return _store.plans.some(p => p.status === 'active');
  }

  function createStudyPlan(params){
    /*
      Tidak bisa membuat/mengikuti study plan ganda saat sudah ada 1 plan aktif
    */
    if(hasActivePlan()){
      return null;
    }
    const id = 'sp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const startDate = getTodayYMD();
    const totalDays = params.totalWeeks * 7;
    const endDate = addDaysToYMD(startDate, totalDays);

    const eligibleWords = getEligibleWordsForPlan(params.levelKey, params.filterType);
    const targetWordKanji = eligibleWords.map(w => w.kanji);

    // Hitung berapa hari dalam 1 minggu yang bertipe 'new'
    const routine = params.weeklyRoutine || { 1:'new', 2:'new', 3:'review_week', 4:'new', 5:'new', 6:'review_week', 0:'review_all' };
    let newDaysPerWeek = 0;
    Object.values(routine).forEach(type => {
      if(type === 'new') newDaysPerWeek++;
    });
    if(newDaysPerWeek === 0) newDaysPerWeek = 1; // Minimal 1 hari belajar baru

    const totalNewDays = newDaysPerWeek * params.totalWeeks;
    const calcDailyTarget = Math.max(5, Math.ceil(targetWordKanji.length / Math.max(1, totalNewDays)));
    const dailyTarget = params.customDailyTarget || calcDailyTarget;

    // 4 Regular Tests (tiap 25%: 25%, 50%, 75%, 100%) + 1 Final Test terpisah
    const m1Week = Math.max(1, Math.round(params.totalWeeks * 0.25));
    const m2Week = Math.max(m1Week + 1, Math.round(params.totalWeeks * 0.50));
    const m3Week = Math.max(m2Week + 1, Math.round(params.totalWeeks * 0.75));
    const m4Week = params.totalWeeks;
    const t4Date = addDaysToYMD(startDate, Math.max(4, params.totalWeeks * 7 - 1));

    const milestones = [
      {
        id: 1,
        title: 'TEST 1',
        percent: 25,
        targetWeek: m1Week,
        targetDate: addDaysToYMD(startDate, m1Week * 7),
        passed: false,
        completedAt: null,
        scores: null, // { test1: 85, test2: 78, test3: 92, avg: 85 }
        survivalUntil: null,
        failed: false
      },
      {
        id: 2,
        title: 'TEST 2',
        percent: 50,
        targetWeek: m2Week,
        targetDate: addDaysToYMD(startDate, m2Week * 7),
        passed: false,
        completedAt: null,
        scores: null,
        survivalUntil: null,
        failed: false
      },
      {
        id: 3,
        title: 'TEST 3',
        percent: 75,
        targetWeek: m3Week,
        targetDate: addDaysToYMD(startDate, m3Week * 7),
        passed: false,
        completedAt: null,
        scores: null,
        survivalUntil: null,
        failed: false
      },
      {
        id: 4,
        title: 'TEST 4',
        percent: 100,
        targetWeek: m4Week,
        targetDate: t4Date,
        isFinalBoss: false,
        passed: false,
        completedAt: null,
        scores: null,
        survivalUntil: null,
        failed: false
      },
      {
        id: 5,
        title: 'FINAL TEST',
        percent: 100,
        targetWeek: m4Week,
        targetDate: endDate,
        isFinalBoss: true,
        passed: false,
        completedAt: null,
        scores: null,
        failed: false
      }
    ];

    const newPlan = {
      id: id,
      title: (params.title || 'Rencana Belajar').trim(),
      desc: (params.desc || '').trim(),
      levelKey: params.levelKey,
      filterType: params.filterType || 'all',
      totalWeeks: params.totalWeeks,
      startDate: startDate,
      endDate: endDate,
      weeklyRoutine: routine,
      dailyTarget: dailyTarget,
      effectsEnabled: params.effectsEnabled !== false, // Setting efek visual on/off
      targetTargetWords: targetWordKanji.length,
      totalTargetWords: targetWordKanji.length,
      targetWordPool: targetWordKanji, // Daftar semua kanji yang jadi target
      learnedWords: [], // Kanji kata yang sudah menyentuh Mastered (>=37) di plan ini
      planCoreScores: {}, // { [kanji]: number (0..50, default 20) } terpisah dari main core
      planWordStats: {}, // { [kanji]: { correct: 0, wrong: 0 } }
      dailyStudyTask: null, // { date: YMD, words: [], completed: false }
      dailyReviewTask: null, // { date: YMD, mode: '', words: [], scores: {}, completed: false }
      weeklyBatches: {}, // { '1': [kanji...], '2': [kanji...] }
      currentWeek: 1,
      currentDayInWeek: 1,
      milestones: milestones,
      survivalZone: {
        active: false,
        milestoneId: null,
        startDate: null,
        endDate: null,
        totalDays: 0
      },
      historyLogs: [],
      dayLogs: {}, // { [ymd]: { mode, words: [], seenWords: [], completed: false, rolledOver: false } }
      seenWords: [], // Kata yang pernah ditemui/dimainkan di plan ini
      scheduleShiftDays: 0,
      lastEvaluatedDate: startDate,
      lastActiveDate: startDate,
      lastActiveAt: Date.now(),
      status: 'active', // 'active' | 'completed' | 'failed'
      completedAt: null,
      finalBossScore: null,
      createdAt: Date.now()
    };

    _store.plans.push(newPlan);
    _store.activePlanId = id;
    saveStore();

    return newPlan;
  }

  function getPlanInactivityDays(plan){
    if(!plan) return 0;
    const ref = plan.lastActiveDate || (plan.dailyStudyTask && plan.dailyStudyTask.date) || plan.startDate || getTodayYMD();
    return Math.max(0, daysBetween(ref, getTodayYMD()));
  }

  function isPlanPlayable(plan){
    if(!plan || plan.status !== 'active') return false;
    return getPlanInactivityDays(plan) < 3;
  }

  function purgeInactivePlans(){
    if(!_store || !Array.isArray(_store.plans)) return [];
    const removed = [];
    const kept = [];
    for(const p of _store.plans){
      if(p && p.status === 'active' && getPlanInactivityDays(p) >= 3){
        removed.push({ id: p.id, title: p.title, inactiveDays: getPlanInactivityDays(p), deletedAt: getTodayYMD() });
      } else if(p){
        kept.push(p);
      }
    }
    if(removed.length > 0){
      _store.plans = kept;
      if(removed.some(r => r.id === _store.activePlanId)) _store.activePlanId = null;
      if(!Array.isArray(_store.autoDeletedNotices)) _store.autoDeletedNotices = [];
      _store.autoDeletedNotices.push(...removed);
      if(_store.autoDeletedNotices.length > 5) _store.autoDeletedNotices = _store.autoDeletedNotices.slice(-5);
      saveStore();
    }
    return removed;
  }

  function popAutoDeletedNotices(){
    const list = Array.isArray(_store.autoDeletedNotices) ? [..._store.autoDeletedNotices] : [];
    if(list.length > 0){
      _store.autoDeletedNotices = [];
      saveStore();
    }
    return list;
  }

  function getActivePlan(){
    purgeInactivePlans();
    if(_store.activePlanId){
      const p = _store.plans.find(item => item.id === _store.activePlanId);
      if(p) return p;
    }
    const activeOne = _store.plans.find(p => p.status === 'active');
    if(activeOne){
      _store.activePlanId = activeOne.id;
      return activeOne;
    }
    return null;
  }

  function getAllPlans(){
    purgeInactivePlans();
    return _store.plans;
  }

  function setActivePlan(id){
    const found = _store.plans.find(p => p.id === id);
    if(found){
      _store.activePlanId = id;
      saveStore();
      return true;
    }
    return false;
  }

  function updatePlanInfo(id, newTitle, newDesc){
    const plan = _store.plans.find(p => p.id === id);
    if(plan){
      if(newTitle) plan.title = newTitle.trim();
      if(newDesc !== undefined) plan.desc = newDesc.trim();
      saveStore();
      return true;
    }
    return false;
  }

  function deletePlan(id){
    const idx = _store.plans.findIndex(p => p.id === id);
    if(idx !== -1){
      // Plan yang sudah berhasil tamat (completed) bersifat UNDELETABLE sebagai Special Achievement
      if(_store.plans[idx].status === 'completed'){
        return false;
      }
      _store.plans.splice(idx, 1);
      if(_store.activePlanId === id){
        const nextActive = _store.plans.find(p => p.status === 'active');
        _store.activePlanId = nextActive ? nextActive.id : null;
      }
      saveStore();
      return true;
    }
    return false;
  }

  /* ──────────────────────────────────────────────────────────
     ROUTINE & PROGRESS COMPUTATION
     ────────────────────────────────────────────────────────── */

  function _getPlanWordMap(plan){
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    const wordMap = new Map();
    if(p && Array.isArray(p.words)){
      p.words.forEach(w => { if(w && w.kanji) wordMap.set(w.kanji, w); });
    }
    return wordMap;
  }

  function _getRoutineForDate(plan, ymd){
    const dt = new Date(ymd + 'T00:00:00');
    const dow = dt.getDay();
    return (plan.weeklyRoutine && plan.weeklyRoutine[dow]) || 'new';
  }

  /* Jadwal Bergulir (Rolling Schedule):
     Jika hari 'new' terlewat / tugas belum selesai, jadwal bergulir +1 hari ke depan
     sehingga kata di hari tersebut tetap jadi tugas hari berikutnya & jadwal setelahnya ikut bergeser. */
  function syncRollingSchedule(plan){
    if(!plan || plan.status !== 'active') return;
    const today = getTodayYMD();
    if(!plan.dayLogs) plan.dayLogs = {};
    if(!plan.seenWords) plan.seenWords = [];
    if(typeof plan.scheduleShiftDays !== 'number') plan.scheduleShiftDays = 0;

    let cursor = plan.lastEvaluatedDate || plan.startDate || today;
    if(daysBetween(cursor, today) <= 0){
      if(!plan.lastEvaluatedDate){ plan.lastEvaluatedDate = today; saveStore(); }
      return;
    }

    const examDates = new Set((plan.milestones || []).filter(m => !m.passed && !m.failed && m.targetDate).map(m => m.targetDate));
    let shifted = 0;
    let safety = 0;
    while(daysBetween(cursor, today) > 0 && safety < 180){
      safety++;
      const rType = _getRoutineForDate(plan, cursor);
      const isExam = examDates.has(cursor);
      const isSurv = plan.survivalZone && plan.survivalZone.active;
      if(!isExam && !isSurv && rType === 'new'){
        const log = plan.dayLogs[cursor];
        const done = !!(log && log.completed);
        if(!done){
          shifted++;
          if(log) log.rolledOver = true;
          else plan.dayLogs[cursor] = { mode: 'new', words: [], seenWords: [], completed: false, rolledOver: true };
        }
      }
      cursor = addDaysToYMD(cursor, 1);
    }

    if(shifted > 0){
      plan.scheduleShiftDays += shifted;
      if(plan.endDate) plan.endDate = addDaysToYMD(plan.endDate, shifted);
      if(Array.isArray(plan.milestones)){
        plan.milestones.forEach(m => {
          if(m && !m.passed && !m.failed && m.targetDate){
            m.targetDate = addDaysToYMD(m.targetDate, shifted);
          }
        });
      }
    }
    plan.lastEvaluatedDate = today;
    saveStore();
  }

  function getPlanDayInfo(plan){
    if(!plan) return null;
    syncRollingSchedule(plan);
    const today = getTodayYMD();
    const daysPassed = Math.max(0, daysBetween(plan.startDate, today));
    const currentWeek = Math.min(plan.totalWeeks, Math.floor(daysPassed / 7) + 1);
    
    // Hari dalam seminggu (0: Minggu, 1: Senin, ... 6: Sabtu)
    const dayOfWeek = new Date().getDay();
    const routineType = (plan.weeklyRoutine && plan.weeklyRoutine[dayOfWeek]) || 'new';

    // Status survival
    let isSurvival = false;
    let survivalDaysLeft = 0;
    if(plan.survivalZone && plan.survivalZone.active){
      isSurvival = true;
      survivalDaysLeft = Math.max(0, daysBetween(today, plan.survivalZone.endDate));
    }

    // Cek apakah hari ini ada ujian yang sudah jatuh tempo
    let pendingMilestone = null;
    if(!isSurvival && plan.milestones){
      for(let m of plan.milestones){
        if(!m.passed && !m.failed){
          if(daysBetween(m.targetDate, today) >= 0 || currentWeek >= m.targetWeek){
            pendingMilestone = m;
            break;
          }
        }
      }
    }

    const pct = plan.totalTargetWords > 0 
      ? Math.min(100, Math.round((plan.learnedWords.length / plan.totalTargetWords) * 100))
      : 0;

    return {
      todayYMD: today,
      daysPassed: daysPassed,
      totalDays: plan.totalWeeks * 7,
      currentWeek: currentWeek,
      totalWeeks: plan.totalWeeks,
      dayOfWeek: dayOfWeek,
      routineType: routineType, // 'new' | 'review_week' | 'review_all' | 'rest'
      isSurvival: isSurvival,
      survivalDaysLeft: survivalDaysLeft,
      pendingMilestone: pendingMilestone,
      progressPct: pct,
      learnedCount: plan.learnedWords.length,
      totalTarget: plan.totalTargetWords
    };
  }

  /* ──────────────────────────────────────────────────────────
     PLAN CORE SCORE & TASK MASTERY (Terpisah dari Main Core)
     Range 0..50, start 20, Mastered >= 37
     ────────────────────────────────────────────────────────── */

  function getPlanCoreScore(plan, kanji){
    if(!plan || !plan.planCoreScores) return 20;
    const s = plan.planCoreScores[kanji];
    return typeof s === 'number' ? s : 20;
  }

  function isPlanWordMastered(plan, kanji){
    return getPlanCoreScore(plan, kanji) >= 37;
  }

  function getOrCreateDailyStudyTask(plan){
    if(!plan) return null;
    syncRollingSchedule(plan);
    const today = getTodayYMD();
    if(!plan.dayLogs) plan.dayLogs = {};
    if(!plan.planCoreScores) plan.planCoreScores = {};

    if(plan.dailyStudyTask && plan.dailyStudyTask.date === today){
      if(!plan.dayLogs[today]){
        plan.dayLogs[today] = {
          mode: 'new',
          words: [...(plan.dailyStudyTask.words || [])],
          seenWords: [],
          completed: !!plan.dailyStudyTask.completed
        };
        saveStore();
      }
      return plan.dailyStudyTask;
    }

    // Jika tugas sebelumnya belum selesai (rolling schedule), lanjutkan batch kata yang belum mastered
    let batch = [];
    if(plan.dailyStudyTask && Array.isArray(plan.dailyStudyTask.words) && plan.dailyStudyTask.words.length > 0){
      const carryOver = plan.dailyStudyTask.words.filter(k => getPlanCoreScore(plan, k) < 37);
      if(carryOver.length > 0){
        batch = carryOver;
      }
    }

    if(batch.length === 0){
      const unmastered = plan.targetWordPool.filter(k => !plan.learnedWords.includes(k) && getPlanCoreScore(plan, k) < 37);
      batch = unmastered.slice(0, plan.dailyTarget || 20);
    }

    plan.dailyStudyTask = {
      date: today,
      words: batch,
      completed: batch.length === 0
    };
    const prevLog = plan.dayLogs[today];
    plan.dayLogs[today] = {
      mode: 'new',
      words: [...batch],
      seenWords: prevLog && Array.isArray(prevLog.seenWords) ? prevLog.seenWords : [],
      completed: batch.length === 0
    };
    saveStore();
    return plan.dailyStudyTask;
  }

  function getOrCreateDailyReviewTask(plan, mode){
    if(!plan) return null;
    const today = getTodayYMD();
    const info = getPlanDayInfo(plan);
    const rMode = mode || (info.routineType === 'review_all' ? 'review_all' : 'review_week');
    if(plan.dailyReviewTask && plan.dailyReviewTask.date === today && plan.dailyReviewTask.mode === rMode){
      return plan.dailyReviewTask;
    }
    let list = [];
    if(rMode === 'review_all'){
      list = [...(plan.learnedWords || [])];
    } else {
      const curWk = String(info.currentWeek);
      const wkBatch = (plan.weeklyBatches && plan.weeklyBatches[curWk]) ? plan.weeklyBatches[curWk] : [];
      list = wkBatch.length > 0 ? [...wkBatch] : (plan.learnedWords || []).slice(-30);
    }
    const scores = {};
    list.forEach(k => { scores[k] = 20; });
    plan.dailyReviewTask = {
      date: today,
      mode: rMode,
      words: list,
      scores: scores,
      completed: list.length === 0
    };
    saveStore();
    return plan.dailyReviewTask;
  }

  function getDailyTaskProgress(plan){
    if(!plan) return { study: null, review: null };
    const st = getOrCreateDailyStudyTask(plan);
    const stTotal = st ? st.words.length : 0;
    const stDone = st ? st.words.filter(k => getPlanCoreScore(plan, k) >= 37).length : 0;

    const info = getPlanDayInfo(plan);
    const rMode = info.routineType === 'review_all' ? 'review_all' : 'review_week';
    const rv = getOrCreateDailyReviewTask(plan, rMode);
    const rvTotal = rv ? rv.words.length : 0;
    const rvDone = rv ? rv.words.filter(k => (rv.scores && typeof rv.scores[k] === 'number' ? rv.scores[k] : 20) >= 37).length : 0;

    return {
      study: { total: stTotal, done: stDone, completed: stTotal > 0 ? (stDone >= stTotal) : true },
      review: { mode: rMode, total: rvTotal, done: rvDone, completed: rvTotal > 0 ? (rvDone >= rvTotal) : false }
    };
  }

  /* ──────────────────────────────────────────────────────────
     PENGAMBILAN KATA UNTUK SESI BELAJAR HARIAN
     ────────────────────────────────────────────────────────── */

  function getSessionWordsForPlan(plan, forcedMode){
    if(!plan) return [];
    const info = getPlanDayInfo(plan);
    const routine = forcedMode || info.routineType;

    // Ambil full word objects dari master profile
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    if(!p || !Array.isArray(p.words)) return [];

    const wordMap = new Map();
    p.words.forEach(w => {
      if(w && w.kanji) wordMap.set(w.kanji, w);
    });

    if(routine === 'new'){
      // Opsi 1: Kotoba Baru — ambil kata dari task hari ini yang belum menyentuh Mastered (>= 37)
      const task = getOrCreateDailyStudyTask(plan);
      const pendingKanji = task.words.filter(k => getPlanCoreScore(plan, k) < 37);
      const result = [];
      pendingKanji.forEach(k => {
        if(wordMap.has(k)) result.push(wordMap.get(k));
      });
      return result;
    } else if(routine === 'review_week' || routine === 'review_all'){
      // Opsi 2: Review — ambil kata dari review task hari ini yang belum menyentuh Mastered (>= 37)
      const task = getOrCreateDailyReviewTask(plan, routine);
      const pendingKanji = task.words.filter(k => (task.scores && typeof task.scores[k] === 'number' ? task.scores[k] : 20) < 37);
      const result = [];
      pendingKanji.forEach(k => {
        if(wordMap.has(k)) result.push(wordMap.get(k));
      });
      return result;
    } else if(routine === 'free_game'){
      // Opsi 4: Free Game (Latihan santai non-destruktif)
      const pool = [];
      if(plan.learnedWords && plan.learnedWords.length > 0){
        plan.learnedWords.forEach(k => {
          if(wordMap.has(k)) pool.push(wordMap.get(k));
        });
      } else {
        const initial = plan.targetWordPool.slice(0, 25);
        initial.forEach(k => {
          if(wordMap.has(k)) pool.push(wordMap.get(k));
        });
      }
      for(let i = pool.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, 25);
    }

    return [];
  }

  /* ──────────────────────────────────────────────────────────
     CATAT JAWABAN & PROGRES CORE TERPISAH STUDY PLAN
     ────────────────────────────────────────────────────────── */

  function recordAnswerInPlan(planId, kanji, isCorrect, coreGain, corePenalty, mode){
    const plan = _store.plans.find(p => p.id === planId);
    if(!plan || !kanji) return;

    const today = getTodayYMD();
    if(!plan.planCoreScores) plan.planCoreScores = {};
    if(!plan.planWordStats) plan.planWordStats = {};
    if(!plan.weeklyBatches) plan.weeklyBatches = {};
    if(!plan.dayLogs) plan.dayLogs = {};
    if(!plan.seenWords) plan.seenWords = [];

    // Catat aktivitas hari ini (anti auto-hapus 3 hari inaktif)
    plan.lastActiveDate = today;
    plan.lastActiveAt = Date.now();
    if(!plan.seenWords.includes(kanji)) plan.seenWords.push(kanji);

    if(!plan.planWordStats[kanji]) plan.planWordStats[kanji] = { correct: 0, wrong: 0, cStreak: 0, wStreak: 0 };
    const st = plan.planWordStats[kanji];
    if(isCorrect){
      st.correct++;
      st.cStreak = (st.cStreak || 0) + 1;
      st.wStreak = 0;
    } else {
      st.wrong++;
      st.wStreak = (st.wStreak || 0) + 1;
      st.cStreak = 0;
    }

    // Eskalasi poin beruntun per kata di Study Plan
    const spGain = Math.max(coreGain || 3, st.cStreak >= 5 ? 7 : st.cStreak >= 4 ? 6 : st.cStreak >= 3 ? 5 : st.cStreak >= 2 ? 4 : 3);
    const spPen = Math.max(corePenalty || 4, st.wStreak >= 5 ? 12 : st.wStreak >= 4 ? 10 : st.wStreak >= 3 ? 8 : st.wStreak >= 2 ? 6 : 4);

    // Catat ke dayLogs hari ini bahwa kata ini sudah pernah ditemui/dimainkan
    if(!plan.dayLogs[today]){
      const activeWords = (mode === 'new' && plan.dailyStudyTask && plan.dailyStudyTask.date === today)
        ? [...plan.dailyStudyTask.words]
        : (plan.dailyReviewTask && plan.dailyReviewTask.date === today ? [...plan.dailyReviewTask.words] : []);
      plan.dayLogs[today] = { mode: mode || 'new', words: activeWords, seenWords: [], completed: false };
    }
    if(!Array.isArray(plan.dayLogs[today].seenWords)) plan.dayLogs[today].seenWords = [];
    if(!plan.dayLogs[today].seenWords.includes(kanji)) plan.dayLogs[today].seenWords.push(kanji);
    if(Array.isArray(plan.dayLogs[today].words) && !plan.dayLogs[today].words.includes(kanji) && (mode === 'new' || mode === 'review_week' || mode === 'review_all')){
      plan.dayLogs[today].words.push(kanji);
    }

    const info = getPlanDayInfo(plan);
    const curWk = String(info.currentWeek);
    if(!plan.weeklyBatches[curWk]) plan.weeklyBatches[curWk] = [];

    if(mode === 'new'){
      const cur = getPlanCoreScore(plan, kanji);
      const next = isCorrect ? Math.min(50, cur + spGain) : Math.max(0, cur - spPen);
      plan.planCoreScores[kanji] = next;

      // Hanya dianggap selesai/learned jika sudah menyentuh poin Mastered (>= 37)
      if(next >= 37 && plan.targetWordPool.includes(kanji)){
        if(!plan.learnedWords.includes(kanji)){
          plan.learnedWords.push(kanji);
        }
        if(!plan.weeklyBatches[curWk].includes(kanji)){
          plan.weeklyBatches[curWk].push(kanji);
        }
      }

      if(plan.dailyStudyTask && plan.dailyStudyTask.date === today){
        const allDone = plan.dailyStudyTask.words.every(k => getPlanCoreScore(plan, k) >= 37);
        plan.dailyStudyTask.completed = allDone;
        plan.dayLogs[today].completed = allDone;
      }
    } else if(mode === 'review_week' || mode === 'review_all'){
      const task = getOrCreateDailyReviewTask(plan, mode);
      const rCur = typeof task.scores[kanji] === 'number' ? task.scores[kanji] : 20;
      const rNext = isCorrect ? Math.min(50, rCur + spGain) : Math.max(0, rCur - spPen);
      task.scores[kanji] = rNext;

      // Juga update planCoreScores agar analitik tetap akurat
      const pCur = getPlanCoreScore(plan, kanji);
      plan.planCoreScores[kanji] = isCorrect ? Math.min(50, pCur + spGain) : Math.max(0, pCur - spPen);

      const allDone = task.words.every(k => (typeof task.scores[k] === 'number' ? task.scores[k] : 20) >= 37);
      task.completed = allDone;
      plan.dayLogs[today].completed = allDone;
    }

    saveStore();
  }

  function recordSessionCompleted(planId, answeredWords){
    const plan = _store.plans.find(p => p.id === planId);
    if(plan){
      plan.lastActiveDate = getTodayYMD();
      plan.lastActiveAt = Date.now();
    }
    saveStore();
  }

  /* ──────────────────────────────────────────────────────────
     MILESTONE EXAM & SURVIVAL LOGIC
     ────────────────────────────────────────────────────────── */

  function getExamWords(plan, isFinalBoss){
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    if(!p || !Array.isArray(p.words)) return [];

    const wordMap = new Map();
    p.words.forEach(w => {
      if(w && w.kanji) wordMap.set(w.kanji, w);
    });

    if(isFinalBoss){
      // Final Boss: 75% dari total kosakata di study plan, diacak
      const allKanji = [...plan.targetWordPool];
      // Shuffle
      for(let i = allKanji.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [allKanji[i], allKanji[j]] = [allKanji[j], allKanji[i]];
      }
      const pickCount = Math.max(10, Math.round(allKanji.length * 0.75));
      const picked = allKanji.slice(0, pickCount);
      const res = [];
      picked.forEach(k => {
        if(wordMap.has(k)) res.push(wordMap.get(k));
      });
      return res;
    } else {
      // Milestone 1..3: Seluruh kata yang telah dipelajari hingga saat ujian
      const res = [];
      plan.learnedWords.forEach(k => {
        if(wordMap.has(k)) res.push(wordMap.get(k));
      });
      // Fallback jika belum ada kata yang dipelajari
      if(res.length < 10){
        const fallback = plan.targetWordPool.slice(0, 30);
        fallback.forEach(k => { if(wordMap.has(k)) res.push(wordMap.get(k)); });
      }
      return res;
    }
  }

  function saveMilestoneExamProgress(planId, milestoneId, examProgress){
    const plan = _store.plans.find(p => p.id === planId);
    if(!plan) return false;
    const m = plan.milestones.find(item => item.id === milestoneId);
    if(!m) return false;
    m.examProgress = examProgress;
    saveStore();
    return true;
  }

  function handleExamResult(planId, milestoneId, scores){
    /*
      scores: {
        test1: number (percentage, 0..100),
        test2: number,
        test3: number,
        avg: number
      }
      Syarat lulus: ketiga tes HARUS >= 70%
    */
    const plan = _store.plans.find(p => p.id === planId);
    if(!plan) return null;

    const m = plan.milestones.find(item => item.id === milestoneId);
    if(!m) return null;

    const isPassed = scores.test1 >= 70 && scores.test2 >= 70 && scores.test3 >= 70;
    m.completedAt = getTodayYMD();
    m.scores = scores;
    m.examProgress = null;

    if(isPassed){
      m.passed = true;
      m.failed = false;
      // Matikan survival mode jika sedang aktif
      if(plan.survivalZone && plan.survivalZone.milestoneId === milestoneId){
        plan.survivalZone.active = false;
      }
      // Jika milestone 4 (Final Boss) lolos, tandai plan tamat (menjadi Special Achievement undeletable)
      if(m.isFinalBoss){
        plan.status = 'completed';
        plan.completedAt = getTodayYMD();
        plan.finalBossScore = scores.avg;
        if(_store.activePlanId === plan.id) _store.activePlanId = null;
      }
    } else {
      // GAGAL
      if(plan.survivalZone && plan.survivalZone.active && plan.survivalZone.milestoneId === milestoneId){
        // Gagal kedua kali (setelah survival) -> PLAN GAGAL PERMANEN
        m.passed = false;
        m.failed = true;
        plan.status = 'failed';
        plan.survivalZone.active = false;
        if(_store.activePlanId === plan.id) _store.activePlanId = null;
      } else {
        // Masuk ke ZONE SURVIVAL: 30% dari total waktu dari awal s/d target ujian
        const daysFromStart = Math.max(7, m.targetWeek * 7);
        const survivalDays = Math.max(3, Math.round(daysFromStart * 0.30));
        const today = getTodayYMD();
        const survivalEndDate = addDaysToYMD(today, survivalDays);

        plan.survivalZone = {
          active: true,
          milestoneId: milestoneId,
          startDate: today,
          endDate: survivalEndDate,
          totalDays: survivalDays
        };
        m.survivalUntil = survivalEndDate;
      }
    }

    saveStore();
    return {
      passed: isPassed,
      milestone: m,
      survivalZone: plan.survivalZone,
      planStatus: plan.status
    };
  }

  /* ──────────────────────────────────────────────────────────
     KALKULASI KALENDER LENGKAP (BULAN DEMI BULAN)
     Menghasilkan grid kalender dari startDate hingga endDate
     ────────────────────────────────────────────────────────── */

  function generatePlanCalendarMonths(startDate, totalWeeks, weeklyRoutine, milestones, explicitEndDate){
    const totalDays = totalWeeks * 7;
    let endDate = addDaysToYMD(startDate, totalDays);
    if(explicitEndDate && daysBetween(endDate, explicitEndDate) > 0){
      endDate = explicitEndDate;
    }
    const today = getTodayYMD();

    // Map exam dates
    const examMap = {};
    if(Array.isArray(milestones)){
      milestones.forEach(m => {
        if(m.targetDate){
          examMap[m.targetDate] = m;
        }
      });
    }

    // Tentukan range bulan
    const startD = new Date(startDate + 'T00:00:00');
    const endD = new Date(endDate + 'T00:00:00');

    let curYear = startD.getFullYear();
    let curMonth = startD.getMonth(); // 0..11

    const stopYear = endD.getFullYear();
    const stopMonth = endD.getMonth();

    const monthsResult = [];
    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    while(curYear < stopYear || (curYear === stopYear && curMonth <= stopMonth)){
      const firstDayOfMonth = new Date(curYear, curMonth, 1);
      const lastDayOfMonth = new Date(curYear, curMonth + 1, 0);
      const numDays = lastDayOfMonth.getDate();

      // Day of week untuk tanggal 1 (0: Min, 1: Sen, ... 6: Sab)
      // Kita susun kolom: Sen (0), Sel (1), Rab (2), Kam (3), Jum (4), Sab (5), Min (6)
      let startCol = (firstDayOfMonth.getDay() + 6) % 7;

      const daysArr = [];

      // Leading blank cells
      for(let b = 0; b < startCol; b++){
        daysArr.push({ isBlank: true });
      }

      for(let d = 1; d <= numDays; d++){
        const mm = String(curMonth + 1).padStart(2, '0');
        const dd = String(d).padStart(2, '0');
        const ymd = `${curYear}-${mm}-${dd}`;

        const isBeforeStart = daysBetween(startDate, ymd) < 0;
        const isAfterEnd = daysBetween(ymd, endDate) < 0;
        const inRange = !isBeforeStart && !isAfterEnd;

        // Cek weekday
        const dayObj = new Date(curYear, curMonth, d);
        const dayOfWeek = dayObj.getDay(); // 0: Min, 1: Sen..

        let eventType = 'none';
        let eventLabel = '';

        if(inRange){
          // Cek apakah tanggal ujian
          if(examMap[ymd]){
            const ex = examMap[ymd];
            if(ex.isFinalBoss){
              eventType = 'exam_final';
              eventLabel = 'FINAL TEST';
            } else {
              eventType = `exam_${ex.percent}`;
              const tIdx = ex.id || (ex.percent === 25 ? 1 : (ex.percent === 50 ? 2 : (ex.percent === 75 ? 3 : 4)));
              eventLabel = `TEST ${tIdx}`;
            }
          } else {
            // Rutinitas mingguan
            const rType = (weeklyRoutine && weeklyRoutine[dayOfWeek]) || 'new';
            eventType = rType;
            if(rType === 'new') eventLabel = 'NEW';
            else if(rType === 'review_week') eventLabel = 'WK REV';
            else if(rType === 'review_all') eventLabel = 'ALL REV';
            else if(rType === 'rest') eventLabel = 'REST';
          }
        }

        daysArr.push({
          isBlank: false,
          dayNumber: d,
          ymd: ymd,
          dateStr: ymd,
          inRange: inRange,
          isToday: ymd === today,
          eventType: eventType,
          eventLabel: eventLabel
        });
      }

      monthsResult.push({
        year: curYear,
        month: curMonth,
        monthName: `${monthNames[curMonth]} ${curYear}`,
        days: daysArr
      });

      curMonth++;
      if(curMonth > 11){
        curMonth = 0;
        curYear++;
      }
    }

    return monthsResult;
  }

  /* ──────────────────────────────────────────────────────────
     ANALITIK STUDY PLAN (Kata Lemah, Waspada & Penguasaan)
     ────────────────────────────────────────────────────────── */

  function getPlanAnalytics(plan){
    if(!plan) return null;

    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    const p = (typeof profiles !== 'undefined' && profiles[profName]) ? profiles[profName] : null;
    if(!p || !Array.isArray(p.words)) return null;

    const wordMap = new Map();
    p.words.forEach(w => {
      if(w && w.kanji) wordMap.set(w.kanji, w);
    });

    const trackedKanji = new Set(plan.learnedWords || []);
    if(plan.planCoreScores){
      Object.keys(plan.planCoreScores).forEach(k => trackedKanji.add(k));
    }

    const trackedList = [];
    trackedKanji.forEach(k => {
      if(wordMap.has(k)) trackedList.push(wordMap.get(k));
    });

    const needsAttention = []; // Sering salah atau planCoreScore rendah
    const inProgress = [];     // Sedang berkembang (<37)
    const solidMastered = [];  // Sudah dikuasai (>=37)

    trackedList.forEach(w => {
      const pStat = (plan.planWordStats && plan.planWordStats[w.kanji]) || { correct: 0, wrong: 0 };
      const wrongCount = pStat.wrong || 0;
      const correctCount = pStat.correct || 0;
      const score = getPlanCoreScore(plan, w.kanji);

      if(wrongCount > 0 && score < 37){
        needsAttention.push({
          word: w,
          wrong: wrongCount,
          correct: correctCount,
          score: score,
          reason: wrongCount >= 3 ? L3('Frequent Miss (Leech)','よく間違える (リーチ)','Sering Gagal (Leech)') : L3('Previously Missed','誤答あり','Pernah Salah')
        });
      } else if(score < 25){
        needsAttention.push({
          word: w,
          wrong: wrongCount,
          correct: correctCount,
          score: score,
          reason: L3('Low Score','低スコア','Skor Rendah')
        });
      } else if(score >= 37){
        solidMastered.push({ word: w, score: score, wrong: wrongCount, correct: correctCount });
      } else {
        inProgress.push({ word: w, score: score, wrong: wrongCount, correct: correctCount });
      }
    });

    // Urutkan kata yang butuh perhatian: yang paling sering salah di atas
    needsAttention.sort((a, b) => b.wrong - a.wrong || a.score - b.score);

    return {
      totalLearned: (plan.learnedWords || []).length,
      totalTarget: plan.totalTargetWords,
      needsAttentionCount: needsAttention.length,
      inProgressCount: inProgress.length,
      solidMasteredCount: solidMastered.length,
      needsAttention: needsAttention,
      solidMastered: solidMastered,
      inProgress: inProgress
    };
  }

  /* ──────────────────────────────────────────────────────────
     COUNTDOWN MENUJU UJIAN BERIKUTNYA
     ────────────────────────────────────────────────────────── */

  function getExamCountdown(plan){
    if(!plan) return null;
    const today = getTodayYMD();

    if(plan.survivalZone && plan.survivalZone.active){
      const days = Math.max(0, daysBetween(today, plan.survivalZone.endDate));
      const targetM = plan.milestones.find(m => m.id === plan.survivalZone.milestoneId) || plan.milestones[0];
      return {
        isSurvival: true,
        text: days === 0 ? L3('RETAKE EXAM TODAY!','本日再試験！','HARI INI UJIAN ULANG!') : L3(`${days} DAYS TO RETAKE EXAM`,`再試験まで残り ${days} 日`,`${days} HARI LAGI UJIAN ULANG`),
        badgeText: days === 0 ? L3('EXAM TODAY!','本日試験！','UJIAN HARI INI!') : L3(`${days} DAYS LEFT`,`残り ${days} 日`,`SISA ${days} HARI`),
        title: 'SURVIVAL ZONE',
        desc: days === 0 ? L3('Remedial time is up! Take the retake exam now.','補習期間が終了しました！今すぐ再試験を受けてください。','Waktu remedial habis! Ikuti ujian ulang sekarang.') : L3(`Remedial: ${days} days left before plan fails`,`プラン失敗まで補習残り ${days} 日`,`Remedial sisa ${days} hari sebelum plan gagal`),
        daysLeft: days,
        urgency: days === 0 ? 'ready' : 'high',
        isReady: days <= 0,
        milestone: targetM
      };
    }

    // Cari milestone yang belum lulus
    const nextM = plan.milestones.find(m => !m.passed && !m.failed);
    if(!nextM){
      return {
        isSurvival: false,
        text: L3('ALL EXAMS PASSED!','全試験合格！','SEMUA UJIAN LULUS!'),
        badgeText: L3('100% PASSED','100% 合格','100% LULUS'),
        title: L3('ALL EXAMS PASSED!','全試験合格！','SEMUA UJIAN LULUS!'),
        desc: L3('Congratulations! All milestones & Final Boss conquered.','おめでとうございます！全てのマイルストーン＆最終ボスを制覇しました。','Selamat! Seluruh milestone & Last Boss telah ditaklukkan.'),
        daysLeft: 0,
        urgency: 'none',
        isReady: false,
        milestone: null
      };
    }

    const days = daysBetween(today, nextM.targetDate);
    const mName = nextM.isFinalBoss ? 'FINAL TEST' : `TEST ${nextM.id}`;
    if(days <= 0){
      return {
        isSurvival: false,
        text: L3(`${mName} READY NOW`,`${mName} 受験可能`,`${mName} SIAP SEKARANG`),
        badgeText: L3('READY NOW','受験可能','SIAP SEKARANG'),
        title: mName,
        desc: nextM.isFinalBoss ? L3('Final Test: comprehensive evaluation of 75% vocabulary','最終試験：語彙75%の総合評価','Final Test evaluasi menyeluruh 75% kosakata') : L3('Periodic evaluation of learned vocabulary','学習済み語彙の定期評価','Evaluasi berkala kosakata yang telah dipelajari'),
        daysLeft: 0,
        urgency: 'ready',
        isReady: true,
        milestone: nextM
      };
    }

    return {
      isSurvival: false,
      text: L3(`${days} DAYS TO ${mName}`,`${mName} まで ${days} 日`,`${days} HARI LAGI ${mName}`),
      badgeText: L3(`${days} DAYS LEFT`,`残り ${days} 日`,`SISA ${days} HARI`),
      title: mName,
      desc: L3(`Target: Week ${nextM.targetWeek} (${formatYMDReadable(nextM.targetDate)})`,`目標：第${nextM.targetWeek}週 (${formatYMDReadable(nextM.targetDate)})`,`Target: Minggu ${nextM.targetWeek} (${formatYMDReadable(nextM.targetDate)})`),
      daysLeft: days,
      urgency: days <= 3 ? 'medium' : 'normal',
      isReady: false,
      milestone: nextM
    };
  }

  /* ──────────────────────────────────────────────────────────
     DAFTAR KOSAKATA PER TANGGAL KALENDER, ANALITIK TERFOKUS, & FREE GAME KUSTOM
     ────────────────────────────────────────────────────────── */

  function _buildSeenSet(plan){
    const s = new Set();
    if(!plan) return s;
    (plan.seenWords || []).forEach(k => s.add(k));
    (plan.learnedWords || []).forEach(k => s.add(k));
    if(plan.planWordStats) Object.keys(plan.planWordStats).forEach(k => s.add(k));
    if(plan.dayLogs){
      Object.values(plan.dayLogs).forEach(log => {
        if(log && Array.isArray(log.seenWords)) log.seenWords.forEach(k => s.add(k));
      });
    }
    return s;
  }

  function getScheduleWordListForDate(plan, ymd){
    if(!plan || !ymd) return { ymd, eventType: 'none', words: [] };
    const today = getTodayYMD();
    const wordMap = _getPlanWordMap(plan);
    const seenSet = _buildSeenSet(plan);
    const log = plan.dayLogs && plan.dayLogs[ymd];
    const logSeen = new Set((log && Array.isArray(log.seenWords)) ? log.seenWords : []);
    const examMatch = (plan.milestones || []).find(m => m.targetDate === ymd);
    const evType = examMatch ? (examMatch.isFinalBoss ? 'exam_final' : `exam_${examMatch.percent}`) : _getRoutineForDate(plan, ymd);

    let kanjiList = [];
    if(log && Array.isArray(log.words) && log.words.length > 0){
      kanjiList = [...log.words];
    } else if(ymd === today && evType === 'new'){
      const st = getOrCreateDailyStudyTask(plan);
      kanjiList = st ? [...st.words] : [];
    } else if(evType === 'new' && daysBetween(today, ymd) >= 0){
      // Proyeksikan slice kata baru untuk tanggal hari ini/mendatang berdasarkan rolling schedule
      const todayTask = getOrCreateDailyStudyTask(plan);
      const todayBatch = todayTask ? todayTask.words : [];
      const todaySet = new Set(todayBatch);
      const remainingPool = (plan.targetWordPool || []).filter(k => !plan.learnedWords.includes(k) && getPlanCoreScore(plan, k) < 37 && !todaySet.has(k));
      if(ymd === today){
        kanjiList = todayBatch;
      } else {
        const examDates = new Set((plan.milestones || []).filter(m => !m.passed && !m.failed && m.targetDate).map(m => m.targetDate));
        let newDayOffset = 0;
        let cur = addDaysToYMD(today, 1);
        let guard = 0;
        while(daysBetween(cur, ymd) >= 0 && guard < 365){
          guard++;
          if(!examDates.has(cur) && _getRoutineForDate(plan, cur) === 'new'){
            if(cur === ymd) break;
            newDayOffset++;
          }
          cur = addDaysToYMD(cur, 1);
        }
        const perDay = plan.dailyTarget || 20;
        const startIdx = newDayOffset * perDay;
        kanjiList = remainingPool.slice(startIdx, startIdx + perDay);
      }
    } else if(evType === 'review_all'){
      kanjiList = [...(plan.learnedWords || [])];
    } else if(evType === 'review_week'){
      const info = getPlanDayInfo(plan);
      const wk = String(info ? info.currentWeek : 1);
      kanjiList = (plan.weeklyBatches && plan.weeklyBatches[wk] && plan.weeklyBatches[wk].length)
        ? [...plan.weeklyBatches[wk]]
        : (plan.learnedWords || []).slice(-25);
    }

    if(kanjiList.length === 0 && (!plan.dayLogs || Object.keys(plan.dayLogs).length === 0) && seenSet.size > 0){
      const fallbackDate = plan.lastActiveDate || plan.startDate;
      if(ymd === fallbackDate){
        kanjiList = [...seenSet];
      }
    }

    const words = kanjiList.map(k => {
      const w = wordMap.get(k) || { kanji: k, hira: '', arti: '' };
      const unlocked = seenSet.has(k) || logSeen.has(k);
      const st = (plan.planWordStats && plan.planWordStats[k]) || { correct: 0, wrong: 0 };
      return {
        kanji: k,
        word: w,
        score: getPlanCoreScore(plan, k),
        seen: unlocked,
        locked: !unlocked,
        correct: st.correct || 0,
        wrong: st.wrong || 0
      };
    });

    return {
      ymd,
      eventType: evType,
      rolledOver: !!(log && log.rolledOver),
      completed: !!(log && log.completed),
      words
    };
  }

  function getStudiedScheduleDates(plan){
    if(!plan) return [];
    const seenSet = _buildSeenSet(plan);
    const out = [];
    if(plan.dayLogs){
      Object.keys(plan.dayLogs).sort().reverse().forEach(ymd => {
        const log = plan.dayLogs[ymd];
        if(!log) return;
        const allK = Array.from(new Set([...(log.seenWords || []), ...(log.words || [])]));
        const unlockedK = allK.filter(k => seenSet.has(k));
        if(unlockedK.length > 0){
          out.push({
            ymd,
            mode: log.mode || _getRoutineForDate(plan, ymd),
            words: unlockedK,
            seenCount: unlockedK.length,
            totalCount: allK.length,
            completed: !!log.completed
          });
        }
      });
    }
    if(out.length === 0 && seenSet.size > 0){
      const fallbackDate = plan.lastActiveDate || plan.startDate;
      if(fallbackDate){
        const fallbackWords = [...seenSet];
        out.push({
          ymd: fallbackDate,
          mode: 'new',
          words: fallbackWords,
          seenCount: fallbackWords.length,
          totalCount: fallbackWords.length,
          completed: false
        });
      }
    }
    return out;
  }

  function getAllStudiedWords(plan){
    if(!plan) return [];
    const wordMap = _getPlanWordMap(plan);
    const seenSet = _buildSeenSet(plan);
    const out = [];
    seenSet.forEach(k => {
      if(!wordMap.has(k)) return;
      const w = wordMap.get(k);
      const st = (plan.planWordStats && plan.planWordStats[k]) || { correct: 0, wrong: 0 };
      out.push({
        kanji: k,
        word: w,
        score: getPlanCoreScore(plan, k),
        correct: st.correct || 0,
        wrong: st.wrong || 0
      });
    });
    return out;
  }

  function getCustomFreeGameWords(plan, opts){
    if(!plan) return [];
    opts = opts || {};
    const scope = opts.scope === 'date' ? 'date' : 'all';
    const priority = opts.priority || 'score';
    const markType = opts.markType || 'all';
    const wordMap = _getPlanWordMap(plan);
    const seenSet = _buildSeenSet(plan);

    let kanjiPool = [];
    if(scope === 'date'){
      if(opts.dateYMD){
        const sched = getScheduleWordListForDate(plan, opts.dateYMD);
        const schedUnlocked = (sched && Array.isArray(sched.words)) ? sched.words.filter(x => !x.locked).map(x => x.kanji) : [];
        const log = plan.dayLogs && plan.dayLogs[opts.dateYMD];
        const logMerged = log ? Array.from(new Set([...(log.seenWords || []), ...(log.words || [])])).filter(k => seenSet.has(k)) : [];
        kanjiPool = Array.from(new Set([...schedUnlocked, ...logMerged]));
      }
    } else {
      kanjiPool = [...seenSet];
      if(kanjiPool.length === 0){
        kanjiPool = (plan.targetWordPool || []).slice(0, 25);
      }
    }

    let list = kanjiPool.map(k => wordMap.get(k)).filter(Boolean);

    if(priority === 'score'){
      list.sort((a, b) => getPlanCoreScore(plan, a.kanji) - getPlanCoreScore(plan, b.kanji));
    } else if(priority === 'mark'){
      const mkWeight = k => {
        if(typeof getWordMark !== 'function') return 0;
        const m = getWordMark(k);
        if(m === 'hard') return 4;
        if(m === 'medium') return 3;
        if(m === 'similar') return 2;
        if(m) return 1;
        return 0;
      };
      list = list.filter(w => {
        const m = typeof getWordMark === 'function' ? getWordMark(w.kanji) : false;
        if(!m) return false;
        return markType === 'all' ? true : m === markType;
      });
      if(markType === 'all'){
        list.sort((a, b) => (mkWeight(b.kanji) - mkWeight(a.kanji)) || (getPlanCoreScore(plan, a.kanji) - getPlanCoreScore(plan, b.kanji)));
      } else {
        list.sort((a, b) => getPlanCoreScore(plan, a.kanji) - getPlanCoreScore(plan, b.kanji));
      }
    } else {
      for(let i = list.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }

    if(scope === 'date') return list;
    const limit = typeof opts.limit === 'number' && opts.limit > 0 ? opts.limit : 50;
    return list.slice(0, limit);
  }

  // Export ke window
  window.StudyPlanCore = {
    hasActivePlan,
    getAllPlans,
    getActivePlan,
    setActivePlan,
    createStudyPlan,
    updatePlanInfo,
    deletePlan,
    getEligibleWordsForPlan,
    getPlanDayInfo,
    getPlanInactivityDays,
    isPlanPlayable,
    popAutoDeletedNotices,
    getPlanCoreScore,
    isPlanWordMastered,
    getDailyTaskProgress,
    getSessionWordsForPlan,
    recordAnswerInPlan,
    recordSessionCompleted,
    getExamWords,
    saveMilestoneExamProgress,
    handleExamResult,
    generatePlanCalendarMonths,
    getScheduleWordListForDate,
    getStudiedScheduleDates,
    getAllStudiedWords,
    getCustomFreeGameWords,
    getPlanAnalytics,
    getExamCountdown,
    formatYMDReadable,
    getTodayYMD
  };

})(window);
