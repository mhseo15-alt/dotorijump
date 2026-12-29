/* =========================================================
   반짝 경제교실 — App Controller, State Actions & Effects
   ========================================================= */
(function () {
  'use strict';

  const {
    uid, todayKey, getMonthKey, defaultStudentPin, formatNum, escapeHtml, getLevelInfo, totalXpForLevel,
    createDefaultState, loadState, saveState, clearState
  } = window.ClassData;

  const BRAND_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  const app = {
    state: loadState(),
    selectedStudentIds: new Set(),
    teacherFilters: { search: '', roleFilter: 'all', sortBy: 'number' },
    teacherShopSub: 'items',
    teacherShopCat: '전체',
    teacherCouponFilter: 'all',
    teacherReportSub: 'report',
    reportMonth: getMonthKey(),
    studentShopSub: 'items',
    studentShopCat: '전체',
    historyFilters: { type: 'all', studentId: 'all', query: '' },
    unlockedTeacher: false,
    unlockedStudentId: null,
    pinBuffer: '',
    pinError: '',

    isCurrentViewLocked() {
      if (!this.state.settings.pinEnabled) return false;
      if (this.state.ui.mode === 'teacher') return !this.unlockedTeacher;
      const stu = window.StudentUI.getActiveStudent(this.state);
      if (!stu) return false;
      return this.unlockedStudentId !== stu.id;
    },

    persist() {
      saveState(this.state);
    },

    // ---------- Rendering ----------
    render() {
      const mode = this.state.ui.mode === 'student' ? 'student' : 'teacher';
      document.body.classList.toggle('mode-teacher', mode === 'teacher');
      document.body.classList.toggle('mode-student', mode === 'student');

      this.renderHeader();
      this.renderSubnav();
      this.renderMain();
      this.renderBulkBar();
    },

    renderHeader() {
      const el = document.getElementById('app-header');
      const mode = this.state.ui.mode;
      const { className } = this.state.settings;
      const activeStu = window.StudentUI.getActiveStudent(this.state);

      el.innerHTML = `
        <div class="header-inner">
          <div class="brand">
            <div class="brand-mark">${BRAND_SVG}</div>
            <div class="brand-text">
              <div class="brand-title">${escapeHtml(className)}</div>
              <div class="brand-sub">
                <span class="role-chip ${mode}">${mode === 'teacher' ? '교사 화면' : '학생 화면'}</span>
                <span>학급 경제 · 게이미피케이션</span>
              </div>
            </div>
          </div>

          <div class="header-controls">
            ${mode === 'student' && this.state.students.length > 0 ? `
              <div class="student-picker-wrap">
                <span class="student-picker-label">학생 선택</span>
                <select class="student-picker" id="global-student-picker" aria-label="학생 선택">
                  ${this.state.students.slice().sort((a, b) => a.number - b.number).map(s =>
                    `<option value="${escapeHtml(s.id)}" ${activeStu && activeStu.id === s.id ? 'selected' : ''}>${s.number}번 ${escapeHtml(s.name)}</option>`
                  ).join('')}
                </select>
              </div>
            ` : ''}

            ${this.state.settings.pinEnabled && !this.isCurrentViewLocked() ? `
              <button type="button" class="btn btn-sm" data-action="lock-screen" title="화면 잠그기">🔒 잠그기</button>
            ` : ''}

            <div class="mode-switch" role="tablist" aria-label="화면 전환">
              <button type="button" class="mode-btn ${mode === 'teacher' ? 'active' : ''}" data-action="switch-mode" data-mode="teacher" role="tab" aria-selected="${mode === 'teacher'}">
                교사 화면
              </button>
              <button type="button" class="mode-btn ${mode === 'student' ? 'active student-active' : ''}" data-action="switch-mode" data-mode="student" role="tab" aria-selected="${mode === 'student'}">
                학생 화면
              </button>
            </div>
          </div>
        </div>
      `;

      const picker = document.getElementById('global-student-picker');
      if (picker) {
        picker.addEventListener('change', () => {
          this.state.ui.activeStudentId = picker.value;
          this.pinBuffer = '';
          this.pinError = '';
          this.persist();
          this.render();
        });
      }
    },

    renderSubnav() {
      const el = document.getElementById('app-subnav');
      const mode = this.state.ui.mode;
      const pendingCoupons = this.state.purchases.filter(p => p.status === 'pending').length;

      let tabsHtml = '';
      if (mode === 'teacher') {
        const cur = this.state.ui.teacherTab || 'students';
        const tabs = [
          { id: 'students', label: '학생 · 화폐', badge: this.state.students.length, neutral: true },
          { id: 'shop', label: '상점 관리', badge: pendingCoupons > 0 ? pendingCoupons : null, neutral: false },
          { id: 'roles', label: '1인 1역' },
          { id: 'history', label: '거래 내역' },
          { id: 'reports', label: '리포트 · 전당' },
          { id: 'settings', label: '설정' }
        ];
        tabsHtml = tabs.map(t => `
          <button type="button" class="tab-btn ${cur === t.id ? 'active' : ''}" data-action="switch-teacher-tab" data-tab="${t.id}">
            ${t.label}
            ${t.badge != null ? `<span class="tab-badge ${t.neutral ? 'neutral' : ''}">${t.badge}</span>` : ''}
          </button>
        `).join('');
      } else {
        const cur = this.state.ui.studentTab || 'home';
        const activeStu = window.StudentUI.getActiveStudent(this.state);
        const myCouponCount = activeStu
          ? this.state.purchases.filter(p => p.studentId === activeStu.id && (p.status === 'owned' || p.status === 'pending')).length
          : 0;
        const tabs = [
          { id: 'home', label: '홈 (잔액 · 레벨 · 할 일)' },
          { id: 'shop', label: '상점' },
          { id: 'coupons', label: '내 쿠폰함', badge: myCouponCount > 0 ? myCouponCount : null, neutral: true },
          { id: 'history', label: '내 통장' },
          { id: 'hof', label: '명예의 전당' }
        ];
        tabsHtml = tabs.map(t => `
          <button type="button" class="tab-btn ${cur === t.id ? 'active' : ''}" data-action="switch-student-tab" data-tab="${t.id}">
            ${t.label}
            ${t.badge != null ? `<span class="tab-badge ${t.neutral ? 'neutral' : ''}">${t.badge}</span>` : ''}
          </button>
        `).join('');
      }

      const todayLabel = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
      el.innerHTML = `
        <div class="subnav-inner">
          <div class="tabs">${tabsHtml}</div>
          <div class="subnav-meta">${escapeHtml(todayLabel)}</div>
        </div>
      `;
    },

    renderPinLockScreen() {
      const mode = this.state.ui.mode;
      const stu = window.StudentUI.getActiveStudent(this.state);
      const title = mode === 'teacher' ? '교사 화면 PIN 입력' : `${stu ? `${stu.number}번 ${stu.name}` : '학생'} PIN 입력`;
      const subtitle = mode === 'teacher'
        ? '설정에서 지정한 4자리 교사 PIN을 입력해 주세요.'
        : '본인의 4자리 PIN을 입력해 주세요. (초기값: 출석번호 4자리)';

      const dots = [0, 1, 2, 3].map(i => `<span class="pin-dot ${i < this.pinBuffer.length ? 'filled' : ''}"></span>`).join('');
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

      return `
        <section class="pin-overlay" aria-label="PIN 잠금 화면">
          <div style="font-size:38px;margin-bottom:6px">🔒</div>
          <h1 class="page-title" style="font-size:20px">${escapeHtml(title)}</h1>
          <p class="text-sm text-muted" style="margin:6px 0 0">${escapeHtml(subtitle)}</p>
          <div class="pin-dots">${dots}</div>
          <div class="pin-error">${escapeHtml(this.pinError)}</div>
          <div class="pin-keypad">
            ${keys.map(k => {
              if (k === 'clear') return `<button type="button" class="pin-key muted" data-action="pin-key" data-key="clear">초기화</button>`;
              if (k === 'back') return `<button type="button" class="pin-key muted" data-action="pin-key" data-key="back">⌫</button>`;
              return `<button type="button" class="pin-key tabular" data-action="pin-key" data-key="${k}">${k}</button>`;
            }).join('')}
          </div>
          ${mode === 'student' ? `<div class="text-sm text-muted mt-16">다른 학생을 보려면 오른쪽 위 <strong>학생 선택</strong>을 바꿔주세요.</div>` : ''}
        </section>
      `;
    },

    submitPinDigit(key) {
      if (key === 'clear') {
        this.pinBuffer = '';
        this.pinError = '';
        this.renderMain();
        return;
      }
      if (key === 'back') {
        this.pinBuffer = this.pinBuffer.slice(0, -1);
        this.pinError = '';
        this.renderMain();
        return;
      }
      if (!/^\d$/.test(key) || this.pinBuffer.length >= 4) return;
      this.pinBuffer += key;
      this.pinError = '';

      if (this.pinBuffer.length === 4) {
        if (this.state.ui.mode === 'teacher') {
          const expected = this.state.settings.teacherPin || '0000';
          if (this.pinBuffer === expected) {
            this.unlockedTeacher = true;
            this.pinBuffer = '';
            this.pinError = '';
            this.toast('교사 화면 잠금이 해제되었습니다.', 'success');
            this.render();
            return;
          }
        } else {
          const stu = window.StudentUI.getActiveStudent(this.state);
          const expected = stu ? (stu.pin || defaultStudentPin(stu.number)) : '';
          if (stu && this.pinBuffer === expected) {
            this.unlockedStudentId = stu.id;
            this.pinBuffer = '';
            this.pinError = '';
            this.toast(`${stu.name} 학생, 반가워요!`, 'success');
            this.render();
            return;
          }
        }
        this.pinError = 'PIN 번호가 올바르지 않습니다. 다시 입력해 주세요.';
        this.pinBuffer = '';
      }
      this.renderMain();
    },

    renderMain() {
      const main = document.getElementById('app-main');
      if (this.isCurrentViewLocked()) {
        main.innerHTML = this.renderPinLockScreen();
        return;
      }
      const mode = this.state.ui.mode;
      if (mode === 'teacher') {
        const tab = this.state.ui.teacherTab || 'students';
        if (tab === 'shop') main.innerHTML = window.TeacherUI.renderShopTab(this);
        else if (tab === 'roles') main.innerHTML = window.TeacherUI.renderRolesTab(this);
        else if (tab === 'history') main.innerHTML = window.TeacherUI.renderHistoryTab(this);
        else if (tab === 'reports') main.innerHTML = window.TeacherUI.renderReportsTab(this);
        else if (tab === 'settings') main.innerHTML = window.TeacherUI.renderSettingsTab(this);
        else main.innerHTML = window.TeacherUI.renderStudentsTab(this);
      } else {
        const tab = this.state.ui.studentTab || 'home';
        if (tab === 'shop') main.innerHTML = window.StudentUI.renderShopTab(this);
        else if (tab === 'coupons') main.innerHTML = window.StudentUI.renderCouponsTab(this);
        else if (tab === 'history') main.innerHTML = window.StudentUI.renderHistoryTab(this);
        else if (tab === 'hof') main.innerHTML = window.StudentUI.renderHallOfFameTab(this);
        else main.innerHTML = window.StudentUI.renderHomeTab(this);
      }
      this.bindDynamicInputs();
    },

    renderBulkBar() {
      const bar = document.getElementById('bulk-bar');
      const html = this.isCurrentViewLocked() ? null : window.TeacherUI.renderBulkBar(this);
      if (!html) {
        bar.hidden = true;
        bar.innerHTML = '';
      } else {
        bar.hidden = false;
        bar.innerHTML = html;
      }
    },

    bindDynamicInputs() {
      // Teacher student search/filter inputs
      document.querySelectorAll('[data-filter]').forEach(el => {
        const key = el.dataset.filter;
        const evt = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evt, () => {
          this.teacherFilters[key] = el.value;
          const pos = el.selectionStart;
          this.renderMain();
          if (evt === 'input') {
            const next = document.querySelector(`[data-filter="${key}"]`);
            if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
          }
        });
      });

      // History filters
      document.querySelectorAll('[data-history-filter]').forEach(el => {
        const key = el.dataset.historyFilter;
        const evt = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evt, () => {
          this.historyFilters[key] = el.value;
          const pos = el.selectionStart;
          this.renderMain();
          if (evt === 'input') {
            const next = document.querySelector(`[data-history-filter="${key}"]`);
            if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (_) {} }
          }
        });
      });

      // Direct role dropdown assignment
      document.querySelectorAll('[data-action="assign-student-role"]').forEach(sel => {
        sel.addEventListener('change', () => {
          const stu = this.state.students.find(s => s.id === sel.dataset.studentId);
          if (!stu) return;
          stu.roleId = sel.value || null;
          this.persist();
          this.toast(`${stu.name} 학생의 역할이 변경되었습니다.`, 'success');
          this.render();
        });
      });

      // Settings form
      const settingsForm = document.getElementById('settings-form');
      if (settingsForm) {
        settingsForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(settingsForm);
          this.state.settings.className = String(fd.get('className') || '').trim() || '반짝 경제교실';
          this.state.settings.currencyName = String(fd.get('currencyName') || '').trim() || '별';
          this.state.settings.currencySymbol = String(fd.get('currencySymbol') || '').trim() || '★';
          this.state.settings.grantXpOnReward = fd.get('grantXpOnReward') === 'on';
          this.state.settings.xpRatio = Math.max(0, Number(fd.get('xpRatio')) || 0);
          this.state.settings.taskApprovalRequired = fd.get('taskApprovalRequired') === 'on';
          this.state.settings.interestRate = Math.max(0, Math.min(50, Number(fd.get('interestRate')) || 0));
          this.state.settings.showBalanceRanking = fd.get('showBalanceRanking') === 'on';
          this.persist();
          this.toast('설정이 저장되었습니다.', 'success');
          this.render();
        });
      }

      // Report month selector
      const reportMonthSel = document.getElementById('report-month-select');
      if (reportMonthSel) {
        reportMonthSel.addEventListener('change', () => {
          this.reportMonth = reportMonthSel.value;
          this.renderMain();
        });
      }

      // PIN settings form
      const pinForm = document.getElementById('pin-settings-form');
      if (pinForm) {
        pinForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(pinForm);
          const enabled = fd.get('pinEnabled') === 'on';
          const newPin = String(fd.get('teacherPin') || '').trim();
          if (!/^\d{4}$/.test(newPin)) {
            this.toast('교사 PIN은 숫자 4자리로 입력해 주세요.', 'danger');
            return;
          }
          this.state.settings.pinEnabled = enabled;
          this.state.settings.teacherPin = newPin;
          if (enabled) this.unlockedTeacher = true; // Don't immediately lock out current teacher
          this.persist();
          this.toast(enabled ? 'PIN 잠금을 활성화했습니다.' : 'PIN 잠금을 해제했습니다.', 'success');
          this.render();
        });
      }

      // Backup JSON file input
      const backupInput = document.querySelector('[data-action="import-backup-json"]');
      if (backupInput) {
        backupInput.addEventListener('change', async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed.students) || !parsed.settings) {
              throw new Error('유효한 백업 파일이 아닙니다.');
            }
            this.state = { ...createDefaultState(), ...parsed };
            this.selectedStudentIds.clear();
            this.persist();
            this.toast('백업 데이터를 성공적으로 복원했습니다.', 'success');
            this.render();
          } catch (err) {
            this.toast('백업 파일을 읽을 수 없습니다.', 'danger');
          }
        });
      }
    },

    // ---------- Modal ----------
    openModal({ title, body, footer, wide }) {
      const root = document.getElementById('modal-root');
      root.hidden = false;
      root.innerHTML = `
        <div class="modal-backdrop" data-action="close-modal"></div>
        <div class="modal-dialog ${wide ? 'wide' : ''}">
          <div class="modal-head">
            <h2 class="modal-title">${escapeHtml(title)}</h2>
            <button type="button" class="btn btn-sm btn-ghost btn-icon" data-action="close-modal" aria-label="닫기">✕</button>
          </div>
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
        </div>
      `;
    },

    closeModal() {
      const root = document.getElementById('modal-root');
      root.hidden = true;
      root.innerHTML = '';
    },

    // ---------- Toast & Confetti ----------
    toast(message, kind = 'default', action = null) {
      const root = document.getElementById('toast-root');
      const el = document.createElement('div');
      el.className = `toast ${kind}`;
      el.innerHTML = `<span>${escapeHtml(message)}</span>`;
      if (action && action.label && typeof action.onClick === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toast-action';
        btn.textContent = action.label;
        btn.addEventListener('click', () => {
          action.onClick();
          el.remove();
        });
        el.appendChild(btn);
      }
      root.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.remove(); }, action ? 5500 : 3200);
    },

    launchConfetti() {
      const canvas = document.getElementById('confetti-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const colors = ['#0f8a6b', '#f5a524', '#3e5ce0', '#e04f7a', '#26b593', '#ffd166'];
      const particles = Array.from({ length: 65 }, () => ({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 80,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 5,
        vy: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)]
      }));

      let frame = 0;
      const tick = () => {
        frame++;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.08;
          p.rot += p.vrot;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        });
        if (frame < 95) requestAnimationFrame(tick);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
      requestAnimationFrame(tick);
    },

    // ---------- Domain Actions ----------
    applyCurrencyChange({ studentIds, delta, reason, type, includeXp }) {
      const { currencyName, currencySymbol, xpRatio } = this.state.settings;
      const nowIso = new Date().toISOString();
      const createdTxIds = [];
      let leveledUpNames = [];

      studentIds.forEach(id => {
        const stu = this.state.students.find(s => s.id === id);
        if (!stu) return;
        const prevLv = getLevelInfo(stu.xp).level;
        const xpDelta = includeXp && delta > 0 ? Math.max(0, Math.round(delta * xpRatio)) : 0;

        stu.balance = Math.max(0, (Number(stu.balance) || 0) + delta);
        stu.xp = Math.max(0, (Number(stu.xp) || 0) + xpDelta);

        const nextLv = getLevelInfo(stu.xp).level;
        if (nextLv > prevLv) leveledUpNames.push(`${stu.name}(Lv.${nextLv})`);

        const txId = uid('tx');
        createdTxIds.push(txId);
        this.state.transactions.push({
          id: txId,
          studentId: id,
          type: type || (delta >= 0 ? 'grant' : 'deduct'),
          amount: delta,
          xpDelta,
          reason,
          createdAt: nowIso,
          undone: false
        });
      });

      this.selectedStudentIds.clear();
      this.persist();
      this.render();

      if (leveledUpNames.length > 0) {
        this.launchConfetti();
        this.toast(`레벨 업! 🎉 ${leveledUpNames.slice(0, 3).join(', ')}${leveledUpNames.length > 3 ? ` 외 ${leveledUpNames.length - 3}명` : ''}`, 'gold');
      } else {
        const verb = delta >= 0 ? '지급' : '차감';
        this.toast(
          `${studentIds.length}명에게 ${currencySymbol} ${formatNum(Math.abs(delta))} ${currencyName} ${verb} 완료`,
          delta >= 0 ? 'success' : 'danger',
          { label: '되돌리기', onClick: () => this.undoTransactions(createdTxIds) }
        );
      }
    },

    undoTransactions(txIds) {
      let count = 0;
      txIds.forEach(id => {
        const tx = this.state.transactions.find(t => t.id === id);
        if (!tx || tx.undone) return;
        const stu = this.state.students.find(s => s.id === tx.studentId);
        if (stu) {
          stu.balance = Math.max(0, (Number(stu.balance) || 0) - tx.amount);
          stu.xp = Math.max(0, (Number(stu.xp) || 0) - (tx.xpDelta || 0));
        }
        // Revert linked daily task approval request and completion log if present
        if (tx.taskRequestId && Array.isArray(this.state.taskRequests)) {
          const req = this.state.taskRequests.find(r => r.id === tx.taskRequestId);
          if (req) {
            req.status = 'pending';
            req.resolvedAt = null;
            if (this.state.dailyTaskLogs[req.dateKey] && this.state.dailyTaskLogs[req.dateKey][req.studentId]) {
              delete this.state.dailyTaskLogs[req.dateKey][req.studentId][req.taskId];
            }
          }
        }
        tx.undone = true;
        count++;
      });
      if (count > 0) {
        this.persist();
        this.render();
        this.toast(`${count}건의 거래를 취소했습니다.`, 'default');
      }
    },

    exportMonthlyReportCsv() {
      const mKey = this.reportMonth || getMonthKey();
      const monthTx = this.state.transactions.filter(tx => !tx.undone && getMonthKey(new Date(tx.createdAt)) === mKey);
      const rows = [['번호', '이름', '수입', '지출·차감', '미션완료횟수', '상점구매횟수', '현재잔액']];
      this.state.students.slice().sort((a, b) => a.number - b.number).forEach(s => {
        const sTx = monthTx.filter(t => t.studentId === s.id);
        rows.push([
          s.number,
          s.name,
          sTx.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
          sTx.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0),
          sTx.filter(t => t.type === 'task').length,
          sTx.filter(t => t.type === 'purchase').length,
          s.balance
        ]);
      });
      window.XlsxIO.downloadCsv(rows, `학급화폐_월간리포트_${mKey}.csv`);
      this.toast(`${mKey} 월간 리포트를 CSV로 저장했습니다.`, 'success');
    },

    openChangeMyPinModal() {
      const stu = window.StudentUI.getActiveStudent(this.state);
      if (!stu) return;
      this.openModal({
        title: '내 PIN 변경',
        body: `
          <form id="my-pin-form" class="form-grid">
            <label class="field">
              <span class="field-label">새 PIN (숫자 4자리)</span>
              <input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" class="input tabular fw-800" name="newPin" placeholder="예: 1234" required autofocus>
            </label>
            <label class="field">
              <span class="field-label">새 PIN 확인</span>
              <input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" class="input tabular fw-800" name="confirmPin" placeholder="다시 입력" required>
            </label>
          </form>
        `,
        footer: `
          <button type="button" class="btn" data-action="close-modal">취소</button>
          <button type="submit" form="my-pin-form" class="btn btn-primary">변경하기</button>
        `
      });
      document.getElementById('my-pin-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const p1 = String(fd.get('newPin') || '').trim();
        const p2 = String(fd.get('confirmPin') || '').trim();
        if (!/^\d{4}$/.test(p1)) {
          this.toast('숫자 4자리로 입력해 주세요.', 'danger');
          return;
        }
        if (p1 !== p2) {
          this.toast('입력한 두 PIN이 일치하지 않습니다.', 'danger');
          return;
        }
        stu.pin = p1;
        this.persist();
        this.closeModal();
        this.toast('내 PIN이 변경되었습니다!', 'success');
      });
    },

    importStudents(rows, mode) {
      const findRoleIdByName = (name) => {
        if (!name) return null;
        const clean = name.toLowerCase().replace(/\s+/g, '');
        const found = this.state.roles.find(r => r.name.toLowerCase().replace(/\s+/g, '') === clean);
        return found ? found.id : null;
      };

      if (mode === 'replace') {
        this.state.students = rows.map((r, idx) => ({
          id: uid('stu'),
          number: r.number || (idx + 1),
          name: r.name,
          balance: r.balance,
          xp: totalXpForLevel(r.level || 1),
          roleId: findRoleIdByName(r.roleName),
          ownedTitleIds: [],
          equippedTitleId: null,
          pin: defaultStudentPin(r.number || (idx + 1)),
          note: r.note || ''
        }));
        this.state.ui.activeStudentId = this.state.students[0] ? this.state.students[0].id : null;
        this.selectedStudentIds.clear();
        this.persist();
        this.render();
        this.toast(`학생 명단을 ${rows.length}명으로 교체했습니다.`, 'success');
      } else {
        const existingNames = new Set(this.state.students.map(s => s.name.trim()));
        let maxNum = this.state.students.reduce((m, s) => Math.max(m, Number(s.number) || 0), 0);
        let added = 0;
        let skipped = 0;
        rows.forEach(r => {
          if (existingNames.has(r.name.trim())) {
            skipped++;
            return;
          }
          maxNum++;
          this.state.students.push({
            id: uid('stu'),
            number: r.number || maxNum,
            name: r.name,
            balance: r.balance,
            xp: totalXpForLevel(r.level || 1),
            roleId: findRoleIdByName(r.roleName),
            ownedTitleIds: [],
            equippedTitleId: null,
            pin: defaultStudentPin(r.number || maxNum),
            note: r.note || ''
          });
          existingNames.add(r.name.trim());
          added++;
        });
        if (!this.state.ui.activeStudentId && this.state.students[0]) {
          this.state.ui.activeStudentId = this.state.students[0].id;
        }
        this.persist();
        this.render();
        this.toast(`${added}명 추가 완료${skipped > 0 ? ` (중복 ${skipped}명 건너뜀)` : ''}`, 'success');
      }
    },

    downloadRosterTemplate(format) {
      const { currencyName } = this.state.settings;
      const rows = [
        ['번호', '이름', `초기 ${currencyName}`, '레벨', '역할', '비고'],
        [1, '김민준', 100, 1, '학급 도우미', ''],
        [2, '이서연', 100, 1, '도서 사서', ''],
        [3, '박도윤', 100, 1, '', '예시 행을 지우고 입력하세요']
      ];
      if (format === 'xlsx') {
        window.XlsxIO.downloadXlsx(rows, '학생명단_양식.xlsx', '학생명단');
      } else {
        window.XlsxIO.downloadCsv(rows, '학생명단_양식.csv');
      }
      this.toast(`학생 명단 예시 양식(.${format})을 내려받았습니다.`, 'success');
    },

    exportStudentsXlsx() {
      const { currencyName } = this.state.settings;
      const sorted = this.state.students.slice().sort((a, b) => a.number - b.number);
      const rows = [['번호', '이름', `보유 ${currencyName}`, '레벨', '누적 XP', '역할', '비고']];
      sorted.forEach(s => {
        const role = this.state.roles.find(r => r.id === s.roleId);
        rows.push([
          s.number,
          s.name,
          s.balance,
          getLevelInfo(s.xp).level,
          s.xp,
          role ? role.name : '',
          s.note || ''
        ]);
      });
      window.XlsxIO.downloadXlsx(rows, `학급화폐_학생명단_${todayKey()}.xlsx`, '학생명단');
      this.toast('현재 학생 명단을 엑셀(.xlsx)로 저장했습니다.', 'success');
    },

    exportTransactionsCsv() {
      const rows = [['일시', '학생', '유형', '사유', '금액', 'XP', '취소여부']];
      this.state.transactions.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).forEach(tx => {
        const stu = this.state.students.find(s => s.id === tx.studentId);
        rows.push([
          new Date(tx.createdAt).toLocaleString('ko-KR'),
          stu ? `${stu.number}번 ${stu.name}` : '',
          tx.type,
          tx.reason,
          tx.amount,
          tx.xpDelta || 0,
          tx.undone ? '취소됨' : ''
        ]);
      });
      window.XlsxIO.downloadCsv(rows, `학급화폐_거래내역_${todayKey()}.csv`);
      this.toast('거래 내역을 CSV로 저장했습니다.', 'success');
    },

    saveStudent(id, data) {
      if (id) {
        const stu = this.state.students.find(s => s.id === id);
        if (!stu) return;
        stu.number = data.number;
        stu.name = data.name;
        stu.balance = data.balance;
        if (getLevelInfo(stu.xp).level !== data.level) {
          stu.xp = totalXpForLevel(data.level);
        }
        stu.roleId = data.roleId;
        stu.note = data.note;
        if (data.pin) stu.pin = data.pin;
        this.toast(`${stu.name} 학생 정보를 수정했습니다.`, 'success');
      } else {
        const newStu = {
          id: uid('stu'),
          number: data.number,
          name: data.name,
          balance: data.balance,
          xp: totalXpForLevel(data.level),
          roleId: data.roleId,
          ownedTitleIds: [],
          equippedTitleId: null,
          pin: data.pin || defaultStudentPin(data.number),
          note: data.note
        };
        this.state.students.push(newStu);
        if (!this.state.ui.activeStudentId) this.state.ui.activeStudentId = newStu.id;
        this.toast(`${data.name} 학생을 추가했습니다.`, 'success');
      }
      this.persist();
      this.render();
    },

    deleteStudent(id) {
      this.state.students = this.state.students.filter(s => s.id !== id);
      this.selectedStudentIds.delete(id);
      if (this.state.ui.activeStudentId === id) {
        this.state.ui.activeStudentId = this.state.students[0] ? this.state.students[0].id : null;
      }
      this.persist();
      this.render();
      this.toast('학생을 명단에서 삭제했습니다.');
    },

    saveShopItem(id, data) {
      if (id) {
        const item = this.state.shopItems.find(i => i.id === id);
        if (item) Object.assign(item, data);
        this.toast('상품 정보를 수정했습니다.', 'success');
      } else {
        this.state.shopItems.push({ id: uid('item'), ...data });
        this.toast('새 상품을 상점에 등록했습니다.', 'success');
      }
      this.persist();
      this.render();
    },

    saveRole(id, data) {
      if (id) {
        const role = this.state.roles.find(r => r.id === id);
        if (role) Object.assign(role, data);
        this.toast('역할 정보를 수정했습니다.', 'success');
      } else {
        this.state.roles.push({ id: uid('role'), ...data });
        this.toast('새 역할을 추가했습니다.', 'success');
      }
      this.persist();
      this.render();
    },

    saveCommonTask(id, data) {
      if (id) {
        const t = this.state.commonTasks.find(x => x.id === id);
        if (t) Object.assign(t, data);
      } else {
        this.state.commonTasks.push({ id: uid('ct'), ...data });
      }
      this.persist();
      this.render();
      this.toast('공통 오늘 할 일을 저장했습니다.', 'success');
    },

    autoAssignRoles() {
      if (this.state.roles.length === 0 || this.state.students.length === 0) {
        this.toast('역할과 학생이 먼저 등록되어 있어야 합니다.', 'danger');
        return;
      }
      const pool = [];
      this.state.roles.forEach(r => {
        for (let i = 0; i < (r.capacity || 1); i++) pool.push(r.id);
      });
      // If fewer slots than students, cycle roles
      let k = 0;
      while (pool.length < this.state.students.length) {
        pool.push(this.state.roles[k % this.state.roles.length].id);
        k++;
      }
      // Fisher-Yates shuffle students
      const shuffled = this.state.students.slice();
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      shuffled.forEach((s, idx) => { s.roleId = pool[idx]; });
      this.persist();
      this.render();
      this.toast('1인 1역을 랜덤으로 자동 배정했습니다!', 'success');
    },

    rotateRoles() {
      const sorted = this.state.students.slice().sort((a, b) => a.number - b.number);
      if (sorted.length < 2) return;
      const roleIds = sorted.map(s => s.roleId);
      const rotated = [roleIds[roleIds.length - 1], ...roleIds.slice(0, roleIds.length - 1)];
      sorted.forEach((s, idx) => { s.roleId = rotated[idx]; });
      this.persist();
      this.render();
      this.toast('모든 학생의 역할을 한 칸씩 순환 배정했습니다.', 'success');
    },

    payAllRoles() {
      const assigned = this.state.students.filter(s => s.roleId && this.state.roles.some(r => r.id === s.roleId));
      if (assigned.length === 0) {
        this.toast('배정된 학생이 없습니다.', 'danger');
        return;
      }
      const { currencySymbol, currencyName, grantXpOnReward, xpRatio } = this.state.settings;
      if (!confirm(`역할이 배정된 ${assigned.length}명에게 각 역할 급여(${currencyName})를 일괄 지급할까요?`)) return;

      const nowIso = new Date().toISOString();
      const txIds = [];
      let totalPaid = 0;
      const leveledUp = [];

      assigned.forEach(s => {
        const role = this.state.roles.find(r => r.id === s.roleId);
        if (!role || !role.pay) return;
        const prevLv = getLevelInfo(s.xp).level;
        const xpDelta = grantXpOnReward ? Math.round(role.pay * xpRatio) : 0;
        s.balance += role.pay;
        s.xp += xpDelta;
        if (getLevelInfo(s.xp).level > prevLv) leveledUp.push(s.name);
        totalPaid += role.pay;
        const txId = uid('tx');
        txIds.push(txId);
        this.state.transactions.push({
          id: txId,
          studentId: s.id,
          type: 'payroll',
          amount: role.pay,
          xpDelta,
          reason: `역할 급여 (${role.name})`,
          createdAt: nowIso,
          undone: false
        });
      });

      this.persist();
      this.render();
      if (leveledUp.length > 0) this.launchConfetti();
      this.toast(
        `${txIds.length}명에게 총 ${currencySymbol} ${formatNum(totalPaid)} 급여 지급 완료`,
        'success',
        { label: '되돌리기', onClick: () => this.undoTransactions(txIds) }
      );
    },

    purchaseItem(studentId, itemId) {
      const stu = this.state.students.find(s => s.id === studentId);
      const item = this.state.shopItems.find(i => i.id === itemId);
      if (!stu || !item) return;
      if (item.stock != null && item.stock <= 0) {
        this.toast('품절된 상품입니다.', 'danger');
        return;
      }
      if (stu.balance < item.price) {
        this.toast('잔액이 부족합니다.', 'danger');
        return;
      }
      stu.balance -= item.price;
      if (item.stock != null) item.stock -= 1;

      const nowIso = new Date().toISOString();
      this.state.purchases.push({
        id: uid('pur'),
        studentId: stu.id,
        itemId: item.id,
        itemName: item.name,
        emoji: item.emoji,
        category: item.category,
        price: item.price,
        status: 'owned',
        purchasedAt: nowIso,
        usedAt: null
      });
      this.state.transactions.push({
        id: uid('tx'),
        studentId: stu.id,
        type: 'purchase',
        amount: -item.price,
        xpDelta: 0,
        reason: `상점 구매 (${item.name})`,
        createdAt: nowIso,
        undone: false
      });

      this.persist();
      this.render();
      this.launchConfetti();
      this.toast(`${item.emoji} ${item.name} 구매 완료! 내 쿠폰함에 보관했어요.`, 'gold');
    },

    saveTitle(id, data) {
      if (!Array.isArray(this.state.titles)) this.state.titles = [];
      if (id) {
        const t = this.state.titles.find(x => x.id === id);
        if (t) Object.assign(t, data);
        this.toast('칭호 정보를 수정했습니다.', 'success');
      } else {
        this.state.titles.push({ id: uid('title'), ...data });
        this.toast('새 칭호를 등록했습니다.', 'success');
      }
      this.persist();
      this.render();
    },

    buyTitle(studentId, titleId) {
      const stu = this.state.students.find(s => s.id === studentId);
      const t = (this.state.titles || []).find(x => x.id === titleId);
      if (!stu || !t) return;
      if (!Array.isArray(stu.ownedTitleIds)) stu.ownedTitleIds = [];
      if (stu.ownedTitleIds.includes(t.id)) {
        this.toast('이미 보유 중인 칭호예요.');
        return;
      }
      if (stu.balance < t.price) {
        this.toast('잔액이 부족합니다.', 'danger');
        return;
      }
      stu.balance -= t.price;
      stu.ownedTitleIds.push(t.id);
      stu.equippedTitleId = t.id; // Auto-equip newly bought title
      this.state.transactions.push({
        id: uid('tx'),
        studentId: stu.id,
        type: 'purchase',
        amount: -t.price,
        xpDelta: 0,
        reason: `칭호 구매 (${t.name})`,
        createdAt: new Date().toISOString(),
        undone: false
      });
      this.persist();
      this.render();
      this.launchConfetti();
      this.toast(`${t.emoji} "${t.name}" 칭호를 구매하고 장착했어요!`, 'gold');
    },

    equipTitle(studentId, titleId) {
      const stu = this.state.students.find(s => s.id === studentId);
      if (!stu) return;
      if (stu.equippedTitleId === titleId) {
        stu.equippedTitleId = null;
        this.toast('대표 칭호를 해제했습니다.');
      } else {
        stu.equippedTitleId = titleId;
        const t = (this.state.titles || []).find(x => x.id === titleId);
        this.toast(`${t ? `${t.emoji} "${t.name}"` : '칭호'}를 대표 칭호로 장착했어요!`, 'success');
      }
      this.persist();
      this.render();
    },

    approveTaskRequests(reqIds) {
      if (!Array.isArray(this.state.taskRequests)) this.state.taskRequests = [];
      const nowIso = new Date().toISOString();
      const txIds = [];
      const leveledUp = [];
      let approvedCount = 0;

      reqIds.forEach(id => {
        const req = this.state.taskRequests.find(r => r.id === id);
        if (!req || req.status !== 'pending') return;
        const stu = this.state.students.find(s => s.id === req.studentId);
        req.status = 'approved';
        req.resolvedAt = nowIso;
        approvedCount++;

        if (!this.state.dailyTaskLogs[req.dateKey]) this.state.dailyTaskLogs[req.dateKey] = {};
        if (!this.state.dailyTaskLogs[req.dateKey][req.studentId]) this.state.dailyTaskLogs[req.dateKey][req.studentId] = {};
        this.state.dailyTaskLogs[req.dateKey][req.studentId][req.taskId] = true;

        if (stu) {
          const prevLv = getLevelInfo(stu.xp).level;
          stu.balance += req.reward;
          stu.xp += req.xp;
          if (getLevelInfo(stu.xp).level > prevLv) leveledUp.push(stu.name);
          const txId = uid('tx');
          txIds.push(txId);
          this.state.transactions.push({
            id: txId,
            studentId: stu.id,
            type: 'task',
            amount: req.reward,
            xpDelta: req.xp,
            reason: `오늘 할 일 승인 (${req.title})`,
            taskRequestId: req.id,
            createdAt: nowIso,
            undone: false
          });
        }
      });

      this.persist();
      this.render();
      if (approvedCount > 0) {
        if (leveledUp.length > 0) this.launchConfetti();
        this.toast(
          `${approvedCount}건 승인 완료! 보상을 지급했습니다.${leveledUp.length > 0 ? ` (레벨 업: ${leveledUp.join(', ')})` : ''}`,
          leveledUp.length > 0 ? 'gold' : 'success',
          { label: '되돌리기', onClick: () => this.undoTransactions(txIds) }
        );
      }
    },

    rejectTaskRequest(reqId) {
      const req = (this.state.taskRequests || []).find(r => r.id === reqId);
      if (!req || req.status !== 'pending') return;
      req.status = 'rejected';
      req.resolvedAt = new Date().toISOString();
      this.persist();
      this.render();
      this.toast('요청을 반려했습니다.');
    },

    payInterest(rate, minBalance) {
      const r = Number(rate) || 0;
      if (r <= 0) return;
      const { currencySymbol, currencyName } = this.state.settings;
      const nowIso = new Date().toISOString();
      const txIds = [];
      let total = 0;

      this.state.students.forEach(stu => {
        const bal = Math.max(0, Number(stu.balance) || 0);
        if (bal < minBalance) return;
        const interest = Math.floor(bal * (r / 100));
        if (interest <= 0) return;
        stu.balance += interest;
        total += interest;
        const txId = uid('tx');
        txIds.push(txId);
        this.state.transactions.push({
          id: txId,
          studentId: stu.id,
          type: 'grant',
          amount: interest,
          xpDelta: 0,
          reason: `예금 이자 (${r}%)`,
          createdAt: nowIso,
          undone: false
        });
      });

      if (txIds.length === 0) {
        this.toast('이자 지급 대상이 없습니다.', 'danger');
        return;
      }
      this.state.settings.interestRate = r;
      this.persist();
      this.render();
      this.launchConfetti();
      this.toast(
        `${txIds.length}명에게 예금 이자 총 ${currencySymbol} ${formatNum(total)} ${currencyName} 지급 완료`,
        'gold',
        { label: '되돌리기', onClick: () => this.undoTransactions(txIds) }
      );
    },

    toggleDailyTask(taskId, title, badge, reward, xp) {
      const stu = window.StudentUI.getActiveStudent(this.state);
      if (!stu) return;
      const tKey = todayKey();
      if (!this.state.dailyTaskLogs[tKey]) this.state.dailyTaskLogs[tKey] = {};
      if (!this.state.dailyTaskLogs[tKey][stu.id]) this.state.dailyTaskLogs[tKey][stu.id] = {};
      if (!Array.isArray(this.state.taskRequests)) this.state.taskRequests = [];

      const logs = this.state.dailyTaskLogs[tKey][stu.id];
      const wasDone = Boolean(logs[taskId]);
      const needApproval = this.state.settings.taskApprovalRequired !== false;
      const { currencySymbol, currencyName } = this.state.settings;

      // Check if approval mode is ON and task isn't yet completed
      if (needApproval && !wasDone) {
        const existingIdx = this.state.taskRequests.findIndex(
          r => r.studentId === stu.id && r.taskId === taskId && r.dateKey === tKey && r.status === 'pending'
        );
        if (existingIdx >= 0) {
          this.state.taskRequests.splice(existingIdx, 1);
          this.persist();
          this.render();
          this.toast('승인 요청을 취소했습니다.');
        } else {
          this.state.taskRequests.push({
            id: uid('tr'),
            studentId: stu.id,
            taskId,
            title,
            badge: badge || '오늘 할 일',
            reward,
            xp,
            dateKey: tKey,
            status: 'pending',
            requestedAt: new Date().toISOString(),
            resolvedAt: null
          });
          this.persist();
          this.render();
          this.toast('선생님께 완료 승인을 요청했어요! 승인되면 보상이 들어옵니다.', 'gold');
        }
        return;
      }

      const prevLv = getLevelInfo(stu.xp).level;
      if (!wasDone) {
        logs[taskId] = true;
        stu.balance += reward;
        stu.xp += xp;
        this.state.transactions.push({
          id: uid('tx'),
          studentId: stu.id,
          type: 'task',
          amount: reward,
          xpDelta: xp,
          reason: `오늘 할 일 완료 (${title})`,
          createdAt: new Date().toISOString(),
          undone: false
        });
        const nextLv = getLevelInfo(stu.xp).level;
        this.persist();
        this.render();
        if (nextLv > prevLv) {
          this.launchConfetti();
          this.toast(`축하해요! Lv.${nextLv}로 레벨 업 했어요! 🎉`, 'gold');
        } else {
          this.toast(`미션 완료! +${currencySymbol} ${reward} ${currencyName}, +${xp} XP 획득`, 'success');
        }
      } else {
        // Allow toggling off cleanly if tapped by mistake
        delete logs[taskId];
        stu.balance = Math.max(0, stu.balance - reward);
        stu.xp = Math.max(0, stu.xp - xp);
        this.state.transactions.push({
          id: uid('tx'),
          studentId: stu.id,
          type: 'deduct',
          amount: -reward,
          xpDelta: -xp,
          reason: `오늘 할 일 체크 해제 (${title})`,
          createdAt: new Date().toISOString(),
          undone: false
        });
        this.persist();
        this.render();
        this.toast('완료 체크를 해제했습니다.');
      }
    },

    // ---------- Global Event Delegation ----------
    handleClick(e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      switch (action) {
        case 'switch-mode':
          this.state.ui.mode = btn.dataset.mode;
          this.selectedStudentIds.clear();
          this.pinBuffer = '';
          this.pinError = '';
          this.persist();
          this.render();
          break;
        case 'lock-screen':
          if (this.state.ui.mode === 'teacher') this.unlockedTeacher = false;
          else this.unlockedStudentId = null;
          this.pinBuffer = '';
          this.pinError = '';
          this.toast('화면이 잠겼습니다.');
          this.render();
          break;
        case 'pin-key':
          this.submitPinDigit(btn.dataset.key);
          break;
        case 'set-teacher-report-sub':
          this.teacherReportSub = btn.dataset.sub;
          this.renderMain();
          break;
        case 'export-monthly-report-csv':
          this.exportMonthlyReportCsv();
          break;
        case 'reset-all-student-pins':
          if (confirm('모든 학생의 PIN을 출석번호 4자리(예: 1번 → 0001)로 초기화할까요?')) {
            this.state.students.forEach(s => { s.pin = defaultStudentPin(s.number); });
            this.persist();
            this.toast('모든 학생의 PIN을 출석번호 4자리로 초기화했습니다.', 'success');
          }
          break;
        case 'open-change-my-pin':
          this.openChangeMyPinModal();
          break;
        case 'switch-teacher-tab':
          if (btn.dataset.tab === 'shop-coupons') {
            this.state.ui.teacherTab = 'shop';
            this.teacherShopSub = 'coupons';
          } else {
            this.state.ui.teacherTab = btn.dataset.tab;
          }
          this.persist();
          this.render();
          break;
        case 'switch-student-tab':
          this.state.ui.studentTab = btn.dataset.tab;
          this.persist();
          this.render();
          break;
        case 'preview-as-student':
          this.state.ui.activeStudentId = btn.dataset.id;
          this.unlockedStudentId = btn.dataset.id;
          this.state.ui.mode = 'student';
          this.state.ui.studentTab = 'home';
          this.persist();
          this.render();
          break;
        case 'toggle-select-student': {
          const id = btn.dataset.id;
          if (btn.checked) this.selectedStudentIds.add(id);
          else this.selectedStudentIds.delete(id);
          this.render();
          break;
        }
        case 'toggle-select-all': {
          const checkboxes = document.querySelectorAll('[data-action="toggle-select-student"]');
          if (btn.checked) checkboxes.forEach(cb => this.selectedStudentIds.add(cb.dataset.id));
          else checkboxes.forEach(cb => this.selectedStudentIds.delete(cb.dataset.id));
          this.render();
          break;
        }
        case 'clear-selection':
          this.selectedStudentIds.clear();
          this.render();
          break;
        case 'open-currency-modal':
          window.TeacherUI.openCurrencyModal(this, btn.dataset.mode, btn.dataset.ids);
          break;
        case 'open-excel-import':
          window.TeacherUI.openExcelImportModal(this);
          break;
        case 'open-student-add':
          window.TeacherUI.openStudentModal(this, null);
          break;
        case 'open-student-edit':
          window.TeacherUI.openStudentModal(this, btn.dataset.id);
          break;
        case 'export-students-xlsx':
          this.exportStudentsXlsx();
          break;
        case 'export-transactions-csv':
          this.exportTransactionsCsv();
          break;
        case 'set-teacher-shop-sub':
          this.teacherShopSub = btn.dataset.sub;
          this.renderMain();
          break;
        case 'set-teacher-shop-cat':
          this.teacherShopCat = btn.dataset.cat;
          this.renderMain();
          break;
        case 'set-coupon-filter':
          this.teacherCouponFilter = btn.dataset.filter;
          this.renderMain();
          break;
        case 'open-shop-item-modal':
          window.TeacherUI.openShopItemModal(this, btn.dataset.id || null);
          break;
        case 'delete-shop-item': {
          const item = this.state.shopItems.find(i => i.id === btn.dataset.id);
          if (item && confirm(`"${item.name}" 상품을 삭제할까요?`)) {
            this.state.shopItems = this.state.shopItems.filter(i => i.id !== item.id);
            this.persist();
            this.render();
            this.toast('상품을 삭제했습니다.');
          }
          break;
        }
        case 'mark-coupon-used': {
          const pur = this.state.purchases.find(p => p.id === btn.dataset.id);
          if (pur) {
            pur.status = 'used';
            pur.usedAt = new Date().toISOString();
            this.persist();
            this.render();
            this.toast('쿠폰을 사용 완료 처리했습니다.', 'success');
          }
          break;
        }
        case 'refund-coupon': {
          const pur = this.state.purchases.find(p => p.id === btn.dataset.id);
          if (!pur || !confirm(`"${pur.itemName}" 쿠폰을 환불하고 금액을 돌려줄까요?`)) break;
          pur.status = 'refunded';
          const stu = this.state.students.find(s => s.id === pur.studentId);
          if (stu) stu.balance += pur.price;
          const item = this.state.shopItems.find(i => i.id === pur.itemId);
          if (item && item.stock != null) item.stock += 1;
          this.state.transactions.push({
            id: uid('tx'),
            studentId: pur.studentId,
            type: 'refund',
            amount: pur.price,
            xpDelta: 0,
            reason: `쿠폰 환불 (${pur.itemName})`,
            createdAt: new Date().toISOString(),
            undone: false
          });
          this.persist();
          this.render();
          this.toast('환불 처리되었습니다.', 'success');
          break;
        }
        case 'open-role-modal':
          window.TeacherUI.openRoleModal(this, btn.dataset.id || null);
          break;
        case 'delete-role': {
          const role = this.state.roles.find(r => r.id === btn.dataset.id);
          if (role && confirm(`"${role.name}" 역할을 삭제할까요? 배정된 학생은 미배정 상태가 됩니다.`)) {
            this.state.roles = this.state.roles.filter(r => r.id !== role.id);
            this.state.students.forEach(s => { if (s.roleId === role.id) s.roleId = null; });
            this.persist();
            this.render();
            this.toast('역할을 삭제했습니다.');
          }
          break;
        }
        case 'auto-assign-roles':
          this.autoAssignRoles();
          break;
        case 'rotate-roles':
          this.rotateRoles();
          break;
        case 'pay-all-roles':
          this.payAllRoles();
          break;
        case 'clear-all-roles':
          if (confirm('모든 학생의 역할 배정을 초기화할까요?')) {
            this.state.students.forEach(s => { s.roleId = null; });
            this.persist();
            this.render();
            this.toast('역할 배정을 모두 초기화했습니다.');
          }
          break;
        case 'undo-tx':
          this.undoTransactions([btn.dataset.id]);
          break;
        case 'pick-currency-unit':
          document.getElementById('setting-currency-name').value = btn.dataset.name;
          document.getElementById('setting-currency-symbol').value = btn.dataset.symbol;
          break;
        case 'open-common-task-modal':
          window.TeacherUI.openCommonTaskModal(this, btn.dataset.id || null);
          break;
        case 'delete-common-task':
          this.state.commonTasks = this.state.commonTasks.filter(t => t.id !== btn.dataset.id);
          this.persist();
          this.render();
          this.toast('공통 미션을 삭제했습니다.');
          break;
        case 'export-backup-json': {
          const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
          window.XlsxIO.downloadBlob(blob, `반짝경제교실_백업_${todayKey()}.json`);
          this.toast('백업 파일(.json)을 저장했습니다.', 'success');
          break;
        }
        case 'reset-all-data':
          if (confirm('정말 기본 예시 데이터(학생 25명)로 초기화할까요? 현재 기록이 사라집니다.')) {
            clearState();
            this.state = createDefaultState();
            this.selectedStudentIds.clear();
            this.persist();
            this.render();
            this.toast('기본 예시 데이터로 초기화했습니다.');
          }
          break;
        case 'open-interest-modal':
          window.TeacherUI.openInterestModal(this);
          break;
        case 'open-task-approvals':
          window.TeacherUI.openTaskApprovalsModal(this);
          break;
        case 'approve-task':
          this.approveTaskRequests([btn.dataset.id]);
          if (!document.getElementById('modal-root').hidden) window.TeacherUI.openTaskApprovalsModal(this);
          break;
        case 'reject-task':
          this.rejectTaskRequest(btn.dataset.id);
          if (!document.getElementById('modal-root').hidden) window.TeacherUI.openTaskApprovalsModal(this);
          break;
        case 'approve-all-tasks': {
          const allIds = (this.state.taskRequests || []).filter(r => r.status === 'pending').map(r => r.id);
          this.approveTaskRequests(allIds);
          if (!document.getElementById('modal-root').hidden) this.closeModal();
          break;
        }
        case 'open-title-modal':
          window.TeacherUI.openTitleModal(this, btn.dataset.id || null);
          break;
        case 'delete-title': {
          const t = (this.state.titles || []).find(x => x.id === btn.dataset.id);
          if (t && confirm(`"${t.name}" 칭호를 삭제할까요?`)) {
            this.state.titles = this.state.titles.filter(x => x.id !== t.id);
            this.state.students.forEach(s => {
              s.ownedTitleIds = (s.ownedTitleIds || []).filter(id => id !== t.id);
              if (s.equippedTitleId === t.id) s.equippedTitleId = null;
            });
            this.persist();
            this.render();
            this.toast('칭호를 삭제했습니다.');
          }
          break;
        }
        case 'set-student-shop-sub':
          this.studentShopSub = btn.dataset.sub;
          this.renderMain();
          break;
        case 'buy-title': {
          const stu = window.StudentUI.getActiveStudent(this.state);
          if (stu) this.buyTitle(stu.id, btn.dataset.id);
          break;
        }
        case 'equip-title': {
          const stu = window.StudentUI.getActiveStudent(this.state);
          if (stu) this.equipTitle(stu.id, btn.dataset.id);
          break;
        }
        case 'set-student-shop-cat':
          this.studentShopCat = btn.dataset.cat;
          this.renderMain();
          break;
        case 'open-buy-modal':
          window.StudentUI.openBuyModal(this, btn.dataset.id);
          break;
        case 'request-use-coupon': {
          const pur = this.state.purchases.find(p => p.id === btn.dataset.id);
          if (pur) {
            pur.status = 'pending';
            this.persist();
            this.render();
            this.toast('선생님께 쿠폰 사용을 요청했어요!', 'success');
          }
          break;
        }
        case 'cancel-use-coupon': {
          const pur = this.state.purchases.find(p => p.id === btn.dataset.id);
          if (pur) {
            pur.status = 'owned';
            this.persist();
            this.render();
            this.toast('사용 요청을 취소했어요.');
          }
          break;
        }
        case 'toggle-daily-task':
          this.toggleDailyTask(
            btn.dataset.taskId,
            btn.dataset.title,
            btn.dataset.badge,
            Number(btn.dataset.reward) || 0,
            Number(btn.dataset.xp) || 0
          );
          break;
        case 'close-modal':
          this.closeModal();
          break;
      }
    },

    init() {
      document.addEventListener('click', (e) => this.handleClick(e));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('modal-root').hidden) {
          this.closeModal();
          return;
        }
        // Keyboard support for PIN lock pad
        if (this.isCurrentViewLocked() && document.getElementById('modal-root').hidden) {
          if (/^\d$/.test(e.key)) {
            this.submitPinDigit(e.key);
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            this.submitPinDigit('back');
          }
        }
      });
      this.render();
    }
  };

  window.App = app;
  app.init();
})();
