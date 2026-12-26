/* ══════════════════════════════════════════════════════════════════
   STUDY PLAN HUB & PROFILE MENU — ANKI ATTACK
   Gaya "Industrial Instrument Panel" (.mm-root + ip-parts.js)
   - Halaman Menu Profil Study Plan (renderStudyPlanProfiles)
   - Halaman Utama Study Plan (renderStudyPlanHub):
     1 Tabel Pemberitahuan Terpadu (Circular Gauge Ring seperti Level Menu
     di tengah indikator persen + Indikator Hasil Belajar Hari Ini + Total)
     & 6 Tombol Operasi Taktis (.mm-tile)
   - Wizard, Kalender Konfirmasi, Roadmap Ujian, & Analytic Modal
   ══════════════════════════════════════════════════════════════════ */

(function(window){
  'use strict';

  /* ── Ring Bundaran 270° ala Icon Level di Main Menu (Tengah = Indikator %) ── */
  function spRingGaugeHtml(pct, labelBottom, subTop){
    const p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const R = 50, C = 2 * Math.PI * R, arc = C * 0.75;
    const fill = arc * p / 100;
    return `<div class="mm-ring splan-ring" role="img" aria-label="${p}% ${labelBottom || 'PROGRESS'}">`
      + `<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(135 60 60)">`
      + `<circle cx="60" cy="60" r="${R}" class="mm-ring-bg" stroke-dasharray="${arc.toFixed(1)} ${C.toFixed(1)}"/>`
      + (fill > 0.5 ? `<circle cx="60" cy="60" r="${R}" class="mm-ring-fg" style="--len:${fill.toFixed(1)}" stroke-dasharray="${fill.toFixed(1)} ${C.toFixed(1)}"/>` : '')
      + `</g></svg>`
      + `<div class="mm-ring-in">`
      + (subTop ? `<span class="splan-ring-k">${ipEsc(subTop)}</span>` : '')
      + `<b>${p}<small>%</small></b>`
      + `<i>${ipEsc(labelBottom || 'MASTERED')}</i>`
      + `</div></div>`;
  }

  /* ── Bar Segmen Hasil Belajar Hari Ini ── */
  function spSegBarHtml(done, total, tone){
    const tot = Math.max(1, total || 1);
    const dn = Math.min(tot, Math.max(0, done || 0));
    const pct = Math.round((dn / tot) * 100);
    if(tot <= 24){
      let segs = '';
      for(let i = 0; i < tot; i++){
        segs += `<i class="${i < dn ? 'on ' + (tone || '') : ''}"></i>`;
      }
      return `<div class="splan-segs">${segs}</div>`;
    }
    return `<span class="mm-mini splan-mini ${tone || ''}"><i style="width:${pct}%"></i><b></b></span>`;
  }

  /* ──────────────────────────────────────────────────────────
     1. HALAMAN MENU PROFIL STUDY PLAN (renderStudyPlanProfiles)
     ────────────────────────────────────────────────────────── */

  function renderStudyPlanProfiles(){
    const app = document.getElementById('app') || document.body;
    const core = window.StudyPlanCore;
    if(!core) return;

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;

    const allPlans = core.getAllPlans();
    const autoDeleted = typeof core.popAutoDeletedNotices === 'function' ? core.popAutoDeletedNotices() : [];
    const hasActive = core.hasActivePlan();
    const completedCount = allPlans.filter(p => p.status === 'completed').length;

    const sortedPlans = [...allPlans].sort((a, b) => {
      const order = { 'active': 0, 'completed': 1, 'failed': 2 };
      const oa = order[a.status] !== undefined ? order[a.status] : 3;
      const ob = order[b.status] !== undefined ? order[b.status] : 3;
      if(oa !== ob) return oa - ob;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const head = ipHeader({
      crumbL: 'ANKI ATTACK / STUDY PLAN / PROFILES',
      crumbR: `${allPlans.length} REGISTERED`,
      title: L('STUDY', '学習計画'),
      em: L3('PROFILES', '一覧', 'PROFIL'),
      glyph: 'P',
      backId: 'btn-spp-back-menu',
      right: `<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
    });

    const createBlock = hasActive
      ? `<div class="mm-callout sp-lock-callout">
           <b>⚠ ${L3('1 STUDY PLAN CURRENTLY ACTIVE', '進行中の学習プランが1件あります', '1 STUDY PLAN SEDANG AKTIF')}</b><br>
           ${L3('Cannot follow more than 1 Study Plan at the same time. Complete or delete the active plan first.', '同時に複数の学習プランは進められません。進行中のプランを完了するか削除してください。', 'Tidak dapat mengikuti lebih dari 1 Study Plan secara bersamaan. Selesaikan hingga tamat atau hapus plan yang sedang aktif terlebih dahulu.')}
         </div>
         <button id="btn-spp-create" class="mm-btn ghost" disabled>${ipIcon('lock')} <span>${L3('CREATE NEW STUDY PLAN (LOCKED)', '新規学習プラン作成（ロック中）', 'BUAT PROFIL STUDY PLAN BARU (TERKUNCI)')}</span></button>`
      : `<button id="btn-spp-create" class="mm-btn dark">${ipIcon('plus')} <span>${L3('CREATE NEW STUDY PLAN', '新規学習プランを作成', 'BUAT PROFIL STUDY PLAN BARU')}</span></button>`;

    let listHtml = '';
    if(sortedPlans.length === 0){
      listHtml = `<div class="mm-list">${ipTile({
        label: L3('NO STUDY PLAN YET', 'プラン未作成', 'BELUM ADA STUDY PLAN'),
        locked: true,
        wide: true,
        wm: 'pin',
        sub: L('CREATE A NEW STUDY PLAN PROFILE ABOVE TO START YOUR ROADMAP', '上のボタンから新しい学習プランを作成してください')
      })}</div>`;
    } else {
      listHtml = `<div class="sp-prof-stack">` + sortedPlans.map((p, idx) => {
        const isCompleted = p.status === 'completed';
        const isFailed = p.status === 'failed';
        const isActive = p.status === 'active';
        const learned = (p.learnedWords || []).length;
        const total = p.totalTargetWords || 0;
        const pct = total > 0 ? Math.min(100, Math.round((learned / total) * 100)) : 0;
        const isSurvival = isActive && p.survivalZone && p.survivalZone.active;
        const numStr = String(idx + 1).padStart(2, '0');

        if(isCompleted){
          return `
            <div class="mm-cell">
              <div class="sp-pcard ach" data-plan-id="${p.id}">
                <div class="sp-pcard-top">
                  <span class="sp-pcard-idx">${numStr} · ${ipEsc(p.levelKey.toUpperCase())} · ${p.totalWeeks}W</span>
                  <span class="sp-pcard-badge ach">👑 ACHIEVEMENT · UNDELETABLE</span>
                </div>
                <div class="sp-pcard-hero">
                  <div class="sp-pcard-hl">
                    <div class="sp-pcard-title">${ipEsc(p.title)}</div>
                    ${p.desc ? `<div class="sp-pcard-sub">${ipEsc(p.desc)}</div>` : ''}
                  </div>
                  <div class="sp-pcard-stat">
                    <b>100<small>%</small></b>
                    <span>${learned} / ${total} ${L('MASTERED', '習得')}</span>
                  </div>
                </div>
                <div class="sp-pcard-bar"><i style="width:100%"></i></div>
                <div class="sp-pcard-acts">
                  <span class="sp-pcard-meta">CLEARED ${core.formatYMDReadable(p.completedAt)} · BOSS ${p.finalBossScore != null ? p.finalBossScore + '%' : 'PASSED'}</span>
                  <button class="mm-pill on btn-spp-view-ach" data-id="${p.id}">🏆 ${L('VIEW ACHIEVEMENT', '実績を見る')}</button>
                </div>
              </div>
            </div>
          `;
        }

        if(isFailed){
          return `
            <div class="mm-cell">
              <div class="sp-pcard failed" data-plan-id="${p.id}">
                <div class="sp-pcard-top">
                  <span class="sp-pcard-idx">${numStr} · ${ipEsc(p.levelKey.toUpperCase())} · ${p.totalWeeks}W</span>
                  <span class="sp-pcard-badge fail">☠ ${L('TERMINATED', '終了')}</span>
                </div>
                <div class="sp-pcard-hero">
                  <div class="sp-pcard-hl">
                    <div class="sp-pcard-title">${ipEsc(p.title)}</div>
                    ${p.desc ? `<div class="sp-pcard-sub">${ipEsc(p.desc)}</div>` : ''}
                  </div>
                  <div class="sp-pcard-stat">
                    <b>${pct}<small>%</small></b>
                    <span>${learned} / ${total} ${L('MASTERED', '習得')}</span>
                  </div>
                </div>
                <div class="sp-pcard-bar fail"><i style="width:${pct}%"></i></div>
                <div class="sp-pcard-acts">
                  <span class="sp-pcard-meta">${L('SURVIVAL EXPIRED', 'サバイバル期間終了')}</span>
                  <button class="mm-pill btn-spp-del" data-id="${p.id}" style="color:var(--mm-red);border-color:var(--mm-red);">${L('DELETE', '削除')}</button>
                </div>
              </div>
            </div>
          `;
        }

        // ACTIVE PLAN — Simple, clean, to-the-point
        const info = core.getPlanDayInfo(p);
        const curW = info ? info.currentWeek : 1;
        return `
          <div class="mm-cell">
            <div class="sp-pcard active" data-plan-id="${p.id}">
              <div class="sp-pcard-click btn-spp-open" data-id="${p.id}" role="button" tabindex="0">
                <div class="sp-pcard-top">
                  <span class="sp-pcard-idx">${numStr} · ${ipEsc(p.levelKey.toUpperCase())} · ${L('WEEK', '第')}${curW}/${p.totalWeeks}</span>
                  <span class="sp-pcard-badge ${isSurvival ? 'fail' : 'on'}">${isSurvival ? '⚠ SURVIVAL' : L('● ACTIVE', '● 進行中')}</span>
                </div>
                <div class="sp-pcard-hero">
                  <div class="sp-pcard-hl">
                    <div class="sp-pcard-title">${ipEsc(p.title)}</div>
                    ${p.desc ? `<div class="sp-pcard-sub">${ipEsc(p.desc)}</div>` : ''}
                  </div>
                  <div class="sp-pcard-stat">
                    <b>${pct}<small>%</small></b>
                    <span>${learned} / ${total} ${L('MASTERED', '習得')}</span>
                  </div>
                </div>
                <div class="sp-pcard-bar"><i style="width:${pct}%"></i></div>
              </div>
              <div class="sp-pcard-acts">
                <div class="sp-pcard-btns">
                  <button class="mm-pill btn-spp-edit" data-id="${p.id}">${L('EDIT', '編集')}</button>
                  <button class="mm-pill btn-spp-del" data-id="${p.id}" style="color:var(--mm-red);border-color:var(--mm-red);">${L('DELETE', '削除')}</button>
                </div>
                <button class="mm-pill on btn-spp-open" data-id="${p.id}">${L('OPEN PLAN ▸', 'プランを開く ▸')}</button>
              </div>
            </div>
          </div>
        `;
      }).join('') + `</div>`;
    }

    const autoDeletedBanner = autoDeleted.length > 0
      ? `<div class="mm-callout sp-lock-callout" style="border-left-color:var(--mm-red);margin-bottom:8px;">
           <b>☠ ${L3('AUTO-DELETED DUE TO 3 DAYS INACTIVITY', '3日間の未活動により自動削除', 'DIHAPUS OTOMATIS KARENA 3 HARI TIDAK AKTIF')}</b><br>
           ${autoDeleted.map(d => `• <b>${ipEsc(d.title)}</b> (${L3('inactive', '未活動', 'tidak aktif')} ${d.inactiveDays} ${L3('days', '日', 'hari')})`).join('<br>')}
         </div>`
      : '';

    app.innerHTML = `<div class="mm-root ip-root${isJP ? ' mm-jp' : ''}"><div class="mm-wrap">
      ${head}
      ${autoDeletedBanner}
      ${ipSec('01', L('CREATE / REGISTER', '新規作成'), hasActive ? '1 ACTIVE LIMIT' : 'READY')}
      ${createBlock}
      ${ipSec('02', L('STUDY PLAN PROFILES', 'プロフィール一覧'), `${completedCount} ACHIEVEMENTS · ${allPlans.length} TOTAL`)}
      ${listHtml}
      ${ipFooter('STUDY PLAN // PROFILE REGISTRY')}
    </div></div>`;

    if(typeof ipEnter === 'function') ipEnter();

    document.getElementById('btn-spp-back-menu').addEventListener('click', () => {
      if(typeof window._kotobaGoBack === 'function') window._kotobaGoBack();
      else if(typeof renderMenu === 'function') renderMenu();
    });

    document.getElementById('btn-lang-toggle').addEventListener('click', () => {
      cycleAppLang();
      renderStudyPlanProfiles();
    });

    const createBtn = document.getElementById('btn-spp-create');
    if(createBtn && !hasActive){
      createBtn.addEventListener('click', () => openCreatePlanWizard());
    }

    app.querySelectorAll('.btn-spp-open').forEach(btn => {
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        const id = this.getAttribute('data-id');
        core.setActivePlan(id);
        const card = this.closest('.sp-pcard');
        const labelEl = card ? card.querySelector('.sp-pcard-title') : this;
        const go = () => {
          if(typeof window.renderStudyPlanHub === 'function') window.renderStudyPlanHub();
          else renderStudyPlanHub();
        };
        if(typeof ipMorphNavigate === 'function'){
          ipMorphNavigate(this, go, labelEl);
        } else {
          go();
        }
      });
    });

    app.querySelectorAll('.btn-spp-edit').forEach(btn => {
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        const id = this.getAttribute('data-id');
        const plan = core.getAllPlans().find(x => x.id === id);
        if(!plan) return;
        openEditPlanModal(plan, () => renderStudyPlanProfiles());
      });
    });

    app.querySelectorAll('.btn-spp-del').forEach(btn => {
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        const id = this.getAttribute('data-id');
        const plan = core.getAllPlans().find(x => x.id === id);
        if(!plan || plan.status === 'completed') return;
        if(typeof ipConfirm === 'function'){
          ipConfirm({
            title: L3('DELETE STUDY PLAN?', '学習プランを削除？', 'HAPUS STUDY PLAN?'),
            sub: plan.title,
            warn: L3('All roadmap progress and Plan Core data on this profile will be permanently deleted.', 'このプロフィールのロードマップ進捗とプランコアデータは完全に削除されます。', 'Seluruh progres roadmap dan data Plan Core pada profil ini akan dihapus permanen.'),
            ok: L3('DELETE PLAN', 'プラン削除', 'HAPUS PLAN'),
            cancel: L3('CANCEL', 'キャンセル', 'BATAL'),
            danger: true,
            onOk: () => {
              core.deletePlan(id);
              renderStudyPlanProfiles();
            }
          });
        }
      });
    });

    app.querySelectorAll('.btn-spp-view-ach').forEach(btn => {
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        const id = this.getAttribute('data-id');
        const plan = core.getAllPlans().find(x => x.id === id);
        if(plan) renderAchievementDetailModal(plan);
      });
    });
  }

  /* ── Modal Edit Info Plan (Menggunakan gaya kl-ov / kl-box asli game) ── */
  function openEditPlanModal(plan, onDone){
    const core = window.StudyPlanCore;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const ov = document.createElement('div');
    ov.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    ov.innerHTML = `<div class="kl-box" role="dialog" aria-modal="true">
      <div class="kl-box-h"><span class="kl-box-t">${L3('EDIT STUDY PLAN', '学習プラン編集', 'EDIT STUDY PLAN')}</span><span class="kl-box-s">${ipEsc(plan.levelKey.toUpperCase())}</span></div>
      <div class="kl-lab">${L3('STUDY PLAN TITLE', '学習プランタイトル', 'JUDUL RENCANA BELAJAR')}</div>
      <input id="sp-ed-title" type="text" value="${ipEsc(plan.title)}" placeholder="${L3('Study Plan Title', 'プランタイトル', 'Judul Study Plan')}">
      <div class="kl-lab">${L3('DESCRIPTION / TARGET GOALS', '説明・目標', 'KETERANGAN / TARGET GOALS')}</div>
      <input id="sp-ed-desc" type="text" value="${ipEsc(plan.desc || '')}" placeholder="${L3('Target description', '目標の説明', 'Keterangan target')}">
      <div class="kl-acts">
        <button class="mm-btn dark" id="sp-ed-ok">${ipIcon('check')} ${L3('SAVE', '保存', 'SIMPAN')}</button>
        <button class="mm-btn ghost" id="sp-ed-no">${L3('CANCEL', 'キャンセル', 'BATAL')}</button>
      </div>
    </div>`;
    const close = typeof _ktModalAttach === 'function' ? _ktModalAttach(ov, 'spedit') : (() => ov.remove());
    ov.querySelector('#sp-ed-no').addEventListener('click', close);
    ov.querySelector('#sp-ed-ok').addEventListener('click', () => {
      const tVal = ov.querySelector('#sp-ed-title').value.trim();
      const dVal = ov.querySelector('#sp-ed-desc').value.trim();
      if(tVal){
        core.updatePlanInfo(plan.id, tVal, dVal);
      }
      close();
      if(onDone) onDone();
    });
  }

  /* ── Modal Detail Special Achievement (Undeletable Trophy) ── */
  function renderAchievementDetailModal(plan){
    const core = window.StudyPlanCore;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const ov = document.createElement('div');
    ov.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    ov.innerHTML = `<div class="kl-box" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">🏆 ${L3('SPECIAL ACHIEVEMENT', '特別実績', 'ACHIEVEMENT KHUSUS')}</span>
        <span class="kl-box-s">${L3('UNDELETABLE RECORD', '削除不可記録', 'REKOR PERMANEN')}</span>
      </div>
      <div class="sp-ach-modal-hero">
        <div class="sp-ach-modal-l">
          <div class="mm-chip amber">👑 ${L3('ROADMAP CONQUERED', 'ロードマップ制覇', 'ROADMAP DITAKLUKKAN')}</div>
          <div class="sp-pcard-title" style="margin-top:6px;">${ipEsc(plan.title)}</div>
          <div class="sp-pcard-sub">${ipEsc(plan.desc || L3('All exam stages & The Last Boss successfully conquered.', '全ての試験ステージ＆最終ボスを制覇しました。', 'Seluruh tahapan ujian & The Last Boss berhasil ditaklukkan.'))}</div>
        </div>
        <div class="sp-ach-modal-r">
          ${spRingGaugeHtml(100, 'CLEARED', plan.levelKey.toUpperCase())}
        </div>
      </div>
      <div class="kl-sl">
        <span><b>${ipEsc(plan.levelKey.toUpperCase())}</b>LEVEL</span>
        <span><b>${(plan.learnedWords || []).length}/${plan.totalTargetWords}</b>MASTERED</span>
        <span><b>${plan.totalWeeks} WKS</b>DURATION</span>
        <span><b style="color:#1f7a45;">${plan.finalBossScore != null ? plan.finalBossScore + '%' : 'PASS'}</b>FINAL BOSS</span>
      </div>
      <div class="kl-ro">🔒 ${L3('COMPLETED ON', '完了日：', 'DISELESAIKAN PADA')} ${core.formatYMDReadable(plan.completedAt)} · ${L3('PERMANENT & UNDELETABLE', '永久保存・削除不可', 'PERMANEN & TIDAK DAPAT DIHAPUS')}</div>
      <div class="kl-acts">
        <button class="mm-btn dark" id="sp-ach-close">${ipIcon('check')} ${L3('CLOSE', '閉じる', 'TUTUP')}</button>
      </div>
    </div>`;
    const close = typeof _ktModalAttach === 'function' ? _ktModalAttach(ov, 'spach') : (() => ov.remove());
    ov.querySelector('#sp-ach-close').addEventListener('click', close);
  }

  /* ──────────────────────────────────────────────────────────
     2. HALAMAN UTAMA STUDY PLAN HUB (renderStudyPlanHub)
        Layout mengikuti desain: header standar → bar judul plan + JP
        → 1 kartu TARGET TODAY (3 ring: total / target hari ini / test,
          TIME LEFT, WEEK, tombol kalender) → 02 / TACTICAL OPERATIONS (6 tile).
        Layar FIX satu layar seperti menu utama (auto-fit tanpa scroll).
     ────────────────────────────────────────────────────────── */

  /* Ring 2-segmen (busur utama 252° + busur bawah 72° dengan 2 celah simetris di bawah).
     Proporsi angka, garis tengah, ketebalan ring, dan label dikalibrasi khusus per ukuran ring
     (big / mid / sm) agar ruang di dalam lingkaran besar terisi penuh dan lingkaran kecil tetap terbaca jelas. */
  function sphRing(pct, num, den, label, extraCls){
    const p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const R = 50, C = 2 * Math.PI * R;
    const arcMain = C * (252 / 360);
    const gap = C * (18 / 360);
    const arcCap = C * (72 / 360);
    const dashTrack = `${arcMain.toFixed(1)} ${gap.toFixed(1)} ${arcCap.toFixed(1)} ${gap.toFixed(1)}`;
    const fillMain = arcMain * (p / 100);
    const fillCap = p >= 100 ? arcCap : 0;
    const dashFill = p > 0
      ? (fillCap > 0
          ? `${fillMain.toFixed(1)} ${gap.toFixed(1)} ${fillCap.toFixed(1)} ${C.toFixed(1)}`
          : `${fillMain.toFixed(1)} ${C.toFixed(1)}`)
      : '';

    const numStr = String(num);
    const denStr = String(den);
    const isBig = extraCls === 'sph-r-big';
    const isSm = extraCls === 'sph-r-sm';

    // Kalibrasi ukuran per ring
    let sw = 8.5, ns = 25, numY = 48, lineY = 54, lx1 = 30, lx2 = 90, denY = 78, lblY = 95, lblFs = 10.5;
    if(isBig){
      sw = 7.6;
      ns = denStr.length >= 5 ? 23 : 26.5;
      numY = 47;
      lineY = 53.5;
      lx1 = 21; lx2 = 99;
      denY = 79.5;
      lblY = 95.5;
      lblFs = 9.8;
    } else if(isSm){
      sw = 10.2;
      ns = 23.5;
      numY = 45.5;
      lineY = 51.5;
      lx1 = 35; lx2 = 85;
      denY = 73.5;
      lblY = 92.5;
      lblFs = 13.5;
    }

    return `<div class="sph-ring ${extraCls || ''}" role="img" aria-label="${ipEsc(numStr)} / ${ipEsc(denStr)} ${ipEsc(label)}">`
      + `<svg viewBox="0 0 120 120" aria-hidden="true">`
      + `<g transform="rotate(144 60 60)">`
      + `<circle cx="60" cy="60" r="${R}" class="sph-rbg" stroke-width="${sw}" stroke-dasharray="${dashTrack}"/>`
      + (dashFill ? `<circle cx="60" cy="60" r="${R}" class="sph-rfg" stroke-width="${sw}" stroke-dasharray="${dashFill}"/>` : '')
      + `</g>`
      + `<text x="60" y="${numY}" class="sph-rn" font-size="${ns}" text-anchor="middle">${ipEsc(numStr)}</text>`
      + `<line x1="${lx1}" x2="${lx2}" y1="${lineY}" y2="${lineY}" class="sph-rl"/>`
      + `<text x="60" y="${denY}" class="sph-rn" font-size="${ns}" text-anchor="middle">${ipEsc(denStr)}</text>`
      + `<text x="60" y="${lblY}" class="sph-rt" font-size="${lblFs}" text-anchor="middle">${ipEsc(label)}</text>`
      + `</svg></div>`;
  }

  /* Tile operasi Study Plan sesuai desain:
     - Nomor 01 / di kiri atas sejajar dengan judul besar di sebelahnya
     - Saat terkunci (locked): tampil gelap dengan ikon gembok putih + LOCKED + alasan */
  function sphOpTile(o){
    const lockSvg = `<svg viewBox="0 0 32 36" aria-hidden="true"><rect x="5" y="15" width="22" height="17" rx="2.5" fill="#fff"/><path d="M10 15v-4.5a6 6 0 0112 0V15" fill="none" stroke="#fff" stroke-width="3"/><circle cx="16" cy="22" r="2" fill="#0b0d0f"/><path d="M16 23.5v3.5" stroke="#0b0d0f" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    const footHtml = o.footLeft != null
      ? `<span class="sph-ft">`
          + `<span class="sph-fl${o.footBarLeft ? ' bar' : ''}">${o.footLeft}</span>`
          + `<span class="sph-fr${o.footDivider ? ' div' : ''}"><b class="sph-fn${o.footRed ? ' red' : ''}">${ipEsc(String(o.footNum))}</b></span>`
        + `</span>`
      : '';
    const ghostHtml = o.ghostRight ? `<span class="sph-ghost">${ipEsc(o.ghostRight)}</span>` : '';
    const lockHtml = o.locked
      ? `<span class="sph-lock-ov">${lockSvg}<b>${ipEsc(o.lockTitle || 'LOCKED')}</b><i>${ipEsc(o.lockReason || '')}</i></span>`
      : '';

    return `<div class="mm-cell">`
      + `<button type="button" id="${o.id}" class="mm-tile sph-tile${o.locked ? ' sph-locked' : ''}" aria-label="${ipEsc(o.label)}">`
      + `<span class="sph-t-top"><span class="sph-t-idx">${o.idx} /</span><span class="sph-t-main"><span class="sph-t-lbl">${ipEsc(o.label)}</span><span class="sph-t-sub${o.subSmall ? ' sm' : ''}">${ipEsc(o.sub)}</span></span></span>`
      + footHtml
      + ghostHtml
      + (o.wm ? `<span class="mm-wm">${ipIcon(o.wm)}</span>` : '')
      + lockHtml
      + `</button></div>`;
  }

  /* Fit satu layar di HP (<600px); di tablet (>=600px) pakai skala 1:1 dengan grid responsif CSS */
  function sphFit(){
    const root = document.querySelector('.sph-root'); if(!root) return;
    const iw = window.innerWidth, ih = window.innerHeight;
    if(iw >= 600){
      root.style.zoom = ''; root.style.width = ''; root.style.minHeight = ''; root.style.height = '';
      root.dataset.fit = '1.000';
      return;
    }
    const zMax = 1, zMin = 0.72;
    const apply = z => { root.style.zoom = z; root.style.width = (iw / z) + 'px'; root.style.minHeight = '0'; root.style.height = 'auto'; };
    const fits = z => { apply(z); return root.getBoundingClientRect().height <= ih + 0.5; };
    let lo = zMin, hi = zMax, z;
    if(fits(zMax)) z = zMax;
    else { for(let i = 0; i < 9; i++){ const m = (lo + hi) / 2; if(fits(m)) lo = m; else hi = m; } z = lo; }
    apply(z);
    root.style.height = (ih / z) + 'px';
    root.dataset.fit = z.toFixed(3);
  }
  if(!window._sphFitBound){
    window._sphFitBound = true;
    let _t = null;
    const again = () => { cancelAnimationFrame(_t); _t = requestAnimationFrame(sphFit); };
    window.addEventListener('resize', again);
    window.addEventListener('orientationchange', () => setTimeout(again, 150));
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  }

  function renderStudyPlanHub(){
    const app = document.getElementById('app') || document.body;
    const core = window.StudyPlanCore;
    if(!core) return;

    const activePlan = core.getActivePlan();
    if(!activePlan || (typeof core.isPlanPlayable === 'function' ? !core.isPlanPlayable(activePlan) : activePlan.status !== 'active')){
      renderStudyPlanProfiles();
      return;
    }

    const inactiveDays = typeof core.getPlanInactivityDays === 'function' ? core.getPlanInactivityDays(activePlan) : 0;
    let inactiveNoticeHtml = '';
    if(inactiveDays >= 1){
      const urgent = inactiveDays >= 2;
      inactiveNoticeHtml = `<div class="sph-inactive-notice${urgent ? ' urgent' : ''}">
        <b>${urgent ? '🚨' : '⚠'} ${L3(
          urgent ? `FINAL WARNING: ${inactiveDays} DAYS INACTIVE` : `${inactiveDays} DAY INACTIVE`,
          urgent ? `最終警告：${inactiveDays}日間未活動` : `${inactiveDays}日間未活動`,
          urgent ? `PERINGATAN TERAKHIR: ${inactiveDays} HARI TIDAK AKTIF` : `TIDAK AKTIF ${inactiveDays} HARI`
        )}</b>
        <span>${L3(
          `Play today! Profile auto-deletes after 3 inactive days (${3 - inactiveDays}d left).`,
          `本日プレイしてください！3日間未活動で自動削除されます（残り${3 - inactiveDays}日）。`,
          `Segera belajar! Profil Study Plan otomatis dihapus jika 3 hari tanpa kabar (sisa ${3 - inactiveDays} hari).`
        )}</span>
      </div>`;
    }

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;

    const info = core.getPlanDayInfo(activePlan);
    const analytics = core.getPlanAnalytics(activePlan);
    const countdown = core.getExamCountdown(activePlan);
    const taskProg = core.getDailyTaskProgress(activePlan);
    const isSurvival = info.isSurvival;
    const isExamDay = !!countdown.isReady;

    /* ── data tugas hari ini ── */
    const stDone = taskProg.study.done, stTotal = taskProg.study.total, stCompleted = taskProg.study.completed;
    const rvMode = taskProg.review.mode, rvDone = taskProg.review.done, rvTotal = taskProg.review.total;
    const rvCompleted = taskProg.review.completed && rvTotal > 0;
    const rawanCount = analytics ? analytics.needsAttentionCount : 0;

    /* ring tengah ("TARGET") & label jadwal hari ini */
    const rt = info.routineType;
    let todayLabel = L('LEARNING NEW KOTOBA', '新しい単語を学習');
    let tDone = stDone, tTotal = stTotal;
    if(rt === 'review_week'){
      todayLabel = L('REVIEW THIS WEEK KOTOBA', '今週の単語を復習');
      tDone = rvDone; tTotal = rvTotal;
    } else if(rt === 'review_all'){
      todayLabel = L('REVIEW ALL LEARNED KOTOBA', '習得した全単語を復習');
      tDone = rvDone; tTotal = rvTotal;
    } else if(rt === 'rest'){
      todayLabel = L('REST DAY', '休息日');
      tDone = 0; tTotal = 0;
    }
    if(isExamDay){
      todayLabel = (countdown.milestone && countdown.milestone.isFinalBoss)
        ? L('FINAL TEST DAY', '最終試験日')
        : L(`TEST ${countdown.milestone ? countdown.milestone.id : ''} DAY`, `テスト${countdown.milestone ? countdown.milestone.id : ''} 試験日`);
    } else if(isSurvival){
      todayLabel = L('SURVIVAL ZONE · REMEDIAL', 'サバイバルゾーン · 補習期間');
    }
    const tPct = tTotal > 0 ? (tDone / tTotal) * 100 : 0;

    /* ring TEST = hanya 3 Test reguler (T1, T2, T3 — tiap 25%); Final Test (FT) terpisah */
    const regularTests = activePlan.milestones.filter(m => !m.isFinalBoss);
    const msTotal = regularTests.length;
    const msPassed = regularTests.filter(m => m.passed).length;

    /* TIME LEFT = hitung mundur ke ujian berikutnya; garis WEEK = progres waktu plan */
    let timeLeftTxt;
    if(isSurvival) timeLeftTxt = L(`${info.survivalDaysLeft} days remedial`, `補習残り${info.survivalDaysLeft}日`);
    else if(isExamDay) timeLeftTxt = L('Exam today!', '本日試験日！');
    else if(countdown.milestone) timeLeftTxt = L(`${countdown.daysLeft} days more`, `あと${countdown.daysLeft}日`);
    else timeLeftTxt = L('All exams passed', '全試験合格');
    const timePct = Math.max(0, Math.min(100, (info.daysPassed / Math.max(1, info.totalDays)) * 100));

    /* ── Aturan Buka/Tutup (Lock) 6 Tile Berdasarkan Jadwal Harian, Ujian, & Survival ──
       1. Hari Belajar Baru (rt === 'new'): STUDY buka, REVIEW tutup
       2. Hari Review (rt === 'review_week' / 'review_all'): REVIEW buka (sesuai jenisnya), STUDY tutup
       3. Hari Istirahat (rt === 'rest'): STUDY & REVIEW tutup, FREE GAME buka
       4. Hari Ujian (isExamDay): STUDY, REVIEW, & FREE GAME tutup — fokus hanya TEST!
       5. Survival Zone (hari remedial sebelum ujian ulang): hanya FREE GAME, TEST, & EXIT yang buka */
    const studyLocked = isExamDay || isSurvival || rt !== 'new';
    let studyLockReason = '';
    if(isExamDay) studyLockReason = L('Locked during Exam Day', '試験日のためロック中');
    else if(isSurvival) studyLockReason = L('Locked in Survival Zone', 'サバイバル期間のためロック中');
    else if(rt === 'review_week' || rt === 'review_all') studyLockReason = L('Today is review kotoba day', '今日は復習の日です');
    else studyLockReason = L('Today is rest day', '今日は休息日です');

    const isReviewDay = (rt === 'review_week' || rt === 'review_all');
    const reviewLocked = isExamDay || isSurvival || !isReviewDay;
    let reviewLockReason = '';
    if(isExamDay) reviewLockReason = L('Locked during Exam Day', '試験日のためロック中');
    else if(isSurvival) reviewLockReason = L('Locked in Survival Zone', 'サバイバル期間のためロック中');
    else reviewLockReason = L('Today is not review kotoba day', '今日は復習の日ではありません');

    const freeLocked = isExamDay;
    const freeLockReason = L('Locked during Exam Day', '試験日のためロック中');

    const testLocked = !isExamDay && !isSurvival;
    const testLockReason = countdown.milestone
      ? L(`Next test is ${countdown.daysLeft} days left`, `次のテストまであと${countdown.daysLeft}日`)
      : L('All tests completed', '全テスト完了');

    const analyticLocked = isSurvival || isExamDay;
    const analyticLockReason = isExamDay
      ? L('Locked during Exam Day', '試験日のためロック中')
      : L('Locked in Survival Zone', 'サバイバル期間のためロック中');

    /* ── Angka & Subtitle Tile (bilangan bulat utuh sesuai desain) ── */
    const remainStudy = Math.max(0, stTotal - stDone);
    const remainReview = isReviewDay ? Math.max(0, rvTotal - rvDone) : (activePlan.learnedWords || []).length;
    const reviewSub = (rt === 'review_all' || rvMode === 'review_all')
      ? L('play all learned review kotoba', '習得した全単語を復習する')
      : L('play this week review kotoba', '今週の単語を復習する');
    const nextTestGhost = countdown.milestone
      ? (countdown.milestone.isFinalBoss ? 'FINAL' : `TEST ${countdown.milestone.id}`)
      : 'DONE';
    const lockTitleStr = L('LOCKED', 'ロック中');

    const tile1 = sphOpTile({
      id: 'btn-sp-study',
      idx: '01',
      label: L('STUDY', '学習'),
      sub: L('Play your task today', '今日の課題をプレイ'),
      footLeft: L('NEED TO LEARN', '学習残り'),
      footBarLeft: true,
      footNum: remainStudy,
      wm: 'book',
      locked: studyLocked,
      lockTitle: lockTitleStr,
      lockReason: studyLockReason
    });

    const tile2 = sphOpTile({
      id: 'btn-sp-review',
      idx: '02',
      label: L('REVIEW', '復習'),
      sub: reviewSub,
      footLeft: L('NEED TO LEARN', '復習残り'),
      footBarLeft: false,
      footNum: remainReview,
      wm: 'clock',
      locked: reviewLocked,
      lockTitle: lockTitleStr,
      lockReason: reviewLockReason
    });

    const tile3 = sphOpTile({
      id: 'btn-sp-free',
      idx: '03',
      label: L('FREE GAME', 'フリー'),
      sub: L('Play learned kotoba from kotoba that already learned or mastered', '学習・習得済みの単語で自由に練習'),
      subSmall: true,
      wm: 'sword',
      locked: freeLocked,
      lockTitle: lockTitleStr,
      lockReason: freeLockReason
    });

    const tile4 = sphOpTile({
      id: 'btn-sp-test',
      idx: '04',
      label: L('TEST', 'テスト'),
      sub: L('Do task test', 'マイルストーン試験を受ける'),
      ghostRight: nextTestGhost,
      wm: 'target',
      locked: testLocked,
      lockTitle: lockTitleStr,
      lockReason: testLockReason
    });

    const tile5 = sphOpTile({
      id: 'btn-sp-analytic',
      idx: '05',
      label: L('ANALYTIC', '分析'),
      sub: L('KOTOBA TODAY', '単語データ分析'),
      footLeft: `<b>KOTOBA</b><br>${L('Need Attention', '要注意単語')}`,
      footBarLeft: true,
      footDivider: true,
      footNum: rawanCount,
      footRed: true,
      wm: 'analyst',
      locked: analyticLocked,
      lockTitle: lockTitleStr,
      lockReason: analyticLockReason
    });

    const tile6 = sphOpTile({
      id: 'btn-sp-mainmenu',
      idx: '06',
      label: L('EXIT', '終了'),
      sub: L('BACK TO MAIN MENU', 'メインメニューへ戻る'),
      wm: 'back',
      locked: false
    });

    const head = ipHeader({
      crumbL: 'ANKI ATTACK / STUDY PLAN / COMMAND HUB',
      crumbR: `${activePlan.levelKey.toUpperCase()} · W${info.currentWeek}/${info.totalWeeks}`,
      title: L('STUDY', '学習'),
      em: L('PLAN', '計画'),
      glyph: 'S',
      backId: 'btn-sp-top-profiles',
      right: `<div class="sph-tb"><span class="sph-plan">${ipEsc(activePlan.title)}</span>`
        + `<div class="mm-lang"><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div></div>`
    });

    const calIcon = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="26" height="24" rx="3" fill="currentColor"/><rect x="3" y="5" width="26" height="6" rx="3" fill="currentColor"/><path d="M9 2v6M23 2v6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><g fill="#fff"><rect x="7" y="14" width="4" height="4"/><rect x="14" y="14" width="4" height="4"/><rect x="21" y="14" width="4" height="4"/><rect x="7" y="21" width="4" height="4"/><rect x="14" y="21" width="4" height="4"/></g></svg>`;

    app.innerHTML = `<div class="mm-root st-root sph-root${isJP ? ' mm-jp' : ''}"><div class="mm-wrap">
      ${head}
      <div class="mm-cell sph-cellcard">
        <div class="sph-card${isSurvival ? ' survival' : ''}">
          <div class="sph-ch">
            <span class="sph-ct">${L('TARGET TODAY', '本日の目標')}</span>
            <span class="sph-cs">${ipEsc(todayLabel)}</span>
          </div>
          ${inactiveNoticeHtml}
          <div class="sph-stage">
            ${sphRing(info.progressPct, info.learnedCount, info.totalTarget, L('Total Progress', '総合進捗'), 'sph-r-big')}
            ${sphRing(tPct, tDone, tTotal, L('TARGET', '目標'), 'sph-r-mid')}
            ${sphRing(msTotal ? (msPassed / msTotal) * 100 : 0, msPassed, msTotal, L('TEST', 'テスト'), 'sph-r-sm')}
          </div>
          <div class="sph-foot">
            <div class="sph-axis">
              <span class="sph-tl-top">${L('TIME LEFT', '残り日数')}</span>
              <i class="sph-tl-line"></i>
              <em class="sph-wk-lbl">${L('WEEK', '第')} ${info.currentWeek}${isJP ? '週' : ''}</em>
              <i class="sph-wkline"><u style="width:${timePct.toFixed(1)}%"></u></i>
              <b class="sph-tl-bot">${ipEsc(timeLeftTxt)}</b>
            </div>
            <button class="sph-cal" id="btn-sp-cal" aria-label="Calendar">${calIcon}<span>${L('CALENDAR', 'カレンダー')}</span></button>
          </div>
        </div>
      </div>
      ${ipSec('02', L('TACTICAL OPERATIONS', 'タクティカル操作'), isExamDay ? L('EXAM DAY: TEST ONLY', '試験日：テストのみ') : (isSurvival ? 'SURVIVAL: 03 · 04 · 06 ONLY' : ''))}
      <div class="sph-ops">${tile1}${tile2}${tile3}${tile4}${tile5}${tile6}</div>
      ${ipFooter(`STUDY PLAN // ${activePlan.title.toUpperCase()} // ${info.progressPct}% MASTERED`)}
    </div></div>`;

    if(typeof ipEnter === 'function') ipEnter();
    // Staggered sequential wipe for Study Plan Hub tiles & rings
    const rootEl = app.querySelector('.sph-root');
    if(rootEl && rootEl.classList.contains('ip-enter')){
      rootEl.querySelectorAll('.sph-tile').forEach((el, i) => {
        el.style.setProperty('--d', (140 + i * 48) + 'ms');
      });
      rootEl.querySelectorAll('.sph-ring').forEach((el, i) => {
        el.style.setProperty('--d', (100 + i * 70) + 'ms');
      });
    }
    sphFit();
    setTimeout(sphFit, 350);

    // ── EVENT LISTENERS ──
    document.getElementById('btn-sp-top-profiles').addEventListener('click', () => {
      if(typeof window._kotobaGoBack === 'function') window._kotobaGoBack();
      else renderStudyPlanProfiles();
    });

    document.getElementById('btn-lang-toggle').addEventListener('click', () => {
      cycleAppLang();
      renderStudyPlanHub();
    });

    document.getElementById('btn-sp-cal').addEventListener('click', () => renderPlanCalendarModal(activePlan));

    // 01 / STUDY
    document.getElementById('btn-sp-study').addEventListener('click', () => {
      if(studyLocked){
        if(typeof _showToast === 'function') _showToast(studyLockReason, '#d42b2b');
        return;
      }
      if(stCompleted){
        if(typeof _showToast === 'function') _showToast(L('Today\'s study task is done (all words reached Mastered ≥37)!', '本日の学習課題は完了しました（全単語Mastered ≥37達成）！'), '#1f7a45');
        return;
      }
      startDailyStudySession(activePlan, 'new');
    });

    // 02 / REVIEW
    document.getElementById('btn-sp-review').addEventListener('click', () => {
      if(reviewLocked){
        if(typeof _showToast === 'function') _showToast(reviewLockReason, '#d42b2b');
        return;
      }
      if(rvTotal === 0){
        if(typeof _showToast === 'function') _showToast(L('No mastered kotoba to review yet. Finish STUDY first.', '復習できる習得済み単語がまだありません。'), '#8f4a00');
        return;
      }
      if(rvCompleted){
        if(typeof _showToast === 'function') _showToast(L('Today\'s review task is done (all words reached Mastered ≥37)!', '本日の復習課題は完了しました！'), '#1f7a45');
        return;
      }
      startDailyStudySession(activePlan, rvMode);
    });

    // 03 / FREE GAME — popup pengaturan terpisah (pilih jadwal/semua, priority skor/mark, langsung main 6 pilihan)
    document.getElementById('btn-sp-free').addEventListener('click', () => {
      if(freeLocked){
        if(typeof _showToast === 'function') _showToast(freeLockReason, '#d42b2b');
        return;
      }
      openStudyPlanFreeGameModal(activePlan);
    });

    // 04 / TEST
    document.getElementById('btn-sp-test').addEventListener('click', () => {
      if(testLocked){
        if(typeof _showToast === 'function') _showToast(testLockReason, '#4d5250');
        renderExamRoadmapModal(activePlan, countdown);
        return;
      }
      if(window.StudyPlanExam && typeof window.StudyPlanExam.startExam === 'function'){
        window.StudyPlanExam.startExam(activePlan, countdown.milestone);
      }
    });

    // 05 / ANALYTIC (Halaman penuh high-density bergaya Vocab Database)
    document.getElementById('btn-sp-analytic').addEventListener('click', function(){
      if(analyticLocked){
        if(typeof _showToast === 'function') _showToast(analyticLockReason, '#d42b2b');
        return;
      }
      window._spaState = null;
      const go = () => {
        if(typeof window.renderStudyPlanAnalytic === 'function') window.renderStudyPlanAnalytic();
        else renderStudyPlanAnalytic();
      };
      const lbl = this.querySelector('.sph-t-lbl') || this;
      if(typeof ipMorphNavigate === 'function'){
        ipMorphNavigate(this, go, lbl);
      } else {
        go();
      }
    });

    // 06 / EXIT
    document.getElementById('btn-sp-mainmenu').addEventListener('click', () => {
      if(typeof window._kotobaResetTo === 'function') window._kotobaResetTo('renderMenu');
      else if(typeof renderMenu === 'function') renderMenu();
    });
  }

  /* ── Helper deskripsi kegiatan tanggal kalender ── */
  function getCalendarEventInfo(cell, isJP){
    if(!cell || !cell.inRange){
      return {
        badge: isJP ? '期間外' : 'OUTSIDE',
        title: isJP ? 'プラン期間外' : 'OUTSIDE PLAN',
        desc: isJP ? 'この日付は学習プランの期間外です。' : 'This date is outside the Study Plan schedule.'
      };
    }
    const ev = cell.eventType || 'none';
    const map = {
      new: {
        badge: '✦ NEW',
        title: isJP ? '新規単語学習' : 'STUDY NEW KOTOBA',
        desc: isJP ? '本日のノルマ単語をすべてMastered (≥37) にする日です。' : 'Learn today\'s daily quota until every word reaches Mastered (≥37).'
      },
      review_week: {
        badge: '↺ WK REV',
        title: isJP ? '今週の復習' : 'WEEKLY REVIEW',
        desc: isJP ? '今週学習した単語を復習します（新規学習はロック）。' : 'Review kotoba learned this week. STUDY is locked today.'
      },
      review_all: {
        badge: '★ ALL REV',
        title: isJP ? '総復習' : 'ALL LEARNED REVIEW',
        desc: isJP ? 'これまでに学習した全単語を総復習します（新規学習はロック）。' : 'Review all learned kotoba so far. STUDY is locked today.'
      },
      rest: {
        badge: '☕ REST',
        title: isJP ? '休息日' : 'REST DAY',
        desc: isJP ? '新規ノルマはありません。フリー練習・分析は利用可能です。' : 'No new quota today. Free Game & Analytic remain open.'
      },
      exam_25: {
        badge: 'TEST 1',
        title: isJP ? '第1回 テスト (25%)' : 'TEST 1 (25% CHECKPOINT)',
        desc: isJP ? '学習済み単語の3テスト構成（100語ごと分割）・合格ライン70%。' : 'Periodic evaluation of learned kotoba (3 Tests, per-100 parts, min 70%).'
      },
      exam_50: {
        badge: 'TEST 2',
        title: isJP ? '第2回 テスト (50%)' : 'TEST 2 (50% CHECKPOINT)',
        desc: isJP ? '学習済み単語の3テスト構成（100語ごと分割）・合格ライン70%。' : 'Periodic evaluation of learned kotoba (3 Tests, per-100 parts, min 70%).'
      },
      exam_75: {
        badge: 'TEST 3',
        title: isJP ? '第3回 テスト (75%)' : 'TEST 3 (75% CHECKPOINT)',
        desc: isJP ? '学習済み単語の3サブテスト構成（100語ごと分割）・合格ライン70%。' : 'Periodic evaluation of learned kotoba (3 Sub-Tests, per-100 parts, min 70%).'
      },
      exam_100: {
        badge: 'TEST 4',
        title: isJP ? '第4回 テスト (100%)' : 'TEST 4 (100% CHECKPOINT)',
        desc: isJP ? '全範囲の3サブテスト構成（100語ごと分割）・合格ライン70%。' : '4th 25% checkpoint evaluation (3 Sub-Tests, per-100 parts, min 70%).'
      },
      exam_final: {
        badge: 'FINAL TEST',
        title: isJP ? '最終試験 (FINAL TEST)' : 'FINAL TEST (BOSS EVALUATION)',
        desc: isJP ? '全範囲の75%から出題される最終試験。突破で特別実績を獲得！' : 'Comprehensive Final Test covering 75% of all plan kotoba. Clear to earn Special Achievement!'
      }
    };
    return map[ev] || { badge: 'INFO', title: cell.eventLabel || 'SCHEDULE', desc: '' };
  }

  function closePopWithAnim(pop){
    if(!pop || pop.classList.contains('closing')) return;
    pop.classList.add('closing');
    setTimeout(() => { if(pop.parentNode) pop.remove(); }, 210);
  }

  /* ── Kotak Informasi + Daftar Kosakata saat tanggal kalender ditekan ── */
  function showCalendarDateInfoBox(parentOverlay, cell, core, isJP, plan){
    const existing = parentOverlay.querySelector('.sp-cal-infopop');
    if(existing) existing.remove();
    const info = getCalendarEventInfo(cell, isJP);
    const ev = cell.eventType || 'none';
    const ymd = cell.ymd || cell.dateStr;
    const sched = (plan && typeof core.getScheduleWordListForDate === 'function')
      ? core.getScheduleWordListForDate(plan, ymd)
      : { words: [] };
    const wordsList = sched.words || [];
    const seenCount = wordsList.filter(w => !w.locked).length;

    let wordsHtml = '';
    if(wordsList.length > 0){
      wordsHtml = `<div class="sp-cip-whead">
        <span>${L3('KOTOBA LIST','単語リスト','DAFTAR KOTOBA')} (${seenCount}/${wordsList.length} ${L3('SEEN','遭遇済','DITEMUI')})</span>
        ${sched.rolledOver ? `<em class="sp-cip-roll">${L3('ROLLED OVER','繰越','BERGULIR')}</em>` : ''}
      </div>
      <div class="sp-cip-words">
        ${wordsList.map((item, idx) => {
          if(item.locked){
            return `<div class="sp-cip-wrow locked">
              <span class="sp-cip-wn">${idx + 1}</span>
              <span class="sp-cip-wlock">${ipIcon('lock')} ${L3('LOCKED · Not encountered yet','ロック中 · 未遭遇の単語','TERKUNCI · Belum ditemui di jadwal ini')}</span>
            </div>`;
          }
          const w = item.word || {};
          const mkVal = typeof getWordMark === 'function' ? getWordMark(w.kanji || item.kanji) : w.mark;
          return `<div class="sp-cip-wrow">
            <span class="sp-cip-wn">${idx + 1}</span>
            <div class="sp-cip-wmain">
              <b>${ipEsc(w.kanji || item.kanji)}</b>
              ${typeof markBadgeHtml === 'function' ? markBadgeHtml(mkVal) : ''}
              <span>${ipEsc(w.hira || '')}</span>
              <small>${ipEsc(w.arti || '—')}</small>
            </div>
            <span class="sp-cip-wsc">${item.score}/50</span>
          </div>`;
        }).join('')}
      </div>`;
    }

    const pop = document.createElement('div');
    pop.className = 'sp-cal-infopop';
    pop.innerHTML = `<div class="sp-cip-box sp-cip-wide ${ev}" role="dialog" aria-modal="true">
      <div class="sp-cip-h">
        <span class="sp-cip-date">${core.formatYMDReadable(ymd)}${cell.isToday ? ` · <em>${isJP ? '本日' : 'TODAY'}</em>` : ''}</span>
        <span class="sp-cip-tag ${ev}">${ipEsc(info.badge)}</span>
      </div>
      <div class="sp-cip-title">${ipEsc(info.title)}</div>
      <div class="sp-cip-desc">${ipEsc(info.desc)}</div>
      ${wordsHtml}
      <button type="button" class="mm-btn dark sp-cip-close">${isJP ? '閉じる' : 'OK / CLOSE'}</button>
    </div>`;
    pop.addEventListener('click', (e) => { if(e.target === pop) closePopWithAnim(pop); });
    pop.querySelector('.sp-cip-close').addEventListener('click', () => closePopWithAnim(pop));
    parentOverlay.appendChild(pop);
  }

  /* ── Helper render grid kalender dengan animasi beruntun per tanggal ── */
  function renderCalendarGridBody(container, curMonth, selectedYMD, isJP, animateCascade, onSelectCell){
    let cellIdx = 0;
    container.innerHTML = `<div class="sp-cal-grid ${animateCascade ? 'casc' : ''}">
      ${(isJP ? ['月','火','水','木','金','土','日'] : ['MON','TUE','WED','THU','FRI','SAT','SUN']).map(d => `<div class="sp-cal-dow">${d}</div>`).join('')}
      ${curMonth.days.map(cell => {
        const ci = cellIdx++;
        if(cell.isBlank) return `<div class="sp-cal-blank" style="--ci:${ci}"></div>`;
        const ymd = cell.ymd || cell.dateStr;
        if(!cell.inRange) return `<div class="sp-cal-cell out" style="--ci:${ci}"><span class="sp-c-num">${cell.dayNumber}</span></div>`;
        const ev = cell.eventType || 'none';
        const isSel = ymd === selectedYMD;
        return `<button type="button" class="sp-cal-cell in ${cell.isToday ? 'today' : ''} ${isSel ? 'sel' : ''} ${ev}" style="--ci:${ci}" data-ymd="${ymd}">
          <span class="sp-c-num">${cell.dayNumber}${cell.isToday ? '<i>●</i>' : ''}</span>
          ${cell.eventLabel ? `<span class="sp-c-pill ${ev}">${ipEsc(cell.eventLabel)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`;

    container.querySelectorAll('.sp-cal-cell.in').forEach(btn => {
      btn.addEventListener('click', function(){
        const ymd = this.getAttribute('data-ymd');
        const clickedCell = curMonth.days.find(d => !d.isBlank && (d.ymd || d.dateStr) === ymd);
        container.querySelectorAll('.sp-cal-cell.in').forEach(c => c.classList.toggle('sel', c === this));
        if(clickedCell && onSelectCell) onSelectCell(clickedCell);
      });
    });
  }

  /* ── Helper Bar Pemilih Tanggal Kalender (1 tombol ringkas menggantikan deretan tombol tanggal) ── */
  function _spCalBarHtml(id, selectedYMD, countNum, planTitle, emptyLabel){
    const core = window.StudyPlanCore;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const calSvg = `<svg class="sp-cal-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="square" aria-hidden="true"><rect x="3" y="4" width="18" height="17"/><path d="M3 9h18M8 2v4M16 2v4"/><rect x="7" y="13" width="3" height="3" fill="currentColor" stroke="none"/><rect x="14" y="13" width="3" height="3" fill="currentColor" stroke="none"/></svg>`;
    const hasDate = !!selectedYMD;
    const dateLabel = hasDate ? core.formatYMDReadable(selectedYMD) : (emptyLabel || L3('NO STUDIED SCHEDULE YET','学習済み日程なし','BELUM ADA JADWAL DIPELAJARI'));
    const countLabel = hasDate ? `${fmtNum(countNum || 0)} ${L3('KOTOBA','語','KOTOBA')}` : (planTitle || '');
    return `<button type="button" class="spw-level-bar sp-cal-bar" id="${id}">
      <span class="sp-cb-left">
        <i></i>
        ${calSvg}
        <span class="sp-cb-txt">
          <b>${ipEsc(dateLabel)}</b>
          ${countLabel ? `<small>${ipEsc(countLabel)}</small>` : ''}
        </span>
      </span>
      <span class="spw-split-pill sp-cb-split">
        <span class="spw-sp-l">${L3('DATE','日付','TANGGAL')}</span>
        <span class="spw-sp-r">${L3('CALENDAR ▸','カレンダー ▸','KALENDER ▸')}</span>
      </span>
    </button>`;
  }

  /* ── Pemilih Tanggal Jadwal Berbasis Kalender (Analytic & Free Game) ── */
  function openScheduleCalendarPicker(plan, currentYMD, onPick, hostOverlay){
    const core = window.StudyPlanCore;
    if(!core || !plan) return;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const studiedList = typeof core.getStudiedScheduleDates === 'function' ? core.getStudiedScheduleDates(plan) : [];
    const studiedMap = new Map(studiedList.map(d => [d.ymd, d]));
    const months = core.generatePlanCalendarMonths(plan.startDate, plan.totalWeeks, plan.weeklyRoutine, plan.milestones, plan.endDate);
    if(!months.length) return;

    const targetRef = currentYMD || (studiedList[0] && studiedList[0].ymd) || core.getTodayYMD();
    let idx = -1;
    if(targetRef){
      const dRef = new Date(targetRef + 'T00:00:00');
      idx = months.findIndex(m => m.year === dRef.getFullYear() && m.month === dRef.getMonth());
    }
    if(idx < 0){
      const now = new Date();
      idx = months.findIndex(m => m.year === now.getFullYear() && m.month === now.getMonth());
    }
    if(idx < 0) idx = 0;

    const innerHtml = `<div class="${hostOverlay ? 'spw-pop-box sp-calpick-box' : 'kl-box sp-confirm-box sp-calpick-modal'}" role="dialog" aria-modal="true">
      <div class="${hostOverlay ? 'spw-pop-h' : 'kl-box-h'}">
        <span class="${hostOverlay ? '' : 'kl-box-t'}">${L3('SELECT SCHEDULE DATE','学習日の選択','PILIH TANGGAL JADWAL')}</span>
        ${hostOverlay ? `<em>${studiedList.length} ${L3('STUDIED DAYS','学習済み日','HARI DIPELAJARI')}</em>` : `<span class="kl-box-s">${studiedList.length} ${L3('STUDIED DAYS','学習済み日','HARI DIPELAJARI')}</span>`}
      </div>
      <div class="sp-calendar-wrap">
        <div class="sp-cal-nav">
          <button type="button" class="mm-pill" id="spcp-prev">◄</button>
          <div class="sp-cal-month-title" id="spcp-mtitle"></div>
          <button type="button" class="mm-pill" id="spcp-next">►</button>
        </div>
        <div id="spcp-grid-host"></div>
        <div class="sp-cal-legend">
          <span class="sp-leg-item"><span class="sp-leg-dot studied"></span>${L3('Studied (Tap to pick)','学習済（タップで選択）','Dipelajari (Ketuk pilih)')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot locked"></span>${L3('No studied words','学習済み単語なし','Belum dipelajari')}</span>
        </div>
      </div>
      ${studiedList.length === 0 ? `<div class="kl-ro">${L3('No schedule day has studied kotoba yet. Play STUDY or REVIEW first.','学習済み単語のある日程がまだありません。','Belum ada jadwal dengan kosakata yang dipelajari.')}</div>` : ''}
      <div class="kl-acts" style="margin-top:4px;">
        <button type="button" class="mm-btn ghost" id="spcp-close">${L3('CANCEL','キャンセル','TUTUP')}</button>
      </div>
    </div>`;

    let container;
    let closePicker;
    if(hostOverlay){
      const existing = hostOverlay.querySelector('.sp-calpick-ov');
      if(existing) existing.remove();
      container = document.createElement('div');
      container.className = 'spw-pop-ov sp-calpick-ov';
      container.innerHTML = innerHtml;
      hostOverlay.appendChild(container);
      closePicker = () => closePopWithAnim(container);
      container.addEventListener('click', (e) => { if(e.target === container) closePicker(); });
    } else {
      const prev = document.getElementById('sp-calpick-overlay');
      if(prev) prev.remove();
      container = document.createElement('div');
      container.id = 'sp-calpick-overlay';
      container.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
      container.innerHTML = innerHtml;
      closePicker = typeof _ktModalAttach === 'function' ? _ktModalAttach(container, 'spdatepick') : (() => container.remove());
    }

    const titleEl = container.querySelector('#spcp-mtitle');
    const prevBtn = container.querySelector('#spcp-prev');
    const nextBtn = container.querySelector('#spcp-next');
    const gridHost = container.querySelector('#spcp-grid-host');

    function drawMonth(animateCascade){
      const cur = months[idx];
      titleEl.innerHTML = `${ipEsc(cur.monthName.toUpperCase())} <small>(${idx + 1}/${months.length})</small>`;
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = idx >= months.length - 1;
      let cellIdx = 0;
      gridHost.innerHTML = `<div class="sp-cal-grid ${animateCascade ? 'casc' : ''}">
        ${(isJP ? ['月','火','水','木','金','土','日'] : ['MON','TUE','WED','THU','FRI','SAT','SUN']).map(d => `<div class="sp-cal-dow">${d}</div>`).join('')}
        ${cur.days.map(cell => {
          const ci = cellIdx++;
          if(cell.isBlank) return `<div class="sp-cal-blank" style="--ci:${ci}"></div>`;
          const ymd = cell.ymd || cell.dateStr;
          if(!cell.inRange) return `<div class="sp-cal-cell out" style="--ci:${ci}"><span class="sp-c-num">${cell.dayNumber}</span></div>`;
          const dInfo = studiedMap.get(ymd);
          const isSel = ymd === currentYMD;
          if(dInfo){
            return `<button type="button" class="sp-cal-cell in has-studied${cell.isToday ? ' today' : ''}${isSel ? ' sel' : ''}" style="--ci:${ci}" data-ymd="${ymd}">
              <span class="sp-c-num">${cell.dayNumber}${cell.isToday ? '<i>●</i>' : ''}</span>
              <span class="sp-c-pill studied">${dInfo.seenCount} ${isJP ? '語' : 'KATA'}</span>
            </button>`;
          }
          return `<div class="sp-cal-cell in locked-day${cell.isToday ? ' today' : ''}" style="--ci:${ci}">
            <span class="sp-c-num">${cell.dayNumber}${cell.isToday ? '<i>●</i>' : ''}</span>
            ${cell.eventLabel ? `<span class="sp-c-pill ${cell.eventType || 'none'}">${ipEsc(cell.eventLabel)}</span>` : ''}
          </div>`;
        }).join('')}
      </div>`;

      gridHost.querySelectorAll('.sp-cal-cell.has-studied').forEach(btn => {
        btn.addEventListener('click', function(){
          const pickedYMD = this.getAttribute('data-ymd');
          closePicker();
          if(onPick && pickedYMD) onPick(pickedYMD, studiedMap.get(pickedYMD));
        });
      });
    }

    drawMonth(true);
    container.querySelector('#spcp-close').addEventListener('click', closePicker);
    prevBtn.addEventListener('click', () => { if(idx > 0){ idx--; drawMonth(true); } });
    nextBtn.addEventListener('click', () => { if(idx < months.length - 1){ idx++; drawMonth(true); } });
  }

  /* ── Modal kalender plan aktif (tombol CALENDAR di kartu) ── */
  function renderPlanCalendarModal(plan){
    const core = window.StudyPlanCore;
    const months = core.generatePlanCalendarMonths(plan.startDate, plan.totalWeeks, plan.weeklyRoutine, plan.milestones, plan.endDate);
    if(!months.length) return;
    const now = new Date();
    let idx = months.findIndex(m => m.year === now.getFullYear() && m.month === now.getMonth());
    if(idx < 0) idx = 0;

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;
    const overlay = document.createElement('div');
    overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    let closeFn = null;
    let selectedYMD = core.getTodayYMD();

    overlay.innerHTML = `<div class="kl-box sp-confirm-box" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">${L('STUDY PLAN CALENDAR', '学習カレンダー')}</span>
        <span class="kl-box-s">${ipEsc(plan.title)} · ${core.formatYMDReadable(plan.startDate)} ➔ ${core.formatYMDReadable(plan.endDate)}</span>
      </div>
      <div class="sp-calendar-wrap">
        <div class="sp-cal-nav">
          <button type="button" class="mm-pill" id="spc-prev">◄</button>
          <div class="sp-cal-month-title" id="spc-mtitle"></div>
          <button type="button" class="mm-pill" id="spc-next">►</button>
        </div>
        <div id="spc-grid-host"></div>
        <div class="sp-cal-legend">
          <span class="sp-leg-item"><span class="sp-leg-dot new"></span>${L('New', '新規')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot review_week"></span>${L('Wk Rev', '週復習')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot review_all"></span>${L('All Rev', '総復習')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot rest"></span>${L('Rest', '休息')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot exam"></span>Test 1-3</span>
          <span class="sp-leg-item"><span class="sp-leg-dot final"></span>Final Test</span>
        </div>
      </div>
      <div class="kl-acts" style="margin-top:8px;">
        <button class="mm-btn dark" id="spc-close">${ipIcon('check')} ${L('CLOSE', '閉じる')}</button>
      </div>
    </div>`;

    const titleEl = overlay.querySelector('#spc-mtitle');
    const prevBtn = overlay.querySelector('#spc-prev');
    const nextBtn = overlay.querySelector('#spc-next');
    const gridHost = overlay.querySelector('#spc-grid-host');

    function updateMonth(animateCascade){
      const cur = months[idx];
      titleEl.innerHTML = `${ipEsc(cur.monthName.toUpperCase())} <small>(${idx + 1}/${months.length})</small>`;
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = idx >= months.length - 1;
      renderCalendarGridBody(gridHost, cur, selectedYMD, isJP, animateCascade, (cell) => {
        selectedYMD = cell.ymd || cell.dateStr;
        showCalendarDateInfoBox(overlay, cell, core, isJP, plan);
      });
    }

    updateMonth(true);
    overlay.querySelector('#spc-close').addEventListener('click', () => { if(closeFn) closeFn(); else overlay.remove(); });
    prevBtn.addEventListener('click', () => { if(idx > 0){ idx--; updateMonth(true); } });
    nextBtn.addEventListener('click', () => { if(idx < months.length - 1){ idx++; updateMonth(true); } });
    closeFn = typeof _ktModalAttach === 'function' ? _ktModalAttach(overlay, 'spcal') : (() => overlay.remove());
  }

  /* ──────────────────────────────────────────────────────────
     SESI BELAJAR HARIAN (Koneksi ke Game Core)
     ────────────────────────────────────────────────────────── */

  function startDailyStudySession(plan, forcedMode){
    const core = window.StudyPlanCore;
    const sessionWordsList = core.getSessionWordsForPlan(plan, forcedMode);

    if(sessionWordsList.length === 0){
      if(typeof _showToast === 'function') _showToast(L3('All words in this task have reached Mastered (≥37)!','このタスクの単語はすべて習得済み（≥37）です！','Semua kata pada tugas ini sudah mencapai Mastered (≥37)!'), '#1f7a45');
      return;
    }

    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }

    if(typeof spLaunch === 'function'){
      const isFreeGame = forcedMode === 'free_game';

      window._activeStudyPlanContext = {
        planId: plan.id,
        mode: forcedMode,
        words: sessionWordsList,
        effectsEnabled: plan.effectsEnabled !== false,
        isFreeGame: isFreeGame
      };

      if(typeof _showToast === 'function'){
        if(isFreeGame){
          _showToast(`[FREE GAME] ${sessionWordsList.length} kata · Tanpa penalti Core`, '#7a3fb0');
        } else if(forcedMode === 'new'){
          _showToast(`[STUDY PLAN] ${sessionWordsList.length} kata belum Mastered — capai skor ≥37!`, '#14a8d8');
        } else {
          _showToast(`[REVIEW PLAN] ${sessionWordsList.length} kata — capai skor ≥37!`, '#14a8d8');
        }
      }

      spLaunch(profName, sessionWordsList, false);

      // Hook summary selesai game: tandai _studyPlanJustFinished agar tombol back kembali ke Study Plan Hub
      const origSummary = window.renderSummary;
      if(typeof origSummary === 'function' && !window._spSummaryHooked){
        window._spSummaryHooked = true;
        window.renderSummary = function(){
          if(window._gameAbandoned) return;
          if(window._activeStudyPlanContext){
            if(!window._activeStudyPlanContext.isFreeGame){
              core.recordSessionCompleted(window._activeStudyPlanContext.planId, window._activeStudyPlanContext.words);
            }
            window._activeStudyPlanContext = null;
            window._studyPlanJustFinished = true;
          }
          return origSummary.apply(this, arguments);
        };
      }
    }
  }

  /* ──────────────────────────────────────────────────────────
     MODAL ROADMAP & HITUNG MUNDUR UJIAN (Industrial kl-box)
     ────────────────────────────────────────────────────────── */

  function renderExamRoadmapModal(plan, countdown){
    const core = window.StudyPlanCore;
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const overlay = document.createElement('div');
    overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    overlay.id = 'sp-exam-roadmap-modal';

    overlay.innerHTML = `<div class="kl-box" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">ROADMAP & JADWAL UJIAN</span>
        <span class="kl-box-s">${ipEsc(plan.title)} · ${ipEsc(plan.levelKey.toUpperCase())}</span>
      </div>

      <div class="mm-callout" style="border-left-color:var(--mm-red);margin-bottom:8px;">
        <b>⏳ ${ipEsc(countdown.text)}</b><br>
        Ujian dievaluasi setiap 25% progres waktu belajar. Syarat kelulusan minimal <b>70%</b> pada 3 fase tes berturut-turut.
      </div>

      <div class="kl-lab">4 TAHAP MILESTONE EXAMS</div>
      <div class="mm-rows">
        ${plan.milestones.map((m, i) => {
          let stLbl = 'LOCKED';
          let doneCls = '';
          if(m.passed){
            doneCls = 'done';
            stLbl = `PASSED (${m.scores ? m.scores.avg : 70}%)`;
          } else if(m.failed){
            stLbl = 'FAILED';
          } else if(countdown.milestone && countdown.milestone.id === m.id){
            stLbl = countdown.isReady ? 'READY NOW!' : `${countdown.daysLeft} HARI LAGI`;
          }
          return `
            <div class="mm-arow ${doneCls}">
              <span class="mm-ack"></span>
              <div class="mm-am">
                <span class="mm-an">0${i + 1} / ${ipEsc(m.title)} ${m.isFinalBoss ? '👑' : ''}</span>
                <em class="mm-ad">TARGET: MINGGU KE-${m.targetWeek} (${core.formatYMDReadable(m.targetDate)}) · MIN 70%</em>
              </div>
              <div class="mm-ar">
                <b>${stLbl}</b>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="kl-ro">${L3('IF EXAM FAILS: ENTER SURVIVAL ZONE (30% REMEDIAL TIME)','試験不合格時：サバイバルゾーン突入（補習期間30%）','JIKA GAGAL UJIAN: MASUK KE SURVIVAL ZONE (WAKTU REMEDIAL 30%)')}</div>
      <div class="kl-acts">
        <button class="mm-btn dark" id="btn-close-roadmap-btn">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button>
      </div>
    </div>`;

    const close = typeof _ktModalAttach === 'function' ? _ktModalAttach(overlay, 'sproadmap') : (() => overlay.remove());
    overlay.querySelector('#btn-close-roadmap-btn').addEventListener('click', close);
  }

  /* ──────────────────────────────────────────────────────────
     POPUP FREE GAME STUDY PLAN (Gaya Industrial Asli · Mark Variatif · Kalender · 6 Pilihan)
     ────────────────────────────────────────────────────────── */

  window._spRestoreGameCfg = function(){
    if(window._spSavedGameCfg){
      const s = window._spSavedGameCfg;
      choiceCount = s.choiceCount;
      freeRoamMode = s.freeRoamMode;
      sessionWordLimit = s.sessionWordLimit;
      extVocabEnabled = s.extVocabEnabled;
      hardFocusMode = s.hardFocusMode;
      bamboozleMode = s.bamboozleMode;
      hardcoreMode = s.hardcoreMode;
      secretAnswerMode = s.secretAnswerMode;
      delete window._spSavedGameCfg;
    }
    if(typeof window._spSavedChoiceCount === 'number'){
      choiceCount = window._spSavedChoiceCount;
      delete window._spSavedChoiceCount;
    }
  };

  function openStudyPlanFreeGameModal(plan){
    const core = window.StudyPlanCore;
    if(!core || !plan) return;
    if(typeof core.isPlanPlayable === 'function' && !core.isPlanPlayable(plan)){
      renderStudyPlanProfiles();
      return;
    }
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const studiedDates = typeof core.getStudiedScheduleDates === 'function' ? core.getStudiedScheduleDates(plan) : [];
    const allStudied = typeof core.getAllStudiedWords === 'function' ? core.getAllStudiedWords(plan) : [];

    let scope = 'all'; // 'all' | 'date'
    let selectedDate = studiedDates.length > 0 ? studiedDates[0].ymd : '';
    let priority = 'score'; // 'score' | 'mark' | 'random'
    let markType = 'all'; // 'all' | 'mark' | 'medium' | 'hard' | 'similar'

    const overlay = document.createElement('div');
    overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    overlay.id = 'sp-freegame-modal';
    let closeFn = null;

    const gameTypes = [
      ['kanji-hira', '漢 → ひ', 'KANJI → HIRA',    '漢字→ひらがな'],
      ['kanji-arti', '漢 → 意', 'KANJI → MEANING', '漢字→意味'],
      ['hira-kanji', 'ひ → 漢', 'HIRA → KANJI',    'ひらがな→漢字'],
      ['arti-kanji', '意 → 漢', 'MEANING → KANJI', '意味→漢字']
    ];

    function getActiveSourceWords(){
      if(scope === 'date'){
        if(!selectedDate || studiedDates.length === 0) return [];
        const sched = typeof core.getScheduleWordListForDate === 'function'
          ? core.getScheduleWordListForDate(plan, selectedDate)
          : { words: [] };
        return (sched.words || []).filter(item => !item.locked);
      }
      return allStudied;
    }

    function calcMarkCounts(srcList){
      const c = { all: 0, mark: 0, medium: 0, hard: 0, similar: 0 };
      srcList.forEach(item => {
        const w = item.word || item;
        const m = typeof getWordMark === 'function' ? getWordMark(w.kanji || item.kanji) : false;
        if(m){ c.all++; if(c[m] != null) c[m]++; }
      });
      return c;
    }

    function getMarkChoiceLabel(mt){
      if(mt === 'mark') return L3('ONLY ★ MARK','★ マークのみ','HANYA ★ MARK');
      if(mt === 'medium') return L3('ONLY ◈ MEDIUM','◈ 中級のみ','HANYA ◈ MEDIUM');
      if(mt === 'hard') return L3('ONLY ▲ HARD','▲ 難語のみ','HANYA ▲ HARD');
      if(mt === 'similar') return L3('ONLY ≈ SIMILAR','≈ 類似のみ','HANYA ≈ SIMILAR');
      return L3('ALL MARK TYPES','全種類のマーク','SEMUA JENIS MARK');
    }

    function openFgMarkPicker(srcWords){
      const existing = overlay.querySelector('.spw-pop-ov');
      if(existing) existing.remove();
      const mkCounts = calcMarkCounts(srcWords);
      const types = typeof MARK_TYPES !== 'undefined' ? MARK_TYPES : {};
      const opts = [
        { id: 'all',     cls: '',           ico: '★', title: L3('ALL MARK TYPES','全種類のマーク','SEMUA JENIS MARK'), desc: `${mkCounts.all} ${L3('words · Mark · Med · Hard · Sim','語 · 全4種ミックス','kata · semua jenis mark')}` },
        { id: 'mark',    cls: 'mk-mark',    ico: types.mark ? types.mark.icon : '★', title: L3('ONLY ★ MARK','★ マークのみ','HANYA ★ MARK'), desc: `${mkCounts.mark} ${L3('words','語','kotoba')}` },
        { id: 'medium',  cls: 'mk-medium',  ico: types.medium ? types.medium.icon : '◈', title: L3('ONLY ◈ MEDIUM','◈ 中級のみ','HANYA ◈ MEDIUM'), desc: `${mkCounts.medium} ${L3('words','語','kotoba')}` },
        { id: 'hard',    cls: 'mk-hard',    ico: types.hard ? types.hard.icon : '▲', title: L3('ONLY ▲ HARD','▲ 難語のみ','HANYA ▲ HARD'), desc: `${mkCounts.hard} ${L3('words','語','kotoba')}` },
        { id: 'similar', cls: 'mk-similar', ico: types.similar ? types.similar.icon : '≈', title: L3('ONLY ≈ SIMILAR','≈ 類似のみ','HANYA ≈ SIMILAR'), desc: `${mkCounts.similar} ${L3('words','語','kotoba')}` }
      ];

      const pop = document.createElement('div');
      pop.className = 'spw-pop-ov sp-fgmk-ov';
      pop.innerHTML = `<div class="spw-pop-box" role="dialog" aria-modal="true">
        <div class="spw-pop-h">
          <span>${L3('SELECT MARK FILTER','マーク種別を選択','PILIH JENIS MARK')}</span>
          <em>${mkCounts.all} TOTAL</em>
        </div>
        <div class="spw-pop-col">
          ${opts.map(o => `<button type="button" class="spw-pop-opt ${o.cls} ${markType === o.id ? 'on' : ''}" data-fgmk="${o.id}">
            <span class="spw-po-ico">${o.ico}</span>
            <span class="spw-po-main"><b>${o.title}</b><small>${o.desc}</small></span>
            <span class="spw-po-chk">${markType === o.id ? '●' : '○'}</span>
          </button>`).join('')}
        </div>
        <button type="button" class="mm-btn ghost spw-pop-cancel">${L3('CANCEL','キャンセル','BATAL')}</button>
      </div>`;

      pop.addEventListener('click', (e) => { if(e.target === pop) closePopWithAnim(pop); });
      pop.querySelector('.spw-pop-cancel').addEventListener('click', () => closePopWithAnim(pop));
      pop.querySelectorAll('[data-fgmk]').forEach(btn => {
        btn.addEventListener('click', () => {
          priority = 'mark';
          markType = btn.getAttribute('data-fgmk');
          closePopWithAnim(pop);
          renderModal();
        });
      });
      overlay.appendChild(pop);
    }

    function renderModal(){
      const selDateObj = studiedDates.find(d => d.ymd === selectedDate) || studiedDates[0] || null;
      if(selDateObj && !selectedDate) selectedDate = selDateObj.ymd;
      const dateEmpty = scope === 'date' && (!selDateObj || studiedDates.length === 0);
      const srcWords = getActiveSourceWords();
      const mkCounts = calcMarkCounts(srcWords);

      let queueCount = 0;
      if(!dateEmpty && srcWords.length > 0){
        if(priority === 'mark'){
          const matchCnt = mkCounts[markType] || 0;
          queueCount = scope === 'date' ? matchCnt : Math.min(matchCnt, 50);
        } else {
          queueCount = scope === 'date' ? srcWords.length : Math.min(srcWords.length, 50);
        }
      }

      const prioOptions = [
        { id: 'score', ico: '▲', title: L3('LOW SCORE','スコア順','SKOR TERENDAH'), desc: L3('Weakest words first','苦手な語を優先','Prioritas kata rawan') },
        { id: 'mark',  ico: '★', title: L3('BY MARK','マーク優先','DARI MARK'),     desc: priority === 'mark' ? getMarkChoiceLabel(markType) : `${mkCounts.all} ${L3('marked · tap to pick','件 · タップで種別','ditandai · pilih jenis')}` },
        { id: 'random',ico: '⇄', title: L3('RANDOM','ランダム','ACAK'),             desc: L3('Shuffle order','順不同で出題','Urutan acak merata') }
      ];

      const dateTriggerHtml = scope === 'date'
        ? (studiedDates.length === 0
            ? `<div class="kl-ro" style="padding:6px 0;">${L3('NO STUDIED SCHEDULE YET — PLAY STUDY OR REVIEW FIRST','学習済みスケジュールなし','BELUM ADA JADWAL YANG DIPELAJARI')}</div>`
            : _spCalBarHtml('btn-fg-cal-pick', selectedDate, selDateObj ? selDateObj.seenCount : 0, plan.title))
        : '';

      const markTriggerHtml = priority === 'mark'
        ? `<button type="button" class="spw-level-bar sp-cal-bar sp-fg-mkbar" id="btn-fg-mk-pick">
            <span class="sp-cb-left">
              <span class="sp-fg-mkico">${markType === 'all' ? '★' : (typeof MARK_TYPES !== 'undefined' && MARK_TYPES[markType] ? MARK_TYPES[markType].icon : '★')}</span>
              <span class="sp-cb-txt">
                <b>${ipEsc(getMarkChoiceLabel(markType))}</b>
                <small>${fmtNum(mkCounts[markType] || 0)} ${L3('KOTOBA MATCHED','語が該当','KOTOBA COCOK')}</small>
              </span>
            </span>
            <span class="spw-split-pill sp-cb-split">
              <span class="spw-sp-l">${L3('MARK','マーク','MARK')}</span>
              <span class="spw-sp-r">${L3('CHANGE ▸','変更 ▸','UBAH ▸')}</span>
            </span>
          </button>`
        : '';

      const modeTilesHtml = gameTypes.map((ty, i) => ipTile({
        id: 'spfg-go-' + ty[0],
        idx: 'ABCD'[i],
        label: ty[1],
        sub: isJP ? ty[3] : ty[2],
        wm: 'check',
        wide: true,
        locked: queueCount === 0,
        extra: `<span class="md-play" aria-hidden="true">${L3('PLAY','開始','MAIN')} ▸</span>`,
        attr: `data-fg-launch="${ty[0]}"`
      })).join('');

      overlay.innerHTML = `<div class="kl-box sp-wiz-box spw-clean sp-fg-box" role="dialog" aria-modal="true">
        <div class="kl-box-h">
          <span class="kl-box-t">FREE GAME</span>
          <span class="kl-box-s">6 CHOICES · ${allStudied.length} ${L3('STUDIED','学習済','DIPELAJARI')}</span>
        </div>

        <div class="sp-fg-sec">
          <span>01 / ${L3('VOCABULARY SOURCE','出題範囲','SUMBER KOSAKATA')}</span>
          <em>${ipEsc(plan.title)}</em>
        </div>
        <div class="mm-seg sp-fg-seg">
          <button type="button" class="${scope === 'all' ? 'on' : ''}" data-fg-scope="all">${L3('ALL STUDIED','学習済み全て','SEMUA DIPELAJARI')} (${allStudied.length})</button>
          <button type="button" class="${scope === 'date' ? 'on' : ''}" data-fg-scope="date">${L3('BY SCHEDULE','スケジュール日別','JADWAL TANGGAL')} (${studiedDates.length})</button>
        </div>
        ${dateTriggerHtml}

        <div class="sp-fg-sec">
          <span>02 / ${L3('WORD PRIORITY','優先順位','PRIORITAS KATA')}</span>
          <em>${priority === 'mark' ? ipEsc(getMarkChoiceLabel(markType)) : ipEsc(prioOptions.find(p => p.id === priority)?.title || '')}</em>
        </div>
        <div class="sp-fg-prio-grid">
          ${prioOptions.map(po => `
            <button type="button" class="spw-pop-opt${priority === po.id ? ' on' : ''}" data-fg-prio="${po.id}">
              <span class="spw-po-ico">${po.ico}</span>
              <span class="spw-po-main"><b>${po.title}</b><small>${po.desc}</small></span>
              <span class="spw-po-chk">${priority === po.id ? '●' : '○'}</span>
            </button>
          `).join('')}
        </div>
        ${markTriggerHtml}

        <div class="sp-fg-sec">
          <span>03 / ${L3('SELECT TYPE TO PLAY','タイプを選んで開始','PILIH TIPE MAIN')}</span>
          <em>${queueCount} ${L3('WORDS · 6 CHOICE','語 · 6択','KATA · 6 PILIHAN')}</em>
        </div>
        <div class="mm-list two sp-fg-modes">${modeTilesHtml}</div>

        <div class="kl-acts" style="margin-top:4px;">
          <button type="button" id="btn-spfg-cancel" class="mm-btn ghost">${L3('CLOSE','閉じる','TUTUP')}</button>
        </div>
      </div>`;

      overlay.querySelectorAll('[data-fg-scope]').forEach(b => b.addEventListener('click', () => {
        scope = b.getAttribute('data-fg-scope');
        renderModal();
      }));

      const calPickBtn = overlay.querySelector('#btn-fg-cal-pick');
      if(calPickBtn){
        calPickBtn.addEventListener('click', () => {
          openScheduleCalendarPicker(plan, selectedDate, (pickedYMD) => {
            selectedDate = pickedYMD;
            renderModal();
          }, overlay);
        });
      }

      const mkPickBtn = overlay.querySelector('#btn-fg-mk-pick');
      if(mkPickBtn){
        mkPickBtn.addEventListener('click', () => openFgMarkPicker(srcWords));
      }

      overlay.querySelectorAll('[data-fg-prio]').forEach(b => b.addEventListener('click', () => {
        const nextPrio = b.getAttribute('data-fg-prio');
        priority = nextPrio;
        renderModal();
        if(nextPrio === 'mark'){
          openFgMarkPicker(getActiveSourceWords());
        }
      }));

      overlay.querySelectorAll('[data-fg-launch]').forEach(tile => tile.addEventListener('click', () => {
        if(queueCount === 0){
          const msg = priority === 'mark'
            ? L3('No words match this mark filter.','このマーク条件に一致する単語がありません。','Belum ada kotoba dengan filter mark ini!')
            : L3('No studied vocabulary available yet.','出題できる学習済み単語がありません。','Belum ada kosakata yang sudah dipelajari.');
          if(typeof _showToast === 'function') _showToast(msg, '#d42b2b');
          return;
        }
        const chosenQType = tile.getAttribute('data-fg-launch');
        const chosenWords = core.getCustomFreeGameWords(plan, { scope, dateYMD: selectedDate, priority, markType });
        if(!chosenWords || chosenWords.length === 0){
          if(typeof _showToast === 'function') _showToast(L3('No vocabulary available yet.','出題できる単語がありません。','Belum ada kosakata yang tersedia.'), '#d42b2b');
          return;
        }
        if(closeFn) closeFn(); else overlay.remove();
        _launchStudyPlanFreeGame(plan, chosenWords, chosenQType);
      }));

      overlay.querySelector('#btn-spfg-cancel').addEventListener('click', () => { if(closeFn) closeFn(); else overlay.remove(); });
    }

    renderModal();
    closeFn = typeof _ktModalAttach === 'function' ? _ktModalAttach(overlay, 'spfreegame') : (() => overlay.remove());
  }

  function _launchStudyPlanFreeGame(plan, wordList, qType){
    const core = window.StudyPlanCore;
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    if(!profiles[profName] || !wordList.length) return;

    currentProfile = profName;
    words = [...(profiles[profName].words || [])];
    window._skipCustomKotobaOnce = true;
    if(typeof _dailyReviewMissionActive !== 'undefined') _dailyReviewMissionActive = false;

    const allStudiedObjs = typeof core.getAllStudiedWords === 'function'
      ? core.getAllStudiedWords(plan).map(x => x.word).filter(Boolean)
      : [];
    const orderedQueue = [...wordList].reverse(); // nextWord() mem-pop dari akhir array

    isCustomMode = true;
    customPool = allStudiedObjs.length >= 6 ? [...allStudiedObjs] : [...words];
    sessionPool = [...orderedQueue];
    sessionWords = [...orderedQueue];
    sessionSourceWords = [...orderedQueue];
    currentStepAmount = sessionWords.length;
    window._gameActive = false;

    // Isolasi total setting mode normal sebelum Free Game dijalankan
    if(!window._spSavedGameCfg){
      window._spSavedGameCfg = {
        choiceCount: typeof choiceCount === 'number' ? choiceCount : 4,
        freeRoamMode: !!freeRoamMode,
        sessionWordLimit: typeof sessionWordLimit === 'number' ? sessionWordLimit : 0,
        extVocabEnabled: !!extVocabEnabled,
        hardFocusMode: !!hardFocusMode,
        bamboozleMode: !!bamboozleMode,
        hardcoreMode: !!hardcoreMode,
        secretAnswerMode: !!secretAnswerMode
      };
    }
    choiceCount = 6;
    freeRoamMode = false;
    sessionWordLimit = 0;
    extVocabEnabled = false;
    hardFocusMode = false;
    bamboozleMode = false;
    hardcoreMode = false;
    secretAnswerMode = false;

    gameMode = 'choice';
    gameType = qType || 'kanji-hira';

    window._activeStudyPlanContext = {
      planId: plan.id,
      mode: 'free_game',
      words: wordList,
      effectsEnabled: plan.effectsEnabled !== false,
      isFreeGame: true
    };

    const origSummary = window.renderSummary;
    if(typeof origSummary === 'function' && !window._spSummaryHooked){
      window._spSummaryHooked = true;
      window.renderSummary = function(){
        if(window._gameAbandoned) return;
        if(typeof window._spRestoreGameCfg === 'function') window._spRestoreGameCfg();
        if(window._activeStudyPlanContext){
          if(!window._activeStudyPlanContext.isFreeGame){
            core.recordSessionCompleted(window._activeStudyPlanContext.planId, window._activeStudyPlanContext.words);
          }
          window._activeStudyPlanContext = null;
          window._studyPlanJustFinished = true;
        }
        return origSummary.apply(this, arguments);
      };
    }

    if(typeof _showToast === 'function'){
      _showToast(`[FREE GAME · 6 CHOICE] ${wordList.length} kata`, '#7a3fb0');
    }
    if(typeof startGame === 'function') startGame('choice-' + gameType);
  }

  /* ──────────────────────────────────────────────────────────
     1-BUTTON COMPACT MARK CONTROL + SHARED FLOATING POPOVER
     (Menggantikan 4 tombol pill per baris agar daftar 1.000+ kotoba tetap padat & cepat)
     ────────────────────────────────────────────────────────── */

  let _spaPopCleanup = null;

  function _closeCompactMarkPop(){
    const pop = document.getElementById('spa-mk-pop');
    if(pop) pop.remove();
    if(typeof _spaPopCleanup === 'function'){
      _spaPopCleanup();
      _spaPopCleanup = null;
    }
  }

  function _spaMarkBtnHtml(kanji){
    const mk = typeof getWordMark === 'function' ? getWordMark(kanji) : false;
    const info = typeof getMarkInfo === 'function' ? getMarkInfo(mk) : null;
    const kEsc = ipEsc(kanji || '');
    return `<button type="button" class="spa-mk-btn${info ? ' is-on ' + info.cls : ''}" data-mk-kanji="${kEsc}" aria-label="Mark" title="${info ? ipEsc(info.en) : 'Set Mark'}">`
      + `<b>${info ? info.icon : '☆'}</b>`
      + (info ? `<span>${ipEsc(info.short)}</span>` : '')
      + `</button>`;
  }

  function _openCompactMarkPop(btnEl, kanji, onChanged){
    const old = document.getElementById('spa-mk-pop');
    const sameBtn = old && old._anchorEl === btnEl;
    _closeCompactMarkPop();
    if(sameBtn || !btnEl || !kanji) return;

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const cur = typeof getWordMark === 'function' ? getWordMark(kanji) : false;
    const order = (typeof MARK_ORDER !== 'undefined' ? MARK_ORDER : ['mark', 'medium', 'hard', 'similar']);
    const types = (typeof MARK_TYPES !== 'undefined' ? MARK_TYPES : {});

    const pop = document.createElement('div');
    pop.id = 'spa-mk-pop';
    pop.className = 'mm-root spa-mk-pop' + (isJP ? ' mm-jp' : '');
    pop._anchorEl = btnEl;
    pop.innerHTML = order.map(k => {
      const m = types[k];
      if(!m) return '';
      return `<button type="button" class="gm-mk-opt ${m.cls}${cur === k ? ' on' : ''}" data-mk-pick="${k}"><b>${m.icon}</b><span>${isJP ? m.jp : m.en}</span></button>`;
    }).join('') + (cur ? `<button type="button" class="gm-mk-opt spa-mk-clear" data-mk-clear="1"><b>☆</b><span>${L3('REMOVE MARK','マーク解除','HAPUS MARK')}</span></button>` : '');

    document.body.appendChild(pop);

    // Hitung posisi layar aman agar tidak terpotong tepi viewport
    const r = btnEl.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    let top = r.bottom + 5;
    if(top + pr.height + 10 > vh && r.top - pr.height - 5 >= 8){
      top = r.top - pr.height - 5;
    }
    const left = Math.max(8, Math.min(vw - pr.width - 8, r.right - pr.width));
    pop.style.top = Math.round(top) + 'px';
    pop.style.left = Math.round(left) + 'px';

    pop.addEventListener('click', (e) => {
      const clearBtn = e.target.closest('[data-mk-clear]');
      if(clearBtn){
        if(typeof setWordMark === 'function') setWordMark(kanji, false);
        _closeCompactMarkPop();
        if(typeof _showToast === 'function') _showToast(L3('☆ UNMARKED','☆ マーク解除','☆ MARK DIHAPUS'));
        if(onChanged) onChanged(false);
        return;
      }
      const pickBtn = e.target.closest('[data-mk-pick]');
      if(!pickBtn) return;
      const type = pickBtn.getAttribute('data-mk-pick');
      const next = typeof toggleWordMark === 'function' ? toggleWordMark(kanji, type) : false;
      const info = typeof getMarkInfo === 'function' ? getMarkInfo(next) : null;
      _closeCompactMarkPop();
      if(typeof _showToast === 'function'){
        _showToast(info ? `✓ ${info.icon} ${isJP ? info.jp : info.en}` : L3('☆ UNMARKED','☆ マーク解除','☆ MARK DIHAPUS'));
      }
      if(onChanged) onChanged(next);
    });

    const onOutside = (e) => {
      if(pop.contains(e.target)) return;
      if(e.target === btnEl || btnEl.contains(e.target)) return;
      _closeCompactMarkPop();
    };
    const onEsc = (e) => { if(e.key === 'Escape') _closeCompactMarkPop(); };
    const onScroll = () => _closeCompactMarkPop();

    setTimeout(() => {
      document.addEventListener('click', onOutside, true);
      document.addEventListener('keydown', onEsc, true);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('popstate', _closeCompactMarkPop);
    }, 0);

    _spaPopCleanup = () => {
      document.removeEventListener('click', onOutside, true);
      document.removeEventListener('keydown', onEsc, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('popstate', _closeCompactMarkPop);
    };
  }

  /* ──────────────────────────────────────────────────────────
     HALAMAN PENUH ANALYTIC STUDY PLAN (High-Density · Gaya Vocab Database)
     ────────────────────────────────────────────────────────── */

  const SPA_PAGE = 160;

  function _spaTierOf(score){
    const sc = Number(score || 0);
    if(sc >= 37) return 4;
    if(sc >= 25) return 3;
    if(sc >= 15) return 2;
    return 1;
  }

  function _spaResolveProfName(plan){
    let profName = plan.levelKey;
    if(typeof BUILTIN_LEVELS !== 'undefined' && BUILTIN_LEVELS.includes(String(plan.levelKey).toLowerCase())){
      profName = typeof builtinProfileName === 'function' ? builtinProfileName(plan.levelKey) : String(plan.levelKey).toUpperCase();
    }
    return profName;
  }

  function _spaWordPopup(plan, displayList, posIdx, onUpdated){
    const item = displayList[posIdx];
    if(!item) return;
    _closeCompactMarkPop();
    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const w = item.word || item;
    const kanji = w.kanji || item.kanji;
    const sc = item.score !== undefined ? item.score : 20;
    const tr = _spaTierOf(sc); // 1..4 -> map ke warna .k2..k5 (k2=merah, k3=amber, k4=cyan, k5=hijau)
    const cssK = tr + 1;
    const tl = isJP ? ['要注意','学習中','定着','習得'] : appLang === 'id' ? ['KRITIS','BELAJAR','MANTAP','DIKUASAI'] : ['CRITICAL','LEARNING','SOLID','MASTERED'];
    const profName = _spaResolveProfName(plan);
    const fullW = typeof getWordFull === 'function' ? getWordFull(w) : w;
    const hasExpl = !!(fullW && fullW.expl && String(fullW.expl).trim());
    const prevIdx = posIdx > 0 ? posIdx - 1 : -1;
    const nextIdx = posIdx < displayList.length - 1 ? posIdx + 1 : -1;

    const html = `<div class="kl-box kl-pop k${cssK}" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">#${posIdx + 1}</span>
        <span class="kl-box-s">${ipEsc(plan.levelKey.toUpperCase())} · ${fmtNum(posIdx + 1)} / ${fmtNum(displayList.length)}</span>
      </div>
      <div class="kl-dt">
        <div class="kl-dh">
          <div>
            <div class="kl-bk">${ipEsc(kanji)}</div>
            ${w.hira ? `<span class="kl-by">${ipEsc(w.hira)}</span>` : ''}
          </div>
          <span class="mm-chip kl-tg">${tl[tr - 1]}</span>
        </div>
        ${w.arti ? `<div class="kl-ba">${ipEsc(w.arti)}</div>` : ''}
        <div class="kl-sl">
          <span><b style="color:#1f7a45;">${fmtNum(item.correct || 0)}</b>${L3('CORRECT','正解','BENAR')}</span>
          <span><b style="color:var(--mm-red);">${fmtNum(item.wrong || 0)}</b>${L3('WRONG','不正解','SALAH')}</span>
          <span><b>${sc}</b>/50 ${L3('PLAN SCORE','プランスコア','SKOR PLAN')}</span>
        </div>
        ${typeof _wordMetaChipsHtml === 'function' ? _wordMetaChipsHtml(fullW, profName) : ''}
        ${typeof markSelectorHtml === 'function' ? markSelectorHtml(kanji, 'spa-pop-mk-bar') : ''}
        ${hasExpl ? `<div class="kl-ex">${ipEsc(fullW.expl)}</div>` : ''}
        ${typeof openExplEditor === 'function' ? `<button class="mm-btn ghost st-sm" id="spa-pop-expl">${ipIcon('edit')} ${hasExpl ? L3('EDIT EXPLANATION','解説を編集','EDIT PENJELASAN') : L3('ADD EXPLANATION','解説を追加','TAMBAH PENJELASAN')}</button>` : ''}
      </div>
      <div class="kl-pop-nav">
        <button class="mm-btn ghost" id="spa-pop-prev"${prevIdx < 0 ? ' disabled' : ''}>◄ ${L3('PREV','前','SEBELUMNYA')}</button>
        <button class="mm-btn ghost" id="spa-pop-next"${nextIdx < 0 ? ' disabled' : ''}>${L3('NEXT','次','SELANJUTNYA')} ►</button>
      </div>
      <div class="kl-acts"><button class="mm-btn dark" id="spa-pop-x">${ipIcon('check')} ${L3('CLOSE','閉じる','TUTUP')}</button></div>
    </div>`;

    let ov = document.getElementById('spa-pop-overlay');
    const fresh = !ov;
    if(fresh){
      ov = document.createElement('div');
      ov.id = 'spa-pop-overlay';
      ov.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    }
    ov.innerHTML = html;
    if(fresh) window._spaPopClose = typeof _ktModalAttach === 'function' ? _ktModalAttach(ov, 'spapop') : (() => ov.remove());

    ov.querySelector('#spa-pop-x').addEventListener('click', () => { if(window._spaPopClose) window._spaPopClose(); });
    ov.querySelector('#spa-pop-prev').addEventListener('click', () => { if(prevIdx >= 0) _spaWordPopup(plan, displayList, prevIdx, onUpdated); });
    ov.querySelector('#spa-pop-next').addEventListener('click', () => { if(nextIdx >= 0) _spaWordPopup(plan, displayList, nextIdx, onUpdated); });

    const explBtn = ov.querySelector('#spa-pop-expl');
    if(explBtn){
      explBtn.addEventListener('click', () => openExplEditor(fullW, {
        onSave: () => {
          _spaWordPopup(plan, displayList, posIdx, onUpdated);
          if(typeof _showToast === 'function') _showToast(L3('✓ EXPLANATION UPDATED','✓ 解説を更新しました','✓ PENJELASAN DIPERBARUI'));
        }
      }));
    }

    const mkBar = ov.querySelector('.spa-pop-mk-bar');
    if(mkBar){
      mkBar.addEventListener('click', (e) => {
        const pill = e.target.closest('.mk-pill');
        if(!pill) return;
        const type = pill.getAttribute('data-mk-type');
        const next = typeof toggleWordMark === 'function' ? toggleWordMark(kanji, type) : false;
        const info = typeof getMarkInfo === 'function' ? getMarkInfo(next) : null;
        if(typeof _showToast === 'function') _showToast(info ? `✓ ${info.icon} ${isJP ? info.jp : info.en}` : L3('☆ UNMARKED','☆ マーク解除','☆ MARK DIHAPUS'));
        _spaWordPopup(plan, displayList, posIdx, onUpdated);
        if(onUpdated) onUpdated();
      });
    }
    ov.scrollTop = 0;
  }

  function renderStudyPlanAnalytic(){
    _closeCompactMarkPop();
    const app = document.getElementById('app') || document.body;
    const core = window.StudyPlanCore;
    if(!core) return;
    const plan = core.getActivePlan();
    if(!plan){
      renderStudyPlanProfiles();
      return;
    }

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;
    const allWords = typeof core.getAllStudiedWords === 'function' ? core.getAllStudiedWords(plan) : [];
    const studiedDates = typeof core.getStudiedScheduleDates === 'function' ? core.getStudiedScheduleDates(plan) : [];

    let savedView = 'list';
    try{
      const sv = JSON.parse(localStorage.getItem('kotobaView') || 'null');
      if(sv === 'tiles' || sv === 'list') savedView = sv;
    }catch(e){}

    if(!window._spaState || window._spaState.planId !== plan.id){
      window._spaState = {
        planId: plan.id,
        src: 'all',
        dateYMD: studiedDates.length > 0 ? studiedDates[0].ymd : '',
        tier: 0,
        mark: '',
        sort: 'weak',
        q: '',
        view: savedView,
        limit: SPA_PAGE
      };
    }
    const st = window._spaState;
    if(!st.dateYMD && studiedDates.length > 0) st.dateYMD = studiedDates[0].ymd;

    function getSourceWords(){
      if(st.src === 'schedule'){
        const sched = st.dateYMD && typeof core.getScheduleWordListForDate === 'function'
          ? core.getScheduleWordListForDate(plan, st.dateYMD)
          : { words: [] };
        return (sched.words || []).filter(item => !item.locked);
      }
      return allWords;
    }

    function getFilteredList(sourceList){
      const q = String(st.q || '').trim().toLowerCase();
      let arr = sourceList.map((item, origIdx) => ({ item, origIdx }));

      if(st.tier){
        arr = arr.filter(x => _spaTierOf(x.item.score) === st.tier);
      }
      if(st.mark){
        arr = arr.filter(x => {
          const w = x.item.word || x.item;
          const m = typeof getWordMark === 'function' ? getWordMark(w.kanji || x.item.kanji) : false;
          return st.mark === 'all' ? !!m : m === st.mark;
        });
      }
      if(q){
        arr = arr.filter(x => {
          const w = x.item.word || x.item;
          return (w.kanji || x.item.kanji || '').toLowerCase().includes(q)
            || (w.hira || '').toLowerCase().includes(q)
            || (w.arti || '').toLowerCase().includes(q);
        });
      }
      if(st.sort === 'weak'){
        arr.sort((a, b) => (a.item.score - b.item.score) || ((b.item.wrong || 0) - (a.item.wrong || 0)) || (a.origIdx - b.origIdx));
      } else {
        arr.sort((a, b) => a.origIdx - b.origIdx);
      }
      return arr;
    }

    let currentFiltered = [];

    function calcSourceMarkCounts(sourceList){
      const mkCounts = { total: sourceList.length, all: 0, mark: 0, medium: 0, hard: 0, similar: 0 };
      sourceList.forEach(item => {
        const w = item.word || item;
        const m = typeof getWordMark === 'function' ? getWordMark(w.kanji || item.kanji) : false;
        if(m){ mkCounts.all++; if(mkCounts[m] != null) mkCounts[m]++; }
      });
      return mkCounts;
    }

    function markFilterBtnHtml(sourceList){
      const mkCounts = calcSourceMarkCounts(sourceList);
      const types = typeof MARK_TYPES !== 'undefined' ? MARK_TYPES : {};
      let cls = 'spa-mkf-btn';
      let ico = '☆';
      let lbl = L3('MARK','マーク','MARK');
      let cntN = mkCounts.all;
      if(st.mark === 'all'){
        cls += ' on all';
        ico = '★';
        lbl = L3('ALL MARKS','全マーク','SEMUA MARK');
        cntN = mkCounts.all;
      } else if(st.mark && types[st.mark]){
        const m = types[st.mark];
        cls += ' on ' + m.cls;
        ico = m.icon;
        lbl = isJP ? m.jp : m.short;
        cntN = mkCounts[st.mark] || 0;
      }
      return `<button type="button" class="${cls}" id="btn-spa-mkfilter" aria-haspopup="true"><b>${ico}</b><span>${ipEsc(lbl)}</span><em>${fmtNum(cntN)}</em><i>▾</i></button>`;
    }

    function openMarkFilterPopover(btnEl, sourceList){
      const old = document.getElementById('spa-mk-pop');
      const sameBtn = old && old._anchorEl === btnEl;
      _closeCompactMarkPop();
      if(sameBtn || !btnEl) return;

      const mkCounts = calcSourceMarkCounts(sourceList);
      const types = typeof MARK_TYPES !== 'undefined' ? MARK_TYPES : {};
      const opts = [
        { k: '',        cls: '',           ico: '○', lbl: L3('ALL KOTOBA (NO MARK FILTER)','すべて (絞込なし)','SEMUA KOTOBA (TANPA FILTER)'), cnt: mkCounts.total },
        { k: 'all',     cls: '',           ico: '★', lbl: L3('ALL MARK TYPES','全種類のマーク','SEMUA JENIS MARK'), cnt: mkCounts.all },
        { k: 'mark',    cls: 'mk-mark',    ico: types.mark?.icon || '★',    lbl: L3('ONLY ★ MARK','★ マークのみ','HANYA ★ MARK'),     cnt: mkCounts.mark },
        { k: 'medium',  cls: 'mk-medium',  ico: types.medium?.icon || '◈',  lbl: L3('ONLY ◈ MEDIUM','◈ 中級のみ','HANYA ◈ MEDIUM'),   cnt: mkCounts.medium },
        { k: 'hard',    cls: 'mk-hard',    ico: types.hard?.icon || '▲',    lbl: L3('ONLY ▲ HARD','▲ 難語のみ','HANYA ▲ HARD'),     cnt: mkCounts.hard },
        { k: 'similar', cls: 'mk-similar', ico: types.similar?.icon || '≈', lbl: L3('ONLY ≈ SIMILAR','≈ 類似のみ','HANYA ≈ SIMILAR'), cnt: mkCounts.similar }
      ];

      const pop = document.createElement('div');
      pop.id = 'spa-mk-pop';
      pop.className = 'mm-root spa-mk-pop spa-mkf-pop' + (isJP ? ' mm-jp' : '');
      pop._anchorEl = btnEl;
      pop.innerHTML = opts.map(o => `<button type="button" class="gm-mk-opt ${o.cls}${st.mark === o.k ? ' on' : ''}" data-mkf-pick="${o.k}"><b>${o.ico}</b><span>${ipEsc(o.lbl)}</span><em>${fmtNum(o.cnt)}</em></button>`).join('');
      document.body.appendChild(pop);

      const r = btnEl.getBoundingClientRect();
      const pr = pop.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      let top = r.bottom + 5;
      if(top + pr.height + 10 > vh && r.top - pr.height - 5 >= 8){
        top = r.top - pr.height - 5;
      }
      const left = Math.max(8, Math.min(vw - pr.width - 8, r.right - pr.width));
      pop.style.top = Math.round(top) + 'px';
      pop.style.left = Math.round(left) + 'px';

      pop.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-mkf-pick]');
        if(!pick) return;
        st.mark = pick.getAttribute('data-mkf-pick') || '';
        st.limit = SPA_PAGE;
        _closeCompactMarkPop();
        refreshListOnly();
      });

      const onOutside = (e) => {
        if(pop.contains(e.target)) return;
        if(e.target === btnEl || btnEl.contains(e.target)) return;
        _closeCompactMarkPop();
      };
      const onEsc = (e) => { if(e.key === 'Escape') _closeCompactMarkPop(); };
      const onScroll = () => _closeCompactMarkPop();

      setTimeout(() => {
        document.addEventListener('click', onOutside, true);
        document.addEventListener('keydown', onEsc, true);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('popstate', _closeCompactMarkPop);
      }, 0);

      _spaPopCleanup = () => {
        document.removeEventListener('click', onOutside, true);
        document.removeEventListener('keydown', onEsc, true);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('popstate', _closeCompactMarkPop);
      };
    }

    function renderRowsHtml(sourceList){
      currentFiltered = getFilteredList(sourceList);
      if(!currentFiltered.length){
        return ipTile({
          label: sourceList.length ? L3('NO MATCH','該当なし','TIDAK COCOK') : L3('EMPTY','空','KOSONG'),
          locked: true,
          wide: true,
          wm: 'search',
          sub: sourceList.length ? L3('NO KOTOBA FITS THIS FILTER','条件に合う単語なし','TIDAK ADA KOTOBA YANG COCOK') : L3('NO STUDIED KOTOBA YET','学習済み単語がありません','BELUM ADA KOTOBA YANG DIPELAJARI')
        });
      }

      const shown = currentFiltered.slice(0, st.limit);
      const isTiles = st.view === 'tiles';
      const rows = shown.map((entry, idx) => {
        const item = entry.item;
        const w = item.word || item;
        const kanji = w.kanji || item.kanji;
        const sc = item.score !== undefined ? item.score : 20;
        const cssK = _spaTierOf(sc) + 1;
        const pct = Math.max(0, Math.min(100, Math.round((sc / 50) * 100)));
        return `<div class="kl-it spa-it k${cssK}" data-spa-pos="${idx}">
          <button type="button" class="spa-h" data-spa-open="${idx}">
            <span class="kl-n">${entry.origIdx + 1}</span>
            <span class="kl-w">
              <span class="kl-l1"><span class="kl-k">${ipEsc(kanji)}</span>${w.hira ? `<span class="kl-y">${ipEsc(w.hira)}</span>` : ''}</span>
              <span class="kl-m">${ipEsc(w.arti || '—')}</span>
            </span>
            <span class="kl-s"><em class="kl-sn">${sc}</em><span class="mm-mini"><i style="width:${pct}%"></i><b></b></span></span>
          </button>
          ${_spaMarkBtnHtml(kanji)}
        </div>`;
      }).join('');

      const rem = currentFiltered.length - shown.length;
      const moreHtml = rem > 0
        ? `<div class="spa-more-row">
            <button type="button" class="mm-btn ghost dr-open kl-more" id="spa-more">${ipIcon('plus')}<span>${L3('SHOW MORE','もっと見る','TAMPILKAN LAGI')}</span><em>+${fmtNum(Math.min(SPA_PAGE, rem))} · ${fmtNum(rem)} ${L3('LEFT','残り','TERSISA')}</em></button>
            <button type="button" class="mm-btn dark spa-all-btn" id="spa-all">${L3('SHOW ALL','すべて表示','SEMUA')} (${fmtNum(currentFiltered.length)})</button>
          </div>`
        : '';

      return `<div class="kl-cell"><div class="kl-list ${isTiles ? 'kl-tiles spa-tiles' : 'spa-list'}">${rows}</div></div>${moreHtml}`;
    }

    function syncToolbarAndPills(sourceList){
      document.querySelectorAll('[data-spa-tier]').forEach(b => b.classList.toggle('on', (+b.getAttribute('data-spa-tier')) === st.tier));
      document.querySelectorAll('[data-spa-sort]').forEach(b => b.classList.toggle('on', b.getAttribute('data-spa-sort') === st.sort));
      document.querySelectorAll('[data-spa-view]').forEach(b => b.classList.toggle('on', b.getAttribute('data-spa-view') === st.view));
      const xBtn = document.getElementById('spa-x');
      if(xBtn) xBtn.hidden = !(st.tier || st.mark || String(st.q || '').length);

      const mkBtnWrap = document.getElementById('spa-mkf-host');
      if(mkBtnWrap){
        mkBtnWrap.innerHTML = markFilterBtnHtml(sourceList);
      }
      const cntEl = document.getElementById('spa-cnt');
      if(cntEl){
        cntEl.textContent = currentFiltered.length === sourceList.length
          ? `${fmtNum(sourceList.length)} KOTOBA`
          : `${fmtNum(currentFiltered.length)} / ${fmtNum(sourceList.length)}`;
      }
    }

    function refreshListOnly(){
      _closeCompactMarkPop();
      const sourceList = getSourceWords();
      const box = document.getElementById('spa-list');
      if(box) box.innerHTML = renderRowsHtml(sourceList);
      syncToolbarAndPills(sourceList);
    }

    function renderFull(){
      _closeCompactMarkPop();
      const sourceList = getSourceWords();
      const hadRoot = !!document.querySelector('.spa-root');
      const cnt = [0, 0, 0, 0, 0];
      sourceList.forEach(item => cnt[_spaTierOf(item.score)]++);
      const tot = sourceList.length;
      const pct = tot ? Math.round((cnt[4] / tot) * 100) : 0;

      const tl = isJP ? ['要注意','学習中','定着','習得'] : appLang === 'id' ? ['KRITIS','BELAJAR','MANTAP','DIKUASAI'] : ['CRITICAL','LEARNING','SOLID','MASTERED'];
      const rg = ['0–14', '15–24', '25–36', '37–50'];
      const tierChips = [1, 2, 3, 4].map(tIdx => `<button type="button" class="spa-tchip k${tIdx + 1}${st.tier === tIdx ? ' on' : ''}" data-spa-tier="${tIdx}" title="${tl[tIdx - 1]} · ${rg[tIdx - 1]}"><i></i><span>${tl[tIdx - 1]}</span><b>${fmtNum(cnt[tIdx])}</b></button>`).join('');

      const head = ipHeader({
        crumbL: 'ANKI ATTACK / STUDY PLAN / ANALYTIC',
        crumbR: `${ipEsc(plan.levelKey.toUpperCase())} · ${fmtNum(allWords.length)} STUDIED`,
        title: L('ANALYTIC', '分析'),
        em: L3('KOTOBA', '単語リスト', 'KOTOBA'),
        glyph: isJP ? '析' : 'A',
        backId: 'btn-spa-back',
        right: `<div class="mm-lang"><span>${t('langLabel')}</span><button id="btn-lang-toggle" aria-label="language">${t('langBtn')}</button></div>`
      });

      const calTriggerHtml = st.src === 'schedule'
        ? _spCalBarHtml('btn-spa-cal-pick', st.dateYMD, sourceList.length, plan.title)
        : '';

      const rowsHtml = renderRowsHtml(sourceList);
      const cntTxt = currentFiltered.length === tot ? `${fmtNum(tot)} KOTOBA` : `${fmtNum(currentFiltered.length)} / ${fmtNum(tot)}`;

      app.innerHTML = `<div class="mm-root st-root kl-root spa-root${isJP ? ' mm-jp' : ''}${hadRoot ? ' ip-done' : ''}"><div class="mm-wrap">
        ${head}
        <div class="spa-top-row${st.src === 'schedule' ? ' has-cal' : ''}">
          <div class="mm-seg spa-src-seg">
            <button type="button" class="${st.src === 'all' ? 'on' : ''}" data-spa-src="all">${L3('ALL VOCABULARY','すべての単語','SEMUA KOSAKATA')} (${fmtNum(allWords.length)})</button>
            <button type="button" class="${st.src === 'schedule' ? 'on' : ''}" data-spa-src="schedule">${L3('BY SCHEDULE','スケジュール別','PILIH JADWAL')} (${fmtNum(studiedDates.length)})</button>
          </div>
          ${calTriggerHtml}
        </div>
        <div class="spa-ctrl-bar">
          <div class="kl-qw">
            <input id="spa-q" class="kl-q" type="text" value="${ipEsc(st.q)}" placeholder="${L('SEARCH…','検索…')}" aria-label="${L('Search kanji, reading or meaning','漢字・読み・意味で検索')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
            <button type="button" id="spa-x" class="kl-x" aria-label="${L('Clear filter','解除')}"${(st.tier || st.mark || st.q) ? '' : ' hidden'}>${ipIcon('x')}</button>
          </div>
          <div class="mm-seg spa-sort-seg">
            <button type="button" data-spa-sort="no" class="${st.sort === 'no' ? 'on' : ''}">#${L(' ORDER',' 順')}</button>
            <button type="button" data-spa-sort="weak" class="${st.sort === 'weak' ? 'on' : ''}">▲ ${L('WEAK','弱順')}</button>
          </div>
          <div id="spa-mkf-host">${markFilterBtnHtml(sourceList)}</div>
          <div class="mm-seg spa-view-seg">
            <button type="button" data-spa-view="list" class="${st.view === 'list' ? 'on' : ''}" aria-label="${L('List view','リスト')}">${ipIcon('list')}</button>
            <button type="button" data-spa-view="tiles" class="${st.view === 'tiles' ? 'on' : ''}" aria-label="${L('Tiles view','タイル')}">${ipIcon('grid')}</button>
          </div>
        </div>
        <div class="spa-tier-strip">
          <div class="spa-ts-left">
            <span class="spa-ts-pc">${pct}% <small>${L('MAST','習得')}</small></span>
            <div class="st-stack lt spa-ts-bar">${[1, 2, 3, 4].map(tIdx => `<i class="c${tIdx + 1}" style="width:${tot ? (cnt[tIdx] / tot * 100) : 0}%"></i>`).join('')}<b></b></div>
          </div>
          <div class="spa-ts-chips">${tierChips}</div>
          <span class="spa-ts-cnt" id="spa-cnt">${cntTxt}</span>
        </div>
        <div id="spa-list">${rowsHtml}</div>
        ${ipFooter(`STUDY PLAN // ANALYTIC // ${allWords.length} STUDIED`)}
      </div></div>`;

      if(typeof ipEnter === 'function') ipEnter();

      document.getElementById('btn-spa-back').addEventListener('click', () => {
        _closeCompactMarkPop();
        if(typeof window._kotobaGoBack === 'function') window._kotobaGoBack();
        else renderStudyPlanHub();
      });

      document.getElementById('btn-lang-toggle').addEventListener('click', () => {
        cycleAppLang();
        renderFull();
      });

      app.querySelectorAll('[data-spa-src]').forEach(b => b.addEventListener('click', () => {
        const nextSrc = b.getAttribute('data-spa-src');
        if(nextSrc === st.src) return;
        st.src = nextSrc;
        st.limit = SPA_PAGE;
        renderFull();
      }));

      const calBtn = document.getElementById('btn-spa-cal-pick');
      if(calBtn){
        calBtn.addEventListener('click', () => {
          openScheduleCalendarPicker(plan, st.dateYMD, (pickedYMD) => {
            st.dateYMD = pickedYMD;
            st.limit = SPA_PAGE;
            renderFull();
          });
        });
      }

      app.querySelectorAll('[data-spa-tier]').forEach(b => b.addEventListener('click', () => {
        const k = +b.getAttribute('data-spa-tier');
        st.tier = st.tier === k ? 0 : k;
        st.limit = SPA_PAGE;
        refreshListOnly();
      }));

      app.querySelectorAll('[data-spa-sort]').forEach(b => b.addEventListener('click', () => {
        const s = b.getAttribute('data-spa-sort');
        if(s === st.sort) return;
        st.sort = s;
        st.limit = SPA_PAGE;
        refreshListOnly();
      }));

      app.querySelectorAll('[data-spa-view]').forEach(b => b.addEventListener('click', () => {
        const v = b.getAttribute('data-spa-view');
        if(v === st.view) return;
        st.view = v;
        try{ localStorage.setItem('kotobaView', JSON.stringify(v)); }catch(e){}
        refreshListOnly();
      }));

      const mkfHost = document.getElementById('spa-mkf-host');
      if(mkfHost){
        mkfHost.addEventListener('click', (e) => {
          const btn = e.target.closest('#btn-spa-mkfilter');
          if(!btn) return;
          e.stopPropagation();
          openMarkFilterPopover(btn, getSourceWords());
        });
      }

      const qInput = document.getElementById('spa-q');
      if(qInput){
        qInput.addEventListener('input', () => {
          st.q = qInput.value;
          st.limit = SPA_PAGE;
          refreshListOnly();
        });
      }

      const xBtn = document.getElementById('spa-x');
      if(xBtn){
        xBtn.addEventListener('click', () => {
          st.q = '';
          st.tier = 0;
          st.mark = '';
          st.limit = SPA_PAGE;
          if(qInput) qInput.value = '';
          refreshListOnly();
        });
      }

      const listEl = document.getElementById('spa-list');
      if(listEl){
        listEl.addEventListener('click', (e) => {
          const mkBtn = e.target.closest('.spa-mk-btn');
          if(mkBtn){
            e.stopPropagation();
            const kanji = mkBtn.getAttribute('data-mk-kanji');
            _openCompactMarkPop(mkBtn, kanji, () => {
              if(st.mark){
                refreshListOnly();
              } else {
                mkBtn.outerHTML = _spaMarkBtnHtml(kanji);
                syncToolbarAndPills(getSourceWords());
              }
            });
            return;
          }
          const moreBtn = e.target.closest('#spa-more');
          if(moreBtn){
            st.limit += SPA_PAGE;
            refreshListOnly();
            return;
          }
          const allBtn = e.target.closest('#spa-all');
          if(allBtn){
            st.limit = Math.max(st.limit, currentFiltered.length);
            refreshListOnly();
            return;
          }
          const openBtn = e.target.closest('.spa-h');
          if(openBtn){
            const posIdx = +openBtn.getAttribute('data-spa-open');
            const items = currentFiltered.map(x => x.item);
            _spaWordPopup(plan, items, posIdx, () => refreshListOnly());
          }
        });
      }
    }

    renderFull();
  }

  /* ──────────────────────────────────────────────────────────
     WIZARD PEMBUATAN PLAN BARU (Industrial kl-box)
     ────────────────────────────────────────────────────────── */

  function openCreatePlanWizard(initialState){
    const core = window.StudyPlanCore;
    if(core.hasActivePlan()){
      if(typeof _showToast === 'function') _showToast(L3('There is already an active Study Plan! You cannot follow more than 1 plan at once.','進行中の学習プランがあります！同時に複数のプランは進められません。','Sudah ada Study Plan aktif! Tidak bisa mengikuti lebih dari 1 plan sekaligus.'), '#d42b2b');
      return;
    }

    let levels = ['n5', 'n4', 'n3', 'n2', 'n1'];
    if(typeof BUILTIN_LEVELS !== 'undefined') levels = BUILTIN_LEVELS;

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;
    const overlay = document.createElement('div');
    overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    overlay.id = 'sp-create-wizard-overlay';

    let wizardState = initialState ? Object.assign({}, initialState, {
      weeklyRoutine: Object.assign({}, initialState.weeklyRoutine)
    }) : {
      title: 'Roadmap JLPT N3',
      desc: 'Target belajar intensif kosakata',
      levelKey: 'n3',
      filterType: 'all',
      totalWeeks: 12,
      effectsEnabled: true,
      weeklyRoutine: { 1:'new', 2:'new', 3:'review_week', 4:'new', 5:'new', 6:'review_week', 0:'review_all' }
    };

    const modeOrder = ['new', 'review_week', 'review_all', 'rest'];
    const modeMeta = {
      new:         { short: L('NEW', '新規'),      full: L('NEW KOTOBA', '新規単語'),   desc: L('Learn daily new words until Mastered', '毎日の新規単語を習得する'), ico: '✦' },
      review_week: { short: L('WK REV', '週復習'), full: L('WEEK REVIEW', '今週の復習'), desc: L('Review words learned this week', '今週学習した単語を復習'), ico: '↺' },
      review_all:  { short: L('ALL REV', '総復習'), full: L('ALL REVIEW', '総復習'),     desc: L('Review all learned words so far', 'これまで学習した全単語を復習'), ico: '★' },
      rest:        { short: L('REST', '休息'),     full: L('REST DAY', '休息日'),       desc: L('No new quota today', '新規ノルマなしの休息日'), ico: '☕' }
    };
    const filterMeta = {
      all:        L('ALL WORDS', '全単語'),
      unlearned:  L('UNLEARNED', '未学習'),
      unmastered: L('UNMASTERED', '未習得')
    };
    const dayMeta = [
      { d: 1, short: L('MON', '月'), full: L('MONDAY', '月曜日') },
      { d: 2, short: L('TUE', '火'), full: L('TUESDAY', '火曜日') },
      { d: 3, short: L('WED', '水'), full: L('WEDNESDAY', '水曜日') },
      { d: 4, short: L('THU', '木'), full: L('THURSDAY', '木曜日') },
      { d: 5, short: L('FRI', '金'), full: L('FRIDAY', '金曜日') },
      { d: 6, short: L('SAT', '土'), full: L('SATURDAY', '土曜日') },
      { d: 0, short: L('SUN', '日'), full: L('SUNDAY', '日曜日') }
    ];

    function calcPreviewStats(){
      const words = core.getEligibleWordsForPlan(wizardState.levelKey, wizardState.filterType);
      let newDaysPerWeek = 0;
      Object.values(wizardState.weeklyRoutine).forEach(m => { if(m === 'new') newDaysPerWeek++; });
      const totalStudyDays = Math.max(1, newDaysPerWeek * wizardState.totalWeeks);
      const dailyQuota = newDaysPerWeek > 0 ? Math.max(1, Math.ceil(words.length / totalStudyDays)) : 0;
      return { totalWords: words.length, newDaysPerWeek, dailyQuota };
    }

    function refreshLiveTelemetry(){
      const st = calcPreviewStats();
      const cntEl = overlay.querySelector('#sp-wiz-word-count');
      if(cntEl) cntEl.textContent = `${st.totalWords} KOTOBA`;

      const w = wizardState.totalWeeks;
      const m = Math.round((w / 4) * 10) / 10;
      const wEl = overlay.querySelector('#wiz-weeks-val');
      if(wEl) wEl.textContent = String(w);
      const mEl = overlay.querySelector('#wiz-months-val');
      if(mEl) mEl.textContent = String(m);
      const dEl = overlay.querySelector('#wiz-daily-val');
      if(dEl) dEl.textContent = st.newDaysPerWeek > 0 ? String(st.dailyQuota) : '0';

      const lvBtn = overlay.querySelector('#wiz-btn-level');
      if(lvBtn) lvBtn.textContent = wizardState.levelKey.toUpperCase();
      const flBtn = overlay.querySelector('#wiz-btn-filter');
      if(flBtn) flBtn.textContent = wizardState.filterType === 'all' ? 'FILTER' : filterMeta[wizardState.filterType];
    }

    function openDayJobPopup(dayObj){
      const existing = overlay.querySelector('.spw-pop-ov');
      if(existing) existing.remove();
      const curMode = wizardState.weeklyRoutine[dayObj.d] || 'new';
      const pop = document.createElement('div');
      pop.className = 'spw-pop-ov';
      pop.innerHTML = `<div class="spw-pop-box" role="dialog" aria-modal="true">
        <div class="spw-pop-h">
          <span>${dayObj.full}</span>
          <em>${L('SELECT TASK', 'タスク選択')}</em>
        </div>
        <div class="spw-pop-col">
          ${modeOrder.map(m => {
            const mm = modeMeta[m];
            return `<button type="button" class="spw-pop-opt ${m} ${m === curMode ? 'on' : ''}" data-mode="${m}">
              <span class="spw-po-ico">${mm.ico}</span>
              <span class="spw-po-main"><b>${mm.full}</b><small>${mm.desc}</small></span>
              <span class="spw-po-chk">${m === curMode ? '●' : '○'}</span>
            </button>`;
          }).join('')}
        </div>
        <button type="button" class="mm-btn ghost spw-pop-cancel">${L('CANCEL', 'キャンセル')}</button>
      </div>`;
      pop.addEventListener('click', (e) => { if(e.target === pop) closePopWithAnim(pop); });
      pop.querySelector('.spw-pop-cancel').addEventListener('click', () => closePopWithAnim(pop));
      pop.querySelectorAll('.spw-pop-opt').forEach(btn => {
        btn.addEventListener('click', function(){
          wizardState.weeklyRoutine[dayObj.d] = this.getAttribute('data-mode');
          closePopWithAnim(pop);
          renderDayGrid();
          refreshLiveTelemetry();
        });
      });
      overlay.appendChild(pop);
    }

    function openSplitPickerPopup(kind){
      const existing = overlay.querySelector('.spw-pop-ov');
      if(existing) existing.remove();
      const pop = document.createElement('div');
      pop.className = 'spw-pop-ov';
      if(kind === 'level'){
        pop.innerHTML = `<div class="spw-pop-box" role="dialog" aria-modal="true">
          <div class="spw-pop-h"><span>${L('TARGET LEVEL', 'レベル選択')}</span><em>JLPT</em></div>
          <div class="spw-pop-col">
            ${levels.map(lv => {
              const cnt = core.getEligibleWordsForPlan(lv, wizardState.filterType).length;
              return `<button type="button" class="spw-pop-opt ${lv === wizardState.levelKey ? 'on' : ''}" data-lv="${lv}">
                <span class="spw-po-ico" style="font-size:16px;">${lv.toUpperCase()}</span>
                <span class="spw-po-main"><b>JLPT ${lv.toUpperCase()}</b><small>${cnt} KOTOBA</small></span>
                <span class="spw-po-chk">${lv === wizardState.levelKey ? '●' : '○'}</span>
              </button>`;
            }).join('')}
          </div>
          <button type="button" class="mm-btn ghost spw-pop-cancel">${L('CANCEL', 'キャンセル')}</button>
        </div>`;
        pop.querySelectorAll('.spw-pop-opt').forEach(btn => {
          btn.addEventListener('click', function(){
            wizardState.levelKey = this.getAttribute('data-lv');
            if(/^Roadmap JLPT N[1-5]$/i.test((wizardState.title || '').trim())){
              wizardState.title = `Roadmap JLPT ${wizardState.levelKey.toUpperCase()}`;
              const tBtn = overlay.querySelector('#wiz-btn-title');
              if(tBtn) tBtn.textContent = wizardState.title;
            }
            closePopWithAnim(pop);
            refreshLiveTelemetry();
          });
        });
      } else {
        const filters = ['all', 'unlearned', 'unmastered'];
        pop.innerHTML = `<div class="spw-pop-box" role="dialog" aria-modal="true">
          <div class="spw-pop-h"><span>${L('WORD FILTER', '単語フィルター')}</span><em>${wizardState.levelKey.toUpperCase()}</em></div>
          <div class="spw-pop-col">
            ${filters.map(fk => {
              const cnt = core.getEligibleWordsForPlan(wizardState.levelKey, fk).length;
              return `<button type="button" class="spw-pop-opt ${fk === wizardState.filterType ? 'on' : ''}" data-filter="${fk}">
                <span class="spw-po-ico">◈</span>
                <span class="spw-po-main"><b>${filterMeta[fk]}</b><small>${cnt} KOTOBA</small></span>
                <span class="spw-po-chk">${fk === wizardState.filterType ? '●' : '○'}</span>
              </button>`;
            }).join('')}
          </div>
          <button type="button" class="mm-btn ghost spw-pop-cancel">${L('CANCEL', 'キャンセル')}</button>
        </div>`;
        pop.querySelectorAll('.spw-pop-opt').forEach(btn => {
          btn.addEventListener('click', function(){
            wizardState.filterType = this.getAttribute('data-filter');
            closePopWithAnim(pop);
            refreshLiveTelemetry();
          });
        });
      }
      pop.addEventListener('click', (e) => { if(e.target === pop) closePopWithAnim(pop); });
      pop.querySelector('.spw-pop-cancel').addEventListener('click', () => closePopWithAnim(pop));
      overlay.appendChild(pop);
    }

    function renderDayGrid(){
      const grid = overlay.querySelector('#wiz-day-grid');
      if(!grid) return;
      grid.innerHTML = dayMeta.map((dm, i) => {
        const mode = wizardState.weeklyRoutine[dm.d] || 'new';
        const mm = modeMeta[mode] || modeMeta.new;
        return `<button type="button" class="spw-day ${mode}" data-day="${dm.d}" style="--di:${i}">
          <span class="spw-d-top">${dm.short}</span>
          <b class="spw-d-ico">${mm.ico}</b>
          <em class="spw-d-lbl">${mm.short}</em>
        </button>`;
      }).join('');

      grid.querySelectorAll('.spw-day').forEach(btn => {
        btn.addEventListener('click', function(){
          const d = parseInt(this.getAttribute('data-day'), 10);
          const dm = dayMeta.find(x => x.d === d);
          if(dm) openDayJobPopup(dm);
        });
      });
    }

    overlay.innerHTML = `<div class="kl-box sp-wiz-box spw-clean" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">${L('CREATE STUDY PLAN', '学習プラン作成')}</span>
        <span class="kl-box-s" id="sp-wiz-word-count">...</span>
      </div>

      <div class="spw-card">
        <div class="spw-card-h">${L('STUDY PLAN NAME', 'プラン名・メモ')}</div>
        <div class="spw-form-row">
          <label>${L('NAME', '名前')}</label>
          <button type="button" class="spw-val-btn" id="wiz-btn-title">${ipEsc(wizardState.title)}</button>
        </div>
        <div class="spw-form-row">
          <label>${L('INFORMATION', '詳細メモ')}</label>
          <button type="button" class="spw-val-btn ${wizardState.desc ? '' : 'empty'}" id="wiz-btn-desc">${wizardState.desc ? ipEsc(wizardState.desc) : ipEsc(L('Tap to add note…', 'タップしてメモを入力…'))}</button>
        </div>
      </div>

      <div class="spw-level-bar">
        <span class="spw-lv-lbl"><i></i>${L('LEVEL SELECT', 'レベル選択')}</span>
        <div class="spw-split-pill">
          <button type="button" class="spw-sp-l" id="wiz-btn-filter">FILTER</button>
          <button type="button" class="spw-sp-r" id="wiz-btn-level">${ipEsc(wizardState.levelKey.toUpperCase())}</button>
        </div>
      </div>

      <div class="spw-target-box">
        <div class="spw-tb-kicker"><i></i>${L('TARGET PLAN', '目標プラン')}</div>
        <div class="spw-tb-nums">
          <div class="spw-tb-col"><span>${L('week', '週')}</span><b id="wiz-weeks-val">${wizardState.totalWeeks}</b></div>
          <div class="spw-tb-col"><span>${L('Month', 'ヶ月')}</span><b id="wiz-months-val">3</b></div>
          <div class="spw-tb-col"><span>${L('DAILY WORD', '1日単語数')}</span><b id="wiz-daily-val">0</b></div>
        </div>
        <div class="spw-tick-wrap">
          <input type="range" id="wiz-weeks-slider" class="spw-tick-range" min="4" max="48" step="1" value="${wizardState.totalWeeks}">
        </div>
      </div>

      <div class="spw-day-grid" id="wiz-day-grid"></div>

      <button type="button" class="spw-fx-row ${wizardState.effectsEnabled ? 'on' : ''}" id="wiz-fx-btn">
        <div class="spw-fx-l">
          <b>${L('VISUAL FX (WEAPON & SLASH)', 'ビジュアル演出（斬撃エフェクト）')}</b>
          <small>${L('Cosmetic only — Coin/XP indicators remain hidden in Study Plan.', '演出のみ・学習プラン中はコイン/XP表示は非表示')}</small>
        </div>
        <span class="spw-fx-circle ${wizardState.effectsEnabled ? 'on' : ''}" id="wiz-fx-sw">${wizardState.effectsEnabled ? 'ACTIVE' : 'OFF'}</span>
      </button>

      <div class="kl-acts" style="margin-top:4px;">
        <button id="btn-wiz-proceed" class="mm-btn dark">${L('CONFIRM ▸', '確認へ ▸')}</button>
        <button id="btn-close-wiz" class="mm-btn ghost">${L('BACK', '戻る')}</button>
      </div>
    </div>`;

    const close = typeof _ktModalAttach === 'function' ? _ktModalAttach(overlay, 'spwiz') : (() => overlay.remove());
    renderDayGrid();
    refreshLiveTelemetry();

    overlay.querySelector('#btn-close-wiz').addEventListener('click', close);
    overlay.querySelector('#wiz-btn-filter').addEventListener('click', () => openSplitPickerPopup('filter'));
    overlay.querySelector('#wiz-btn-level').addEventListener('click', () => openSplitPickerPopup('level'));

    overlay.querySelector('#wiz-btn-title').addEventListener('click', () => {
      if(typeof ipPrompt === 'function'){
        ipPrompt({
          title: L('STUDY PLAN NAME', 'プラン名'),
          sub: L('PROFILE IDENTITY', 'プロフィール設定'),
          label: L('NAME', '名前'),
          value: wizardState.title,
          placeholder: L('Roadmap JLPT N3', 'プラン名'),
          ok: L('SAVE', '保存'),
          onOk: (val) => {
            wizardState.title = val;
            const b = overlay.querySelector('#wiz-btn-title');
            if(b) b.textContent = val;
          }
        });
      }
    });

    overlay.querySelector('#wiz-btn-desc').addEventListener('click', () => {
      if(typeof ipPrompt === 'function'){
        ipPrompt({
          title: L('INFORMATION', '詳細メモ'),
          sub: L('TARGET NOTE', '目標メモ'),
          label: L('INFORMATION', '詳細メモ'),
          value: wizardState.desc || '',
          placeholder: L('Target note (optional)', '目標メモ（任意）'),
          ok: L('SAVE', '保存'),
          onOk: (val) => {
            wizardState.desc = val;
            const b = overlay.querySelector('#wiz-btn-desc');
            if(b){
              b.textContent = val || L('Tap to add note…', 'タップしてメモを入力…');
              b.classList.toggle('empty', !val);
            }
          }
        });
      }
    });

    const slider = overlay.querySelector('#wiz-weeks-slider');
    slider.addEventListener('input', function(){
      wizardState.totalWeeks = parseInt(this.value, 10) || 12;
      refreshLiveTelemetry();
    });

    overlay.querySelector('#wiz-fx-btn').addEventListener('click', function(){
      wizardState.effectsEnabled = !wizardState.effectsEnabled;
      this.classList.toggle('on', wizardState.effectsEnabled);
      const sw = overlay.querySelector('#wiz-fx-sw');
      if(sw){
        sw.classList.toggle('on', wizardState.effectsEnabled);
        sw.textContent = wizardState.effectsEnabled ? 'ACTIVE' : 'OFF';
      }
    });

    overlay.querySelector('#btn-wiz-proceed').addEventListener('click', () => {
      const st = calcPreviewStats();
      if(st.newDaysPerWeek <= 0){
        if(typeof _showToast === 'function') _showToast(L('Please set at least 1 day per week as NEW!', '週に1日以上「新規」の日を設定してください！'), '#d42b2b');
        return;
      }
      wizardState.title = (wizardState.title || '').trim() || `Roadmap JLPT ${wizardState.levelKey.toUpperCase()}`;
      wizardState.desc = (wizardState.desc || '').trim();
      close();
      openConfirmationModal(wizardState);
    });
  }

  /* ──────────────────────────────────────────────────────────
     MODAL KONFIRMASI RENCANA BELAJAR (TABEL KALENDER LENGKAP)
     ────────────────────────────────────────────────────────── */

  function openConfirmationModal(wizardState){
    const core = window.StudyPlanCore;
    const words = core.getEligibleWordsForPlan(wizardState.levelKey, wizardState.filterType);
    const startDate = core.getTodayYMD();

    let newDaysPerWeek = 0;
    Object.values(wizardState.weeklyRoutine).forEach(m => { if(m === 'new') newDaysPerWeek++; });
    const dailyQuota = Math.max(1, Math.ceil(words.length / Math.max(1, newDaysPerWeek * wizardState.totalWeeks)));

    const m1Week = Math.max(1, Math.round(wizardState.totalWeeks * 0.25));
    const m2Week = Math.max(m1Week + 1, Math.round(wizardState.totalWeeks * 0.50));
    const m3Week = Math.max(m2Week + 1, Math.round(wizardState.totalWeeks * 0.75));
    const m4Week = wizardState.totalWeeks;

    function addD(dStr, num){
      const d = new Date(dStr + 'T00:00:00');
      d.setDate(d.getDate() + num);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    }

    const m1Date = addD(startDate, m1Week * 7);
    const m2Date = addD(startDate, m2Week * 7);
    const m3Date = addD(startDate, m3Week * 7);
    const m4Date = addD(startDate, Math.max(4, wizardState.totalWeeks * 7 - 1));
    const ftDate = addD(startDate, wizardState.totalWeeks * 7);

    const dummyMilestones = [
      { id: 1, percent: 25, targetDate: m1Date, isFinalBoss: false },
      { id: 2, percent: 50, targetDate: m2Date, isFinalBoss: false },
      { id: 3, percent: 75, targetDate: m3Date, isFinalBoss: false },
      { id: 4, percent: 100, targetDate: m4Date, isFinalBoss: false },
      { id: 5, percent: 100, targetDate: ftDate, isFinalBoss: true }
    ];

    const monthsData = core.generatePlanCalendarMonths(startDate, wizardState.totalWeeks, wizardState.weeklyRoutine, dummyMilestones);
    let selectedMonthIdx = 0;
    let selectedYMD = startDate;

    const isJP = typeof appLang !== 'undefined' && appLang === 'jp';
    const L = (en, jp) => isJP ? jp : en;
    const overlay = document.createElement('div');
    overlay.className = 'mm-root kl-ov' + (isJP ? ' mm-jp' : '');
    overlay.id = 'sp-confirm-modal';
    let closeFn = null;

    overlay.innerHTML = `<div class="kl-box sp-confirm-box" role="dialog" aria-modal="true">
      <div class="kl-box-h">
        <span class="kl-box-t">${L('CONFIRM STUDY PLAN', 'プラン内容・カレンダー確認')}</span>
        <span class="kl-box-s">${ipEsc(wizardState.title)} · ${ipEsc(wizardState.levelKey.toUpperCase())}</span>
      </div>

      <div class="sp-conf-stats">
        <div class="sp-cs-cell"><b>${words.length}</b><span>KOTOBA</span></div>
        <div class="sp-cs-cell"><b>~${dailyQuota}</b><span>/ ${L('DAY', '日')}</span></div>
        <div class="sp-cs-cell"><b>${wizardState.totalWeeks}W</b><span>~${Math.round(wizardState.totalWeeks/4)}M</span></div>
        <div class="sp-cs-cell"><b>${wizardState.effectsEnabled ? 'ON' : 'OFF'}</b><span>FX</span></div>
      </div>

      <div class="sp-exam-grid">
        <div class="sp-ex-tile">
          <span class="sp-ex-idx">01 /</span>
          <b class="sp-ex-name">TEST 1</b>
          <em class="sp-ex-date">W${m1Week} · ${core.formatYMDReadable(m1Date)}</em>
        </div>
        <div class="sp-ex-tile">
          <span class="sp-ex-idx">02 /</span>
          <b class="sp-ex-name">TEST 2</b>
          <em class="sp-ex-date">W${m2Week} · ${core.formatYMDReadable(m2Date)}</em>
        </div>
        <div class="sp-ex-tile">
          <span class="sp-ex-idx">03 /</span>
          <b class="sp-ex-name">TEST 3</b>
          <em class="sp-ex-date">W${m3Week} · ${core.formatYMDReadable(m3Date)}</em>
        </div>
        <div class="sp-ex-tile">
          <span class="sp-ex-idx">04 /</span>
          <b class="sp-ex-name">TEST 4</b>
          <em class="sp-ex-date">W${m4Week} · ${core.formatYMDReadable(m4Date)}</em>
        </div>
        <div class="sp-ex-tile boss wide">
          <span class="sp-ex-idx">FT /</span>
          <b class="sp-ex-name">FINAL TEST</b>
          <em class="sp-ex-date">W${m4Week} · ${core.formatYMDReadable(ftDate)}</em>
        </div>
      </div>

      <div class="sp-calendar-wrap">
        <div class="sp-cal-nav">
          <button type="button" class="mm-pill" id="btn-cal-prev">◄</button>
          <div class="sp-cal-month-title" id="sp-conf-mtitle"></div>
          <button type="button" class="mm-pill" id="btn-cal-next">►</button>
        </div>

        <div id="sp-conf-grid-host"></div>

        <div class="sp-cal-legend">
          <span class="sp-leg-item"><span class="sp-leg-dot new"></span>${L('New', '新規')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot review_week"></span>${L('Wk Rev', '週復習')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot review_all"></span>${L('All Rev', '総復習')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot rest"></span>${L('Rest', '休息')}</span>
          <span class="sp-leg-item"><span class="sp-leg-dot exam"></span>Test 1-3</span>
          <span class="sp-leg-item"><span class="sp-leg-dot final"></span>Final Test</span>
        </div>
      </div>

      <div class="kl-acts" style="margin-top:8px;">
        <button id="btn-confirm-start" class="mm-btn dark">${ipIcon('check')} ${L('CONFIRM & START', '確定して開始')}</button>
        <button id="btn-back-to-wiz" class="mm-btn ghost">◄ ${L('BACK', '戻る')}</button>
      </div>
    </div>`;

    const titleEl = overlay.querySelector('#sp-conf-mtitle');
    const prevB = overlay.querySelector('#btn-cal-prev');
    const nextB = overlay.querySelector('#btn-cal-next');
    const gridHost = overlay.querySelector('#sp-conf-grid-host');

    function updateMonth(animateCascade){
      const curMonth = monthsData[selectedMonthIdx] || monthsData[0];
      titleEl.innerHTML = `${ipEsc(curMonth.monthName.toUpperCase())} <small>(${selectedMonthIdx + 1}/${monthsData.length})</small>`;
      prevB.disabled = selectedMonthIdx <= 0;
      nextB.disabled = selectedMonthIdx >= monthsData.length - 1;
      renderCalendarGridBody(gridHost, curMonth, selectedYMD, isJP, animateCascade, (cell) => {
        selectedYMD = cell.ymd || cell.dateStr;
        showCalendarDateInfoBox(overlay, cell, core, isJP);
      });
    }

    updateMonth(true);
    prevB.addEventListener('click', () => { if(selectedMonthIdx > 0){ selectedMonthIdx--; updateMonth(true); } });
    nextB.addEventListener('click', () => { if(selectedMonthIdx < monthsData.length - 1){ selectedMonthIdx++; updateMonth(true); } });

    overlay.querySelector('#btn-back-to-wiz').addEventListener('click', () => {
      if(closeFn) closeFn(); else overlay.remove();
      openCreatePlanWizard(wizardState);
    });

    overlay.querySelector('#btn-confirm-start').addEventListener('click', () => {
      const created = core.createStudyPlan(wizardState);
      if(closeFn) closeFn(); else overlay.remove();
      if(!created){
        if(typeof _showToast === 'function') _showToast(L3('There is already an active Study Plan! Cannot create duplicate plans.','進行中の学習プランがあります！重複プランは作成できません。','Sudah ada Study Plan aktif! Tidak bisa membuat plan ganda.'), '#d42b2b');
        if(typeof window.renderStudyPlanProfiles === 'function') window.renderStudyPlanProfiles();
        else renderStudyPlanProfiles();
        return;
      }
      if(typeof _showToast === 'function') _showToast(L3('✓ STUDY PLAN CREATED! Happy studying!','✓ 学習プラン作成完了！頑張りましょう！','✓ STUDY PLAN DIBUAT! Selamat belajar!'), '#1f7a45');
      if(typeof window.renderStudyPlanHub === 'function') window.renderStudyPlanHub();
      else renderStudyPlanHub();
    });

    closeFn = typeof _ktModalAttach === 'function' ? _ktModalAttach(overlay, 'spconfirm') : (() => overlay.remove());
  }

  function chunkArray(arr, size){
    const res = [];
    for(let i = 0; i < arr.length; i += size){
      res.push(arr.slice(i, i + size));
    }
    return res;
  }

  window.renderStudyPlanProfiles = renderStudyPlanProfiles;
  window.renderStudyPlanHub = renderStudyPlanHub;
  window.renderStudyPlanAnalytic = renderStudyPlanAnalytic;

})(window);
