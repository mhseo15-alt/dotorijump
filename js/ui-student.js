/* =========================================================
   반짝 경제교실 — Student Views & Modals
   1. 홈 (Main: 내 잔액 · 내 레벨 · 오늘 할 일 FIRST!)
   2. 상점 (물건·쿠폰 구매)
   3. 내 쿠폰함 (보유 중 / 사용 요청 / 사용 완료)
   4. 내 통장 (입출금 내역)
   ========================================================= */
(function (global) {
  'use strict';

  const { escapeHtml, formatNum, formatDateTime, avatarColor, getLevelInfo, getTitleStyle, todayKey } = global.ClassData;

  function getTitleBadgeHtml(state, titleId) {
    if (!titleId) return '';
    const t = (state.titles || []).find(x => x.id === titleId);
    if (!t) return '';
    const st = getTitleStyle(t.color);
    return `<span class="title-badge" style="background:${st.bg};color:${st.text};border-color:${st.border}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</span>`;
  }

  function getActiveStudent(state) {
    if (state.students.length === 0) return null;
    return state.students.find(s => s.id === state.ui.activeStudentId) || state.students[0];
  }

  function buildStudentTodayTasks(state, student) {
    const tKey = todayKey();
    const doneMap = (state.dailyTaskLogs[tKey] && state.dailyTaskLogs[tKey][student.id]) || {};
    const pendingReqs = (state.taskRequests || []).filter(r => r.studentId === student.id && r.dateKey === tKey && r.status === 'pending');
    const pendingTaskIds = new Set(pendingReqs.map(r => r.taskId));
    const role = state.roles.find(r => r.id === student.roleId) || null;
    const tasks = [];

    if (role && role.dailyTask) {
      const tid = `role_task_${role.id}`;
      tasks.push({
        id: tid,
        title: role.dailyTask,
        badge: `${role.emoji} 1인 1역 (${role.name})`,
        reward: Math.max(5, Math.round((role.pay || 20) / 2)),
        xp: 20,
        done: Boolean(doneMap[tid]),
        pending: !doneMap[tid] && pendingTaskIds.has(tid),
        isRole: true
      });
    }

    state.commonTasks.forEach(ct => {
      tasks.push({
        id: ct.id,
        title: ct.title,
        badge: '공통 미션',
        reward: ct.reward,
        xp: ct.xp,
        done: Boolean(doneMap[ct.id]),
        pending: !doneMap[ct.id] && pendingTaskIds.has(ct.id),
        isRole: false
      });
    });

    return tasks;
  }

  // ---------- 1. Student Main Home: 잔액 · 레벨 · 오늘 할 일 FIRST! ----------
  function renderHomeTab(app) {
    const state = app.state;
    const student = getActiveStudent(state);
    if (!student) {
      return `
        <div class="card card-pad">
          <div class="empty-state">
            <div class="empty-state-emoji">🏫</div>
            <div class="empty-state-title">아직 등록된 학생이 없어요</div>
            <div class="empty-state-desc">교사 화면에서 학생 명단을 추가해 주세요.</div>
            <button class="btn btn-primary" data-action="switch-mode" data-mode="teacher">교사 화면으로 이동</button>
          </div>
        </div>
      `;
    }

    const { currencyName, currencySymbol } = state.settings;
    const lv = getLevelInfo(student.xp);
    const role = state.roles.find(r => r.id === student.roleId) || null;
    const tasks = buildStudentTodayTasks(state, student);
    const doneCount = tasks.filter(t => t.done).length;
    const tKey = todayKey();

    const myTx = state.transactions
      .filter(tx => tx.studentId === student.id && !tx.undone)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const todayNet = myTx
      .filter(tx => todayKey(new Date(tx.createdAt)) === tKey)
      .reduce((sum, tx) => sum + tx.amount, 0);
    const activeCoupons = state.purchases.filter(p => p.studentId === student.id && (p.status === 'owned' || p.status === 'pending')).length;

    return `
      <!-- Compact Greeting -->
      <div class="student-greeting">
        <div class="student-greeting-left">
          <div class="avatar avatar-lg" style="background:${avatarColor(student.name + student.number)}">${escapeHtml(student.name.slice(0, 1))}</div>
          <div>
            <div class="flex-row" style="gap:8px">
              <h1 class="page-title" style="font-size:21px">${escapeHtml(student.name)} 학생의 경제교실</h1>
              ${getTitleBadgeHtml(state, student.equippedTitleId)}
            </div>
            <div class="text-sm text-muted">
              ${student.number}번 · ${role ? `${escapeHtml(role.emoji)} ${escapeHtml(role.name)}` : '역할 배정 대기 중'}
            </div>
          </div>
        </div>
        <div class="flex-row">
          ${state.settings.pinEnabled ? `<button class="btn" data-action="open-change-my-pin">🔒 내 PIN 변경</button>` : ''}
          <button class="btn btn-soft-gold" data-action="switch-student-tab" data-tab="coupons">🎟️ 내 쿠폰함 (${activeCoupons})</button>
          <button class="btn btn-primary" data-action="switch-student-tab" data-tab="shop">🛍️ 상점 가기</button>
        </div>
      </div>

      <!-- FIRST: 내 잔액 & 내 레벨 -->
      <section class="student-hero-grid" aria-label="내 잔액과 레벨">
        <article class="hero-metric-card hero-balance">
          <div class="hero-kicker">
            <span>💰 내 잔액</span>
            <span class="badge" style="background:rgba(255,255,255,0.75);color:#7a4a00">
              오늘 ${todayNet >= 0 ? '+' : '−'}${formatNum(Math.abs(todayNet))} ${escapeHtml(currencyName)}
            </span>
          </div>
          <div class="hero-big tabular">
            <span>${escapeHtml(currencySymbol)} ${formatNum(student.balance)}</span>
            <span class="hero-big-unit">${escapeHtml(currencyName)}</span>
          </div>
          <div class="hero-foot">
            <span>상점에서 원하는 물건·쿠폰을 살 수 있어요</span>
            <button class="btn btn-sm" style="background:rgba(255,255,255,0.85);border-color:#e6c470;color:#6c4200" data-action="switch-student-tab" data-tab="history">통장 보기</button>
          </div>
        </article>

        <article class="hero-metric-card hero-level">
          <div class="hero-kicker">
            <span>✨ 내 레벨</span>
            <span class="badge" style="background:rgba(255,255,255,0.78);color:#2b44b5">
              총 ${formatNum(lv.totalXp)} XP
            </span>
          </div>
          <div class="hero-big tabular">
            <span>Lv. ${lv.level}</span>
            <span class="hero-big-unit">${lv.percent}%</span>
          </div>
          <div class="xp-track" role="progressbar" aria-valuenow="${lv.percent}" aria-valuemin="0" aria-valuemax="100">
            <div class="xp-fill" style="width:${lv.percent}%"></div>
          </div>
          <div class="hero-foot">
            <span>다음 레벨(Lv.${lv.level + 1})까지 <strong>${formatNum(lv.remainingXp)} XP</strong> 남음</span>
            <span class="tabular">${formatNum(lv.currentXp)} / ${formatNum(lv.nextLevelXp)}</span>
          </div>
        </article>
      </section>

      <!-- FIRST: 오늘 할 일 -->
      <section class="card card-pad tasks-section" aria-label="오늘 할 일">
        <div class="flex-between mb-12">
          <div>
            <h2 class="card-title">✅ 오늘 할 일</h2>
            <div class="card-subtitle">${state.settings.taskApprovalRequired !== false
              ? `체크 후 선생님이 승인하면 ${escapeHtml(currencyName)}과 경험치(XP)가 지급돼요!`
              : `완료하면 체크해서 ${escapeHtml(currencyName)}과 경험치(XP)를 받아요!`}</div>
          </div>
          <span class="badge ${doneCount === tasks.length && tasks.length > 0 ? 'badge-role assigned' : 'badge-level'} tabular">
            ${doneCount} / ${tasks.length} 완료
          </span>
        </div>

        <div class="task-list">
          ${tasks.length === 0 ? `<div class="text-sm text-muted">오늘 배정된 할 일이 없어요.</div>` :
            tasks.map(t => `
              <div class="task-item ${t.done ? 'done' : (t.pending ? 'pending' : '')}">
                <button type="button" class="task-check-btn" data-action="toggle-daily-task"
                  data-task-id="${escapeHtml(t.id)}"
                  data-title="${escapeHtml(t.title)}"
                  data-badge="${escapeHtml(t.badge)}"
                  data-reward="${t.reward}"
                  data-xp="${t.xp}"
                  aria-label="${escapeHtml(t.title)} 완료 체크">
                  ${t.done ? '✓' : (t.pending ? '⋯' : '')}
                </button>
                <div class="task-main">
                  <div class="task-title">${escapeHtml(t.title)}</div>
                  <div class="task-meta">
                    <span class="badge ${t.isRole ? 'badge-role assigned' : 'badge-role'}" style="font-size:11px;padding:1px 7px">${escapeHtml(t.badge)}</span>
                    ${t.done ? '<span>오늘 완료했어요!</span>' : (t.pending ? '<span style="color:var(--gold-strong);font-weight:700">선생님 승인 대기 중 (누르면 취소)</span>' : '<span>누르면 완료 요청됩니다</span>')}
                  </div>
                </div>
                <span class="task-reward tabular">
                  ${t.done ? '수령 완료' : (t.pending ? '승인 대기' : `+${escapeHtml(currencySymbol)} ${t.reward} · +${t.xp} XP`)}
                </span>
              </div>
            `).join('')}
        </div>
      </section>

      <!-- Lower Info Cards: My Role & Recent Bankbook -->
      <section class="student-lower-grid">
        <div class="card card-pad">
          <h2 class="card-title mb-12">나의 1인 1역</h2>
          ${role ? `
            <div class="flex-row" style="gap:14px;align-items:flex-start">
              <div class="role-emoji" style="width:54px;height:54px;font-size:28px">${escapeHtml(role.emoji)}</div>
              <div style="flex:1;min-width:0">
                <div class="fw-800" style="font-size:17px">${escapeHtml(role.name)}</div>
                <p class="text-sm text-muted" style="margin:4px 0 8px">${escapeHtml(role.desc || '')}</p>
                <span class="badge badge-gold tabular">정기 급여: ${escapeHtml(currencySymbol)} ${formatNum(role.pay)} ${escapeHtml(currencyName)}</span>
              </div>
            </div>
          ` : `
            <div class="text-sm text-muted">아직 배정된 역할이 없어요. 선생님이 1인 1역을 배정하면 여기에 표시됩니다.</div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">최근 통장 내역</h2>
            <button class="btn btn-sm btn-ghost" data-action="switch-student-tab" data-tab="history">전체 보기</button>
          </div>
          <div class="tx-list">
            ${myTx.length === 0 ? `<div class="card-pad text-sm text-muted">아직 거래 내역이 없어요.</div>` :
              myTx.slice(0, 4).map(tx => {
                const isPlus = tx.amount >= 0;
                return `
                  <div class="tx-row" style="padding:10px 18px">
                    <div class="tx-left">
                      <div class="tx-dot ${tx.type === 'purchase' ? 'shop' : (isPlus ? 'plus' : 'minus')}" style="width:30px;height:30px;font-size:13px">${isPlus ? '+' : '−'}</div>
                      <div style="min-width:0">
                        <div class="tx-reason" style="font-size:13.5px">${escapeHtml(tx.reason)}</div>
                        <div class="tx-meta">${formatDateTime(tx.createdAt)}</div>
                      </div>
                    </div>
                    <div class="tx-amount tabular ${isPlus ? 'plus' : 'minus'}" style="font-size:14px">${isPlus ? '+' : '−'}${escapeHtml(currencySymbol)} ${formatNum(Math.abs(tx.amount))}</div>
                  </div>
                `;
              }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  // ---------- 2. Student Shop (물건·쿠폰 + 칭호 상점) ----------
  function renderShopTab(app) {
    const state = app.state;
    const student = getActiveStudent(state);
    if (!student) return renderHomeTab(app);
    const { currencyName, currencySymbol } = state.settings;
    const sub = app.studentShopSub || 'items'; // 'items' | 'titles'

    const headerHtml = `
      <div class="page-head">
        <div>
          <h1 class="page-title">${sub === 'titles' ? '칭호 상점' : '학급 상점'}</h1>
          <p class="page-desc">${sub === 'titles' ? '멋진 칭호를 구매해 내 이름 옆 대표 칭호로 달아보세요!' : `모은 ${escapeHtml(currencyName)}으로 물건이나 쿠폰을 구매해 보세요.`}</p>
        </div>
        <div class="badge badge-gold tabular" style="font-size:15px;padding:8px 15px">
          내 잔액: ${escapeHtml(currencySymbol)} ${formatNum(student.balance)} ${escapeHtml(currencyName)}
        </div>
      </div>

      <div class="segmented mb-16" style="max-width:360px">
        <button class="seg-opt ${sub === 'items' ? 'active plus' : ''}" data-action="set-student-shop-sub" data-sub="items">물건 · 쿠폰</button>
        <button class="seg-opt ${sub === 'titles' ? 'active plus' : ''}" data-action="set-student-shop-sub" data-sub="titles">✨ 칭호 상점</button>
      </div>
    `;

    if (sub === 'titles') {
      const ownedSet = new Set(student.ownedTitleIds || []);
      const titles = (state.titles || []).filter(t => t.active || ownedSet.has(t.id));
      return `
        ${headerHtml}
        <div class="shop-grid">
          ${titles.length === 0 ? `<div class="card card-pad" style="grid-column:1/-1"><div class="empty-state"><div class="empty-state-emoji">✨</div><div class="empty-state-title">등록된 칭호가 없어요</div></div></div>` :
            titles.map(t => {
              const st = getTitleStyle(t.color);
              const owned = ownedSet.has(t.id);
              const equipped = student.equippedTitleId === t.id;
              const canAfford = student.balance >= t.price;
              return `
                <article class="title-card ${equipped ? 'equipped' : ''}">
                  <div class="flex-between">
                    <span class="title-preview-pill" style="background:${st.bg};color:${st.text};border-color:${st.border}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</span>
                    ${equipped ? '<span class="badge badge-role assigned">장착 중</span>' : (owned ? '<span class="badge badge-level">보유 중</span>' : '')}
                  </div>
                  <p class="shop-desc">${escapeHtml(t.desc || '')}</p>
                  <div class="shop-footer">
                    <span class="shop-price tabular">${owned ? '구매 완료' : `${escapeHtml(currencySymbol)} ${formatNum(t.price)}`}</span>
                    ${owned
                      ? `<button class="btn btn-sm ${equipped ? '' : 'btn-primary'}" data-action="equip-title" data-id="${escapeHtml(t.id)}">${equipped ? '장착 해제' : '대표 장착'}</button>`
                      : `<button class="btn btn-sm ${canAfford ? 'btn-primary' : ''}" data-action="buy-title" data-id="${escapeHtml(t.id)}" ${!canAfford ? 'disabled' : ''}>${canAfford ? '칭호 구매' : `${t.price - student.balance} 부족`}</button>`}
                  </div>
                </article>
              `;
            }).join('')}
        </div>
      `;
    }

    const cat = app.studentShopCat || '전체';
    const cats = ['전체', '특권', '쿠폰', '간식', '문구'];
    const items = state.shopItems
      .filter(it => it.active)
      .filter(it => cat === '전체' || it.category === cat);

    return `
      ${headerHtml}

      <div class="filter-chips">
        ${cats.map(c => `<button class="chip ${cat === c ? 'active' : ''}" data-action="set-student-shop-cat" data-cat="${c}">${c}</button>`).join('')}
      </div>

      <div class="shop-grid">
        ${items.length === 0 ? `<div class="card card-pad" style="grid-column:1/-1"><div class="empty-state"><div class="empty-state-emoji">🛍️</div><div class="empty-state-title">이 카테고리에 판매 중인 상품이 없어요</div></div></div>` :
          items.map(it => {
            const soldOut = it.stock != null && it.stock <= 0;
            const canAfford = student.balance >= it.price;
            const shortBy = it.price - student.balance;
            return `
              <article class="shop-card ${soldOut ? 'sold-out' : ''}">
                <div class="shop-top">
                  <div class="shop-emoji">${escapeHtml(it.emoji)}</div>
                  <span class="badge ${soldOut ? 'badge-danger' : 'badge-role assigned'}">${soldOut ? '품절' : escapeHtml(it.category)}</span>
                </div>
                <div>
                  <h3 class="shop-name">${escapeHtml(it.name)}</h3>
                  <div class="text-sm text-muted" style="margin-top:2px">${it.stock == null ? '수량 넉넉' : `남은 수량 ${it.stock}개`}</div>
                </div>
                <p class="shop-desc">${escapeHtml(it.desc || '')}</p>
                <div class="shop-footer">
                  <span class="shop-price tabular">${escapeHtml(currencySymbol)} ${formatNum(it.price)}</span>
                  <button class="btn btn-sm ${soldOut ? '' : (canAfford ? 'btn-primary' : '')}"
                    data-action="open-buy-modal"
                    data-id="${escapeHtml(it.id)}"
                    ${soldOut || !canAfford ? 'disabled' : ''}>
                    ${soldOut ? '품절' : (canAfford ? '구매하기' : `${shortBy} 부족`)}
                  </button>
                </div>
              </article>
            `;
          }).join('')}
      </div>
    `;
  }

  // ---------- 3. Student Coupons Wallet ----------
  function renderCouponsTab(app) {
    const state = app.state;
    const student = getActiveStudent(state);
    if (!student) return renderHomeTab(app);
    const { currencySymbol } = state.settings;

    const myCoupons = state.purchases
      .filter(p => p.studentId === student.id)
      .sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));
    const active = myCoupons.filter(p => p.status === 'owned' || p.status === 'pending');
    const past = myCoupons.filter(p => p.status === 'used' || p.status === 'refunded');

    const cardHtml = (p) => `
      <article class="coupon-card ${p.status}">
        <div class="coupon-stub">${escapeHtml(p.emoji)}</div>
        <div class="coupon-body">
          <div class="flex-between">
            <span class="coupon-title">${escapeHtml(p.itemName)}</span>
            ${p.status === 'owned' ? '<span class="badge badge-gold">보유 중</span>' : ''}
            ${p.status === 'pending' ? '<span class="badge badge-level">사용 요청 중</span>' : ''}
            ${p.status === 'used' ? '<span class="badge badge-role">사용 완료</span>' : ''}
            ${p.status === 'refunded' ? '<span class="badge badge-dark">환불됨</span>' : ''}
          </div>
          <div class="coupon-meta tabular">구매일 ${formatDateTime(p.purchasedAt)} · ${escapeHtml(currencySymbol)} ${formatNum(p.price)}</div>
          <div class="mt-8" style="margin-top:auto">
            ${p.status === 'owned' ? `<button class="btn btn-sm btn-primary" data-action="request-use-coupon" data-id="${escapeHtml(p.id)}">선생님께 사용 요청</button>` : ''}
            ${p.status === 'pending' ? `<button class="btn btn-sm" data-action="cancel-use-coupon" data-id="${escapeHtml(p.id)}">요청 취소</button>` : ''}
            ${p.status === 'used' && p.usedAt ? `<span class="text-sm text-muted">사용: ${formatDateTime(p.usedAt)}</span>` : ''}
          </div>
        </div>
      </article>
    `;

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">내 쿠폰함</h1>
          <p class="page-desc">상점에서 구매한 물건 교환권과 쿠폰을 보관합니다.</p>
        </div>
        <button class="btn btn-primary" data-action="switch-student-tab" data-tab="shop">상점에서 더 보기</button>
      </div>

      <h2 class="card-title mb-12">사용 가능한 쿠폰 (${active.length})</h2>
      ${active.length === 0
        ? `<div class="card card-pad mb-16"><div class="empty-state" style="padding:24px"><div class="empty-state-emoji">🎟️</div><div class="empty-state-title">보유 중인 쿠폰이 없어요</div><div class="empty-state-desc">상점에서 필요한 쿠폰을 구매해 보세요!</div></div></div>`
        : `<div class="coupon-grid mb-16">${active.map(cardHtml).join('')}</div>`}

      ${past.length > 0 ? `
        <h2 class="card-title mb-12" style="margin-top:24px">사용 완료 · 환불 내역 (${past.length})</h2>
        <div class="coupon-grid">${past.map(cardHtml).join('')}</div>
      ` : ''}
    `;
  }

  // ---------- 4. Student Bankbook (History) ----------
  function renderHistoryTab(app) {
    const state = app.state;
    const student = getActiveStudent(state);
    if (!student) return renderHomeTab(app);
    const { currencyName, currencySymbol } = state.settings;

    const myTx = state.transactions
      .filter(tx => tx.studentId === student.id && !tx.undone)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalIn = myTx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const totalOut = myTx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">${escapeHtml(student.name)} 학생의 통장</h1>
          <p class="page-desc">받은 ${escapeHtml(currencyName)}과 사용한 내역을 모두 확인할 수 있어요.</p>
        </div>
      </div>

      <div class="stats-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="stat-card">
          <div>
            <div class="stat-label">현재 잔액</div>
            <div class="stat-value tabular" style="color:var(--gold-strong)">${escapeHtml(currencySymbol)} ${formatNum(student.balance)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">기록된 총 수입</div>
            <div class="stat-value tabular" style="color:var(--primary)">+${formatNum(totalIn)}</div>
          </div>
        </div>
        <div class="stat-card">
          <div>
            <div class="stat-label">기록된 총 지출</div>
            <div class="stat-value tabular" style="color:var(--danger)">−${formatNum(totalOut)}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="tx-list">
          ${myTx.length === 0 ? `<div class="empty-state"><div class="empty-state-emoji">📒</div><div class="empty-state-title">아직 통장 기록이 없어요</div></div>` :
            myTx.map(tx => {
              const isPlus = tx.amount >= 0;
              return `
                <div class="tx-row">
                  <div class="tx-left">
                    <div class="tx-dot ${tx.type === 'purchase' ? 'shop' : (isPlus ? 'plus' : 'minus')}">${isPlus ? '+' : '−'}</div>
                    <div>
                      <div class="tx-reason">${escapeHtml(tx.reason)}</div>
                      <div class="tx-meta">${formatDateTime(tx.createdAt)} ${tx.xpDelta > 0 ? `· +${tx.xpDelta} XP` : ''}</div>
                    </div>
                  </div>
                  <div class="tx-amount tabular ${isPlus ? 'plus' : 'minus'}">${isPlus ? '+' : '−'}${escapeHtml(currencySymbol)} ${formatNum(Math.abs(tx.amount))} ${escapeHtml(currencyName)}</div>
                </div>
              `;
            }).join('')}
        </div>
      </div>
    `;
  }

  // ---------- Modal: Confirm Purchase ----------
  function openBuyModal(app, itemId) {
    const state = app.state;
    const student = getActiveStudent(state);
    const item = state.shopItems.find(i => i.id === itemId);
    if (!student || !item) return;
    const { currencyName, currencySymbol } = state.settings;
    const after = student.balance - item.price;

    app.openModal({
      title: '구매 확인',
      body: `
        <div style="text-align:center;padding:8px 0">
          <div style="font-size:52px;margin-bottom:8px">${escapeHtml(item.emoji)}</div>
          <div class="fw-800" style="font-size:20px">${escapeHtml(item.name)}</div>
          <p class="text-sm text-muted" style="margin:6px 0 18px">${escapeHtml(item.desc || '')}</p>
          <div class="card card-pad" style="background:var(--bg);text-align:left">
            <div class="flex-between text-sm mb-12" style="margin-bottom:6px">
              <span class="text-muted">현재 내 잔액</span>
              <strong class="tabular">${escapeHtml(currencySymbol)} ${formatNum(student.balance)} ${escapeHtml(currencyName)}</strong>
            </div>
            <div class="flex-between text-sm mb-12" style="margin-bottom:6px">
              <span class="text-muted">상품 가격</span>
              <strong class="tabular" style="color:var(--danger)">−${escapeHtml(currencySymbol)} ${formatNum(item.price)} ${escapeHtml(currencyName)}</strong>
            </div>
            <div class="divider" style="margin:8px 0"></div>
            <div class="flex-between">
              <span class="fw-700">구매 후 잔액</span>
              <strong class="tabular" style="font-size:17px;color:${after >= 0 ? 'var(--primary)' : 'var(--danger)'}">${escapeHtml(currencySymbol)} ${formatNum(after)} ${escapeHtml(currencyName)}</strong>
            </div>
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn" data-action="close-modal">취소</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-buy" ${after < 0 ? 'disabled' : ''}>구매 확정하기</button>
      `
    });

    const btn = document.getElementById('btn-confirm-buy');
    if (btn) {
      btn.addEventListener('click', () => {
        app.purchaseItem(student.id, item.id);
        app.closeModal();
      });
    }
  }

  // ---------- 5. Student Hall of Fame ----------
  function renderHallOfFameTab(app) {
    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">🏆 명예의 전당</h1>
          <p class="page-desc">우리 반에서 열심히 성장하고 활동한 친구들을 함께 응원해요!</p>
        </div>
      </div>
      ${global.TeacherUI.renderHallOfFame(app.state)}
    `;
  }

  global.StudentUI = {
    getActiveStudent,
    renderHomeTab,
    renderShopTab,
    renderCouponsTab,
    renderHistoryTab,
    renderHallOfFameTab,
    openBuyModal
  };
})(window);
