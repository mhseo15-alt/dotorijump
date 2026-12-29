/* =========================================================
   반짝 경제교실 — Teacher Views & Modals
   1. 학생 · 화폐 (Main: Full list + Currency grant button + Excel import)
   2. 상점 관리 (Items + Coupon fulfillment)
   3. 1인 1역 (Roles + Random/Rotate + Payroll + Assignment table)
   4. 거래 내역 (Full ledger + Filter + Undo)
   5. 설정 (Class/Currency/XP rules + Common tasks + Backup/Reset)
   ========================================================= */
(function (global) {
  'use strict';

  const { escapeHtml, formatNum, formatDateTime, avatarColor, getLevelInfo, getTitleStyle, getMonthKey, defaultStudentPin, SHOP_EMOJIS, ROLE_EMOJIS, TITLE_EMOJIS, TITLE_COLORS, CURRENCY_UNITS, todayKey } = global.ClassData;

  function renderTitleBadge(state, titleId) {
    if (!titleId) return '';
    const t = (state.titles || []).find(x => x.id === titleId);
    if (!t) return '';
    const st = getTitleStyle(t.color);
    return `<span class="title-badge" style="background:${st.bg};color:${st.text};border-color:${st.border}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</span>`;
  }

  const ICONS = {
    coin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a2 2 0 0 1 0 4h-3a2 2 0 0 0 0 4H14"/></svg>',
    users: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    activity: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    ticket: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M13 7v2m0 4v2m0 4v2"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    upload: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    minus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    shuffle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    rotate: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><polyline points="21 3 21 8 16 8"/></svg>'
  };

  function getRoleById(state, id) {
    return state.roles.find(r => r.id === id) || null;
  }

  function getFilteredStudents(state, filters) {
    let list = state.students.slice();
    const q = (filters.search || '').trim().toLowerCase();
    if (q) {
      list = list.filter(s => {
        const role = getRoleById(state, s.roleId);
        return s.name.toLowerCase().includes(q)
          || String(s.number).includes(q)
          || (role && role.name.toLowerCase().includes(q));
      });
    }
    if (filters.roleFilter === 'unassigned') {
      list = list.filter(s => !s.roleId || !getRoleById(state, s.roleId));
    } else if (filters.roleFilter && filters.roleFilter !== 'all') {
      list = list.filter(s => s.roleId === filters.roleFilter);
    }

    switch (filters.sortBy) {
      case 'name': list.sort((a, b) => a.name.localeCompare(b.name, 'ko')); break;
      case 'balance_desc': list.sort((a, b) => b.balance - a.balance || a.number - b.number); break;
      case 'balance_asc': list.sort((a, b) => a.balance - b.balance || a.number - b.number); break;
      case 'level_desc': list.sort((a, b) => b.xp - a.xp || a.number - b.number); break;
      default: list.sort((a, b) => (a.number || 999) - (b.number || 999) || a.name.localeCompare(b.name, 'ko'));
    }
    return list;
  }

  // ---------- 1. Main Teacher Tab: 학생 · 화폐 ----------
  function renderStudentsTab(app) {
    const state = app.state;
    const { currencyName, currencySymbol } = state.settings;
    const filters = app.teacherFilters;
    const filtered = getFilteredStudents(state, filters);
    const selectedSet = app.selectedStudentIds;

    const totalBalance = state.students.reduce((s, x) => s + (Number(x.balance) || 0), 0);
    const tKey = todayKey();
    const todayTxCount = state.transactions.filter(tx => !tx.undone && todayKey(new Date(tx.createdAt)) === tKey).length;
    const pendingCoupons = state.purchases.filter(p => p.status === 'pending').length;
    const pendingTasks = (state.taskRequests || []).filter(r => r.status === 'pending').length;
    const allFilteredSelected = filtered.length > 0 && filtered.every(s => selectedSet.has(s.id));

    const rowsHtml = filtered.length === 0
      ? `<tr><td colspan="7">
          <div class="empty-state">
            <div class="empty-state-emoji">📋</div>
            <div class="empty-state-title">${state.students.length === 0 ? '아직 등록된 학생이 없어요' : '검색 결과가 없어요'}</div>
            <div class="empty-state-desc">${state.students.length === 0 ? '엑셀 파일(.xlsx/.csv)을 첨부하거나 직접 학생을 추가해 보세요.' : '다른 검색어나 필터를 선택해 보세요.'}</div>
            ${state.students.length === 0 ? `<button class="btn btn-primary" data-action="open-excel-import">${ICONS.upload} 엑셀로 학생 추가</button>` : ''}
          </div>
        </td></tr>`
      : filtered.map(s => {
          const lv = getLevelInfo(s.xp);
          const role = getRoleById(state, s.roleId);
          const checked = selectedSet.has(s.id);
          return `
            <tr class="${checked ? 'selected' : ''}">
              <td class="col-check">
                <input type="checkbox" class="checkbox" data-action="toggle-select-student" data-id="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} aria-label="${escapeHtml(s.name)} 선택">
              </td>
              <td class="col-num tabular">${s.number}</td>
              <td>
                <div class="student-cell">
                  <div class="avatar" style="background:${avatarColor(s.name + s.number)}">${escapeHtml(s.name.slice(0, 1))}</div>
                  <div>
                    <div class="flex-row" style="gap:6px">
                      <span class="student-name">${escapeHtml(s.name)}</span>
                      ${renderTitleBadge(state, s.equippedTitleId)}
                    </div>
                    ${s.note ? `<div class="student-note">${escapeHtml(s.note)}</div>` : ''}
                  </div>
                </div>
              </td>
              <td>
                <span class="badge badge-level tabular">Lv.${lv.level}</span>
                <div class="mini-xp" title="${lv.currentXp} / ${lv.nextLevelXp} XP">
                  <div class="mini-xp-fill" style="width:${lv.percent}%"></div>
                </div>
              </td>
              <td>
                ${role
                  ? `<span class="badge badge-role assigned">${escapeHtml(role.emoji)} ${escapeHtml(role.name)}</span>`
                  : `<span class="badge badge-role">미배정</span>`}
              </td>
              <td class="col-right">
                <span class="balance-pill tabular">${escapeHtml(currencySymbol)} ${formatNum(s.balance)} <span class="text-sm text-muted fw-700">${escapeHtml(currencyName)}</span></span>
              </td>
              <td class="col-right">
                <div class="row-actions">
                  <button class="btn btn-sm btn-soft-primary" data-action="open-currency-modal" data-mode="grant" data-ids="${escapeHtml(s.id)}" title="${escapeHtml(s.name)}에게 지급">+ 지급</button>
                  <button class="btn btn-sm btn-soft-danger" data-action="open-currency-modal" data-mode="deduct" data-ids="${escapeHtml(s.id)}" title="${escapeHtml(s.name)}에서 차감">− 차감</button>
                  <button class="btn btn-sm btn-ghost btn-icon" data-action="open-student-edit" data-id="${escapeHtml(s.id)}" title="학생 정보 수정">${ICONS.edit}</button>
                  <button class="btn btn-sm btn-ghost btn-icon" data-action="preview-as-student" data-id="${escapeHtml(s.id)}" title="이 학생 화면으로 보기">👀</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');

    return `
      <!-- Top Primary Action Banner: Currency Grant Button FIRST -->
      <section class="grant-hero">
        <div>
          <h1 class="grant-hero-title">전체 학생 ${formatNum(state.students.length)}명 · 화폐 관리</h1>
          <p class="grant-hero-sub">학생을 체크해 여러 명에게 한 번에 지급·차감하거나, 엑셀 파일로 명단을 바로 추가할 수 있어요.</p>
        </div>
        <div class="grant-hero-actions">
          <button class="btn btn-lg btn-hero-gold" data-action="open-currency-modal" data-mode="grant" data-ids="${selectedSet.size > 0 ? Array.from(selectedSet).join(',') : 'ALL'}">
            ${ICONS.plus} ${selectedSet.size > 0 ? `선택 ${selectedSet.size}명 화폐 지급` : '화폐 지급하기'}
          </button>
          <button class="btn btn-lg btn-hero-outline" data-action="open-currency-modal" data-mode="deduct" data-ids="${selectedSet.size > 0 ? Array.from(selectedSet).join(',') : 'ALL'}">
            ${ICONS.minus} 화폐 차감
          </button>
          <button class="btn btn-lg btn-hero-outline" data-action="open-excel-import">
            ${ICONS.upload} 엑셀로 학생 추가
          </button>
          <button class="btn btn-lg btn-hero-outline" data-action="open-interest-modal">
            🏦 예금 이자
          </button>
        </div>
      </section>

      ${pendingTasks > 0 ? `
        <section class="approval-banner">
          <div class="approval-banner-text">
            <span>🔔</span>
            <span><strong>오늘 할 일 승인 요청 ${pendingTasks}건</strong>이 기다리고 있어요! 확인 후 한 번에 승인할 수 있습니다.</span>
          </div>
          <div class="flex-row">
            <button class="btn btn-sm btn-gold" data-action="open-task-approvals">승인함 열기 (${pendingTasks})</button>
            <button class="btn btn-sm btn-primary" data-action="approve-all-tasks">전체 즉시 승인</button>
          </div>
        </section>
      ` : ''}

      <!-- Compact Summary KPIs -->
      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon teal">${ICONS.users}</div>
          <div>
            <div class="stat-label">전체 학생</div>
            <div class="stat-value tabular">${formatNum(state.students.length)}<span class="stat-unit">명</span></div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon gold">${ICONS.coin}</div>
          <div>
            <div class="stat-label">총 유통 화폐</div>
            <div class="stat-value tabular">${formatNum(totalBalance)}<span class="stat-unit">${escapeHtml(currencyName)}</span></div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon indigo">${ICONS.activity}</div>
          <div>
            <div class="stat-label">오늘 거래 건수</div>
            <div class="stat-value tabular">${formatNum(todayTxCount)}<span class="stat-unit">건</span></div>
          </div>
        </div>
        <div class="stat-card" style="cursor:pointer" data-action="switch-teacher-tab" data-tab="shop-coupons">
          <div class="stat-icon rose">${ICONS.ticket}</div>
          <div>
            <div class="stat-label">사용 요청 쿠폰</div>
            <div class="stat-value tabular">${formatNum(pendingCoupons)}<span class="stat-unit">장</span></div>
          </div>
        </div>
      </section>

      <!-- Full Student List Card -->
      <section class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-box">
              ${ICONS.search}
              <input type="search" class="search-input" placeholder="이름, 번호, 역할 검색..." value="${escapeHtml(filters.search)}" data-filter="search">
            </div>
            <select class="select-input" data-filter="roleFilter" aria-label="역할 필터">
              <option value="all" ${filters.roleFilter === 'all' ? 'selected' : ''}>전체 역할</option>
              <option value="unassigned" ${filters.roleFilter === 'unassigned' ? 'selected' : ''}>미배정</option>
              ${state.roles.map(r => `<option value="${escapeHtml(r.id)}" ${filters.roleFilter === r.id ? 'selected' : ''}>${escapeHtml(r.emoji)} ${escapeHtml(r.name)}</option>`).join('')}
            </select>
            <select class="select-input" data-filter="sortBy" aria-label="정렬">
              <option value="number" ${filters.sortBy === 'number' ? 'selected' : ''}>번호순</option>
              <option value="name" ${filters.sortBy === 'name' ? 'selected' : ''}>이름순</option>
              <option value="balance_desc" ${filters.sortBy === 'balance_desc' ? 'selected' : ''}>화폐 많은 순</option>
              <option value="balance_asc" ${filters.sortBy === 'balance_asc' ? 'selected' : ''}>화폐 적은 순</option>
              <option value="level_desc" ${filters.sortBy === 'level_desc' ? 'selected' : ''}>레벨 높은 순</option>
            </select>
          </div>
          <div class="toolbar-right">
            <button class="btn btn-sm" data-action="open-student-add">${ICONS.plus} 학생 1명 추가</button>
            <button class="btn btn-sm" data-action="export-students-xlsx">${ICONS.download} 엑셀 내보내기</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-check">
                  <input type="checkbox" class="checkbox" data-action="toggle-select-all" ${allFilteredSelected ? 'checked' : ''} aria-label="전체 선택">
                </th>
                <th class="col-num">번호</th>
                <th>학생</th>
                <th>레벨</th>
                <th>1인 1역</th>
                <th class="col-right">보유 화폐</th>
                <th class="col-right">관리</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  // ---------- 2. Shop Management Tab ----------
  function renderShopTab(app) {
    const state = app.state;
    const { currencyName, currencySymbol } = state.settings;
    const sub = app.teacherShopSub || 'items'; // 'items' | 'titles' | 'coupons'
    const pendingCount = state.purchases.filter(p => p.status === 'pending').length;
    const titles = state.titles || [];

    let bodyHtml = '';
    if (sub === 'titles') {
      bodyHtml = `
        <div class="callout info mb-16">
          <span>✨</span>
          <span>칭호는 학생이 화폐로 구매해 <strong>대표 칭호</strong>로 장착할 수 있는 디지털 보상이에요. 실물 간식 부담 없이 동기부여와 화폐 균형을 함께 잡을 수 있습니다.</span>
        </div>
        <div class="shop-grid">
          ${titles.map(t => {
            const st = getTitleStyle(t.color);
            const ownerCount = state.students.filter(s => (s.ownedTitleIds || []).includes(t.id)).length;
            return `
              <article class="title-card ${t.active ? '' : 'inactive'}">
                <div class="flex-between">
                  <span class="title-preview-pill" style="background:${st.bg};color:${st.text};border-color:${st.border}">${escapeHtml(t.emoji)} ${escapeHtml(t.name)}</span>
                  <span class="badge ${t.active ? 'badge-role assigned' : 'badge-danger'}">${t.active ? `보유 ${ownerCount}명` : '비공개'}</span>
                </div>
                <p class="shop-desc">${escapeHtml(t.desc || '설명이 없습니다.')}</p>
                <div class="shop-footer">
                  <span class="shop-price tabular">${escapeHtml(currencySymbol)} ${formatNum(t.price)} ${escapeHtml(currencyName)}</span>
                  <div class="row-actions">
                    <button class="btn btn-sm" data-action="open-title-modal" data-id="${escapeHtml(t.id)}">수정</button>
                    <button class="btn btn-sm btn-ghost btn-icon" data-action="delete-title" data-id="${escapeHtml(t.id)}" title="삭제">${ICONS.trash}</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
          ${titles.length === 0 ? `<div class="card card-pad" style="grid-column:1/-1"><div class="empty-state"><div class="empty-state-emoji">✨</div><div class="empty-state-title">등록된 칭호가 없어요</div></div></div>` : ''}
        </div>
      `;
    } else if (sub === 'items') {
      const catFilter = app.teacherShopCat || '전체';
      const cats = ['전체', '특권', '쿠폰', '간식', '문구'];
      const items = catFilter === '전체'
        ? state.shopItems
        : state.shopItems.filter(it => it.category === catFilter);

      bodyHtml = `
        <div class="filter-chips">
          ${cats.map(c => `<button class="chip ${catFilter === c ? 'active' : ''}" data-action="set-teacher-shop-cat" data-cat="${c}">${c}</button>`).join('')}
        </div>
        <div class="shop-grid">
          ${items.map(it => {
            const stockText = it.stock == null ? '무제한' : `재고 ${it.stock}개`;
            return `
              <article class="shop-card ${it.active ? '' : 'inactive'}">
                <div class="shop-top">
                  <div class="shop-emoji">${escapeHtml(it.emoji)}</div>
                  <div class="flex-row" style="gap:4px">
                    <span class="badge ${it.active ? 'badge-role assigned' : 'badge-danger'}">${it.active ? escapeHtml(it.category) : '판매 중지'}</span>
                  </div>
                </div>
                <div>
                  <h3 class="shop-name">${escapeHtml(it.name)}</h3>
                  <div class="text-sm text-muted mt-8" style="margin-top:3px">${stockText}</div>
                </div>
                <p class="shop-desc">${escapeHtml(it.desc || '설명이 없습니다.')}</p>
                <div class="shop-footer">
                  <span class="shop-price tabular">${escapeHtml(currencySymbol)} ${formatNum(it.price)} ${escapeHtml(currencyName)}</span>
                  <div class="row-actions">
                    <button class="btn btn-sm" data-action="open-shop-item-modal" data-id="${escapeHtml(it.id)}">수정</button>
                    <button class="btn btn-sm btn-ghost btn-icon" data-action="delete-shop-item" data-id="${escapeHtml(it.id)}" title="삭제">${ICONS.trash}</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
          ${items.length === 0 ? `<div class="card card-pad" style="grid-column:1/-1"><div class="empty-state"><div class="empty-state-emoji">🛍️</div><div class="empty-state-title">등록된 상품이 없어요</div></div></div>` : ''}
        </div>
      `;
    } else {
      const stFilter = app.teacherCouponFilter || 'all';
      const sorted = state.purchases.slice().sort((a, b) => {
        const order = { pending: 0, owned: 1, used: 2, refunded: 3 };
        return (order[a.status] ?? 9) - (order[b.status] ?? 9) || new Date(b.purchasedAt) - new Date(a.purchasedAt);
      });
      const list = stFilter === 'all' ? sorted : sorted.filter(p => p.status === stFilter);

      const statusLabel = {
        pending: '<span class="badge badge-danger">사용 요청 중</span>',
        owned: '<span class="badge badge-gold">보유 중</span>',
        used: '<span class="badge badge-role">사용 완료</span>',
        refunded: '<span class="badge badge-dark">환불됨</span>'
      };

      bodyHtml = `
        <div class="filter-chips">
          <button class="chip ${stFilter === 'all' ? 'active' : ''}" data-action="set-coupon-filter" data-filter="all">전체 (${state.purchases.length})</button>
          <button class="chip ${stFilter === 'pending' ? 'active' : ''}" data-action="set-coupon-filter" data-filter="pending">사용 요청 (${pendingCount})</button>
          <button class="chip ${stFilter === 'owned' ? 'active' : ''}" data-action="set-coupon-filter" data-filter="owned">보유 중</button>
          <button class="chip ${stFilter === 'used' ? 'active' : ''}" data-action="set-coupon-filter" data-filter="used">사용 완료</button>
        </div>
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>구매 학생</th>
                  <th>상품 · 쿠폰</th>
                  <th class="col-right">가격</th>
                  <th>구매 일시</th>
                  <th>상태</th>
                  <th class="col-right">처리</th>
                </tr>
              </thead>
              <tbody>
                ${list.length === 0 ? `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-emoji">🎟️</div><div class="empty-state-title">해당하는 구매 내역이 없어요</div></div></td></tr>` :
                  list.map(p => {
                    const stu = state.students.find(s => s.id === p.studentId);
                    return `
                      <tr>
                        <td><strong>${stu ? `${stu.number}번 ${escapeHtml(stu.name)}` : '(삭제된 학생)'}</strong></td>
                        <td>${escapeHtml(p.emoji)} <strong>${escapeHtml(p.itemName)}</strong></td>
                        <td class="col-right tabular fw-700">${escapeHtml(currencySymbol)} ${formatNum(p.price)}</td>
                        <td class="text-sm text-muted tabular">${formatDateTime(p.purchasedAt)}</td>
                        <td>${statusLabel[p.status] || ''}</td>
                        <td class="col-right">
                          <div class="row-actions">
                            ${(p.status === 'pending' || p.status === 'owned')
                              ? `<button class="btn btn-sm btn-primary" data-action="mark-coupon-used" data-id="${escapeHtml(p.id)}">사용 완료</button>
                                 <button class="btn btn-sm btn-soft-danger" data-action="refund-coupon" data-id="${escapeHtml(p.id)}">환불</button>`
                              : `<span class="text-sm text-muted">${p.usedAt ? formatDateTime(p.usedAt) : '처리됨'}</span>`}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">상점 관리</h1>
          <p class="page-desc">물건과 쿠폰을 등록하고 학생이 요청한 쿠폰 사용을 처리합니다.</p>
        </div>
        <div class="head-actions">
          ${sub === 'titles'
            ? `<button class="btn btn-primary" data-action="open-title-modal">${ICONS.plus} 칭호 등록</button>`
            : `<button class="btn btn-primary" data-action="open-shop-item-modal">${ICONS.plus} 상품 · 쿠폰 등록</button>`}
        </div>
      </div>

      <div class="segmented-3 mb-16" style="max-width:480px">
        <button class="seg-opt ${sub === 'items' ? 'active neutral' : ''}" data-action="set-teacher-shop-sub" data-sub="items">물건 · 쿠폰 (${state.shopItems.length})</button>
        <button class="seg-opt ${sub === 'titles' ? 'active neutral' : ''}" data-action="set-teacher-shop-sub" data-sub="titles">칭호 상점 (${titles.length})</button>
        <button class="seg-opt ${sub === 'coupons' ? 'active neutral' : ''}" data-action="set-teacher-shop-sub" data-sub="coupons">쿠폰 확인 ${pendingCount > 0 ? `(${pendingCount})` : ''}</button>
      </div>

      ${bodyHtml}
    `;
  }

  // ---------- 3. Roles (1인 1역) Tab ----------
  function renderRolesTab(app) {
    const state = app.state;
    const { currencyName, currencySymbol } = state.settings;
    const unassignedCount = state.students.filter(s => !s.roleId || !getRoleById(state, s.roleId)).length;

    const rolesCards = state.roles.map(r => {
      const members = state.students.filter(s => s.roleId === r.id).sort((a, b) => a.number - b.number);
      const isFull = members.length >= r.capacity;
      return `
        <article class="role-card">
          <div class="role-card-head">
            <div class="role-emoji">${escapeHtml(r.emoji)}</div>
            <div style="flex:1;min-width:0">
              <div class="fw-800" style="font-size:15.5px">${escapeHtml(r.name)}</div>
              <div class="text-sm text-muted tabular">정원 ${members.length}/${r.capacity}명 · 급여 <strong style="color:var(--gold-strong)">${escapeHtml(currencySymbol)} ${formatNum(r.pay)}</strong></div>
            </div>
            <div class="row-actions">
              <button class="btn btn-sm btn-ghost btn-icon" data-action="open-role-modal" data-id="${escapeHtml(r.id)}" title="역할 수정">${ICONS.edit}</button>
              <button class="btn btn-sm btn-ghost btn-icon" data-action="delete-role" data-id="${escapeHtml(r.id)}" title="역할 삭제">${ICONS.trash}</button>
            </div>
          </div>
          ${r.dailyTask ? `<p class="role-task-preview">오늘 할 일: ${escapeHtml(r.dailyTask)}</p>` : ''}
          <div class="role-members">
            ${members.length === 0
              ? `<span class="text-sm text-muted">배정된 학생 없음</span>`
              : members.map(m => `<span class="role-member-tag">${m.number}번 ${escapeHtml(m.name)}</span>`).join('')}
            ${!isFull ? `<span class="badge badge-gold">자리 ${r.capacity - members.length}</span>` : ''}
          </div>
        </article>
      `;
    }).join('');

    const sortedStudents = state.students.slice().sort((a, b) => a.number - b.number);

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">1인 1역 역할 배정</h1>
          <p class="page-desc">모든 학생에게 역할을 배정하고 급여를 한 번에 지급할 수 있어요. ${unassignedCount > 0 ? `<strong style="color:var(--danger)">(미배정 ${unassignedCount}명)</strong>` : '<strong style="color:var(--primary)">(전원 배정 완료!)</strong>'}</p>
        </div>
        <div class="head-actions">
          <button class="btn btn-gold" data-action="pay-all-roles">${ICONS.coin} 역할 급여 일괄 지급</button>
          <button class="btn" data-action="auto-assign-roles">${ICONS.shuffle} 자동 랜덤 배정</button>
          <button class="btn" data-action="rotate-roles">${ICONS.rotate} 순환 배정</button>
          <button class="btn btn-primary" data-action="open-role-modal">${ICONS.plus} 역할 추가</button>
        </div>
      </div>

      <section class="roles-grid">${rolesCards}</section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">학생별 역할 직접 배정</h2>
            <div class="card-subtitle">드롭다운을 바꾸면 즉시 저장됩니다.</div>
          </div>
          <button class="btn btn-sm btn-soft-danger" data-action="clear-all-roles">배정 전체 초기화</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">번호</th>
                <th>학생</th>
                <th>배정된 역할</th>
                <th class="col-right">급여 (${escapeHtml(currencyName)})</th>
              </tr>
            </thead>
            <tbody>
              ${sortedStudents.map(s => {
                const role = getRoleById(state, s.roleId);
                return `
                  <tr>
                    <td class="col-num tabular">${s.number}</td>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td>
                      <select class="select-input" style="min-width:210px" data-action="assign-student-role" data-student-id="${escapeHtml(s.id)}">
                        <option value="">— 미배정 —</option>
                        ${state.roles.map(r => `<option value="${escapeHtml(r.id)}" ${s.roleId === r.id ? 'selected' : ''}>${escapeHtml(r.emoji)} ${escapeHtml(r.name)} (${currencySymbol}${r.pay})</option>`).join('')}
                      </select>
                    </td>
                    <td class="col-right tabular fw-700">${role ? `${escapeHtml(currencySymbol)} ${formatNum(role.pay)}` : '-'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // ---------- 4. Transaction History Tab ----------
  function renderHistoryTab(app) {
    const state = app.state;
    const { currencySymbol, currencyName } = state.settings;
    const hf = app.historyFilters;

    let list = state.transactions.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (hf.type && hf.type !== 'all') list = list.filter(tx => tx.type === hf.type);
    if (hf.studentId && hf.studentId !== 'all') list = list.filter(tx => tx.studentId === hf.studentId);
    if (hf.query && hf.query.trim()) {
      const q = hf.query.trim().toLowerCase();
      list = list.filter(tx => {
        const stu = state.students.find(s => s.id === tx.studentId);
        return (tx.reason || '').toLowerCase().includes(q) || (stu && stu.name.toLowerCase().includes(q));
      });
    }

    const typeBadge = (tx) => {
      if (tx.undone) return '<span class="badge badge-role">취소됨</span>';
      if (tx.type === 'grant' || tx.type === 'task' || tx.type === 'payroll') return '<span class="badge badge-role assigned">지급</span>';
      if (tx.type === 'deduct') return '<span class="badge badge-danger">차감</span>';
      if (tx.type === 'purchase') return '<span class="badge badge-gold">상점 구매</span>';
      if (tx.type === 'refund') return '<span class="badge badge-dark">환불</span>';
      return '';
    };

    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">거래 내역</h1>
          <p class="page-desc">전체 화폐 지급·차감·구매 내역을 확인하고 잘못 입력한 내역은 취소할 수 있어요.</p>
        </div>
        <div class="head-actions">
          <button class="btn" data-action="export-transactions-csv">${ICONS.download} 내역 CSV 저장</button>
        </div>
      </div>

      <div class="card">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-box">
              ${ICONS.search}
              <input type="search" class="search-input" placeholder="이름 또는 사유 검색..." value="${escapeHtml(hf.query || '')}" data-history-filter="query">
            </div>
            <select class="select-input" data-history-filter="type">
              <option value="all" ${hf.type === 'all' ? 'selected' : ''}>전체 유형</option>
              <option value="grant" ${hf.type === 'grant' ? 'selected' : ''}>화폐 지급</option>
              <option value="deduct" ${hf.type === 'deduct' ? 'selected' : ''}>화폐 차감</option>
              <option value="payroll" ${hf.type === 'payroll' ? 'selected' : ''}>역할 급여</option>
              <option value="task" ${hf.type === 'task' ? 'selected' : ''}>오늘 할 일 보상</option>
              <option value="purchase" ${hf.type === 'purchase' ? 'selected' : ''}>상점 구매</option>
              <option value="refund" ${hf.type === 'refund' ? 'selected' : ''}>환불</option>
            </select>
            <select class="select-input" data-history-filter="studentId">
              <option value="all" ${hf.studentId === 'all' ? 'selected' : ''}>전체 학생</option>
              ${state.students.slice().sort((a, b) => a.number - b.number).map(s =>
                `<option value="${escapeHtml(s.id)}" ${hf.studentId === s.id ? 'selected' : ''}>${s.number}번 ${escapeHtml(s.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="text-sm text-muted">총 ${formatNum(list.length)}건</div>
        </div>
        <div class="tx-list">
          ${list.length === 0 ? `<div class="empty-state"><div class="empty-state-emoji">📒</div><div class="empty-state-title">거래 내역이 없어요</div></div>` :
            list.slice(0, 150).map(tx => {
              const stu = state.students.find(s => s.id === tx.studentId);
              const isPlus = tx.amount >= 0;
              return `
                <div class="tx-row" style="${tx.undone ? 'opacity:0.55' : ''}">
                  <div class="tx-left">
                    <div class="tx-dot ${tx.type === 'purchase' ? 'shop' : (isPlus ? 'plus' : 'minus')}">${isPlus ? '+' : '−'}</div>
                    <div style="min-width:0">
                      <div class="tx-reason" style="${tx.undone ? 'text-decoration:line-through' : ''}">${escapeHtml(tx.reason)}</div>
                      <div class="tx-meta">
                        ${stu ? `${stu.number}번 ${escapeHtml(stu.name)}` : '알 수 없는 학생'} · ${formatDateTime(tx.createdAt)} · ${typeBadge(tx)}
                        ${tx.xpDelta > 0 && !tx.undone ? ` · <span style="color:var(--indigo-strong);font-weight:700">+${tx.xpDelta} XP</span>` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="flex-row">
                    <div class="tx-amount tabular ${isPlus ? 'plus' : 'minus'}">${isPlus ? '+' : '−'}${escapeHtml(currencySymbol)} ${formatNum(Math.abs(tx.amount))} <span class="text-sm text-muted">${escapeHtml(currencyName)}</span></div>
                    ${!tx.undone && tx.type !== 'purchase' && tx.type !== 'refund'
                      ? `<button class="btn btn-sm btn-ghost" data-action="undo-tx" data-id="${escapeHtml(tx.id)}">취소</button>`
                      : ''}
                  </div>
                </div>
              `;
            }).join('')}
        </div>
      </div>
    `;
  }

  // ---------- 5. Settings Tab ----------
  function renderSettingsTab(app) {
    const s = app.state.settings;
    const tasks = app.state.commonTasks;
    return `
      <div class="page-head">
        <div>
          <h1 class="page-title">학급 설정</h1>
          <p class="page-desc">학급 이름, 화폐 단위, 공통 오늘 할 일, 데이터 백업을 관리합니다.</p>
        </div>
      </div>

      <div class="settings-grid">
        <section class="card card-pad">
          <h2 class="card-title mb-12">기본 정보 및 화폐 단위</h2>
          <form id="settings-form" class="form-grid">
            <label class="field">
              <span class="field-label">학급 이름</span>
              <input class="input" name="className" value="${escapeHtml(s.className)}" required>
            </label>
            <div class="field">
              <span class="field-label">화폐 단위 빠른 선택</span>
              <div class="preset-chips">
                ${CURRENCY_UNITS.map(u => `<button type="button" class="preset-btn" data-action="pick-currency-unit" data-name="${u.name}" data-symbol="${u.symbol}">${u.symbol} ${u.name}</button>`).join('')}
              </div>
            </div>
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">화폐 이름</span>
                <input class="input" name="currencyName" id="setting-currency-name" value="${escapeHtml(s.currencyName)}" required>
              </label>
              <label class="field">
                <span class="field-label">기호</span>
                <input class="input" name="currencySymbol" id="setting-currency-symbol" value="${escapeHtml(s.currencySymbol)}" maxlength="3" required>
              </label>
            </div>
            <label class="flex-row" style="cursor:pointer">
              <input type="checkbox" class="checkbox" name="grantXpOnReward" ${s.grantXpOnReward ? 'checked' : ''}>
              <span class="fw-700 text-sm">화폐 지급 시 경험치(XP)도 함께 적립</span>
            </label>
            <label class="field">
              <span class="field-label">화폐 1당 적립 XP 배수</span>
              <input type="number" step="0.5" min="0" max="10" class="input" name="xpRatio" value="${s.xpRatio}">
            </label>
            <div class="divider" style="margin:4px 0"></div>
            <label class="flex-row" style="cursor:pointer">
              <input type="checkbox" class="checkbox" name="taskApprovalRequired" ${s.taskApprovalRequired !== false ? 'checked' : ''}>
              <span class="fw-700 text-sm">오늘 할 일 완료 시 교사 승인 후 보상 지급</span>
            </label>
            <span class="field-hint" style="margin-top:-8px">끄면 학생이 체크하는 즉시 화폐와 경험치가 지급됩니다.</span>
            <label class="field">
              <span class="field-label">기본 예금 이자율 (%)</span>
              <input type="number" step="0.5" min="0" max="50" class="input tabular" name="interestRate" value="${s.interestRate != null ? s.interestRate : 5}">
            </label>
            <div class="divider" style="margin:4px 0"></div>
            <label class="flex-row" style="cursor:pointer">
              <input type="checkbox" class="checkbox" name="showBalanceRanking" ${s.showBalanceRanking !== false ? 'checked' : ''}>
              <span class="fw-700 text-sm">명예의 전당에 "저축왕(잔액)" 순위 공개</span>
            </label>
            <span class="field-hint" style="margin-top:-8px">끄면 성장왕·성실왕만 표시해 화폐 액수 경쟁 부담을 줄일 수 있어요.</span>
            <div>
              <button type="submit" class="btn btn-primary">설정 저장</button>
            </div>
          </form>
        </section>

        <section class="card card-pad">
          <h2 class="card-title mb-12">간단 PIN 로그인 (보안)</h2>
          <p class="text-sm text-muted mb-12">교사 화면과 학생별 화면에 4자리 PIN 잠금을 걸어 다른 학생이 임의로 조작하는 것을 막습니다.</p>
          <form id="pin-settings-form" class="form-grid">
            <label class="flex-row" style="cursor:pointer">
              <input type="checkbox" class="checkbox" name="pinEnabled" ${s.pinEnabled ? 'checked' : ''}>
              <span class="fw-700 text-sm">PIN 잠금 사용하기 (${s.pinEnabled ? '켜짐' : '꺼짐'})</span>
            </label>
            <label class="field">
              <span class="field-label">교사 PIN (숫자 4자리)</span>
              <input type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" class="input tabular fw-800" name="teacherPin" value="${escapeHtml(s.teacherPin || '0000')}" placeholder="0000" required>
              <span class="field-hint">학생 기본 PIN은 출석번호 4자리입니다. (예: 1번 → 0001, 12번 → 0012)</span>
            </label>
            <div class="flex-row">
              <button type="submit" class="btn btn-dark">PIN 설정 저장</button>
              <button type="button" class="btn btn-sm" data-action="reset-all-student-pins">학생 PIN 번호로 초기화</button>
            </div>
          </form>
        </section>

        <section class="card card-pad">
          <div class="flex-between mb-12">
            <h2 class="card-title">공통 오늘 할 일 (학생 메인)</h2>
            <button class="btn btn-sm btn-primary" data-action="open-common-task-modal">${ICONS.plus} 미션 추가</button>
          </div>
          <p class="text-sm text-muted mb-12">학생 메인 화면에 1인 1역 미션과 함께 표시되는 공통 미션이에요.</p>
          <div class="task-list">
            ${tasks.length === 0 ? `<div class="text-sm text-muted">등록된 공통 미션이 없습니다.</div>` :
              tasks.map(t => `
                <div class="task-item" style="padding:11px 13px">
                  <div class="task-main">
                    <div class="task-title" style="font-size:13.5px">${escapeHtml(t.title)}</div>
                    <div class="task-meta">보상 ${escapeHtml(s.currencySymbol)} ${t.reward} ${escapeHtml(s.currencyName)} · +${t.xp} XP</div>
                  </div>
                  <div class="row-actions">
                    <button class="btn btn-sm btn-ghost btn-icon" data-action="open-common-task-modal" data-id="${escapeHtml(t.id)}">${ICONS.edit}</button>
                    <button class="btn btn-sm btn-ghost btn-icon" data-action="delete-common-task" data-id="${escapeHtml(t.id)}">${ICONS.trash}</button>
                  </div>
                </div>
              `).join('')}
          </div>
        </section>

        <section class="card card-pad">
          <h2 class="card-title mb-12">데이터 백업 · 복원</h2>
          <p class="text-sm text-muted mb-12">현재 모든 데이터는 이 기기 브라우저에 자동 저장됩니다. 다른 컴퓨터로 옮길 때 JSON 파일로 백업하세요.</p>
          <div class="flex-row">
            <button class="btn" data-action="export-backup-json">${ICONS.download} 백업 파일(.json) 저장</button>
            <label class="btn" style="cursor:pointer">
              ${ICONS.upload} 백업 불러오기
              <input type="file" accept=".json" hidden data-action="import-backup-json">
            </label>
          </div>
          <div class="divider"></div>
          <div class="callout warn mb-12">
            <span>⚠️</span>
            <span>초기화하면 수정한 명단, 거래 내역, 상점 내역이 모두 기본 예시(학생 25명)로 되돌아갑니다.</span>
          </div>
          <button class="btn btn-soft-danger" data-action="reset-all-data">기본 예시 데이터로 초기화</button>
        </section>
      </div>
    `;
  }

  // ---------- Floating Bulk Bar ----------
  function renderBulkBar(app) {
    const count = app.selectedStudentIds.size;
    if (app.state.ui.mode !== 'teacher' || app.state.ui.teacherTab !== 'students' || count === 0) {
      return null;
    }
    const ids = Array.from(app.selectedStudentIds).join(',');
    return `
      <span class="bulk-count">${count}명 선택됨</span>
      <button class="btn btn-sm btn-hero-gold" data-action="open-currency-modal" data-mode="grant" data-ids="${escapeHtml(ids)}">+ 일괄 지급</button>
      <button class="btn btn-sm btn-danger" data-action="open-currency-modal" data-mode="deduct" data-ids="${escapeHtml(ids)}">− 일괄 차감</button>
      <button class="btn btn-sm btn-hero-outline" data-action="clear-selection">선택 해제</button>
    `;
  }

  // ---------- Modal: Currency Grant / Deduct ----------
  function openCurrencyModal(app, mode, targetIds) {
    const state = app.state;
    const { currencyName, currencySymbol, grantPresets, deductPresets, grantXpOnReward, xpRatio } = state.settings;

    let selectedIds = targetIds === 'ALL'
      ? state.students.map(s => s.id)
      : (Array.isArray(targetIds) ? targetIds : String(targetIds || '').split(',').filter(Boolean));
    if (selectedIds.length === 0) selectedIds = state.students.map(s => s.id);

    const targets = state.students.filter(s => selectedIds.includes(s.id));
    if (targets.length === 0) {
      app.toast('먼저 학생을 1명 이상 등록해 주세요.', 'danger');
      return;
    }

    let currentMode = mode === 'deduct' ? 'deduct' : 'grant';

    function render() {
      const presets = currentMode === 'grant' ? grantPresets : deductPresets;
      const summaryName = targets.length === 1
        ? `${targets[0].number}번 ${escapeHtml(targets[0].name)} (현재 ${currencySymbol} ${formatNum(targets[0].balance)})`
        : targets.length === state.students.length
          ? `전체 학생 ${targets.length}명`
          : `선택한 학생 ${targets.length}명`;

      app.openModal({
        title: currentMode === 'grant' ? '학급 화폐 지급' : '학급 화폐 차감',
        body: `
          <form id="currency-form" class="form-grid">
            <div class="segmented">
              <button type="button" class="seg-opt ${currentMode === 'grant' ? 'active plus' : ''}" data-cmode="grant">+ 지급</button>
              <button type="button" class="seg-opt ${currentMode === 'deduct' ? 'active minus' : ''}" data-cmode="deduct">− 차감</button>
            </div>
            <div class="callout ${currentMode === 'grant' ? 'success' : 'danger'}">
              <span>${currentMode === 'grant' ? '🪙' : '📉'}</span>
              <span><strong>대상:</strong> ${summaryName}</span>
            </div>
            <div class="field">
              <span class="field-label">자주 쓰는 사유 빠른 선택</span>
              <div class="preset-chips">
                ${presets.map(p => `<button type="button" class="preset-btn ${currentMode === 'deduct' ? 'minus' : ''}" data-preset-label="${escapeHtml(p.label)}" data-preset-amount="${p.amount}">${escapeHtml(p.label)} (${currentMode === 'grant' ? '+' : '−'}${p.amount})</button>`).join('')}
              </div>
            </div>
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">금액 (${escapeHtml(currencyName)})</span>
                <input type="number" class="input tabular fw-800" name="amount" id="currency-amount" min="1" step="1" placeholder="예: 20" required autofocus>
              </label>
              <label class="field">
                <span class="field-label">사유</span>
                <input type="text" class="input" name="reason" id="currency-reason" placeholder="${currentMode === 'grant' ? '예: 발표 열심히 함' : '예: 준비물 미지참'}" required>
              </label>
            </div>
            ${currentMode === 'grant' && grantXpOnReward ? `
              <label class="flex-row" style="cursor:pointer">
                <input type="checkbox" class="checkbox" name="includeXp" checked>
                <span class="text-sm fw-700">경험치(XP) 함께 지급 (금액 × ${xpRatio})</span>
              </label>
            ` : ''}
          </form>
        `,
        footer: `
          <button type="button" class="btn" data-action="close-modal">취소</button>
          <button type="submit" form="currency-form" class="btn ${currentMode === 'grant' ? 'btn-primary' : 'btn-danger'}">
            ${targets.length}명에게 ${currentMode === 'grant' ? '지급하기' : '차감하기'}
          </button>
        `
      });

      const modal = document.getElementById('modal-root');
      modal.querySelectorAll('[data-cmode]').forEach(btn => {
        btn.addEventListener('click', () => {
          currentMode = btn.dataset.cmode;
          render();
        });
      });
      modal.querySelectorAll('[data-preset-amount]').forEach(btn => {
        btn.addEventListener('click', () => {
          modal.querySelector('#currency-amount').value = btn.dataset.presetAmount;
          modal.querySelector('#currency-reason').value = btn.dataset.presetLabel;
        });
      });
      modal.querySelector('#currency-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const amount = Math.floor(Number(fd.get('amount')));
        const reason = String(fd.get('reason') || '').trim();
        const includeXp = fd.get('includeXp') === 'on';
        if (!Number.isFinite(amount) || amount <= 0) {
          app.toast('1 이상의 올바른 금액을 입력해 주세요.', 'danger');
          return;
        }
        if (!reason) {
          app.toast('사유를 입력해 주세요.', 'danger');
          return;
        }
        app.applyCurrencyChange({
          studentIds: targets.map(t => t.id),
          delta: currentMode === 'grant' ? amount : -amount,
          reason,
          type: currentMode,
          includeXp: currentMode === 'grant' && grantXpOnReward && includeXp
        });
        app.closeModal();
      });
    }

    render();
  }

  // ---------- Modal: Excel / CSV Import (Full Featured) ----------
  function detectColumnIndex(headers, keywords) {
    const lower = headers.map(h => String(h || '').toLowerCase().replace(/\s+/g, ''));
    for (const kw of keywords) {
      const idx = lower.findIndex(h => h.includes(kw));
      if (idx >= 0) return idx;
    }
    return -1;
  }

  function openExcelImportModal(app) {
    let tab = 'file'; // 'file' | 'paste'
    let parsedRows = [];
    let fileName = '';
    let hasHeader = true;
    let importMode = 'merge'; // 'merge' | 'replace'
    let colMap = { number: -1, name: 0, balance: -1, level: -1, role: -1, note: -1 };
    let errorMsg = '';

    function applyAutoMapping() {
      if (parsedRows.length === 0) return;
      const first = parsedRows[0];
      const joined = first.join(' ').toLowerCase();
      hasHeader = /이름|성명|학생|번호|출석|화폐|잔액|레벨|역할|name|no|balance|role/.test(joined);
      if (hasHeader) {
        colMap.number = detectColumnIndex(first, ['번호', '출석', '학번', 'no', 'num']);
        colMap.name = detectColumnIndex(first, ['이름', '성명', '학생명', '학생', 'name']);
        colMap.balance = detectColumnIndex(first, ['화폐', '잔액', '금액', '별', '콩', '달란트', '코인', 'balance', 'money', 'coin']);
        colMap.level = detectColumnIndex(first, ['레벨', 'lv', 'level']);
        colMap.role = detectColumnIndex(first, ['역할', '직업', '1인1역', 'role', 'job']);
        colMap.note = detectColumnIndex(first, ['비고', '메모', 'note', 'memo']);
      } else {
        // Guess: if col 0 looks numeric and col 1 is text => [number, name, ...]
        if (first.length >= 2 && /^\d+$/.test(first[0].trim()) && !/^\d+$/.test(first[1].trim())) {
          colMap = { number: 0, name: 1, balance: first.length >= 3 ? 2 : -1, level: -1, role: -1, note: -1 };
        } else {
          colMap = { number: -1, name: 0, balance: -1, level: -1, role: -1, note: -1 };
        }
      }
      if (colMap.name < 0) colMap.name = first.length >= 2 ? 1 : 0;
    }

    function buildPreviewData() {
      const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows;
      const result = [];
      for (let i = 0; i < dataRows.length; i++) {
        const r = dataRows[i];
        const rawName = colMap.name >= 0 ? String(r[colMap.name] || '').trim() : '';
        if (!rawName) continue;
        const numRaw = colMap.number >= 0 ? parseInt(String(r[colMap.number] || '').replace(/[^\d]/g, ''), 10) : NaN;
        const balRaw = colMap.balance >= 0 ? parseInt(String(r[colMap.balance] || '').replace(/[^\d-]/g, ''), 10) : NaN;
        const lvRaw = colMap.level >= 0 ? parseInt(String(r[colMap.level] || '').replace(/[^\d]/g, ''), 10) : NaN;
        const roleRaw = colMap.role >= 0 ? String(r[colMap.role] || '').trim() : '';
        const noteRaw = colMap.note >= 0 ? String(r[colMap.note] || '').trim() : '';

        result.push({
          number: Number.isFinite(numRaw) && numRaw > 0 ? numRaw : null,
          name: rawName,
          balance: Number.isFinite(balRaw) ? Math.max(0, balRaw) : 0,
          level: Number.isFinite(lvRaw) && lvRaw >= 1 ? Math.min(99, lvRaw) : 1,
          roleName: roleRaw,
          note: noteRaw
        });
      }
      return result;
    }

    function colLabelLetter(idx) {
      let n = idx + 1;
      let s = '';
      while (n > 0) {
        const rem = (n - 1) % 26;
        s = String.fromCharCode(65 + rem) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    }

    function colOptions(selectedIdx, allowNone = true) {
      const cols = parsedRows[0] ? parsedRows[0].length : 0;
      let html = allowNone ? `<option value="-1" ${selectedIdx === -1 ? 'selected' : ''}>사용 안 함</option>` : '';
      for (let c = 0; c < cols; c++) {
        const letter = colLabelLetter(c);
        const label = hasHeader && parsedRows[0][c]
          ? `${letter}열: ${escapeHtml(parsedRows[0][c])}`
          : `${letter}열 (예: ${escapeHtml(parsedRows[0][c] || '')})`;
        html += `<option value="${c}" ${selectedIdx === c ? 'selected' : ''}>${label}</option>`;
      }
      return html;
    }

    function render() {
      const preview = buildPreviewData();
      const { currencyName } = app.state.settings;

      app.openModal({
        title: '엑셀 파일로 학생 추가',
        wide: true,
        body: `
          <div class="form-grid">
            <div class="flex-between">
              <div class="segmented" style="max-width:300px;flex:1">
                <button type="button" class="seg-opt ${tab === 'file' ? 'active neutral' : ''}" data-itab="file">엑셀 · CSV 첨부</button>
                <button type="button" class="seg-opt ${tab === 'paste' ? 'active neutral' : ''}" data-itab="paste">엑셀 붙여넣기</button>
              </div>
              <div class="flex-row">
                <button type="button" class="btn btn-sm" data-itemplate="xlsx">${ICONS.download} 예시 양식(.xlsx)</button>
                <button type="button" class="btn btn-sm" data-itemplate="csv">${ICONS.download} 양식(.csv)</button>
              </div>
            </div>

            ${tab === 'file' ? `
              <div class="dropzone" id="excel-dropzone">
                <input type="file" id="excel-file-input" accept=".xlsx,.xlsm,.csv,.tsv,.txt,.xls" hidden>
                <div class="dropzone-icon">${ICONS.upload}</div>
                <div class="dropzone-title">${fileName ? `선택된 파일: ${escapeHtml(fileName)}` : '여기를 클릭하거나 엑셀 파일을 끌어다 놓으세요'}</div>
                <div class="dropzone-sub">지원 형식: .xlsx, .csv, .tsv (인터넷 연결 없이 바로 처리됩니다)</div>
              </div>
            ` : `
              <div class="field">
                <span class="field-label">엑셀에서 번호·이름 열을 복사(Ctrl+C)해서 아래에 붙여넣으세요</span>
                <textarea class="textarea" id="paste-input" placeholder="예:&#10;번호&#9;이름&#9;초기화폐&#10;1&#9;김민준&#9;100&#10;2&#9;이서연&#9;100" style="min-height:110px"></textarea>
                <div><button type="button" class="btn btn-sm btn-soft-primary" id="btn-parse-paste">내용 불러오기</button></div>
              </div>
            `}

            ${errorMsg ? `<div class="callout danger"><span>⚠️</span><span>${escapeHtml(errorMsg)}</span></div>` : ''}

            ${parsedRows.length > 0 ? `
              <div class="divider" style="margin:4px 0"></div>
              <div class="flex-between">
                <span class="fw-800">열 연결 설정</span>
                <label class="flex-row text-sm" style="cursor:pointer">
                  <input type="checkbox" class="checkbox" id="chk-has-header" ${hasHeader ? 'checked' : ''}>
                  <span>첫 줄은 제목 행입니다</span>
                </label>
              </div>
              <div class="form-row-2" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr))">
                <label class="field"><span class="field-label">이름 (필수)</span><select id="map-name">${colOptions(colMap.name, false)}</select></label>
                <label class="field"><span class="field-label">번호</span><select id="map-number">${colOptions(colMap.number)}</select></label>
                <label class="field"><span class="field-label">초기 ${escapeHtml(currencyName)}</span><select id="map-balance">${colOptions(colMap.balance)}</select></label>
                <label class="field"><span class="field-label">레벨</span><select id="map-level">${colOptions(colMap.level)}</select></label>
                <label class="field"><span class="field-label">역할명</span><select id="map-role">${colOptions(colMap.role)}</select></label>
                <label class="field"><span class="field-label">비고</span><select id="map-note">${colOptions(colMap.note)}</select></label>
              </div>

              <div class="field">
                <span class="field-label">추가 방식</span>
                <div class="segmented">
                  <button type="button" class="seg-opt ${importMode === 'merge' ? 'active neutral' : ''}" data-imode="merge">기존 명단에 추가</button>
                  <button type="button" class="seg-opt ${importMode === 'replace' ? 'active neutral' : ''}" data-imode="replace">기존 명단 전체 교체</button>
                </div>
                <span class="field-hint">${importMode === 'merge' ? '같은 이름의 학생이 이미 있으면 건너뛰고 새 학생만 추가합니다.' : '현재 등록된 학생을 지우고 엑셀 명단으로 새로 구성합니다. (예시 데이터 교체 시 추천)'}</span>
              </div>

              <div>
                <div class="fw-800 text-sm mb-12" style="margin-bottom:6px">미리보기 (${preview.length}명 인식됨)</div>
                <div class="preview-table-wrap">
                  <table class="preview-table">
                    <thead><tr><th>번호</th><th>이름</th><th>초기 ${escapeHtml(currencyName)}</th><th>레벨</th><th>역할</th><th>비고</th></tr></thead>
                    <tbody>
                      ${preview.slice(0, 50).map((p, i) => `
                        <tr>
                          <td class="tabular">${p.number || (importMode === 'replace' ? i + 1 : '자동')}</td>
                          <td><strong>${escapeHtml(p.name)}</strong></td>
                          <td class="tabular">${formatNum(p.balance)}</td>
                          <td class="tabular">Lv.${p.level}</td>
                          <td>${escapeHtml(p.roleName || '-')}</td>
                          <td>${escapeHtml(p.note || '-')}</td>
                        </tr>
                      `).join('')}
                      ${preview.length > 50 ? `<tr><td colspan="6" class="text-muted">외 ${preview.length - 50}명 더 있음...</td></tr>` : ''}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}
          </div>
        `,
        footer: `
          <button type="button" class="btn" data-action="close-modal">취소</button>
          <button type="button" class="btn btn-primary" id="btn-confirm-import" ${preview.length === 0 ? 'disabled' : ''}>
            ${preview.length > 0 ? `학생 ${preview.length}명 ${importMode === 'replace' ? '교체 등록' : '추가하기'}` : '학생 불러오기'}
          </button>
        `
      });

      const modal = document.getElementById('modal-root');

      modal.querySelectorAll('[data-itab]').forEach(b => {
        b.addEventListener('click', () => { tab = b.dataset.itab; render(); });
      });
      modal.querySelectorAll('[data-itemplate]').forEach(b => {
        b.addEventListener('click', () => app.downloadRosterTemplate(b.dataset.itemplate));
      });

      const handleFile = async (file) => {
        if (!file) return;
        errorMsg = '';
        fileName = file.name;
        try {
          const result = await global.XlsxIO.readSpreadsheetFile(file);
          if (!result.rows || result.rows.length === 0) {
            errorMsg = '파일 안에 읽을 수 있는 학생 데이터가 없습니다.';
            parsedRows = [];
          } else {
            parsedRows = result.rows;
            applyAutoMapping();
          }
        } catch (err) {
          parsedRows = [];
          errorMsg = err && err.message ? err.message : '파일을 읽는 중 오류가 발생했습니다.';
        }
        render();
      };

      const dropzone = modal.querySelector('#excel-dropzone');
      const fileInput = modal.querySelector('#excel-file-input');
      if (dropzone && fileInput) {
        dropzone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
        dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.classList.remove('dragover');
          if (e.dataTransfer && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
        });
      }

      const parsePasteBtn = modal.querySelector('#btn-parse-paste');
      if (parsePasteBtn) {
        parsePasteBtn.addEventListener('click', () => {
          const raw = modal.querySelector('#paste-input').value.trim();
          errorMsg = '';
          if (!raw) {
            errorMsg = '붙여넣은 내용이 없습니다.';
            render();
            return;
          }
          const result = global.XlsxIO.parseDelimitedText(raw, null);
          parsedRows = result.rows;
          fileName = '직접 붙여넣기';
          applyAutoMapping();
          render();
        });
      }

      const chkHeader = modal.querySelector('#chk-has-header');
      if (chkHeader) {
        chkHeader.addEventListener('change', () => { hasHeader = chkHeader.checked; render(); });
      }
      ['name', 'number', 'balance', 'level', 'role', 'note'].forEach(key => {
        const sel = modal.querySelector(`#map-${key}`);
        if (sel) sel.addEventListener('change', () => { colMap[key] = parseInt(sel.value, 10); render(); });
      });
      modal.querySelectorAll('[data-imode]').forEach(b => {
        b.addEventListener('click', () => { importMode = b.dataset.imode; render(); });
      });

      const confirmBtn = modal.querySelector('#btn-confirm-import');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
          const rows = buildPreviewData();
          if (rows.length === 0) return;
          app.importStudents(rows, importMode);
          app.closeModal();
        });
      }
    }

    render();
  }

  // ---------- Modal: Student Add / Edit ----------
  function openStudentModal(app, studentId) {
    const state = app.state;
    const existing = studentId ? state.students.find(s => s.id === studentId) : null;
    const nextNum = state.students.reduce((m, s) => Math.max(m, Number(s.number) || 0), 0) + 1;
    const { currencyName } = state.settings;
    const lv = existing ? getLevelInfo(existing.xp) : { level: 1 };

    app.openModal({
      title: existing ? '학생 정보 수정' : '학생 1명 추가',
      body: `
        <form id="student-form" class="form-grid">
          <div class="form-row-2">
            <label class="field">
              <span class="field-label">번호</span>
              <input type="number" class="input tabular" name="number" min="1" value="${existing ? existing.number : nextNum}" required>
            </label>
            <label class="field">
              <span class="field-label">이름</span>
              <input type="text" class="input" name="name" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="예: 김하늘" required autofocus>
            </label>
          </div>
          <div class="form-row-2">
            <label class="field">
              <span class="field-label">보유 ${escapeHtml(currencyName)}</span>
              <input type="number" class="input tabular" name="balance" min="0" value="${existing ? existing.balance : 0}" required>
            </label>
            <label class="field">
              <span class="field-label">현재 레벨</span>
              <input type="number" class="input tabular" name="level" min="1" max="99" value="${lv.level}" required>
            </label>
          </div>
          <label class="field">
            <span class="field-label">1인 1역</span>
            <select name="roleId">
              <option value="">— 미배정 —</option>
              ${state.roles.map(r => `<option value="${escapeHtml(r.id)}" ${existing && existing.roleId === r.id ? 'selected' : ''}>${escapeHtml(r.emoji)} ${escapeHtml(r.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span class="field-label">메모 (선택)</span>
            <input type="text" class="input" name="note" value="${existing ? escapeHtml(existing.note || '') : ''}" placeholder="예: 전학생, 알레르기 주의 등">
          </label>
          <label class="field">
            <span class="field-label">개인 PIN (숫자 4자리)</span>
            <input type="text" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" class="input tabular" name="pin" value="${existing ? escapeHtml(existing.pin || defaultStudentPin(existing.number)) : defaultStudentPin(nextNum)}" placeholder="예: 0001">
            <span class="field-hint">설정에서 PIN 잠금을 켜면 이 학생 화면에 들어갈 때 사용합니다.</span>
          </label>
        </form>
      `,
      footer: `
        ${existing ? `<button type="button" class="btn btn-soft-danger" style="margin-right:auto" id="btn-delete-stu">삭제</button>` : ''}
        <button type="button" class="btn" data-action="close-modal">취소</button>
        <button type="submit" form="student-form" class="btn btn-primary">${existing ? '저장' : '추가'}</button>
      `
    });

    const modal = document.getElementById('modal-root');
    modal.querySelector('#student-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = {
        number: Math.max(1, parseInt(fd.get('number'), 10) || nextNum),
        name: String(fd.get('name') || '').trim(),
        balance: Math.max(0, parseInt(fd.get('balance'), 10) || 0),
        level: Math.max(1, Math.min(99, parseInt(fd.get('level'), 10) || 1)),
        roleId: fd.get('roleId') || null,
        note: String(fd.get('note') || '').trim(),
        pin: /^\d{4}$/.test(String(fd.get('pin') || '').trim()) ? String(fd.get('pin')).trim() : defaultStudentPin(Math.max(1, parseInt(fd.get('number'), 10) || nextNum))
      };
      if (!data.name) return;
      app.saveStudent(existing ? existing.id : null, data);
      app.closeModal();
    });
    const delBtn = modal.querySelector('#btn-delete-stu');
    if (delBtn && existing) {
      delBtn.addEventListener('click', () => {
        if (confirm(`${existing.name} 학생을 명단에서 삭제할까요?`)) {
          app.deleteStudent(existing.id);
          app.closeModal();
        }
      });
    }
  }

  // ---------- Modal: Shop Item Add / Edit ----------
  function openShopItemModal(app, itemId) {
    const existing = itemId ? app.state.shopItems.find(i => i.id === itemId) : null;
    let emoji = existing ? existing.emoji : '🎟️';

    app.openModal({
      title: existing ? '상품 · 쿠폰 수정' : '새 상품 · 쿠폰 등록',
      body: `
        <form id="shop-item-form" class="form-grid">
          <div class="field">
            <span class="field-label">아이콘 선택</span>
            <div class="emoji-row">
              ${SHOP_EMOJIS.map(em => `<button type="button" class="emoji-opt ${em === emoji ? 'selected' : ''}" data-emoji="${em}">${em}</button>`).join('')}
            </div>
          </div>
          <label class="field">
            <span class="field-label">상품 · 쿠폰 이름</span>
            <input class="input" name="name" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="예: 짝꿍 선택권" required autofocus>
          </label>
          <div class="form-row-2">
            <label class="field">
              <span class="field-label">카테고리</span>
              <select name="category">
                ${['특권', '쿠폰', '간식', '문구'].map(c => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              <span class="field-label">가격 (${escapeHtml(app.state.settings.currencyName)})</span>
              <input type="number" class="input tabular" name="price" min="1" value="${existing ? existing.price : 100}" required>
            </label>
          </div>
          <label class="field">
            <span class="field-label">재고 수량 (비워두면 무제한)</span>
            <input type="number" class="input tabular" name="stock" min="0" value="${existing && existing.stock != null ? existing.stock : ''}" placeholder="무제한">
          </label>
          <label class="field">
            <span class="field-label">설명</span>
            <textarea class="textarea" name="desc" placeholder="학생들에게 보여줄 사용 안내를 적어주세요." style="min-height:70px">${existing ? escapeHtml(existing.desc || '') : ''}</textarea>
          </label>
          <label class="flex-row" style="cursor:pointer">
            <input type="checkbox" class="checkbox" name="active" ${!existing || existing.active ? 'checked' : ''}>
            <span class="text-sm fw-700">학생 상점에 노출 (판매 중)</span>
          </label>
        </form>
      `,
      footer: `
        <button type="button" class="btn" data-action="close-modal">취소</button>
        <button type="submit" form="shop-item-form" class="btn btn-primary">${existing ? '저장' : '등록'}</button>
      `
    });

    const modal = document.getElementById('modal-root');
    modal.querySelectorAll('[data-emoji]').forEach(btn => {
      btn.addEventListener('click', () => {
        emoji = btn.dataset.emoji;
        modal.querySelectorAll('[data-emoji]').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });
    modal.querySelector('#shop-item-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const stockRaw = String(fd.get('stock') || '').trim();
      const data = {
        name: String(fd.get('name') || '').trim(),
        category: String(fd.get('category') || '쿠폰'),
        emoji,
        price: Math.max(1, parseInt(fd.get('price'), 10) || 1),
        stock: stockRaw === '' ? null : Math.max(0, parseInt(stockRaw, 10) || 0),
        desc: String(fd.get('desc') || '').trim(),
        active: fd.get('active') === 'on'
      };
      if (!data.name) return;
      app.saveShopItem(existing ? existing.id : null, data);
      app.closeModal();
    });
  }

  // ---------- Modal: Role Add / Edit ----------
  function openRoleModal(app, roleId) {
    const existing = roleId ? app.state.roles.find(r => r.id === roleId) : null;
    let emoji = existing ? existing.emoji : '📋';

    app.openModal({
      title: existing ? '1인 1역 역할 수정' : '새 역할 추가',
      body: `
        <form id="role-form" class="form-grid">
          <div class="field">
            <span class="field-label">아이콘 선택</span>
            <div class="emoji-row">
              ${ROLE_EMOJIS.map(em => `<button type="button" class="emoji-opt ${em === emoji ? 'selected' : ''}" data-emoji="${em}">${em}</button>`).join('')}
            </div>
          </div>
          <label class="field">
            <span class="field-label">역할 이름</span>
            <input class="input" name="name" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="예: 칠판 지킴이" required autofocus>
          </label>
          <div class="form-row-2">
            <label class="field">
              <span class="field-label">정원 (명)</span>
              <input type="number" class="input tabular" name="capacity" min="1" max="20" value="${existing ? existing.capacity : 2}" required>
            </label>
            <label class="field">
              <span class="field-label">급여 (${escapeHtml(app.state.settings.currencyName)})</span>
              <input type="number" class="input tabular" name="pay" min="0" value="${existing ? existing.pay : 20}" required>
            </label>
          </div>
          <label class="field">
            <span class="field-label">오늘 할 일 (학생 메인에 표시)</span>
            <input class="input" name="dailyTask" value="${existing ? escapeHtml(existing.dailyTask || '') : ''}" placeholder="예: 쉬는 시간마다 칠판 깨끗이 지우기">
          </label>
          <label class="field">
            <span class="field-label">역할 설명</span>
            <input class="input" name="desc" value="${existing ? escapeHtml(existing.desc || '') : ''}" placeholder="예: 수업을 위해 칠판과 분필을 정리합니다.">
          </label>
        </form>
      `,
      footer: `
        <button type="button" class="btn" data-action="close-modal">취소</button>
        <button type="submit" form="role-form" class="btn btn-primary">${existing ? '저장' : '추가'}</button>
      `
    });

    const modal = document.getElementById('modal-root');
    modal.querySelectorAll('[data-emoji]').forEach(btn => {
      btn.addEventListener('click', () => {
        emoji = btn.dataset.emoji;
        modal.querySelectorAll('[data-emoji]').forEach(b => b.classList.toggle('selected', b === btn));
      });
    });
    modal.querySelector('#role-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = {
        name: String(fd.get('name') || '').trim(),
        emoji,
        capacity: Math.max(1, parseInt(fd.get('capacity'), 10) || 1),
        pay: Math.max(0, parseInt(fd.get('pay'), 10) || 0),
        dailyTask: String(fd.get('dailyTask') || '').trim(),
        desc: String(fd.get('desc') || '').trim()
      };
      if (!data.name) return;
      app.saveRole(existing ? existing.id : null, data);
      app.closeModal();
    });
  }

  // ---------- Modal: Common Daily Task ----------
  function openCommonTaskModal(app, taskId) {
    const existing = taskId ? app.state.commonTasks.find(t => t.id === taskId) : null;
    app.openModal({
      title: existing ? '공통 오늘 할 일 수정' : '공통 오늘 할 일 추가',
      body: `
        <form id="common-task-form" class="form-grid">
          <label class="field">
            <span class="field-label">할 일 내용</span>
            <input class="input" name="title" value="${existing ? escapeHtml(existing.title) : ''}" placeholder="예: 아침 독서 15분 하기" required autofocus>
          </label>
          <div class="form-row-2">
            <label class="field">
              <span class="field-label">완료 보상 (${escapeHtml(app.state.settings.currencyName)})</span>
              <input type="number" class="input tabular" name="reward" min="0" value="${existing ? existing.reward : 10}" required>
            </label>
            <label class="field">
              <span class="field-label">완료 경험치 (XP)</span>
              <input type="number" class="input tabular" name="xp" min="0" value="${existing ? existing.xp : 15}" required>
            </label>
          </div>
        </form>
      `,
      footer: `
        <button type="button" class="btn" data-action="close-modal">취소</button>
        <button type="submit" form="common-task-form" class="btn btn-primary">${existing ? '저장' : '추가'}</button>
      `
    });
    document.getElementById('common-task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = {
        title: String(fd.get('title') || '').trim(),
        reward: Math.max(0, parseInt(fd.get('reward'), 10) || 0),
        xp: Math.max(0, parseInt(fd.get('xp'), 10) || 0)
      };
      if (!data.title) return;
      app.saveCommonTask(existing ? existing.id : null, data);
      app.closeModal();
    });
  }

  // ---------- Modal: Task Approvals ----------
  function openTaskApprovalsModal(app) {
    const state = app.state;
    const { currencySymbol, currencyName } = state.settings;
    const pending = (state.taskRequests || [])
      .filter(r => r.status === 'pending')
      .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

    app.openModal({
      title: `오늘 할 일 승인함 (${pending.length}건)`,
      wide: true,
      body: pending.length === 0
        ? `<div class="empty-state" style="padding:32px"><div class="empty-state-emoji">🎉</div><div class="empty-state-title">대기 중인 승인 요청이 없어요</div><div class="empty-state-desc">학생들이 오늘 할 일을 체크하면 여기에 표시됩니다.</div></div>`
        : `<div class="form-grid" style="gap:10px">
            ${pending.map(req => {
              const stu = state.students.find(s => s.id === req.studentId);
              return `
                <div class="approval-row">
                  <div style="min-width:0;flex:1">
                    <div class="flex-row" style="gap:6px">
                      <strong>${stu ? `${stu.number}번 ${escapeHtml(stu.name)}` : '(삭제된 학생)'}</strong>
                      <span class="badge badge-role" style="font-size:11px">${escapeHtml(req.badge || '미션')}</span>
                      <span class="text-sm text-muted">${formatDateTime(req.requestedAt)}</span>
                    </div>
                    <div class="fw-700" style="margin-top:3px">${escapeHtml(req.title)}</div>
                    <div class="text-sm" style="color:var(--gold-strong);font-weight:700">보상: +${escapeHtml(currencySymbol)} ${req.reward} ${escapeHtml(currencyName)} · +${req.xp} XP</div>
                  </div>
                  <div class="row-actions">
                    <button type="button" class="btn btn-sm btn-primary" data-action="approve-task" data-id="${escapeHtml(req.id)}">승인</button>
                    <button type="button" class="btn btn-sm btn-soft-danger" data-action="reject-task" data-id="${escapeHtml(req.id)}">반려</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`,
      footer: `
        <button type="button" class="btn" data-action="close-modal">닫기</button>
        ${pending.length > 0 ? `<button type="button" class="btn btn-primary" data-action="approve-all-tasks">전체 승인 (${pending.length}건)</button>` : ''}
      `
    });
  }

  // ---------- Modal: Savings Interest Payout ----------
  function openInterestModal(app) {
    const state = app.state;
    const { currencyName, currencySymbol } = state.settings;
    let rate = state.settings.interestRate != null ? Number(state.settings.interestRate) : 5;
    let minBalance = 0;

    function calcRows() {
      return state.students
        .slice()
        .sort((a, b) => a.number - b.number)
        .map(s => {
          const bal = Math.max(0, Number(s.balance) || 0);
          const interest = bal >= minBalance ? Math.floor(bal * (rate / 100)) : 0;
          return { student: s, bal, interest, after: bal + interest };
        });
    }

    function render() {
      const rows = calcRows();
      const targetRows = rows.filter(r => r.interest > 0);
      const totalInterest = targetRows.reduce((s, r) => s + r.interest, 0);

      app.openModal({
        title: '예금 이자 일괄 지급',
        wide: true,
        body: `
          <div class="form-grid">
            <div class="callout info">
              <span>🏦</span>
              <span>학생들이 쓰지 않고 모아둔 잔액에 비례해 이자를 지급합니다. 소비보다 <strong>저축의 가치</strong>를 자연스럽게 익힐 수 있어요!</span>
            </div>
            <div class="field">
              <span class="field-label">이자율 빠른 선택</span>
              <div class="preset-chips">
                ${[3, 5, 10, 15].map(v => `<button type="button" class="preset-btn" data-rate="${v}">${v}%</button>`).join('')}
              </div>
            </div>
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">이자율 (%)</span>
                <input type="number" class="input tabular fw-800" id="interest-rate-input" min="0.5" max="50" step="0.5" value="${rate}">
              </label>
              <label class="field">
                <span class="field-label">최소 잔액 기준 (${escapeHtml(currencyName)})</span>
                <input type="number" class="input tabular" id="interest-min-input" min="0" step="10" value="${minBalance}">
              </label>
            </div>
            <div class="flex-between">
              <span class="fw-800 text-sm">지급 미리보기 (소수점 이하 내림)</span>
              <span class="badge badge-gold tabular">대상 ${targetRows.length}명 · 총 지급 ${escapeHtml(currencySymbol)} ${formatNum(totalInterest)} ${escapeHtml(currencyName)}</span>
            </div>
            <div class="preview-table-wrap">
              <table class="preview-table">
                <thead><tr><th>번호</th><th>이름</th><th>현재 잔액</th><th>지급 이자</th><th>지급 후 잔액</th></tr></thead>
                <tbody>
                  ${rows.map(r => `
                    <tr style="${r.interest === 0 ? 'opacity:0.5' : ''}">
                      <td class="tabular">${r.student.number}</td>
                      <td><strong>${escapeHtml(r.student.name)}</strong></td>
                      <td class="tabular">${escapeHtml(currencySymbol)} ${formatNum(r.bal)}</td>
                      <td class="tabular" style="color:var(--primary);font-weight:800">+${formatNum(r.interest)}</td>
                      <td class="tabular fw-700">${escapeHtml(currencySymbol)} ${formatNum(r.after)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `,
        footer: `
          <button type="button" class="btn" data-action="close-modal">취소</button>
          <button type="button" class="btn btn-primary" id="btn-pay-interest" ${targetRows.length === 0 ? 'disabled' : ''}>
            ${targetRows.length}명에게 총 ${currencySymbol} ${formatNum(totalInterest)} 이자 지급
          </button>
        `
      });

      const modal = document.getElementById('modal-root');
      modal.querySelectorAll('[data-rate]').forEach(b => {
        b.addEventListener('click', () => { rate = Number(b.dataset.rate); render(); });
      });
      const rIn = modal.querySelector('#interest-rate-input');
      const mIn = modal.querySelector('#interest-min-input');
      rIn.addEventListener('change', () => { rate = Math.max(0, Math.min(50, Number(rIn.value) || 0)); render(); });
      mIn.addEventListener('change', () => { minBalance = Math.max(0, parseInt(mIn.value, 10) || 0); render(); });
      modal.querySelector('#btn-pay-interest').addEventListener('click', () => {
        app.payInterest(rate, minBalance);
        app.closeModal();
      });
    }

    render();
  }

  // ---------- Modal: Title Add / Edit ----------
  function openTitleModal(app, titleId) {
    const existing = titleId ? (app.state.titles || []).find(t => t.id === titleId) : null;
    let emoji = existing ? existing.emoji : '✨';
    let color = existing ? existing.color : 'emerald';

    function render() {
      const st = TITLE_COLORS.find(c => c.key === color) || TITLE_COLORS[0];
      app.openModal({
        title: existing ? '칭호 수정' : '새 칭호 등록',
        body: `
          <form id="title-form" class="form-grid">
            <div style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:var(--bg)">
              <span class="text-sm text-muted fw-700">미리보기</span>
              <span class="title-preview-pill" id="title-live-preview" style="background:${st.bg};color:${st.text};border-color:${st.border}">${escapeHtml(emoji)} ${escapeHtml(existing ? existing.name : '새 칭호 이름')}</span>
            </div>
            <div class="field">
              <span class="field-label">아이콘 선택</span>
              <div class="emoji-row">
                ${TITLE_EMOJIS.map(em => `<button type="button" class="emoji-opt ${em === emoji ? 'selected' : ''}" data-emoji="${em}">${em}</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <span class="field-label">색상 테마</span>
              <div class="color-swatches">
                ${TITLE_COLORS.map(c => `<button type="button" class="color-swatch ${c.key === color ? 'selected' : ''}" data-tcolor="${c.key}" style="background:${c.bg};color:${c.text};border-color:${c.border}">${c.label}</button>`).join('')}
              </div>
            </div>
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">칭호 이름</span>
                <input class="input" name="name" id="title-name-input" value="${existing ? escapeHtml(existing.name) : ''}" placeholder="예: 질문 대장" maxlength="16" required autofocus>
              </label>
              <label class="field">
                <span class="field-label">가격 (${escapeHtml(app.state.settings.currencyName)})</span>
                <input type="number" class="input tabular" name="price" min="0" value="${existing ? existing.price : 100}" required>
              </label>
            </div>
            <label class="field">
              <span class="field-label">설명</span>
              <input class="input" name="desc" value="${existing ? escapeHtml(existing.desc || '') : ''}" placeholder="예: 궁금한 걸 멋지게 질문하는 학생">
            </label>
            <label class="flex-row" style="cursor:pointer">
              <input type="checkbox" class="checkbox" name="active" ${!existing || existing.active ? 'checked' : ''}>
              <span class="text-sm fw-700">학생 칭호 상점에 노출</span>
            </label>
          </form>
        `,
        footer: `
          <button type="button" class="btn" data-action="close-modal">취소</button>
          <button type="submit" form="title-form" class="btn btn-primary">${existing ? '저장' : '등록'}</button>
        `
      });

      const modal = document.getElementById('modal-root');
      const nameInput = modal.querySelector('#title-name-input');
      const preview = modal.querySelector('#title-live-preview');
      const updatePreview = () => {
        const cur = TITLE_COLORS.find(c => c.key === color) || TITLE_COLORS[0];
        preview.style.background = cur.bg;
        preview.style.color = cur.text;
        preview.style.borderColor = cur.border;
        preview.textContent = `${emoji} ${nameInput.value.trim() || '새 칭호 이름'}`;
      };
      nameInput.addEventListener('input', updatePreview);
      modal.querySelectorAll('[data-emoji]').forEach(btn => {
        btn.addEventListener('click', () => {
          emoji = btn.dataset.emoji;
          modal.querySelectorAll('[data-emoji]').forEach(b => b.classList.toggle('selected', b === btn));
          updatePreview();
        });
      });
      modal.querySelectorAll('[data-tcolor]').forEach(btn => {
        btn.addEventListener('click', () => {
          color = btn.dataset.tcolor;
          modal.querySelectorAll('[data-tcolor]').forEach(b => b.classList.toggle('selected', b === btn));
          updatePreview();
        });
      });
      modal.querySelector('#title-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = {
          name: String(fd.get('name') || '').trim(),
          emoji,
          color,
          price: Math.max(0, parseInt(fd.get('price'), 10) || 0),
          desc: String(fd.get('desc') || '').trim(),
          active: fd.get('active') === 'on'
        };
        if (!data.name) return;
        app.saveTitle(existing ? existing.id : null, data);
        app.closeModal();
      });
    }

    render();
  }

  // ---------- Shared Hall of Fame Podium Renderer ----------
  function renderHallOfFame(state) {
    const { currencySymbol, currencyName, showBalanceRanking } = state.settings;
    const students = state.students.slice();
    const medals = ['🥇', '🥈', '🥉'];
    const mKey = getMonthKey();

    // Growth King: top 3 by XP / Level
    const growthTop = students.slice().sort((a, b) => b.xp - a.xp || a.number - b.number).slice(0, 3);

    // Diligence King: top 3 by completed task/payroll count (current month fallback all-time)
    const countTasks = (stuId, filterMonth) => state.transactions.filter(tx => {
      if (tx.undone || tx.studentId !== stuId) return false;
      if (tx.type !== 'task' && tx.type !== 'payroll') return false;
      if (filterMonth && getMonthKey(new Date(tx.createdAt)) !== filterMonth) return false;
      return true;
    }).length;
    const useMonth = state.transactions.some(tx => !tx.undone && (tx.type === 'task' || tx.type === 'payroll') && getMonthKey(new Date(tx.createdAt)) === mKey);
    const diligenceTop = students
      .map(s => ({ student: s, score: countTasks(s.id, useMonth ? mKey : null) }))
      .sort((a, b) => b.score - a.score || b.student.xp - a.student.xp)
      .slice(0, 3);

    // Savings King: top 3 balance
    const savingsTop = students.slice().sort((a, b) => b.balance - a.balance || a.number - b.number).slice(0, 3);

    const rowHtml = (stu, idx, scoreText) => `
      <div class="hof-row rank-${idx + 1}">
        <div class="hof-medal">${medals[idx] || idx + 1}</div>
        <div class="avatar" style="background:${avatarColor(stu.name + stu.number)};width:36px;height:36px">${escapeHtml(stu.name.slice(0, 1))}</div>
        <div style="min-width:0">
          <div class="flex-row" style="gap:5px">
            <strong style="font-size:14.5px">${escapeHtml(stu.name)}</strong>
            ${renderTitleBadge(state, stu.equippedTitleId)}
          </div>
          <div class="text-sm text-muted">${stu.number}번</div>
        </div>
        <div class="hof-score tabular">${scoreText}</div>
      </div>
    `;

    return `
      <div class="hof-grid">
        <article class="hof-card">
          <h3 class="hof-title">🌟 성장왕 (레벨 · XP)</h3>
          <div class="text-sm text-muted">꾸준한 활동으로 가장 크게 성장한 학생이에요</div>
          <div class="hof-list">
            ${growthTop.length === 0 ? '<div class="text-sm text-muted">데이터가 없습니다.</div>' :
              growthTop.map((s, i) => {
                const lv = getLevelInfo(s.xp);
                return rowHtml(s, i, `<span style="color:var(--indigo-strong)">Lv.${lv.level}</span>`);
              }).join('')}
          </div>
        </article>

        <article class="hof-card">
          <h3 class="hof-title">🔥 성실왕 (미션 · 역할)</h3>
          <div class="text-sm text-muted">${useMonth ? '이번 달' : '누적'} 미션·역할 활동 횟수 기준</div>
          <div class="hof-list">
            ${diligenceTop.length === 0 ? '<div class="text-sm text-muted">데이터가 없습니다.</div>' :
              diligenceTop.map((item, i) => rowHtml(item.student, i, `<span style="color:var(--primary)">${item.score}회</span>`)).join('')}
          </div>
        </article>

        ${showBalanceRanking !== false ? `
          <article class="hof-card">
            <h3 class="hof-title">💰 저축왕 (보유 ${escapeHtml(currencyName)})</h3>
            <div class="text-sm text-muted">차곡차곡 화폐를 아껴 모은 학생이에요</div>
            <div class="hof-list">
              ${savingsTop.length === 0 ? '<div class="text-sm text-muted">데이터가 없습니다.</div>' :
                savingsTop.map((s, i) => rowHtml(s, i, `<span style="color:var(--gold-strong)">${escapeHtml(currencySymbol)} ${formatNum(s.balance)}</span>`)).join('')}
            </div>
          </article>
        ` : ''}
      </div>
    `;
  }

  // ---------- 6. Reports & Hall of Fame Tab (Teacher) ----------
  function renderReportsTab(app) {
    const state = app.state;
    const { currencyName, currencySymbol } = state.settings;
    const sub = app.teacherReportSub || 'report'; // 'report' | 'hof'
    const monthKey = app.reportMonth || getMonthKey();

    // Collect available months
    const monthSet = new Set([getMonthKey()]);
    state.transactions.forEach(tx => { if (tx.createdAt) monthSet.add(getMonthKey(new Date(tx.createdAt))); });
    const months = Array.from(monthSet).sort().reverse();

    const header = `
      <div class="page-head">
        <div>
          <h1 class="page-title">리포트 · 명예의 전당</h1>
          <p class="page-desc">월별 학급 경제 흐름을 한눈에 보고 학생들의 성장을 함께 축하합니다.</p>
        </div>
        ${sub === 'report' ? `
          <div class="head-actions">
            <select class="select-input" id="report-month-select" aria-label="리포트 월 선택">
              ${months.map(m => {
                const [yy, mm] = m.split('-');
                return `<option value="${m}" ${m === monthKey ? 'selected' : ''}>${yy}년 ${parseInt(mm, 10)}월</option>`;
              }).join('')}
            </select>
            <button class="btn" data-action="export-monthly-report-csv">${ICONS.download} 리포트 CSV 저장</button>
          </div>
        ` : ''}
      </div>

      <div class="segmented mb-16" style="max-width:340px">
        <button class="seg-opt ${sub === 'report' ? 'active neutral' : ''}" data-action="set-teacher-report-sub" data-sub="report">📊 월간 리포트</button>
        <button class="seg-opt ${sub === 'hof' ? 'active neutral' : ''}" data-action="set-teacher-report-sub" data-sub="hof">🏆 명예의 전당</button>
      </div>
    `;

    if (sub === 'hof') {
      return `${header}${renderHallOfFame(state)}`;
    }

    const monthTx = state.transactions.filter(tx => !tx.undone && getMonthKey(new Date(tx.createdAt)) === monthKey);
    const totalIn = monthTx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const totalOut = monthTx.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const net = totalIn - totalOut;
    const taskCount = monthTx.filter(t => t.type === 'task').length;
    const purchaseCount = monthTx.filter(t => t.type === 'purchase').length;

    // Group positive grant reasons
    const reasonMap = new Map();
    monthTx.filter(t => t.amount > 0).forEach(t => {
      const k = (t.reason || '기타').replace(/\s*\([^)]*\)$/, '').trim() || t.reason || '기타';
      reasonMap.set(k, (reasonMap.get(k) || 0) + t.amount);
    });
    const topReasons = Array.from(reasonMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxReasonVal = topReasons.length > 0 ? topReasons[0][1] : 1;

    // Student monthly breakdown
    const studentRows = state.students.slice().sort((a, b) => a.number - b.number).map(s => {
      const sTx = monthTx.filter(t => t.studentId === s.id);
      return {
        student: s,
        earned: sTx.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
        spent: sTx.filter(t => t.amount < 0).reduce((sum, t) => sum + Math.abs(t.amount), 0),
        tasks: sTx.filter(t => t.type === 'task').length,
        buys: sTx.filter(t => t.type === 'purchase').length
      };
    });

    return `
      ${header}
      <section class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon teal">${ICONS.plus}</div>
          <div>
            <div class="stat-label">이달 총 지급</div>
            <div class="stat-value tabular" style="color:var(--primary)">+${formatNum(totalIn)}<span class="stat-unit">${escapeHtml(currencyName)}</span></div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon rose">${ICONS.minus}</div>
          <div>
            <div class="stat-label">이달 총 사용 · 차감</div>
            <div class="stat-value tabular" style="color:var(--danger)">−${formatNum(totalOut)}<span class="stat-unit">${escapeHtml(currencyName)}</span></div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon gold">${ICONS.coin}</div>
          <div>
            <div class="stat-label">순증감 (지급 − 사용)</div>
            <div class="stat-value tabular">${net >= 0 ? '+' : '−'}${formatNum(Math.abs(net))}<span class="stat-unit">${escapeHtml(currencyName)}</span></div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon indigo">${ICONS.activity}</div>
          <div>
            <div class="stat-label">미션 · 상점 이용</div>
            <div class="stat-value tabular">${taskCount}건 / ${purchaseCount}건</div>
          </div>
        </div>
      </section>

      <section class="card card-pad mb-16">
        <h2 class="card-title mb-12">주요 지급 사유 TOP 6</h2>
        ${topReasons.length === 0
          ? `<div class="text-sm text-muted">선택한 월에 지급된 내역이 없습니다.</div>`
          : `<div class="bar-chart">
              ${topReasons.map(([label, val], i) => `
                <div class="bar-row">
                  <div class="bar-label" title="${escapeHtml(label)}">${escapeHtml(label)}</div>
                  <div class="bar-track">
                    <div class="bar-fill ${i === 0 ? 'gold' : (i === 1 ? 'indigo' : '')}" style="width:${Math.max(4, Math.round((val / maxReasonVal) * 100))}%"></div>
                  </div>
                  <div class="bar-value tabular">${escapeHtml(currencySymbol)} ${formatNum(val)}</div>
                </div>
              `).join('')}
            </div>`}
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">학생별 월간 활동 요약</h2>
          <span class="text-sm text-muted">거래 ${monthTx.length}건 기준</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">번호</th>
                <th>학생</th>
                <th class="col-right">수입</th>
                <th class="col-right">지출 · 차감</th>
                <th class="col-right">미션 완료</th>
                <th class="col-right">상점 구매</th>
                <th class="col-right">현재 잔액</th>
              </tr>
            </thead>
            <tbody>
              ${studentRows.map(r => `
                <tr>
                  <td class="col-num tabular">${r.student.number}</td>
                  <td><strong>${escapeHtml(r.student.name)}</strong> ${renderTitleBadge(state, r.student.equippedTitleId)}</td>
                  <td class="col-right tabular" style="color:var(--primary);font-weight:700">+${formatNum(r.earned)}</td>
                  <td class="col-right tabular" style="color:${r.spent > 0 ? 'var(--danger)' : 'var(--text-muted)'};font-weight:700">${r.spent > 0 ? `−${formatNum(r.spent)}` : '0'}</td>
                  <td class="col-right tabular">${r.tasks}회</td>
                  <td class="col-right tabular">${r.buys}회</td>
                  <td class="col-right tabular fw-800">${escapeHtml(currencySymbol)} ${formatNum(r.student.balance)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  global.TeacherUI = {
    renderTitleBadge,
    renderHallOfFame,
    renderStudentsTab,
    renderShopTab,
    renderRolesTab,
    renderHistoryTab,
    renderReportsTab,
    renderSettingsTab,
    renderBulkBar,
    openCurrencyModal,
    openExcelImportModal,
    openStudentModal,
    openShopItemModal,
    openRoleModal,
    openCommonTaskModal,
    openTaskApprovalsModal,
    openInterestModal,
    openTitleModal
  };
})(window);
