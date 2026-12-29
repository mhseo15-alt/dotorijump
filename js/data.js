/* =========================================================
   반짝 경제교실 — Data Schema, Seed Data (25 Students), Helpers
   Persisted locally in localStorage (no external services)
   ========================================================= */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'banjjak_class_economy_v1';

  const AVATAR_COLORS = [
    '#0f8a6b', '#3e5ce0', '#d98600', '#c04b7a', '#1d7fa3',
    '#6c52c9', '#2b8a3e', '#d9534f', '#2f6f9f', '#8f6b1e'
  ];

  const SHOP_EMOJIS = ['🍪', '🍬', '🥤', '✏️', '📓', 'Sticker', '🎟️', '💺', '🎵', '⏰', '👑', '🧹', '📖', '🎲', '🎁', '⭐']
    .map(e => e === 'Sticker' ? '🎨' : e);

  const ROLE_EMOJIS = ['📚', '🌿', '🧹', '💡', '📋', '🍎', '🖥️', '⏰', '📣', '📬', '🎨', '🧼', '🌤️', '🏀', '🩺', '🔑'];

  const TITLE_EMOJIS = ['✨', '👑', '🌟', '🔥', '💎', '🍀', '🎯', '🦄', '📚', '💰', '🤝', '🚀', '🎨', '🎵', '🏆', '🌈'];

  const TITLE_COLORS = [
    { key: 'emerald', label: '에메랄드', bg: '#e6f4ef', text: '#0b6e55', border: '#a8dcc9' },
    { key: 'gold', label: '골드', bg: '#fff4db', text: '#8f5500', border: '#f0ce80' },
    { key: 'indigo', label: '인디고', bg: '#edf0fe', text: '#2b44b5', border: '#bdcaf9' },
    { key: 'rose', label: '로즈', bg: '#fdeef3', text: '#a32856', border: '#f2b8cd' },
    { key: 'sky', label: '스카이', bg: '#e8f5fc', text: '#0e5d85', border: '#a8d6ee' },
    { key: 'violet', label: '바이올렛', bg: '#f3edfe', text: '#5b34a8', border: '#cfb9f7' }
  ];

  const CURRENCY_UNITS = [
    { name: '별', symbol: '★' },
    { name: '콩', symbol: '●' },
    { name: '달란트', symbol: '✦' },
    { name: '원', symbol: '₩' },
    { name: '코인', symbol: '◈' }
  ];

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}/${dd} ${hh}:${mi}`;
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString('ko-KR');
  }

  function defaultStudentPin(number) {
    const n = Math.max(1, parseInt(number, 10) || 1);
    return String(n).padStart(4, '0');
  }

  function getMonthKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function avatarColor(seed) {
    const s = String(seed || '');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }

  // ---------- XP & Level Calculation ----------
  // Level 1 -> 2: 100 XP, each level requires +25 more XP (smooth, rewarding curve)
  function xpRequiredForLevel(level) {
    return 100 + Math.max(0, level - 1) * 25;
  }

  function getLevelInfo(totalXp) {
    let xp = Math.max(0, Math.floor(Number(totalXp) || 0));
    let level = 1;
    let need = xpRequiredForLevel(level);
    while (xp >= need && level < 99) {
      xp -= need;
      level++;
      need = xpRequiredForLevel(level);
    }
    const percent = need > 0 ? Math.min(100, Math.round((xp / need) * 100)) : 100;
    return {
      level,
      currentXp: xp,
      nextLevelXp: need,
      remainingXp: Math.max(0, need - xp),
      percent,
      totalXp: Math.max(0, Math.floor(Number(totalXp) || 0))
    };
  }

  function totalXpForLevel(level) {
    let sum = 0;
    for (let l = 1; l < Math.max(1, level); l++) sum += xpRequiredForLevel(l);
    return sum;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- Default Seed Data ----------
  function createDefaultState() {
    const now = Date.now();
    const tKey = todayKey();

    const roles = [
      { id: 'role_1', name: '학급 도우미', emoji: '📣', pay: 30, capacity: 2, desc: '아침 조회와 공지 전달을 돕습니다.', dailyTask: '아침 알림장 내용 칠판에 적기' },
      { id: 'role_2', name: '도서 사서', emoji: '📚', pay: 25, capacity: 2, desc: '학급 문고 책을 정리하고 대여를 관리합니다.', dailyTask: '학급 문고 꽂힌 책 바르게 정리하기' },
      { id: 'role_3', name: '에너지 지킴이', emoji: '💡', pay: 20, capacity: 2, desc: '빈 교실 전등과 냉난방기를 확인합니다.', dailyTask: '쉬는 시간·하교 시 불 끄기 확인' },
      { id: 'role_4', name: '환경 미화원', emoji: '🧹', pay: 30, capacity: 3, desc: '교실 바닥과 분리수거함을 관리합니다.', dailyTask: '분리수거함 정돈 및 교실 쓸기' },
      { id: 'role_5', name: '식물 관리자', emoji: '🌿', pay: 20, capacity: 2, desc: '창가 화분에 물을 주고 상태를 확인합니다.', dailyTask: '화분 흙 상태 확인하고 물 주기' },
      { id: 'role_6', name: '디지털 매니저', emoji: '🖥️', pay: 25, capacity: 2, desc: '태블릿 충전함과 전자칠판 정리를 돕습니다.', dailyTask: '태블릿 충전 케이블 연결 확인' },
      { id: 'role_7', name: '급식 도우미', emoji: '🍎', pay: 30, capacity: 2, desc: '급식 줄 정리와 손 씻기를 안내합니다.', dailyTask: '점심시간 배식 질서 안내하기' },
      { id: 'role_8', name: '시간 알리미', emoji: '⏰', pay: 20, capacity: 2, desc: '쉬는 시간 끝 1분 전에 수업을 알립니다.', dailyTask: '수업 시작 1분 전 자리 정돈 안내' },
      { id: 'role_9', name: '우편 배달부', emoji: '📬', pay: 25, capacity: 2, desc: '가정통신문과 유인물을 나눠줍니다.', dailyTask: '오늘 가정통신문 배부하기' },
      { id: 'role_10', name: '미술 큐레이터', emoji: '🎨', pay: 20, capacity: 2, desc: '게시판 작품 전시와 정돈을 맡습니다.', dailyTask: '학급 게시판 떨어진 작품 붙이기' },
      { id: 'role_11', name: '체육 부장', emoji: '🏀', pay: 25, capacity: 2, desc: '체육 교구와 공 개수를 확인합니다.', dailyTask: '체육 시간 후 교구 제자리에 두기' },
      { id: 'role_12', name: '보건 지킴이', emoji: '🧼', pay: 20, capacity: 2, desc: '세정제와 휴지 상태를 체크합니다.', dailyTask: '손 세정제·티슈 잔량 확인하기' }
    ];

    const names = [
      '김민준', '이서연', '박도윤', '최지우', '정하준',
      '강서아', '조시우', '윤하은', '장지호', '임수아',
      '한주원', '오지민', '서예준', '신지아', '권건우',
      '황채원', '안유준', '송서윤', '전도현', '홍다은',
      '유선우', '고윤서', '문현우', '양하린', '손지훈'
    ];

    const seedBalances = [
      180, 240, 120, 310, 95,
      205, 150, 260, 130, 175,
      220, 110, 290, 165, 140,
      250, 195, 115, 200, 275,
      155, 185, 125, 230, 160
    ];

    const seedXps = [
      240, 380, 130, 490, 90,
      310, 210, 410, 155, 260,
      350, 120, 450, 225, 175,
      395, 280, 140, 290, 430,
      195, 250, 150, 360, 215
    ];

    // Assign 25 students evenly across the 12 roles
    const roleAssignmentPool = [];
    roles.forEach(r => {
      for (let k = 0; k < r.capacity; k++) roleAssignmentPool.push(r.id);
    });

    const students = names.map((name, idx) => ({
      id: `stu_${idx + 1}`,
      number: idx + 1,
      name,
      balance: seedBalances[idx],
      xp: seedXps[idx],
      roleId: roleAssignmentPool[idx] || null,
      ownedTitleIds: idx === 0 ? ['title_1'] : (idx === 1 ? ['title_2'] : (idx === 3 ? ['title_3'] : [])),
      equippedTitleId: idx === 0 ? 'title_1' : (idx === 1 ? 'title_2' : (idx === 3 ? 'title_3' : null)),
      pin: defaultStudentPin(idx + 1),
      note: ''
    }));

    const titles = [
      { id: 'title_1', name: '발표 요정', emoji: '✨', price: 90, color: 'indigo', active: true, desc: '수업 시간에 적극적으로 손 들고 발표해요.' },
      { id: 'title_2', name: '친절왕', emoji: '🍀', price: 100, color: 'emerald', active: true, desc: '친구들을 배려하고 고운 말을 써요.' },
      { id: 'title_3', name: '성실 저축가', emoji: '💰', price: 120, color: 'gold', active: true, desc: '아껴 모으는 스마트한 경제 달인이에요.' },
      { id: 'title_4', name: '책벌레 박사', emoji: '📚', price: 110, color: 'sky', active: true, desc: '독서를 사랑하는 지식 탐험가예요.' },
      { id: 'title_5', name: '정리 마스터', emoji: '🎯', price: 80, color: 'emerald', active: true, desc: '내 자리와 교실을 깔끔하게 정리해요.' },
      { id: 'title_6', name: '아이디어 뱅크', emoji: '🚀', price: 130, color: 'violet', active: true, desc: '반짝이는 생각으로 학급에 활력을 줘요.' },
      { id: 'title_7', name: '반짝 모범생', emoji: '💎', price: 180, color: 'rose', active: true, desc: '꾸준히 노력하고 모범을 보여줘요.' },
      { id: 'title_8', name: '행운의 주인공', emoji: '🌈', price: 150, color: 'gold', active: true, desc: '언제나 긍정적인 에너지를 나눠요.' }
    ];

    const shopItems = [
      { id: 'item_1', name: '자리 바꾸기 우선권', category: '특권', emoji: '💺', price: 180, stock: 5, active: true, desc: '다음 자리 바꿀 때 원하는 자리를 먼저 선택해요.' },
      { id: 'item_2', name: '숙제 1회 면제권', category: '쿠폰', emoji: '🎟️', price: 250, stock: 3, active: true, desc: '알림장 숙제 중 1회(선택형)를 면제받을 수 있어요.' },
      { id: 'item_3', name: '급식 1등 줄서기권', category: '특권', emoji: '⏰', price: 100, stock: null, active: true, desc: '점심시간에 하루 동안 맨 앞에서 급식을 받아요.' },
      { id: 'item_4', name: '신청곡 재생 쿠폰', category: '쿠폰', emoji: '🎵', price: 80, stock: null, active: true, desc: '쉬는 시간에 듣고 싶은 노래 1곡을 틀어드려요.' },
      { id: 'item_5', name: '달콤 간식 교환권', category: '간식', emoji: '🍪', price: 70, stock: 15, active: true, desc: '교사 책상에서 미니 간식 1개와 교환해요.' },
      { id: 'item_6', name: '캐릭터 연필 세트', category: '문구', emoji: '✏️', price: 120, stock: 10, active: true, desc: '귀여운 디자인 연필 2자루 + 지우개 세트예요.' },
      { id: 'item_7', name: '독서 스티커 꾸미기팩', category: '문구', emoji: '🎨', price: 60, stock: 20, active: true, desc: '다이어리·공책을 꾸밀 수 있는 스티커 팩이에요.' },
      { id: 'item_8', name: '하루 교사 도우미', category: '특권', emoji: '👑', price: 200, stock: 2, active: true, desc: '하루 동안 선생님 옆에서 특별 조교로 활동해요.' }
    ];

    const commonTasks = [
      { id: 'ct_1', title: '아침 8시 50분 전 등교 및 자리에 앉기', reward: 10, xp: 15 },
      { id: 'ct_2', title: '알림장 과제 확인하고 제출하기', reward: 15, xp: 20 },
      { id: 'ct_3', title: '친구에게 고운 말·칭찬 한 마디 건네기', reward: 10, xp: 15 }
    ];

    const transactions = [
      { id: uid('tx'), studentId: 'stu_1', type: 'grant', amount: 20, xpDelta: 20, reason: '발표 열심히 함', createdAt: new Date(now - 1000 * 60 * 50).toISOString(), undone: false },
      { id: uid('tx'), studentId: 'stu_2', type: 'grant', amount: 30, xpDelta: 30, reason: '주간 역할 급여 (학급 도우미)', createdAt: new Date(now - 1000 * 60 * 120).toISOString(), undone: false },
      { id: uid('tx'), studentId: 'stu_4', type: 'grant', amount: 15, xpDelta: 15, reason: '숙제 성실 제출', createdAt: new Date(now - 1000 * 60 * 180).toISOString(), undone: false },
      { id: uid('tx'), studentId: 'stu_3', type: 'deduct', amount: -10, xpDelta: 0, reason: '수업 준비물 미지참', createdAt: new Date(now - 1000 * 60 * 240).toISOString(), undone: false },
      { id: uid('tx'), studentId: 'stu_1', type: 'grant', amount: 30, xpDelta: 30, reason: '주간 역할 급여 (학급 도우미)', createdAt: new Date(now - 1000 * 60 * 60 * 20).toISOString(), undone: false }
    ];

    const purchases = [
      {
        id: uid('pur'),
        studentId: 'stu_2',
        itemId: 'item_5',
        itemName: '달콤 간식 교환권',
        emoji: '🍪',
        category: '간식',
        price: 70,
        status: 'owned', // 'owned' | 'pending' | 'used' | 'refunded'
        purchasedAt: new Date(now - 1000 * 60 * 90).toISOString(),
        usedAt: null
      },
      {
        id: uid('pur'),
        studentId: 'stu_1',
        itemId: 'item_4',
        itemName: '신청곡 재생 쿠폰',
        emoji: '🎵',
        category: '쿠폰',
        price: 80,
        status: 'pending',
        purchasedAt: new Date(now - 1000 * 60 * 40).toISOString(),
        usedAt: null
      }
    ];

    const taskRequests = [
      {
        id: uid('tr'),
        studentId: 'stu_2',
        taskId: 'ct_2',
        title: '알림장 과제 확인하고 제출하기',
        badge: '공통 미션',
        reward: 15,
        xp: 20,
        dateKey: tKey,
        status: 'pending', // 'pending' | 'approved' | 'rejected'
        requestedAt: new Date(now - 1000 * 60 * 15).toISOString(),
        resolvedAt: null
      }
    ];

    return {
      version: 3,
      settings: {
        className: '반짝 경제교실 · 5학년 2반',
        currencyName: '별',
        currencySymbol: '★',
        grantXpOnReward: true,
        xpRatio: 1, // 1 currency = 1 XP by default
        taskApprovalRequired: true, // true: 교사 승인 후 지급, false: 즉시 지급
        interestRate: 5, // 예금 이자 기본 이율 (%)
        pinEnabled: false, // 간단 PIN 잠금 (기본 OFF — 설정에서 바로 활성화)
        teacherPin: '0000',
        showBalanceRanking: true, // 명예의 전당에서 저축왕(잔액) 표시 여부
        grantPresets: [
          { label: '출석 완료', amount: 10 },
          { label: '숙제 제출', amount: 15 },
          { label: '적극 발표', amount: 20 },
          { label: '친구 도움', amount: 25 },
          { label: '정리 정돈', amount: 15 }
        ],
        deductPresets: [
          { label: '준비물 미지참', amount: 10 },
          { label: '수업 방해', amount: 15 },
          { label: '규칙 위반', amount: 20 },
          { label: '지각', amount: 5 }
        ]
      },
      students,
      roles,
      shopItems,
      titles,
      commonTasks,
      dailyTaskLogs: {
        // [todayKey]: { [studentId]: { [taskId]: true } }
        [tKey]: {}
      },
      taskRequests,
      transactions,
      purchases,
      ui: {
        mode: 'teacher', // 'teacher' | 'student'
        teacherTab: 'students', // 'students' | 'shop' | 'roles' | 'history' | 'settings'
        studentTab: 'home', // 'home' | 'shop' | 'coupons' | 'history'
        activeStudentId: 'stu_1'
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      const mergedStudents = (Array.isArray(parsed.students) ? parsed.students : def.students).map(s => ({
        ...s,
        ownedTitleIds: Array.isArray(s.ownedTitleIds) ? s.ownedTitleIds : [],
        equippedTitleId: s.equippedTitleId || null,
        pin: s.pin || defaultStudentPin(s.number)
      }));
      return {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) },
        ui: { ...def.ui, ...(parsed.ui || {}) },
        dailyTaskLogs: parsed.dailyTaskLogs || {},
        taskRequests: Array.isArray(parsed.taskRequests) ? parsed.taskRequests : [],
        students: mergedStudents,
        roles: Array.isArray(parsed.roles) ? parsed.roles : def.roles,
        shopItems: Array.isArray(parsed.shopItems) ? parsed.shopItems : def.shopItems,
        titles: Array.isArray(parsed.titles) ? parsed.titles : def.titles,
        commonTasks: Array.isArray(parsed.commonTasks) ? parsed.commonTasks : def.commonTasks,
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        purchases: Array.isArray(parsed.purchases) ? parsed.purchases : []
      };
    } catch (_) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('저장 실패:', err);
    }
  }

  function clearState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function getTitleStyle(colorKey) {
    return TITLE_COLORS.find(c => c.key === colorKey) || TITLE_COLORS[0];
  }

  global.ClassData = {
    STORAGE_KEY,
    SHOP_EMOJIS,
    ROLE_EMOJIS,
    TITLE_EMOJIS,
    TITLE_COLORS,
    CURRENCY_UNITS,
    getTitleStyle,
    uid,
    todayKey,
    getMonthKey,
    defaultStudentPin,
    formatDateTime,
    formatNum,
    avatarColor,
    xpRequiredForLevel,
    getLevelInfo,
    totalXpForLevel,
    escapeHtml,
    createDefaultState,
    loadState,
    saveState,
    clearState
  };
})(window);
