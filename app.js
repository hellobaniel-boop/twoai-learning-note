/* ==========================================================================
   투아이 배움 노트 — @twoai_mom 초등 매일 공부 기록 PWA
   Pure vanilla JS · localStorage · no build step
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  1. Constants & curated data
   * ------------------------------------------------------------------ */
  const STORAGE_KEY = 'twoaiLearningNote.v1';
  const APP_VERSION = '1.1.0';

  const SUBJECTS = {
    math: { key: 'math', label: '수학', short: '수', color: '#1E3D2E', dot: '#1E3D2E', areas: ['연산·영역', '심화', '교과·문장제', '경시·사고력'] },
    korean: { key: 'korean', label: '국어', short: '국', color: '#C9962C', dot: '#C9962C', areas: ['독해', '쓰기·논술', '어휘·한자', '배경지식·신문'] },
    english: { key: 'english', label: '영어', short: '영', color: '#B5654A', dot: '#B5654A', areas: ['영단어', '파라쓰기·문장'] },
    science: { key: 'science', label: '과학·전과목', short: '과', color: '#4F7A64', dot: '#4F7A64', areas: ['과학·전과목'] },
  };
  const SUBJECT_ORDER = ['math', 'korean', 'english', 'science'];
  const AREAS = [];
  SUBJECT_ORDER.forEach(function (sk) {
    SUBJECTS[sk].areas.forEach(function (a) {
      const lbl = (SUBJECTS[sk].label === a) ? a : (SUBJECTS[sk].label + '·' + a);
      AREAS.push({ key: sk + '|' + a, subject: sk, area: a, label: lbl, short: a });
    });
  });

  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const WD_LONG = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const SCHEDULE_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
  const SCHEDULE_LABELS = { mon: '월', tue: '화', wed: '수', thu: '목', fri: '금' };

  const TERMS = ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2', '5-1', '5-2', '6-1', '6-2'];
  const MATH_UNITS = {
    '1-1': ['9까지의 수', '여러 가지 모양', '덧셈과 뺄셈', '비교하기', '50까지의 수'],
    '1-2': ['100까지의 수', '덧셈과 뺄셈(1)', '모양과 시각', '덧셈과 뺄셈(2)', '규칙 찾기', '덧셈과 뺄셈(3)'],
    '2-1': ['세 자리 수', '여러 가지 도형', '덧셈과 뺄셈', '길이 재기', '분류하기', '곱셈'],
    '2-2': ['네 자리 수', '곱셈구구', '길이 재기', '시각과 시간', '표와 그래프', '규칙 찾기'],
    '3-1': ['덧셈과 뺄셈', '평면도형', '나눗셈', '곱셈', '길이와 시간', '분수와 소수'],
    '3-2': ['곱셈', '나눗셈', '원', '분수', '들이와 무게', '자료의 정리'],
    '4-1': ['큰 수', '각도', '곱셈과 나눗셈', '평면도형의 이동', '막대그래프', '규칙 찾기'],
    '4-2': ['분수의 덧셈과 뺄셈', '삼각형', '소수의 덧셈과 뺄셈', '사각형', '막대그래프', '다각형'],
    '5-1': ['자연수의 혼합 계산', '약수와 배수', '규칙과 대응', '약분과 통분', '분수의 덧셈과 뺄셈', '다각형의 둘레와 넓이'],
    '5-2': ['수의 범위와 어림하기', '분수의 곱셈', '합동과 대칭', '소수의 곱셈', '직육면체', '평균과 가능성'],
    '6-1': ['분수의 나눗셈', '각기둥과 각뿔', '소수의 나눗셈', '비와 비율', '여러 가지 그래프', '직육면체의 부피와 겉넓이'],
    '6-2': ['분수의 나눗셈', '공간과 입체', '소수의 나눗셈', '비례식과 비례배분', '원의 넓이', '원기둥, 원뿔, 구'],
  };
  const DEFAULT_TERM = '2-2';

  const BADGES = [
    { id: 'b3', icon: '🌱', name: '새싹 성실상', desc: '3일 연속 공부', test: function (s) { return s.longest >= 3; } },
    { id: 'b7', icon: '⭐', name: '반짝 성실상', desc: '7일 연속 공부', test: function (s) { return s.longest >= 7; } },
    { id: 'b14', icon: '🏆', name: '황금 성실상', desc: '14일 연속 공부', test: function (s) { return s.longest >= 14; } },
    { id: 'b30', icon: '👑', name: '성실왕 대상', desc: '30일 연속 공부', test: function (s) { return s.longest >= 30; } },
    { id: 'b10d', icon: '📚', name: '꾸준 성실상', desc: '총 10일 공부', test: function (s) { return s.studyDays >= 10; } },
    { id: 'b1p', icon: '🎉', name: '성실상 완주상', desc: '성실상판 1장 완성', test: function (s) { return s.panelsDone >= 1; } },
  ];

  const SPINE_COLORS = [
    { name: '딥그린', bg: '#1E3D2E', fg: '#FCF6E8', stripe: '#F6DA7F' },
    { name: '머스타드', bg: '#D9A93C', fg: '#1E3D2E', stripe: '#FCF6E8' },
    { name: '세이지', bg: '#4F7A64', fg: '#FCF6E8', stripe: '#F6DA7F' },
    { name: '테라코타', bg: '#B5654A', fg: '#FCF6E8', stripe: '#F6DA7F' },
    { name: '올리브', bg: '#6B7A3A', fg: '#FCF6E8', stripe: '#FCF6E8' },
    { name: '크림브라운', bg: '#C9B58C', fg: '#1E3D2E', stripe: '#1E3D2E' },
  ];

  const COVER_STYLES = {
    math: { c1: '#1E3D2E', fg: '#FCF6E8' },
    korean: { c1: '#D9A93C', fg: '#1E3D2E' },
    english: { c1: '#B5654A', fg: '#FCF6E8' },
    science: { c1: '#4F7A64', fg: '#FCF6E8' },
  };

  const BINGO_CHALLENGES = [
    { short: '그림책 1권', full: '그림책 한 권 읽기' },
    { short: '동시·시집', full: '동시나 시집 한 편 읽기' },
    { short: '전래동화', full: '전래동화 한 권 읽기' },
    { short: '과학·자연', full: '과학·자연 책 한 권 읽기' },
    { short: '추천도서', full: '추천도서 한 권 읽기' },
    { short: '영어 그림책', full: '영어 책 한 권 읽기' },
    { short: '시리즈 2권', full: '같은 시리즈 두 권 읽기' },
    { short: '가족과 함께', full: '가족과 함께 한 권 읽기' },
    { short: '자유 한 권', full: '아무 책이나 한 권 읽기' },
  ];
  const BINGO_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

  /* 추천도서 — work/kids-reading-log 데이터(한글 42권·영어 AR 60권)에서 고른 대표 20권 */
  const REC_BOOKS = [
    // 한글 추천 10권
    { id: 'ko-1', lang: 'ko', title: '구름빵', author: '백희나', level: '유아~초1', why: '구름을 빚어 비를 만드는 남매의 판타지. 글보다 그림이 먼저 말을 걸어요.' },
    { id: 'ko-15', lang: 'ko', title: '강아지 똥', author: '권정생', level: '초1~2', why: '강아지 똥이 민들레 꽃으로 피어나는, 작은 것의 소중함을 담은 이야기.' },
    { id: 'ko-20', lang: 'ko', title: '책 먹는 여우', author: '프란치스카 비어만', level: '초1~2', why: '책을 먹으면 똑똑해진다는 설정이 유쾌한, 책을 좋아하게 만드는 대표작.' },
    { id: 'ko-21', lang: 'ko', title: '만복이네 떡집', author: '김리리', level: '초1~2', why: '말썽꾸러기 만복이가 떡을 통해 달라져요. 시리즈로 이어지는 첫 권.' },
    { id: 'ko-23', lang: 'ko', title: '나쁜 어린이 표', author: '황선미', level: '초1~2', why: '벌점표를 통해 아이 마음을 들여다봐요. 교실에서 겪는 일을 그대로 담았어요.' },
    { id: 'ko-25', lang: 'ko', title: '아홉 살 마음 사전', author: '박성우', level: '초3~4', why: '마음에 이름을 붙여 주는 사전. 자기 감정을 말로 표현하는 연습이 돼요.' },
    { id: 'ko-31', lang: 'ko', title: '시간 가게', author: '이나영', level: '초3~4', why: '남는 시간을 파는 가게라는 설정이 강렬해요. 시간과 선택의 의미를 생각하게 해요.' },
    { id: 'ko-26', lang: 'ko', title: '긴긴밤', author: '루리', level: '초5~6', why: '알을 지고 길을 떠나는 코뿔소의 이야기. 짧지만 오래 남는 문장으로 고학년 필독서가 됐어요.' },
    { id: 'ko-27', lang: 'ko', title: '푸른 사자 와니니', author: '이현', level: '초5~6', why: '혼자 살아남은 암사자 와니니의 성장. 권력과 책임을 아이 눈높이에서 다뤄요.' },
    { id: 'ko-28', lang: 'ko', title: '마당을 나온 암탉', author: '황선미', level: '초5~6', why: '꿈을 품은 암탉 잎싹의 자유. 교과서에도 실린 한국 아동문학의 대표작.' },
    // 영어 AR 1~4점대 10권
    { id: 'en-9021', lang: 'en', title: 'Green Eggs and Ham', author: 'Dr. Seuss', level: 'AR 1.5', why: '쓸 수 있는 단어가 50개뿐인데 끝까지 가요. "먹어 봐야 안다"는 메시지까지 남아요.' },
    { id: 'en-101305', lang: 'en', title: 'Hi! Fly Guy', author: 'Tedd Arnold', level: 'AR 1.5', why: '파리와 소년의 친구 맺기. 챕터북으로 넘어가기 전 가장 인기 있는 시리즈 1권.' },
    { id: 'en-154280', lang: 'en', title: 'Pete the Cat: I Love My White Shoes', author: 'Eric Litwin', level: 'AR 1.5', why: "신발이 더러워져도 'It's all good'. 낙관과 리듬을 같이 배워요." },
    { id: 'en-330', lang: 'en', title: 'Nate the Great', author: 'Marjorie Weinman Sharmat', level: 'AR 2.0', why: '사라진 그림을 찾는 소년 탐정. 추리 구조가 아이를 끝까지 붙잡아요.' },
    { id: 'en-6107', lang: 'en', title: 'The Cat in the Hat', author: 'Dr. Seuss', level: 'AR 2.1', why: '비 오는 날의 소동. 2점대 첫 챕터북으로 가장 많이 권하는 책이에요.' },
    { id: 'en-6311', lang: 'en', title: 'Dinosaurs Before Dark', author: 'Mary Pope Osborne', level: 'AR 2.6', why: '매직 트리 하우스 1권. 이 한 권으로 시리즈를 스스로 읽게 되는 입구.' },
    { id: 'en-6116', lang: 'en', title: 'Frog and Toad Are Friends', author: 'Arnold Lobel', level: 'AR 2.9', why: '우정의 고전. 짧은 에피소드 다섯 편이라 하루 하나씩 읽기 좋아요.' },
    { id: 'en-150437', lang: 'en', title: 'The One and Only Ivan', author: 'Katherine Applegate', level: 'AR 3.6', why: '유리벽 안 고릴라의 목소리. 시적인 문장으로 오래 남는 감동.' },
    { id: 'en-5011', lang: 'en', title: 'Fantastic Mr. Fox', author: 'Roald Dahl', level: 'AR 4.1', why: '여우 대 농부들. Dahl 작품 중 가장 짧고 빠른 4점대.' },
    { id: 'en-19', lang: 'en', title: "Charlotte's Web", author: 'E.B. White', level: 'AR 4.4', why: '거미와 돼지의 우정. 4점대에서 본격 문학으로 넘어가는 기준점.' },
  ];
  const READING_LOG_URL = 'https://hellobaniel-boop.github.io/kids-reading-log/';

  const TAB_DEFS = [
    { id: 'daily', label: '일별 체크', icon: 'daily' },
    { id: 'calendar', label: '월별 달력', icon: 'calendar' },
    { id: 'shelf', label: '책장', icon: 'shelf' },
    { id: 'stamp', label: '성실상', icon: 'stamp' },
    { id: 'reading', label: '독서', icon: 'reading' },
    { id: 'wrong', label: '오답', icon: 'wrong' },
  ];

  const ICONS = {
    daily: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.3 12.4l2.4 2.4 5-5.3"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2M14 17h2"/></svg>',
    shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 4h4v16h-4zM10.3 6.5h3.6V20h-3.6zM15.8 3.5h3.4V20h-3.4z"/><path d="M2.5 20h19"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M9 17.5h6l-.6-3.5c1.8-1 2.8-2.8 2.8-4.8A5.2 5.2 0 0 0 12 4a5.2 5.2 0 0 0-5.2 5.2c0 2 1 3.8 2.8 4.8L9 17.5z"/></svg>',
    reading: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7.5 4.5 4.5 4.5v13c3 0 5.5.5 7.5 2 2-1.5 4.5-2 7.5-2v-13c-3 0-5.5.5-7.5 2z"/><path d="M12 6.5v13"/></svg>',
    wrong: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l8.8-8.8"/><path d="M14.8 3.6l1.6 3.1 3.5.5-2.5 2.5.6 3.5-3.2-1.7-3.1 1.7.6-3.5-2.5-2.5 3.4-.5z"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L13.8 2h-4l-.6 2.9A7.6 7.6 0 0 0 6.6 6.4l-2.4-1-2 3.5 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.5 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.6 2.9h4l.6-2.9a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.5z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  };

  const HERO_LEAF = '<svg class="hero-leaf" viewBox="0 0 200 200" fill="none" aria-hidden="true"><path d="M18 182C62 142 98 104 176 24" stroke="#FCF6E8" stroke-width="3" stroke-linecap="round"/><g fill="#FCF6E8"><ellipse cx="72" cy="122" rx="27" ry="9" transform="rotate(-38 72 122)"/><ellipse cx="96" cy="142" rx="27" ry="9" transform="rotate(28 96 142)"/><ellipse cx="108" cy="92" rx="27" ry="9" transform="rotate(-38 108 92)"/><ellipse cx="132" cy="112" rx="27" ry="9" transform="rotate(28 132 112)"/><ellipse cx="142" cy="62" rx="27" ry="9" transform="rotate(-38 142 62)"/><ellipse cx="166" cy="82" rx="27" ry="9" transform="rotate(28 166 82)"/><ellipse cx="176" cy="32" rx="24" ry="8" transform="rotate(-42 176 32)"/></g></svg>';

  /* ------------------------------------------------------------------ *
   *  2. Date helpers (local time)
   * ------------------------------------------------------------------ */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toYMD(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fromYMD(s) { const p = String(s || '').split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function todayYMD() { return toYMD(new Date()); }
  function addDays(ymd, n) { const d = fromYMD(ymd); d.setDate(d.getDate() + n); return toYMD(d); }
  function diffDays(a, b) { return Math.round((fromYMD(a) - fromYMD(b)) / 86400000); }
  function weekdayIdx(ymd) { return fromYMD(ymd).getDay(); }
  function isValidYMD(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(fromYMD(s).getTime()); }
  function fmtDate(ymd) { const d = fromYMD(ymd); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
  function fmtShort(ymd) { const d = fromYMD(ymd); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function monthOf(ymd) { return String(ymd).slice(0, 7); }
  function ymLabel(ym) { const p = ym.split('-'); return p[0] + '년 ' + Number(p[1]) + '월'; }
  function shiftYM(ym, delta) { const p = ym.split('-').map(Number); const d = new Date(p[0], p[1] - 1 + delta, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
  function monthGrid(ym) {
    const p = ym.split('-').map(Number);
    const firstDow = new Date(p[0], p[1] - 1, 1).getDay();
    const out = [];
    for (let i = 0; i < 42; i++) out.push(toYMD(new Date(p[0], p[1] - 1, 1 - firstDow + i)));
    return out;
  }
  function weekStart(ymd) { const dow = weekdayIdx(ymd); return addDays(ymd, -((dow + 6) % 7)); } // Monday
  function weekDays(anchor) { const s = weekStart(anchor); return Array.from({ length: 7 }, function (_, i) { return addDays(s, i); }); }
  function ddayInfo(goalDate) {
    if (!isValidYMD(goalDate)) return { label: 'D-?', days: null };
    const n = diffDays(goalDate, todayYMD());
    if (n === 0) return { label: 'D-DAY', days: 0 };
    if (n > 0) return { label: 'D-' + n, days: n };
    return { label: 'D+' + Math.abs(n), days: n };
  }
  function fmtClock(sec) { sec = Math.max(0, Math.floor(sec)); const m = Math.floor(sec / 60), s = sec % 60; return pad2(m) + ':' + pad2(s); }
  function fmtMin(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    if (sec <= 0) return '0분';
    if (sec < 60) return '1분 미만';
    return Math.round(sec / 60) + '분';
  }
  function fmtMinShort(sec) {
    sec = Math.max(0, sec || 0);
    if (sec <= 0) return '';
    return Math.max(1, Math.round(sec / 60)) + '분';
  }

  /* ------------------------------------------------------------------ *
   *  3. State
   * ------------------------------------------------------------------ */
  function uid(prefix) { return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); }

  function defaultCurriculum() {
    const c = { selectedTerm: DEFAULT_TERM, terms: {} };
    TERMS.forEach(function (t) {
      const units = MATH_UNITS[t].map(function () { return false; });
      c.terms[t] = { units: units, done: false };
    });
    // 1학년 과정은 이미 마친 상태로 기본 제공
    ['1-1', '1-2'].forEach(function (t) { c.terms[t] = { units: MATH_UNITS[t].map(function () { return true; }), done: true }; });
    return c;
  }

  function defaultState() {
    return {
      version: 1,
      profile: {
        appTitle: '투아이 배움 노트',
        childName: '율토끼',
        gradeLabel: '초등 2학년 과정',
        goalTitle: '수학 2학년 마스터하기',
        goalDate: '2027-07-31',
        dailyGoal: 7,
      },
      days: {},
      books: [],
      stamps: { cells: [], archive: [], panelsDone: 0, rewardMemo: '' },
      reading: [],
      wrong: [],
      schedule: {
        mon: ['영어', '피아노', '미술', '바둑'],
        tue: ['영어', '피아노', '미술'],
        wed: ['논술', '피아노'],
        thu: ['영어', '피아노'],
        fri: ['피아노', '바이올린'],
      },
      curriculum: defaultCurriculum(),
      timer: { date: null, targetSec: 600, remainingSec: 600, running: false, lastTick: null },
      stats: { maxStreak: 0 },
      bingo: { cells: Array.from({ length: 9 }, function () { return { stamp: null, readId: null }; }) },
      mission: defaultMissionState(),
      meta: { createdAt: todayYMD(), updatedAt: todayYMD() },
    };
  }

  function normalize(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const s = base;
    if (raw.profile && typeof raw.profile === 'object') Object.assign(s.profile, raw.profile);
    s.profile.dailyGoal = Math.max(1, Math.min(20, Number(s.profile.dailyGoal) || 7));
    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach(function (k) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
        const d = raw.days[k] || {};
        s.days[k] = {
          done: (d.done && typeof d.done === 'object') ? d.done : {},
          studySec: Math.max(0, Number(d.studySec) || 0),
          vocab: Math.max(0, Math.round(Number(d.vocab) || 0)),
          mode: (d.mode === 'one' || d.mode === 'rest') ? d.mode : 'normal',
          memo: typeof d.memo === 'string' ? d.memo : '',
          photos: Array.isArray(d.photos) ? d.photos.filter(function (p) { return typeof p === 'string'; }) : [],
          doubleStamp: !!d.doubleStamp,
        };
      });
    }
    if (Array.isArray(raw.books)) {
      s.books = raw.books.filter(function (b) { return b && typeof b === 'object' && b.title; }).map(function (b) {
        return {
          id: b.id || uid('bk'),
          title: String(b.title),
          subject: SUBJECTS[b.subject] ? b.subject : 'math',
          area: (typeof b.area === 'string' && b.area) ? b.area : SUBJECTS[b.subject || 'math'].areas[0],
          status: (b.status === 'active' || b.status === 'done') ? b.status : 'waiting',
          coverUrl: typeof b.coverUrl === 'string' ? b.coverUrl : '',
          coverImg: typeof b.coverImg === 'string' ? b.coverImg : '',
          color: (typeof b.color === 'string' && b.color) ? b.color : 'auto',
          createdAt: isValidYMD(b.createdAt) ? b.createdAt : todayYMD(),
        };
      });
    }
    if (raw.stamps && typeof raw.stamps === 'object') {
      s.stamps.cells = Array.isArray(raw.stamps.cells) ? raw.stamps.cells.filter(function (c) { return c && (c.type === 'day' || c.type === 'double' || c.type === 'bonus' || c.type === 'mission'); }).map(function (c) { return c.type === 'mission' ? Object.assign({}, c, { date: isValidYMD(c.date) ? c.date : todayYMD(), title: typeof c.title === 'string' ? c.title : '' }) : c; }) : [];
      s.stamps.archive = Array.isArray(raw.stamps.archive) ? raw.stamps.archive : [];
      s.stamps.panelsDone = Math.max(0, Number(raw.stamps.panelsDone) || 0);
      s.stamps.rewardMemo = typeof raw.stamps.rewardMemo === 'string' ? raw.stamps.rewardMemo : '';
    }
    if (Array.isArray(raw.reading)) {
      s.reading = raw.reading.filter(function (r) { return r && typeof r === 'object' && r.title; }).map(function (r) {
        return {
          id: r.id || uid('rd'),
          title: String(r.title),
          count: Math.max(1, Math.round(Number(r.count) || 1)),
          date: isValidYMD(r.date) ? r.date : todayYMD(),
          photo: typeof r.photo === 'string' ? r.photo : '',
          createdAt: r.createdAt || null,
        };
      });
    }
    if (Array.isArray(raw.wrong)) {
      s.wrong = raw.wrong.filter(function (w) { return w && typeof w === 'object'; }).map(function (w) {
        return {
          id: w.id || uid('wr'),
          subject: SUBJECTS[w.subject] ? w.subject : 'math',
          memo: typeof w.memo === 'string' ? w.memo : '',
          photo: typeof w.photo === 'string' ? w.photo : '',
          createdAt: isValidYMD(w.createdAt) ? w.createdAt : todayYMD(),
          reviewed: !!w.reviewed,
          reviewedAt: isValidYMD(w.reviewedAt) ? w.reviewedAt : null,
        };
      });
    }
    if (raw.schedule && typeof raw.schedule === 'object') {
      SCHEDULE_KEYS.forEach(function (k) {
        if (Array.isArray(raw.schedule[k])) s.schedule[k] = raw.schedule[k].map(String).filter(Boolean);
      });
    }
    if (raw.curriculum && raw.curriculum.terms && typeof raw.curriculum.terms === 'object') {
      TERMS.forEach(function (t) {
        const rt = raw.curriculum.terms[t];
        if (rt && Array.isArray(rt.units)) {
          s.curriculum.terms[t] = { units: MATH_UNITS[t].map(function (_, i) { return !!rt.units[i]; }), done: !!rt.done };
        }
      });
      if (TERMS.indexOf(raw.curriculum.selectedTerm) >= 0) s.curriculum.selectedTerm = raw.curriculum.selectedTerm;
    }
    if (raw.timer && typeof raw.timer === 'object') {
      const t = raw.timer;
      const target = Math.max(60, Math.round(Number(t.targetSec) || 600));
      s.timer = {
        date: isValidYMD(t.date) ? t.date : null,
        targetSec: target,
        remainingSec: Math.max(0, Math.min(target, Math.round(Number(t.remainingSec) >= 0 ? Number(t.remainingSec) : target))),
        running: !!t.running,
        lastTick: Number(t.lastTick) || null,
      };
    }
    if (raw.stats && typeof raw.stats === 'object') s.stats.maxStreak = Math.max(0, Number(raw.stats.maxStreak) || 0);
    if (raw.bingo && Array.isArray(raw.bingo.cells)) {
      s.bingo.cells = Array.from({ length: 9 }, function (_, i) {
        const c = raw.bingo.cells[i];
        if (c && typeof c === 'object') return { stamp: isValidYMD(c.stamp) ? c.stamp : null, readId: (typeof c.readId === 'string' && c.readId) ? c.readId : null };
        return { stamp: null, readId: null };
      });
    }
    if (raw.mission && typeof raw.mission === 'object') {
      const rm = raw.mission;
      s.mission.sound = rm.sound !== false;
      s.mission.voice = rm.voice !== false;
      if (Array.isArray(rm.missions)) {
        s.mission.missions = rm.missions.filter(function (m) {
          return m && typeof m === 'object' && /^\d{2}:\d{2}$/.test(String(m.time || ''));
        }).slice(0, 30).map(function (m) {
          const t2 = String(m.time);
          const hh = Math.min(23, Number(t2.slice(0, 2)) || 0), mm = Math.min(59, Number(t2.slice(3, 5)) || 0);
          return {
            id: (typeof m.id === 'string' && m.id) ? m.id : uid('ms'),
            time: pad2(hh) + ':' + pad2(mm),
            title: String(m.title || '공부 미션').slice(0, 30),
            icon: (typeof m.icon === 'string' && m.icon.trim()) ? m.icon.trim().slice(0, 4) : '🌟',
            minutes: Math.max(1, Math.min(120, Math.round(Number(m.minutes) || 10))),
            on: m.on !== false,
          };
        });
      }
      if (rm.done && typeof rm.done === 'object') {
        Object.keys(rm.done).forEach(function (k) {
          if (!isValidYMD(k) || !rm.done[k] || typeof rm.done[k] !== 'object') return;
          const entry = {};
          Object.keys(rm.done[k]).forEach(function (id) {
            const v = rm.done[k][id];
            if (v && typeof v === 'object') entry[id] = { at: String(v.at || '').slice(0, 5), title: String(v.title || '').slice(0, 30), minutes: Math.max(0, Number(v.minutes) || 0) };
          });
          if (Object.keys(entry).length) s.mission.done[k] = entry;
        });
      }
      if (rm.lastFired && typeof rm.lastFired === 'object') {
        Object.keys(rm.lastFired).forEach(function (id) { if (isValidYMD(rm.lastFired[id])) s.mission.lastFired[id] = rm.lastFired[id]; });
      }
    }
    if (raw.meta) s.meta = Object.assign(s.meta, raw.meta);
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalize(JSON.parse(raw));
    } catch (e) {
      console.warn('저장된 기록을 읽지 못했어요:', e);
      return defaultState();
    }
  }

  let state = loadState();
  let saveWarned = false;
  function save() {
    state.meta = state.meta || {};
    state.meta.updatedAt = todayYMD();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      if (!saveWarned) { saveWarned = true; showToast('⚠️ 저장 공간이 부족해요. 사진을 줄이거나 백업 후 정리해 주세요.'); }
      return false;
    }
  }

  /* ------------------------------------------------------------------ *
   *  4. Derived getters
   * ------------------------------------------------------------------ */
  function bookById(id) { for (let i = 0; i < state.books.length; i++) if (state.books[i].id === id) return state.books[i]; return null; }
  function peekDay(ymd) { return state.days[ymd] || null; }
  function ensureDay(ymd) {
    if (!state.days[ymd]) state.days[ymd] = { done: {}, studySec: 0, vocab: 0, mode: 'normal', memo: '', photos: [], doubleStamp: false };
    const d = state.days[ymd];
    if (!d.done) d.done = {};
    if (!Array.isArray(d.photos)) d.photos = [];
    return d;
  }
  function doneIds(ymd) {
    const d = state.days[ymd];
    if (!d || !d.done) return [];
    return Object.keys(d.done).filter(function (id) { return !!bookById(id); });
  }
  function doneCount(ymd) { return doneIds(ymd).length; }
  function isDoneOn(ymd, id) { const d = state.days[ymd]; return !!(d && d.done && d.done[id]); }
  function dayMode(ymd) { const d = state.days[ymd]; return d ? d.mode : 'normal'; }
  function goalFor(ymd) {
    const m = dayMode(ymd);
    if (m === 'one') return 1;
    return Math.max(1, Number(state.profile.dailyGoal) || 7);
  }
  function lastDoneMap() {
    const map = {};
    Object.keys(state.days).forEach(function (ymd) {
      const d = state.days[ymd];
      if (!d || !d.done) return;
      Object.keys(d.done).forEach(function (id) { if (!map[id] || ymd > map[id]) map[id] = ymd; });
    });
    return map;
  }
  function bookStaleDays(book, ldMap) {
    const last = ldMap[book.id];
    if (last) return diffDays(todayYMD(), last);
    return diffDays(todayYMD(), book.createdAt || todayYMD());
  }
  function isStale(book, ldMap) {
    if (book.status !== 'active') return false;
    return bookStaleDays(book, ldMap || lastDoneMap()) >= 7;
  }

  function allTimeBySubject() {
    const out = { math: 0, korean: 0, english: 0, science: 0 };
    Object.keys(state.days).forEach(function (ymd) {
      const d = state.days[ymd];
      if (!d || !d.done) return;
      Object.keys(d.done).forEach(function (id) { const b = bookById(id); if (b) out[b.subject] = (out[b.subject] || 0) + 1; });
    });
    return out;
  }

  function readingTotal() { return state.reading.reduce(function (a, r) { return a + (Number(r.count) || 0); }, 0); }
  function readingMonth(ym) { return state.reading.filter(function (r) { return monthOf(r.date) === ym; }).reduce(function (a, r) { return a + (Number(r.count) || 0); }, 0); }
  function readingOn(ymd) { return state.reading.filter(function (r) { return r.date === ymd; }).reduce(function (a, r) { return a + (Number(r.count) || 0); }, 0); }

  function wrongPendingCount() { return state.wrong.filter(function (w) { return !w.reviewed; }).length; }

  function qualifies(ymd) {
    const d = state.days[ymd];
    if (!d) return false;
    if (d.mode === 'rest') return true;
    return doneIds(ymd).length > 0;
  }
  function streakInfo() {
    const t = todayYMD();
    let p = qualifies(t) ? t : addDays(t, -1);
    let cur = 0;
    let guard = 0;
    while (qualifies(p) && guard < 3650) { cur++; p = addDays(p, -1); guard++; }
    const all = Object.keys(state.days).filter(qualifies).sort();
    let longest = 0, run = 0, prev = null;
    all.forEach(function (d) {
      if (prev && diffDays(d, prev) === 1) run++; else run = 1;
      if (run > longest) longest = run;
      prev = d;
    });
    return { current: cur, longest: Math.max(longest, cur) };
  }
  function recomputeMaxStreak() {
    const info = streakInfo();
    if (info.longest > (state.stats.maxStreak || 0)) state.stats.maxStreak = info.longest;
  }

  function studyDaysCount() {
    const set = new Set();
    const all = (state.stamps.archive || []).reduce(function (a, p) { return a.concat(p.cells || []); }, []).concat(state.stamps.cells || []);
    all.forEach(function (c) { if (c && c.type === 'day' && c.date) set.add(c.date); });
    return set.size;
  }
  function badgeSnapshot() {
    const st = streakInfo();
    return { longest: Math.max(st.longest, state.stats.maxStreak || 0), studyDays: studyDaysCount(), panelsDone: state.stamps.panelsDone || 0 };
  }

  function totalStamps() { return (state.stamps.panelsDone || 0) * 20 + (state.stamps.cells ? state.stamps.cells.length : 0); }

  function areaCounts(rangeMonth) {
    const out = {};
    AREAS.forEach(function (a) { out[a.key] = 0; });
    Object.keys(state.days).forEach(function (ymd) {
      if (rangeMonth && monthOf(ymd) !== rangeMonth) return;
      const d = state.days[ymd];
      if (!d || !d.done) return;
      Object.keys(d.done).forEach(function (id) {
        const b = bookById(id);
        if (!b) return;
        const area = (SUBJECTS[b.subject].areas.indexOf(b.area) >= 0) ? b.area : SUBJECTS[b.subject].areas[0];
        const key = b.subject + '|' + area;
        if (out[key] === undefined) out[key] = 0;
        out[key]++;
      });
    });
    return out;
  }

  function bingoLines(cells) {
    const lines = [];
    BINGO_LINES.forEach(function (line, idx) {
      if (line.every(function (i) { return cells[i] && cells[i].stamp; })) lines.push(idx);
    });
    return lines;
  }

  /* ------------------------------------------------------------------ *
   *  5. UI state & small helpers
   * ------------------------------------------------------------------ */
  const ui = {
    tab: 'daily',
    selectedDate: todayYMD(),
    bookFilter: 'all',
    areaFilter: 'all',
    calMonth: todayYMD().slice(0, 7),
    calSel: todayYMD(),
    graphRange: 'all',
    shelfMode: 'cover',
    shelfSubject: 'all',
    shelfQuery: '',
    readMonth: todayYMD().slice(0, 7),
    readDate: null,
    recFilter: 'ko',
    wrongReview: 'all',
    wrongSubject: 'all',
    missionBoard: false,
    missionPop: null,
    missionFocus: null,
  };
  let modal = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function escAttr(s) { return esc(s).replace(/\n/g, ' '); }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); }

  function showToast(msg) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(function () { el.classList.add('is-out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260); }, 2400);
  }

  function confetti(n) {
    const root = document.getElementById('confetti-root');
    if (!root) return;
    const colors = ['#1E3D2E', '#F6DA7F', '#3A6B52', '#B5654A', '#FCF6E8', '#C9962C'];
    const count = n || 26;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.25) + 's';
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      if (i % 3 === 0) p.style.borderRadius = '50%';
      root.appendChild(p);
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 2100);
    }
  }

  function compressImageFile(file, maxSide, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('이미지 파일만 올릴 수 있어요')); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        try {
          let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          const scale = Math.min(1, (maxSide || 1000) / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#FCF6E8'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let q = quality || 0.72;
          let data = c.toDataURL('image/jpeg', q);
          let tries = 0;
          while (data.length > 420000 && tries < 4) { q = Math.max(0.4, q - 0.1); data = c.toDataURL('image/jpeg', q); tries++; }
          resolve(data);
        } catch (err) { reject(err); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 읽지 못했어요')); };
      img.src = url;
    });
  }

  function readFileText(file) {
    return new Promise(function (resolve, reject) {
      const fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject(new Error('파일을 읽지 못했어요')); };
      fr.readAsText(file);
    });
  }

  /* ------------------------------------------------------------------ *
   *  6. Root render
   * ------------------------------------------------------------------ */
  function renderAll() {
    renderHero();
    renderTabbar();
    renderTabContent();
    renderModal();
    renderMissionBoard();
    renderMissionPop();
  }

  function renderHero() {
    const el = document.getElementById('hero');
    if (!el) return;
    const t = todayYMD();
    const p = state.profile;
    const st = streakInfo();
    const bySub = allTimeBySubject();
    const dd = ddayInfo(p.goalDate);
    const wdays = weekDays(t);
    const todayCount = doneCount(t);
    const todayGoal = goalFor(t);
    const selTerm = state.curriculum.selectedTerm;
    const termUnits = state.curriculum.terms[selTerm].units;
    const termDone = termUnits.filter(Boolean).length;

    const strip = wdays.map(function (ymd) {
      const dow = weekdayIdx(ymd);
      const isToday = ymd === t;
      const isSel = ymd === ui.selectedDate;
      const rest = dayMode(ymd) === 'rest' && (state.days[ymd] && (state.days[ymd].mode === 'rest'));
      const cnt = doneCount(ymd);
      let mark = '';
      if (rest) mark = '<span aria-hidden="true">🌿</span>';
      else if (cnt > 0) mark = '<span class="wd-dot"></span>';
      else if (dow >= 1 && dow <= 5 && (state.schedule[SCHEDULE_KEYS[dow - 1]] || []).length) mark = '<span class="wd-ring"></span>';
      else mark = '';
      return '<button type="button" class="wday' + (dow === 0 || dow === 6 ? ' is-weekend' : '') + (isToday ? ' is-today' : '') + (isSel ? ' is-sel' : '') + '" data-action="go-day" data-date="' + ymd + '" aria-label="' + escAttr(fmtDate(ymd) + ' 기록 보기') + '">' +
        '<span class="wd-label">' + WD[dow] + '</span>' +
        '<span class="wd-num">' + fromYMD(ymd).getDate() + '</span>' +
        '<span class="wd-mark">' + mark + '</span></button>';
    }).join('');

    el.innerHTML =
      HERO_LEAF + HERO_LEAF.replace('hero-leaf', 'hero-leaf-2') +
      '<div class="hero-inner">' +
        '<div class="hero-top">' +
          '<div class="brand">' +
            '<button type="button" class="brand-mark" data-action="open-profile" aria-label="프로필 편집">' +
              '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5h6.2c1.4 0 2.4.9 2.4 2.2v11.8c0-1.1-.9-1.9-2.1-1.9H5V4.5z" fill="#1E3D2E"/><path d="M19 4.5h-3.4c-.6 0-1 .4-1 1v12.9c.5-.5 1.2-.8 2-1H19V4.5z" fill="#3A6B52"/><path d="M16.8 2.6l.7 1.4 1.5.2-1.1 1 .3 1.5-1.4-.7-1.4.7.3-1.5-1.1-1 1.5-.2z" fill="#1E3D2E"/></svg>' +
            '</button>' +
            '<div class="brand-text">' +
              '<button type="button" class="brand-title" data-action="open-profile" aria-label="앱 이름과 아이 정보 바꾸기">' +
                '<span class="bt-text">' + esc(p.appTitle || '투아이 배움 노트') + '</span>' + ICONS.pencil.replace('<svg ', '<svg class="edit-ico" ') +
              '</button>' +
              '<button type="button" class="brand-sub" data-action="open-profile" aria-label="아이 이름과 학년 바꾸기">' +
                '<b>' + esc(p.childName || '우리 아이') + '</b> · ' + esc(p.gradeLabel || '초등 과정') + ICONS.pencil.replace('<svg ', '<svg class="edit-ico" ') +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div class="hero-actions">' +
            '<button type="button" class="hero-mission-btn" data-action="open-mission-board" aria-label="거실 미션 보드 열기">📺 거실 미션</button>' +
            '<button type="button" class="hero-icon-btn" data-action="open-settings" aria-label="설정과 백업">' + ICONS.gear + '</button>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="strip-cap">' +
            '<div class="streak-pill" title="🌿 쉬는 날에도 연속 도전 일수가 이어져요">🌿 연속 도전 <b>' + st.current + '</b>일</div>' +
            '<span class="cap-r">✓ 오늘 <b>' + todayCount + '</b> / ' + (dayMode(t) === 'rest' ? '쉬는 날' : todayGoal + '권') + '</span></div>' +
          '<div class="week-strip">' + strip + '</div>' +
        '</div>' +
        '<div class="hero-stats">' +
          '<div class="hstat"><span class="hl">수학 누적</span><span class="hv">' + bySub.math + '<small>권</small></span></div>' +
          '<div class="hstat"><span class="hl">국어 누적</span><span class="hv">' + bySub.korean + '<small>권</small></span></div>' +
          '<div class="hstat"><span class="hl">영어 누적</span><span class="hv">' + bySub.english + '<small>권</small></span></div>' +
        '</div>' +
        '<button type="button" class="dday-bar" data-action="open-dday" aria-label="D-Day 목표와 초등 수학 과정 로드맵 열기">' +
          '<span class="dday-chip">' + dd.label + '</span>' +
          '<span class="dday-goal">' + esc(p.goalTitle || '목표를 정해 보세요') + '</span>' +
          '<span class="dday-prog">' + esc(selTerm) + ' 과정 · ' + termDone + '/' + termUnits.length + ICONS.chev + '</span>' +
        '</button>' +
      '</div>';
  }

  function renderTabbar() {
    const el = document.getElementById('tabbar');
    if (!el) return;
    el.innerHTML = TAB_DEFS.map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (ui.tab === t.id) + '" class="tab-btn' + (ui.tab === t.id ? ' is-active' : '') + '" data-action="set-tab" data-tab="' + t.id + '">' +
        ICONS[t.icon] + '<span class="tb-label">' + t.label + '</span></button>';
    }).join('');
  }

  function renderTabContent() {
    const el = document.getElementById('tab-content');
    if (!el) return;
    el.setAttribute('aria-label', (TAB_DEFS.find(function (t) { return t.id === ui.tab; }) || {}).label || '');
    if (ui.tab === 'daily') el.innerHTML = renderDaily();
    else if (ui.tab === 'calendar') el.innerHTML = renderCalendar();
    else if (ui.tab === 'shelf') el.innerHTML = renderShelf();
    else if (ui.tab === 'stamp') el.innerHTML = renderStamp();
    else if (ui.tab === 'reading') el.innerHTML = renderReading();
    else if (ui.tab === 'wrong') el.innerHTML = renderWrong();
  }

  /* ------------------------------------------------------------------ *
   *  7. Tab: 일별 체크
   * ------------------------------------------------------------------ */
  function timerRemainingSec() {
    const tm = state.timer;
    if (!tm) return 0;
    if (!tm.running) return tm.remainingSec;
    const elapsed = Math.floor((Date.now() - (tm.lastTick || Date.now())) / 1000);
    return Math.max(0, tm.remainingSec - elapsed);
  }
  function timerElapsedSec() {
    const tm = state.timer;
    return Math.max(0, tm.targetSec - timerRemainingSec());
  }
  function timerIsPaused() { const tm = state.timer; return !tm.running && tm.remainingSec < tm.targetSec && tm.remainingSec > 0; }

  function renderDaily() {
    const ymd = ui.selectedDate;
    const t = todayYMD();
    const d = peekDay(ymd) || { done: {}, studySec: 0, vocab: 0, mode: 'normal', memo: '', photos: [] };
    const mode = d.mode || 'normal';
    const cnt = doneCount(ymd);
    const goal = goalFor(ymd);
    const pct = mode === 'rest' ? 0 : Math.min(100, Math.round((cnt / goal) * 100));
    const isToday = ymd === t;
    const dow = weekdayIdx(ymd);
    const p = state.profile;

    /* ---- tile 01: goal + timer ---- */
    let banner = '';
    if (mode === 'rest') banner = '<div class="goal-banner rest">🌿 오늘은 쉬는 날 — 푹 쉬어도 연속 도전은 이어져요</div>';
    else if (cnt >= goal) banner = '<div class="goal-banner celebrate">🎉 목표 달성! ' + cnt + '권 완료 — 정말 잘했어요!</div>';
    else if (mode === 'one') banner = '<div class="goal-banner one">⚡ 딱 1개만 하는 날 — 1권만 풀면 오늘 목표 달성!</div>';

    const tm = state.timer;
    const rem = timerRemainingSec();
    const paused = timerIsPaused();
    const todaySec = (state.days[t] && state.days[t].studySec) || 0;
    const targetMin = Math.round(tm.targetSec / 60);
    const chipMins = [10, 15, 20, 30];
    const clockText = fmtClock(rem);
    const stateText = tm.running ? '공부 중' : (paused ? '일시정지' : '준비됨');
    const mainBtnText = tm.running ? '일시정지' : (paused ? '계속하기' : '시작');

    /* ---- tile 02: schedule + mode ---- */
    const dayKey = SCHEDULE_KEYS[dow - 1];
    const acads = (dow >= 1 && dow <= 5) ? (state.schedule[dayKey] || []) : [];
    const acadHtml = acads.length
      ? '<div class="acad-list">' + acads.map(function (a) { return '<span class="acad">' + esc(a) + '</span>'; }).join('') + '</div>'
      : '<span class="acad-none">' + (dow === 0 || dow === 6 ? '주말 — 학원 없이 자유롭게!' : '학원 일정 없음 — 집에서 천천히') + '</span>';

    /* ---- tile 03: stamps + reading ---- */
    const stampCells = state.stamps.cells.length;
    const selMonth = monthOf(ymd);
    const curMonth = monthOf(t);
    const readMonthCount = readingMonth(selMonth);
    const readLabel = selMonth === curMonth ? '이번 달 독서' : (Number(selMonth.slice(5)) + '월 독서');

    /* ---- tile 04: subject totals + wrong ---- */
    const bySub = allTimeBySubject();
    const pendingWrong = wrongPendingCount();

    /* ---- vocab ---- */
    const vocab = d.vocab || 0;
    const vocabTotal = Object.keys(state.days).reduce(function (a, k) { return a + (Number(state.days[k].vocab) || 0); }, 0);

    /* ---- photos ---- */
    const photos = d.photos || [];
    const photosHtml = photos.length
      ? '<div class="photo-grid">' + photos.map(function (src, i) {
          return '<div class="photo-thumb"><img src="' + src + '" alt="' + escAttr(fmtDate(ymd) + ' 공부 사진 ' + (i + 1)) + '" data-action="view-study-photo" data-index="' + i + '">' +
            '<button type="button" class="photo-del" data-action="del-study-photo" data-index="' + i + '" aria-label="사진 삭제">×</button></div>';
        }).join('') + '</div>'
      : '<div class="photo-empty">아직 사진이 없어요. 오늘 푼 문제집이나 공부한 책상을 찍어 남겨 보세요!</div>';

    /* ---- filters & books ---- */
    const ldMap = lastDoneMap();
    const filters = [
      { k: 'all', l: '전체' }, { k: 'active', l: '⭐ 푸는 중' }, { k: 'math', l: '수학' }, { k: 'korean', l: '국어' },
      { k: 'english', l: '영어' }, { k: 'science', l: '과학·전과목' }, { k: 'stale', l: '7일+ 안 함' }, { k: 'done', l: '완북' },
    ];
    const filterHtml = filters.map(function (f) {
      return '<button type="button" class="chip' + (ui.bookFilter === f.k ? ' is-on' : '') + '" data-action="set-book-filter" data-filter="' + f.k + '">' + f.l + '</button>';
    }).join('') + '<button type="button" class="chip add" data-action="open-book-form">＋ 문제집 추가</button>';

    let areaHtml = '';
    if (SUBJECTS[ui.bookFilter]) {
      const areas = SUBJECTS[ui.bookFilter].areas;
      areaHtml = '<div class="chips">' + '<button type="button" class="chip sub' + (ui.areaFilter === 'all' ? ' is-on' : '') + '" data-action="set-area-filter" data-area="all">세부 전체</button>' +
        areas.map(function (a) { return '<button type="button" class="chip sub' + (ui.areaFilter === a ? ' is-on' : '') + '" data-action="set-area-filter" data-area="' + escAttr(a) + '">' + esc(a) + '</button>'; }).join('') + '</div>';
    }

    let list = state.books.slice();
    if (ui.bookFilter === 'active') list = list.filter(function (b) { return b.status === 'active'; });
    else if (ui.bookFilter === 'done') list = list.filter(function (b) { return b.status === 'done'; });
    else if (SUBJECTS[ui.bookFilter]) {
      list = list.filter(function (b) { return b.subject === ui.bookFilter; });
      if (ui.areaFilter !== 'all') list = list.filter(function (b) { return b.area === ui.areaFilter; });
    } else if (ui.bookFilter === 'stale') list = list.filter(function (b) { return isStale(b, ldMap); });

    const order = { active: 0, waiting: 1, done: 2 };
    list.sort(function (a, b) {
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      const la = ldMap[a.id] || '', lb = ldMap[b.id] || '';
      if (la !== lb) return la < lb ? 1 : -1;
      return a.title.localeCompare(b.title, 'ko');
    });

    let booksHtml;
    if (!state.books.length) {
      booksHtml = '<div class="empty"><b>아직 등록한 문제집이 없어요.</b><br>‘＋ 문제집 추가’를 눌러 첫 문제집을 등록하고,<br>푼 날마다 한 번에 체크해 보세요!</div>';
    } else if (!list.length) {
      booksHtml = '<div class="empty">조건에 맞는 문제집이 없어요.<br>다른 필터를 눌러 보세요.</div>';
    } else {
      booksHtml = '<div class="book-list">' + list.map(function (b) {
        const subj = SUBJECTS[b.subject];
        const checked = isDoneOn(ymd, b.id);
        const stale = isStale(b, ldMap);
        const staleDays = stale ? bookStaleDays(b, ldMap) : 0;
        const last = ldMap[b.id];
        const doneDays = Object.keys(state.days).filter(function (k) { return state.days[k].done && state.days[k].done[b.id]; }).length;
        let statusTag = '';
        if (b.status === 'active') statusTag = '<span class="status-tag active">⭐ 푸는 중</span>';
        else if (b.status === 'done') statusTag = '<span class="status-tag done">✓ 완북</span>';
        let meta = last ? ('마지막 완료 ' + fmtShort(last) + ' · 지금까지 ' + doneDays + '일') : ('아직 기록 없음' + (b.createdAt ? ' · 등록 ' + fmtShort(b.createdAt) : ''));
        if (b.status === 'done') meta = '완북한 문제집' + (last ? ' · 마지막 완료 ' + fmtShort(last) : '');
        return '<article class="book-card' + (b.status === 'active' ? ' is-active' : '') + (checked ? ' is-done-today' : '') + (b.status === 'done' ? ' is-completed' : '') + '" data-book-id="' + escAttr(b.id) + '">' +
          '<div class="bc-main">' +
            '<div class="bc-tags">' +
              '<span class="subj-tag ' + b.subject + '">' + esc(subj.label) + '</span>' +
              (b.area !== subj.label ? '<span class="area-tag">' + esc(b.area) + '</span>' : '') +
              statusTag +
              (stale ? '<span class="stale-tag">🔥 ' + staleDays + '일째 안 함</span>' : '') +
            '</div>' +
            '<h4 class="bc-title">' + esc(b.title) + '</h4>' +
            '<div class="bc-meta">' + esc(meta) + '</div>' +
          '</div>' +
          '<div class="bc-side">' +
            '<button type="button" class="check-btn' + (checked ? ' is-checked' : '') + '" data-action="toggle-done" data-id="' + escAttr(b.id) + '" aria-pressed="' + checked + '">' + (checked ? '✓ 완료' : '체크') + '</button>' +
            '<div class="bc-tools">' +
              '<button type="button" class="icon-mini" data-action="open-book-form" data-id="' + escAttr(b.id) + '" aria-label="문제집 편집">✎</button>' +
              '<button type="button" class="icon-mini del" data-action="ask-delete-book" data-id="' + escAttr(b.id) + '" aria-label="문제집 삭제">🗑</button>' +
            '</div>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>';
    }

    const dateSub = isToday
      ? '<button type="button" class="today-chip" disabled>오늘</button>'
      : '<button type="button" class="today-chip back" data-action="goto-today">오늘로</button>';
    const relText = isToday ? '오늘' : (diffDays(ymd, t) === -1 ? '어제' : (diffDays(ymd, t) === 1 ? '내일' : (diffDays(ymd, t) < -1 ? Math.abs(diffDays(ymd, t)) + '일 전' : diffDays(ymd, t) + '일 후')));
    const modeTag = mode === 'rest' ? '🌿 쉬는 날' : (mode === 'one' ? '⚡ 딱 1개' : '');
    const subExtra = isToday ? modeTag : (relText + (modeTag ? ' · ' + modeTag : ''));

    const timeNote = isToday ? '' : '<div class="timer-note">⏱ 타이머 기록은 오늘 날짜에 저장돼요</div>';

    return '<div class="tab-daily">' +
      '<div class="daily-left">' +
        '<div class="kpi-grid">' +
          /* 01 오늘 목표 */
          '<section class="kpi" aria-label="오늘 목표와 공부시간">' +
            '<div class="kpi-head"><span class="kpi-idx">01</span><span class="kpi-label">오늘 목표</span><span class="kpi-ext">' + relText + '</span></div>' +
            '<div class="goal-line"><b class="g-num">' + cnt + '</b><span class="g-of">/ <b>' + (mode === 'rest' ? 0 : goal) + '권</b></span><span class="g-pct">' + pct + '%</span></div>' +
            '<div class="progress' + (mode !== 'rest' && cnt >= goal && goal > 0 ? ' is-full' : '') + '"><i style="width:' + pct + '%"></i></div>' +
            banner +
            '<div class="timer-box">' +
              '<div class="timer-top"><span class="timer-state">⏱ 공부시간 타이머</span><span class="timer-acc">오늘 누적 ' + fmtMin(todaySec) + '</span></div>' +
              '<div class="timer-row">' +
                '<span class="timer-clock" id="timer-clock">' + clockText + '</span>' +
                '<span class="timer-state" id="timer-state">' + stateText + ' · ' + targetMin + '분</span>' +
              '</div>' +
              '<div class="t-chips">' + chipMins.map(function (m) {
                const on = Math.round(tm.targetSec / 60) === m;
                return '<button type="button" class="t-chip' + (on ? ' is-on' : '') + '" data-action="timer-start" data-min="' + m + '">' + m + '분</button>';
              }).join('') + '</div>' +
              '<div class="t-custom">' +
                '<input class="t-input" id="timer-minutes" type="number" inputmode="numeric" min="1" max="240" placeholder="직접 입력(분)" aria-label="직접 분 입력">' +
                '<button type="button" class="t-go" data-action="timer-custom">시작</button>' +
              '</div>' +
              '<div class="t-ctrls">' +
                '<button type="button" class="t-ctrl main" data-action="timer-main">' + mainBtnText + '</button>' +
                '<button type="button" class="t-ctrl" data-action="timer-finish"' + (timerElapsedSec() < 1 ? ' disabled' : '') + '>완료</button>' +
                '<button type="button" class="t-ctrl" data-action="timer-reset"' + (!tm.running && !paused ? ' disabled' : '') + '>초기화</button>' +
              '</div>' +
              timeNote +
            '</div>' +
          '</section>' +

          /* 02 요일 일정 + 모드 */
          '<section class="kpi" aria-label="오늘 요일 학원 일정">' +
            '<div class="kpi-head"><span class="kpi-idx">02</span><span class="kpi-label">' + esc(WD_LONG[dow]) + ' 일정</span><span class="kpi-ext">' + (dow === 0 || dow === 6 ? '주말' : '학원') + '</span></div>' +
            '<div class="sch-weekday">' + (dow === 0 || dow === 6 ? '🌤️ ' + WD_LONG[dow] : '🎒 ' + WD_LONG[dow]) + (isToday ? '<span class="sch-today-tag">오늘</span>' : '') + '</div>' +
            acadHtml +
            '<div class="mode-btns">' +
              '<button type="button" class="mode-btn mode-one' + (mode === 'one' ? ' is-on' : '') + '" data-action="set-mode" data-mode="one">⚡ 딱 1개만 하는 날 <small>목표 1권</small></button>' +
              '<button type="button" class="mode-btn mode-rest' + (mode === 'rest' ? ' is-on' : '') + '" data-action="set-mode" data-mode="rest">🌿 오늘 쉬는 날</button>' +
            '</div>' +
          '</section>' +

          /* 03 성실상 · 독서 */
          '<section class="kpi" aria-label="성실상 도장과 독서 권수">' +
            '<div class="kpi-head"><span class="kpi-idx">03</span><span class="kpi-label">성실상 · 독서</span></div>' +
            '<div class="mini-pair">' +
              '<button type="button" class="mini-stat" data-action="set-tab" data-tab="stamp">' +
                '<span class="ms-label">성실상 도장</span>' +
                '<span class="ms-val">' + stampCells + '<small>/20</small></span>' +
                '<span class="ms-sub">완성 ' + (state.stamps.panelsDone || 0) + '판</span>' +
              '</button>' +
              '<button type="button" class="mini-stat" data-action="set-tab" data-tab="reading">' +
                '<span class="ms-label">' + readLabel + '</span>' +
                '<span class="ms-val">' + readMonthCount + '<small>권</small></span>' +
                '<span class="ms-sub">전체 ' + readingTotal() + '권</span>' +
              '</button>' +
            '</div>' +
          '</section>' +

          /* 04 누적 · 오답 */
          '<section class="kpi" aria-label="과목별 누적과 복습 대기 오답">' +
            '<div class="kpi-head"><span class="kpi-idx">04</span><span class="kpi-label">누적 · 오답</span></div>' +
            '<div class="subj-counts">' +
              SUBJECT_ORDER.map(function (sk) {
                return '<div class="sc"><b style="color:' + SUBJECTS[sk].color + '">' + bySub[sk] + '</b><span><i class="sc-dot" style="background:' + SUBJECTS[sk].dot + '"></i>' + SUBJECTS[sk].short + '</span></div>';
              }).join('') +
            '</div>' +
            '<button type="button" class="wrong-mini' + (pendingWrong === 0 ? ' zero' : '') + '" data-action="set-tab" data-tab="wrong">' +
              '<span>✏️ 복습 대기 오답</span><b>' + pendingWrong + '개</b>' +
            '</button>' +
          '</section>' +
        '</div>' +

        /* 날짜 이동 */
        '<div class="datenav" aria-label="날짜 이동">' +
          '<button type="button" class="datenav-btn" data-action="shift-date" data-delta="-1" aria-label="이전 날짜">‹</button>' +
          '<div class="datenav-center">' +
            '<span class="datenav-date">' + fmtDate(ymd) + '</span>' +
            '<span class="datenav-sub">' + dateSub + (subExtra ? '<span>' + subExtra + '</span>' : '') + '</span></span>' +
          '</div>' +
          '<button type="button" class="datenav-btn" data-action="shift-date" data-delta="1" aria-label="다음 날짜">›</button>' +
        '</div>' +

        /* 영단어 */
        '<section class="card tight" aria-label="오늘 외운 영단어">' +
          '<div class="vocab-top">' +
            '<div><div class="micro">VOCAB · ' + fmtShort(ymd) + ' 외운 영단어</div><div class="vocab-now"><b id="vocab-now">' + vocab + '</b><span>개</span></div></div>' +
            '<span class="vocab-total">누적 ' + vocabTotal + '개</span>' +
          '</div>' +
          '<div class="vocab-row">' +
            '<button type="button" class="v-btn minus" data-action="vocab-add" data-delta="-5">-5</button>' +
            '<button type="button" class="v-btn minus" data-action="vocab-add" data-delta="-1">-1</button>' +
            '<input class="v-input" id="vocab-input" type="number" inputmode="numeric" min="0" max="999" value="' + vocab + '" aria-label="외운 영단어 직접 입력">' +
            '<button type="button" class="v-btn plus" data-action="vocab-add" data-delta="1">+1</button>' +
            '<button type="button" class="v-btn plus" data-action="vocab-add" data-delta="5">+5</button>' +
            '<button type="button" class="v-btn plus" data-action="vocab-add" data-delta="10">+10</button>' +
          '</div>' +
        '</section>' +

        /* 공부 사진 */
        '<section class="card tight" aria-label="오늘 공부 사진">' +
          '<div class="sec-head" style="margin-bottom:8px">' +
            '<div class="sec-head-l"><span class="sec-ico">📸</span><div class="sec-title-wrap"><span class="micro">STUDY PHOTO</span><span class="sec-title" style="font-size:14px">오늘 공부 사진</span></div></div>' +
            '<label class="photo-add-btn">＋ 사진 올리기<input type="file" accept="image/*" data-change="study-photo" hidden></label>' +
          '</div>' +
          photosHtml +
        '</section>' +

        /* 한 줄 칭찬·회고 */
        '<section class="card tight" aria-label="오늘의 한 줄 칭찬과 회고">' +
          '<div class="sec-head" style="margin-bottom:8px">' +
            '<div class="sec-head-l"><span class="sec-ico">💬</span><div class="sec-title-wrap"><span class="micro">ONE-LINE NOTE</span><span class="sec-title" style="font-size:14px">오늘의 한 줄 칭찬 · 회고</span></div></div>' +
          '</div>' +
          '<div class="memo-box">' +
            '<textarea class="memo-input" id="memo-input" data-input="memo" maxlength="200" placeholder="' + escAttr(p.childName + '에게 오늘 해주고 싶은 칭찬, 또는 내일 다시 해볼 점을 한 줄로 남겨 보세요.') + '">' + esc(d.memo || '') + '</textarea>' +
            '<div class="memo-foot"><span>날짜별로 저장돼요</span><span class="memo-state" id="memo-state">자동 저장</span></div>' +
          '</div>' +
        '</section>' +
      '</div>' +

      '<div class="daily-right">' +
        '<div class="list-tools">' +
          '<div class="filter-bar" role="tablist" aria-label="문제집 필터">' + filterHtml + '</div>' +
          areaHtml +
        '</div>' +
        booksHtml +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  8. Tab: 월별 달력
   * ------------------------------------------------------------------ */
  function weekReportData() {
    const t = todayYMD();
    const days = weekDays(t);
    let done = 0, study = 0, vocab = 0, studiedDays = 0, restDays = 0;
    const perDay = [];
    const areaAcc = {};
    days.forEach(function (ymd) {
      const d = state.days[ymd];
      const c = doneCount(ymd);
      done += c; studiedDays += c > 0 ? 1 : 0;
      const sec = (d && d.studySec) || 0; study += sec;
      const v = (d && d.vocab) || 0; vocab += v;
      const rest = dayMode(ymd) === 'rest';
      if (rest) restDays++;
      perDay.push({ ymd: ymd, count: c, rest: rest });
      if (d && d.done) Object.keys(d.done).forEach(function (id) { const b = bookById(id); if (b) { const a = (SUBJECTS[b.subject].areas.indexOf(b.area) >= 0) ? b.area : SUBJECTS[b.subject].areas[0]; const k = SUBJECTS[b.subject].label + '·' + a; areaAcc[k] = (areaAcc[k] || 0) + 1; } });
    });
    let topArea = null, topN = 0;
    Object.keys(areaAcc).forEach(function (k) { if (areaAcc[k] > topN) { topN = areaAcc[k]; topArea = k; } });
    return { days: days, done: done, study: study, vocab: vocab, studiedDays: studiedDays, restDays: restDays, perDay: perDay, topArea: topArea, topN: topN };
  }

  function renderCalendar() {
    const ym = ui.calMonth;
    const today = todayYMD();
    const grid = monthGrid(ym);
    const cells = grid.map(function (ymd) {
      const inMonth = monthOf(ymd) === ym;
      const dow = weekdayIdx(ymd);
      const d = peekDay(ymd);
      const cnt = inMonth ? doneCount(ymd) : 0;
      const sec = (inMonth && d && d.studySec) || 0;
      const vocab = (inMonth && d && d.vocab) || 0;
      const mode = d ? d.mode : 'normal';
      const rest = inMonth && mode === 'rest';
      const isToday = ymd === today;
      const isSel = ymd === ui.calSel;
      let cls = 'cal-cell' + (inMonth ? '' : ' out') + (dow === 0 ? ' sun' : (dow === 6 ? ' sat' : ''));
      if (inMonth && cnt > 0) cls += ' has-study';
      if (rest) cls += ' is-rest';
      if (isToday) cls += ' is-today';
      if (isSel) cls += ' is-sel';
      let inner = '<span class="cd">' + fromYMD(ymd).getDate() + '</span>';
      if (rest) inner += '<span class="cc-rest" aria-label="쉬는 날">🌿</span>';
      else if (inMonth && cnt > 0) inner += '<span class="cc-count">' + cnt + '권</span>';
      if (inMonth && !rest) {
        const minis = [];
        if (sec > 0) minis.push(fmtMinShort(sec));
        if (vocab > 0) minis.push(vocab + '단어');
        if (minis.length) inner += '<span class="cc-mini">' + minis.join(' ') + '</span>';
      }
      if (isToday && !isSel) inner += '<span class="cal-today-pin" aria-hidden="true"></span>';
      return '<button type="button" class="' + cls + '" data-action="cal-select" data-date="' + ymd + '" aria-label="' + escAttr(fmtDate(ymd) + (cnt > 0 ? ' ' + cnt + '권' : '') + (rest ? ' 쉬는 날' : '')) + '">' + inner + '</button>';
    }).join('');

    // month summary
    let studiedDays = 0, monthDone = 0;
    Object.keys(state.days).forEach(function (k) {
      if (monthOf(k) !== ym) return;
      const c = doneCount(k);
      if (c > 0) { studiedDays++; monthDone += c; }
    });

    // selected day detail
    const sel = ui.calSel;
    const sd = peekDay(sel);
    const scnt = doneCount(sel);
    const sDone = doneIds(sel).map(function (id) { return bookById(id); }).filter(Boolean);
    const selDow = weekdayIdx(sel);
    const selAcads = (selDow >= 1 && selDow <= 5) ? (state.schedule[SCHEDULE_KEYS[selDow - 1]] || []) : [];
    const selRead = readingOn(sel);
    const detailParts = [];
    detailParts.push('<div class="dd-head"><span class="dd-title">' + fmtDate(sel) + ' 기록' + (sel === today ? ' · 오늘' : '') + '</span>' +
      '<button type="button" class="btn butter sm" data-action="goto-day" data-date="' + sel + '">이 날 체크하러 가기 →</button></div>');
    if (selDow >= 1 && selDow <= 5 && selAcads.length) {
      detailParts.push('<div class="dd-sch">🎒 이 날 일정 ' + selAcads.map(function (a) { return '<span class="acad">' + esc(a) + '</span>'; }).join('') + '</div>');
    }
    if (sd && sd.mode === 'rest') detailParts.push('<div class="dd-sch">🌿 쉬는 날로 표시된 날이에요. 연속 도전은 그대로 이어져요.</div>');
    if (sDone.length) {
      detailParts.push('<div class="dd-books">' + sDone.map(function (b) { return '<span class="dd-book-pill">' + esc(SUBJECTS[b.subject].short) + ' · ' + esc(b.title) + '</span>'; }).join('') + '</div>');
    }
    const metaBits = [];
    if (sd) {
      if (sd.studySec > 0) metaBits.push('⏱ 공부 ' + fmtMin(sd.studySec));
      if (sd.vocab > 0) metaBits.push('🔤 영단어 ' + sd.vocab + '개');
      if (sd.photos && sd.photos.length) metaBits.push('📸 사진 ' + sd.photos.length + '장');
    }
    if (selRead > 0) metaBits.push('📖 독서 ' + selRead + '권');
    if (metaBits.length) detailParts.push('<div class="dd-meta">' + metaBits.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div>');
    if (sd && sd.memo) detailParts.push('<div class="dd-memo">💬 ' + esc(sd.memo) + '</div>');
    if (!sDone.length && !(sd && sd.mode === 'rest')) {
      detailParts.push('<div class="empty" style="margin-top:8px;padding:16px 10px">이 날은 체크한 문제집이 없어요.<br>위 버튼을 눌러 기록해 보세요!</div>');
    }

    const wr = weekReportData();
    const maxBar = Math.max.apply(null, wr.perDay.map(function (p) { return p.count; }).concat([1]));
    const bars = wr.perDay.map(function (p) {
      const dow = weekdayIdx(p.ymd);
      const h = p.count > 0 ? Math.max(12, Math.round((p.count / maxBar) * 100)) : 100;
      return '<div class="wb' + (p.rest ? ' is-rest' : '') + (p.ymd === today ? ' is-today' : '') + '" title="' + escAttr(fmtDate(p.ymd) + ' ' + p.count + '권') + '">' +
        '<span class="wb-val">' + (p.rest ? '🌿' : (p.count || '')) + '</span>' +
        '<div class="wb-track"><div class="wb-bar" style="height:' + (p.count > 0 ? h : 8) + '%' + (p.count === 0 && !p.rest ? ';opacity:.25' : '') + '"></div></div>' +
        '<span class="wb-day">' + WD[dow] + '</span></div>';
    }).join('');

    // graph
    const gMonth = ui.graphRange === 'month' ? ym : null;
    const counts = areaCounts(gMonth);
    const gTotal = Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0);
    const orderIdx = {};
    AREAS.forEach(function (a, i) { orderIdx[a.key] = i; });
    const sorted = AREAS.slice().sort(function (a, b) {
      const d = counts[b.key] - counts[a.key];
      return d !== 0 ? d : orderIdx[a.key] - orderIdx[b.key];
    });
    let topKey = null, topCount = 0;
    AREAS.forEach(function (a) { if (counts[a.key] > topCount) { topCount = counts[a.key]; topKey = a.key; } });
    let bestHtml = '';
    if (topKey && topCount > 0) {
      const ta = AREAS.find(function (a) { return a.key === topKey; });
      bestHtml = '<div class="g-best">🏆 가장 많이 한 영역: ' + esc(ta.label) + ' (' + topCount + '회 · ' + (gMonth ? Number(ym.slice(5)) + '월' : '전체') + ' ' + gTotal + '회 중)</div>';
    }
    const rowsHtml = sorted.map(function (a) {
      const c = counts[a.key] || 0;
      const pctG = gTotal > 0 ? Math.round((c / gTotal) * 100) : 0;
      return '<div class="g-row' + (c === 0 ? ' zero' : '') + '">' +
        '<span class="g-label"><i class="g-dot" style="background:' + SUBJECTS[a.subject].dot + '"></i>' + esc(a.label) + '</span>' +
        '<div class="g-track"><div class="g-fill s-' + a.subject + '" style="width:' + (gTotal > 0 ? Math.round((c / gTotal) * 100) : 0) + '%"></div></div>' +
        '<span class="g-val"><b>' + c + '회</b> (' + pctG + '%)</span>' +
      '</div>';
    }).join('');

    // timetable
    const ttCols = SCHEDULE_KEYS.map(function (k, i) {
      const dowNum = i + 1;
      const isT = weekdayIdx(today) === dowNum;
      const list = state.schedule[k] || [];
      return '<div class="tt-col' + (isT ? ' is-today' : '') + '"><div class="tt-day">' + SCHEDULE_LABELS[k] + (isT ? ' · 오늘' : '') + '<small>' + list.length + '개</small></div>' +
        (list.length ? list.map(function (a) { return '<span class="tt-chip">' + esc(a) + '</span>'; }).join('') : '<span class="tt-empty">자유 🍃</span>') + '</div>';
    }).join('');

    const wrRange = fmtShort(wr.days[0]) + ' – ' + fmtShort(wr.days[6]);
    const isCurMonth = ym === today.slice(0, 7);

    return '<div class="tab-calendar">' +
      '<div class="cal-col cal-col-a">' +
        '<div class="month-nav">' +
          '<button type="button" class="datenav-btn" data-action="shift-month" data-delta="-1" aria-label="이전 달">‹</button>' +
          '<div class="month-title">' + ymLabel(ym) + '<small>' + (isCurMonth ? '이번 달' : '지난 기록') + '</small></div>' +
          '<button type="button" class="datenav-btn" data-action="shift-month" data-delta="1" aria-label="다음 달">›</button>' +
        '</div>' +
        '<section class="card" aria-label="월별 달력">' +
          '<div class="cal-summary"><span>공부한 날 <b>' + studiedDays + '일</b></span><span>이번 달 총 <b>' + monthDone + '권</b> 체크</span></div>' +
          '<div class="cal-head">' + WD.map(function (d, i) { return '<div class="cal-hd' + (i === 0 ? ' sun' : (i === 6 ? ' sat' : '')) + '">' + d + '</div>'; }).join('') + '</div>' +
          '<div class="cal-grid">' + cells + '</div>' +
          '<div class="day-detail">' + detailParts.join('') + '</div>' +
        '</section>' +
      '</div>' +

      '<div class="cal-col cal-col-b">' +
        '<section class="card" aria-label="주간 리포트 요약">' +
          '<div class="sec-head">' +
            '<div class="sec-head-l"><span class="sec-ico">🗓️</span><div class="sec-title-wrap"><span class="micro">WEEKLY REPORT</span><span class="sec-title">이번 주 리포트 요약</span></div></div>' +
            '<span class="sec-sub">' + wrRange + ' · 월–일</span>' +
          '</div>' +
          '<div class="report-grid">' +
            '<div class="rep"><b>' + wr.done + '<small>권</small></b><span>완료 권수</span></div>' +
            '<div class="rep"><b>' + Math.round(wr.study / 60) + '<small>분</small></b><span>공부 시간</span></div>' +
            '<div class="rep"><b>' + wr.vocab + '<small>개</small></b><span>외운 영단어</span></div>' +
            '<div class="rep"><b>' + wr.studiedDays + '<small>일</small></b><span>공부한 날</span></div>' +
          '</div>' +
          '<div class="week-bars">' + bars + '</div>' +
          (wr.topArea ? '<div class="dd-sch" style="margin:9px 0 0">🏆 이번 주 최다 영역: ' + esc(wr.topArea) + ' ' + wr.topN + '회' + (wr.restDays ? ' · 🌿 쉬는 날 ' + wr.restDays + '일' : '') + '</div>' : (wr.restDays ? '<div class="dd-sch" style="margin:9px 0 0">🌿 쉬는 날 ' + wr.restDays + '일 — 쉬어 가도 괜찮아요!</div>' : '')) +
        '</section>' +

        '<section class="card" aria-label="영역별 학습 그래프">' +
          '<div class="sec-head" style="margin-bottom:8px">' +
            '<div class="sec-head-l"><span class="sec-ico">📊</span><div class="sec-title-wrap"><span class="micro">11 AREAS</span><span class="sec-title">영역별 학습 그래프</span></div></div>' +
            '<div class="seg" role="group" aria-label="그래프 기간">' +
              '<button type="button" class="seg-btn' + (ui.graphRange === 'all' ? ' is-on' : '') + '" data-action="graph-range" data-range="all">전체 누적</button>' +
              '<button type="button" class="seg-btn' + (ui.graphRange === 'month' ? ' is-on' : '') + '" data-action="graph-range" data-range="month">' + (isCurMonth ? '이번 달' : Number(ym.slice(5)) + '월') + '</button>' +
            '</div>' +
          '</div>' +
          bestHtml +
          '<div class="g-rows">' + rowsHtml + '</div>' +
        '</section>' +

        '<section class="card" aria-label="주간 학원 시간표">' +
          '<div class="sec-head" style="margin-bottom:9px">' +
            '<div class="sec-head-l"><span class="sec-ico">🎒</span><div class="sec-title-wrap"><span class="micro">WEEKLY CLASS</span><span class="sec-title">주간 학원 시간표</span></div></div>' +
            '<button type="button" class="btn ghost sm" data-action="open-schedule">✎ 편집</button>' +
          '</div>' +
          '<div class="timetable">' + ttCols + '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  9. Tab: 책장
   * ------------------------------------------------------------------ */
  function spineVars(book, idx) {
    let ci;
    if (book.color && book.color !== 'auto') {
      ci = Number(book.color);
      if (!(ci >= 0 && ci < SPINE_COLORS.length)) ci = hashStr(book.id + book.title) % SPINE_COLORS.length;
    } else {
      ci = hashStr(book.id + book.title) % SPINE_COLORS.length;
    }
    const col = SPINE_COLORS[ci];
    const w = 24 + (hashStr(book.id + 'w') % 19); // 24–42px
    const h = 106 + (hashStr(book.id + 'h') % 36); // 106–141px
    return { col: col, w: w, h: h };
  }

  function coverArtHTML(book, opts) {
    const cs = COVER_STYLES[book.subject] || COVER_STYLES.math;
    const img = book.coverImg || book.coverUrl;
    const small = opts && opts.small;
    let art = '<div class="cover-art' + (opts && opts.inModal ? ' cp-art' : '') + '" style="--c1:' + cs.c1 + ';--fg:' + cs.fg + '">';
    if (img) {
      art += '<img class="cover-img" src="' + escAttr(img) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">';
    }
    if (!img || small) {
      art += '<span class="cover-area">' + esc(book.area) + '</span>' +
        '<span class="cover-title">' + esc(book.title) + '</span>' +
        (small ? '' : '<span class="cover-brand">✦ 투아이 배움 노트</span>');
    }
    if (!small) {
      if (book.status === 'active') art += '<span class="cover-badge" title="푸는 중">⭐</span>';
      if (book.status === 'done') art += '<span class="cover-badge done">완북 ✓</span>';
    }
    art += '</div>';
    return art;
  }

  function renderShelf() {
    const all = state.books;
    const activeN = all.filter(function (b) { return b.status === 'active'; }).length;
    const doneN = all.filter(function (b) { return b.status === 'done'; }).length;
    const q = (ui.shelfQuery || '').trim().toLowerCase();
    const ldMap = lastDoneMap();

    let list = all.slice();
    if (ui.shelfSubject !== 'all') list = list.filter(function (b) { return b.subject === ui.shelfSubject; });
    if (q) list = list.filter(function (b) { return (b.title + ' ' + b.area).toLowerCase().indexOf(q) >= 0; });

    const groups = SUBJECT_ORDER.map(function (sk) {
      const books = list.filter(function (b) { return b.subject === sk; });
      if (!books.length) return '';
      const act = books.filter(function (b) { return b.status === 'active'; }).length;
      const order = { active: 0, waiting: 1, done: 2 };
      books.sort(function (a, b) {
        if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
        const la = ldMap[a.id] || '', lb = ldMap[b.id] || '';
        if (la !== lb) return la < lb ? 1 : -1;
        return a.title.localeCompare(b.title, 'ko');
      });
      let shelfInner;
      if (ui.shelfMode === 'spine') {
        shelfInner = '<div class="shelf"><div class="shelf-books">' + books.map(function (b) {
          const v = spineVars(b);
          return '<button type="button" class="spine' + (b.status === 'active' ? ' is-active' : '') + (b.status === 'done' ? ' is-done' : '') + '" style="--w:' + v.w + 'px;--h:' + v.h + 'px;--c:' + v.col.bg + ';--fg:' + v.col.fg + ';--stripe:' + v.col.stripe + '" data-action="open-book" data-id="' + escAttr(b.id) + '" title="' + escAttr(b.title + ' · ' + (b.status === 'active' ? '푸는 중' : (b.status === 'done' ? '완북' : '대기'))) + '">' +
            (b.status === 'active' ? '<span class="sp-star">⭐</span>' : '') +
            '<span class="sp-title">' + esc(b.title) + '</span></button>';
        }).join('') + '<span class="shelf-decor" aria-hidden="true">🪴</span></div><div class="shelf-board"></div><div class="shelf-shadow"></div></div>';
      } else {
        shelfInner = '<div class="cover-grid">' + books.map(function (b) {
          return '<button type="button" class="cover-card' + (b.status === 'active' ? ' is-active' : '') + (b.status === 'done' ? ' is-done' : '') + '" data-action="open-book" data-id="' + escAttr(b.id) + '" title="' + escAttr(b.title) + '">' +
            coverArtHTML(b) +
            '<span class="cover-name">' + (b.status === 'active' ? '<span class="cn-star">⭐</span> ' : '') + esc(b.title) + '</span></button>';
        }).join('') + '</div>';
      }
      return '<div class="shelf-group">' +
        '<div class="shelf-gh"><span class="sg-dot" style="background:' + SUBJECTS[sk].color + '"></span><span class="sg-name">' + esc(SUBJECTS[sk].label) + '</span>' +
        '<span class="sg-count">' + books.length + '권' + (act ? ' · <b>푸는 중 ' + act + '권</b>' : '') + '</span></div>' +
        shelfInner + '</div>';
    }).join('');

    const subjChips = [{ k: 'all', l: '전체' }].concat(SUBJECT_ORDER.map(function (sk) { return { k: sk, l: SUBJECTS[sk].label }; })).map(function (c) {
      return '<button type="button" class="chip' + (ui.shelfSubject === c.k ? ' is-on' : '') + '" data-action="shelf-subject" data-subject="' + c.k + '">' + c.l + '</button>';
    }).join('');

    const totalShown = list.length;
    let body;
    if (!all.length) {
      body = '<div class="empty"><b>책장이 비어 있어요.</b><br>‘＋ 문제집 추가’로 첫 문제집을 꽂아 보세요!<div style="margin-top:12px"><button type="button" class="btn butter" data-action="open-book-form">＋ 문제집 추가</button></div></div>';
    } else if (!totalShown) {
      body = '<div class="empty">조건에 맞는 책이 없어요.<br>검색어나 과목 필터를 바꿔 보세요.</div>';
    } else {
      body = groups;
    }

    return '<div class="tab-shelf" style="display:flex;flex-direction:column;gap:12px">' +
      '<section class="card tight">' +
        '<div class="shelf-top">' +
          '<div class="sec-head-l"><span class="sec-ico">📚</span><div class="sec-title-wrap"><span class="micro">MY BOOKSHELF</span><span class="sec-title">' + esc(state.profile.childName) + '의 나무 책장</span><span class="sec-sub">총 ' + all.length + '권 · 푸는 중 ' + activeN + '권 · 완북 ' + doneN + '권</span></div></div>' +
          '<div class="shelf-controls">' +
            '<div class="seg" role="group" aria-label="책장 보기 방식">' +
              '<button type="button" class="seg-btn' + (ui.shelfMode === 'spine' ? ' is-on' : '') + '" data-action="shelf-mode" data-mode="spine">📚 책등</button>' +
              '<button type="button" class="seg-btn' + (ui.shelfMode === 'cover' ? ' is-on' : '') + '" data-action="shelf-mode" data-mode="cover">🖼️ 앞표지</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="chips" style="margin-bottom:8px">' + subjChips + '</div>' +
        '<div class="field-row" style="align-items:center">' +
          '<input class="input" id="shelf-search" data-input="shelf-search" type="search" placeholder="🔍 문제집 이름 검색…" value="' + escAttr(ui.shelfQuery) + '" aria-label="문제집 이름 검색" style="padding:8px 12px;font-size:13px">' +
          '<button type="button" class="btn butter sm" data-action="open-book-form" style="flex:none">＋ 문제집 추가</button>' +
        '</div>' +
      '</section>' +
      '<section class="card">' + body + '</section>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  10. Tab: 성실상
   * ------------------------------------------------------------------ */
  function isLuckyPos(pos) { return pos === 5 || pos === 10 || pos === 15 || pos === 20; }

  function renderStamp() {
    const t = todayYMD();
    const cells = state.stamps.cells;
    const panelNo = (state.stamps.panelsDone || 0) + 1;
    const dToday = peekDay(t);
    const dblOn = !!(dToday && dToday.doubleStamp);
    const nextIdx = cells.length;

    let cellHtml = '';
    for (let i = 0; i < 20; i++) {
      const pos = i + 1;
      const cell = cells[i];
      const lucky = isLuckyPos(pos);
      if (cell) {
        let emoji = '⭐', dateStr = fmtShort(cell.date), note = '';
        if (cell.type === 'bonus') { emoji = '✨'; dateStr = cell.date ? fmtShort(cell.date) : '보너스'; note = '보너스'; }
        else if (cell.type === 'double') { emoji = '⚡'; note = '1+1'; }
        else if (cell.type === 'mission') { emoji = lucky ? '🎁' : '🌟'; note = '미션'; }
        else { emoji = lucky ? '🎁' : '⭐'; note = doneCount(cell.date) + '권'; }
        cellHtml += '<div class="stamp-cell is-filled type-' + cell.type + (lucky ? ' is-lucky' : '') + '" aria-label="' + pos + '번 칸 도장 ' + escAttr(dateStr) + '">' +
          '<span class="sc-emoji">' + emoji + '</span><span class="sc-date">' + esc(dateStr) + '</span>' + (note ? '<span class="sc-note">' + esc(note) + '</span>' : '') + '</div>';
      } else {
        cellHtml += '<div class="stamp-cell' + (lucky ? ' is-lucky' : '') + (i === nextIdx ? ' is-next' : '') + '">' +
          (lucky ? '<span class="sc-gift">🎁</span><span class="sc-idx">' + pos + '</span>' : '<span class="sc-idx">' + pos + '</span>') + '</div>';
      }
    }

    const snap = badgeSnapshot();
    const achieved = BADGES.filter(function (b) { return b.test(snap); }).length;
    const badgesHtml = BADGES.map(function (b) {
      const on = b.test(snap);
      return '<div class="badge-card' + (on ? ' is-on' : '') + '"><span class="bg-ico">' + b.icon + '</span><span class="bg-name">' + b.name + '</span><span class="bg-desc">' + b.desc + '</span><span class="bg-state">' + (on ? '달성!' : '도전 중') + '</span></div>';
    }).join('');

    const archiveHtml = (state.stamps.archive || []).length
      ? '<div class="archive-list">' + state.stamps.archive.map(function (a, i) {
          return '<div class="archive-item"><span>🏆 ' + (i + 1) + '판 완성' + (a.completedAt ? ' · ' + fmtShort(a.completedAt) : '') + '</span><span>' + (a.rewardMemo ? '🎁 ' + esc(a.rewardMemo) : '보상 메모 없음') + '</span></div>';
        }).join('') + '</div>'
      : '';

    return '<div class="stamp-layout">' +
      '<section class="card stamp-panel-card" aria-label="성실상 도장판">' +
        '<div class="sec-head" style="margin-bottom:0">' +
          '<div class="sec-head-l"><span class="sec-ico">🏆</span><div class="sec-title-wrap"><span class="micro">STAMP BOARD</span><span class="sec-title">' + panelNo + '번째 성실상판</span></div></div>' +
          '<span class="stamp-count"><b>' + cells.length + '</b> / 20</span>' +
        '</div>' +
        '<div class="stamp-progress-row"><div class="stamp-bar-line"><i style="width:' + Math.round((cells.length / 20) * 100) + '%"></i></div></div>' +
        '<div class="stamp-reward-row">' +
          '<input class="input" id="reward-input" data-input="reward" maxlength="60" placeholder="20개 다 모으면 받을 선물이나 약속 적기 (예: 아이스크림)" value="' + escAttr(state.stamps.rewardMemo || '') + '" aria-label="성실상 선물·약속 메모">' +
          '<button type="button" class="btn butter sm" data-action="stamp-bonus" style="flex:none">＋ 보너스 도장</button>' +
        '</div>' +
        '<div class="stamp-grid">' + cellHtml + '</div>' +
        '<div class="stamp-btns">' +
          '<button type="button" class="btn ghost sm double-btn' + (dblOn ? ' is-on' : '') + '" data-action="toggle-double">⚡ 오늘 더블 적립 이벤트 ' + (dblOn ? 'ON (1+1)' : '켜기 (1+1)') + '</button>' +
          (cells.length >= 20 ? '<button type="button" class="btn primary sm" data-action="new-panel">🎉 새 판 시작하기</button>' : '') +
        '</div>' +
        '<div class="panel-done-note"><span>💡 하루 공부 완료(1권 이상) = 성실상 1개 자동 적립 · 5·10·15·20번은 럭키 칸 🎁</span></div>' +
        '<div class="panel-done-note"><span>🎉 완성한 성실상판 <b>' + (state.stamps.panelsDone || 0) + '장</b> · 지금까지 총 <b>' + totalStamps() + '개</b> 도장</span></div>' +
        archiveHtml +
      '</section>' +

      '<section class="card" aria-label="성실상 배지">' +
        '<div class="sec-head">' +
          '<div class="sec-head-l"><span class="sec-ico">🎖️</span><div class="sec-title-wrap"><span class="micro">BADGES</span><span class="sec-title">' + esc(state.profile.childName) + ' 성실상 배지</span></div></div>' +
          '<span class="sec-sub">' + achieved + ' / ' + BADGES.length + ' 달성</span>' +
        '</div>' +
        '<div class="badge-grid">' + badgesHtml + '</div>' +
        '<div class="panel-done-note" style="margin-top:10px"><span>🌿 최고 연속 <b>' + snap.longest + '일</b> · 총 공부한 날 <b>' + snap.studyDays + '일</b> · 완성 판 <b>' + snap.panelsDone + '판</b></span></div>' +
      '</section>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  11. Tab: 독서
   * ------------------------------------------------------------------ */
  function readingListSorted() {
    return state.reading.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function renderReading() {
    const t = todayYMD();
    const curMonth = monthOf(t);
    const rm = ui.readMonth;
    const grid = monthGrid(rm);
    const dayCount = {};
    state.reading.forEach(function (r) { if (monthOf(r.date) === rm) dayCount[r.date] = (dayCount[r.date] || 0) + (Number(r.count) || 0); });

    const calCells = grid.map(function (ymd) {
      const inMonth = monthOf(ymd) === rm;
      const dow = weekdayIdx(ymd);
      const c = inMonth ? (dayCount[ymd] || 0) : 0;
      let cls = 'cal-cell' + (inMonth ? '' : ' out') + (dow === 0 ? ' sun' : (dow === 6 ? ' sat' : ''));
      if (c > 0) cls += ' has-read';
      if (ymd === t) cls += ' is-today';
      if (ui.readDate === ymd) cls += ' is-sel';
      let inner = '<span class="cd">' + fromYMD(ymd).getDate() + '</span>';
      if (c > 0) inner += '<span class="rc-count">' + c + '권</span>';
      if (ymd === t && ui.readDate !== ymd) inner += '<span class="cal-today-pin" aria-hidden="true"></span>';
      return '<button type="button" class="' + cls + '" data-action="read-select" data-date="' + ymd + '" aria-label="' + escAttr(fmtDate(ymd) + (c ? ' ' + c + '권' : '')) + '">' + inner + '</button>';
    }).join('');

    const monthTotal = readingMonth(rm);
    const list = readingListSorted().filter(function (r) { return !ui.readDate || r.date === ui.readDate; });
    const listTitle = ui.readDate ? fmtDate(ui.readDate) + ' 기록' : '전체 기록';

    const listHtml = list.length ? list.map(function (r) {
      const imgHtml = r.photo
        ? '<img class="rc-img" src="' + r.photo + '" alt="" data-action="view-read-photo" data-id="' + escAttr(r.id) + '">'
        : '<span class="rc-thumb-empty" aria-hidden="true">📖</span>';
      return '<div class="read-card">' + imgHtml +
        '<div class="rc-main"><div class="rc-title">' + esc(r.title) + '</div><div class="rc-meta">' + fmtShort(r.date) + ' (' + WD[weekdayIdx(r.date)] + ')' + (ui.readDate ? '' : ' · 독서 기록') + '</div></div>' +
        '<span class="rc-count">' + (Number(r.count) || 1) + '권</span>' +
        '<button type="button" class="rc-del" data-action="ask-delete-reading" data-id="' + escAttr(r.id) + '" aria-label="독서 기록 삭제">🗑</button>' +
      '</div>';
    }).join('') : '<div class="empty"><b>아직 독서 기록이 없어요.</b><br>' + (ui.readDate ? '이 날의 기록이 없어요. ‘+ 기록하기’로 남겨 보세요.' : '‘+ 기록하기’를 눌러 첫 책을 남겨 보세요!') + '</div>';

    /* bingo */
    const cells = state.bingo.cells;
    const lines = bingoLines(cells);
    const lineCellIdx = new Set();
    lines.forEach(function (li) { BINGO_LINES[li].forEach(function (i) { lineCellIdx.add(i); }); });
    const stampedCount = cells.filter(function (c) { return c && c.stamp; }).length;
    const bingoCellHtml = BINGO_CHALLENGES.map(function (ch, i) {
      const cell = cells[i];
      const on = !!(cell && cell.stamp);
      let inner = '<span class="bc-ch">' + esc(ch.short) + '</span>';
      if (on) {
        const rec = cell.readId ? state.reading.find(function (r) { return r.id === cell.readId; }) : null;
        inner += '<span class="bc-stamp" aria-hidden="true">' + (lines.some(function (li) { return BINGO_LINES[li].indexOf(i) >= 0; }) ? '🌿' : '⭐') + '</span>' +
          '<span class="bc-book">' + (rec ? esc(rec.title) : '도장 완료') + '</span>' +
          '<span class="bc-date">' + fmtShort(cell.stamp) + '</span>';
      } else {
        inner += '<span class="bc-hint">탭해서 도장</span>';
      }
      return '<button type="button" class="bingo-cell' + (on ? ' is-on' : '') + (lineCellIdx.has(i) ? ' is-line' : '') + '" data-action="bingo-cell" data-index="' + i + '" aria-label="' + escAttr(ch.full + (on ? ' 도장 완료' : ' 도장 찍기')) + '">' + inner + '</button>';
    }).join('');

    /* curated recommendations */
    const recs = REC_BOOKS.filter(function (b) { return b.lang === ui.recFilter; });
    const koN = REC_BOOKS.filter(function (b) { return b.lang === 'ko'; }).length;
    const enN = REC_BOOKS.filter(function (b) { return b.lang === 'en'; }).length;
    const recCards = recs.map(function (b) {
      const lvlCls = b.lang === 'en' ? 'ar' : 'ko';
      return '<div class="rec-card">' +
        '<span class="rec-spine" style="background:' + (b.lang === 'en' ? '#B5654A' : '#3A6B52') + '" aria-hidden="true"></span>' +
        '<div class="rec-main">' +
          '<div class="rec-top"><span class="rec-lvl ' + lvlCls + '">' + esc(b.level) + '</span><span class="rec-author">' + esc(b.author) + '</span></div>' +
          '<div class="rec-title">' + esc(b.title) + '</div>' +
          '<div class="rec-why">' + esc(b.why) + '</div>' +
          '<div class="rec-actions"><span class="rec-author">' + (b.lang === 'en' ? '🔤 AR 영어 추천' : '📖 한글 추천') + '</span>' +
            '<button type="button" class="rec-add" data-action="rec-add" data-id="' + b.id + '">＋ 오늘 독서로 담기</button></div>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="tab-reading">' +
      '<div class="read-col read-col-left">' +
        '<section class="card tight read-hero">' +
          '<div class="sec-head-l"><span class="sec-ico">📖</span><div class="sec-title-wrap"><span class="micro">READING LOG</span><span class="sec-title">' + esc(state.profile.childName) + ' 독서</span><span class="read-total">총 <b>' + readingTotal() + '권</b> 읽었어요! (이번 달 <b>' + readingMonth(curMonth) + '권</b>)</span></div></div>' +
          '<button type="button" class="btn primary" data-action="open-reading-form">＋ 기록하기</button>' +
        '</section>' +
        '<section class="card read-cal" aria-label="월별 독서 달력">' +
          '<div class="month-nav" style="box-shadow:none;border:0;padding:0;margin-bottom:8px">' +
            '<button type="button" class="datenav-btn" data-action="read-shift-month" data-delta="-1" aria-label="이전 달">‹</button>' +
            '<div class="month-title">' + ymLabel(rm) + '<small>이 달에 ' + monthTotal + '권 읽었어요</small></div>' +
            '<button type="button" class="datenav-btn" data-action="read-shift-month" data-delta="1" aria-label="다음 달">›</button>' +
          '</div>' +
          '<div class="cal-head">' + WD.map(function (d, i) { return '<div class="cal-hd' + (i === 0 ? ' sun' : (i === 6 ? ' sat' : '')) + '">' + d + '</div>'; }).join('') + '</div>' +
          '<div class="cal-grid">' + calCells + '</div>' +
          '<div class="memo-foot" style="margin-top:8px"><span>날짜를 누르면 그날 기록만 모아 보여요</span>' + (ui.readDate ? '<button type="button" class="link-btn" data-action="read-show-all" style="border:0;background:none;color:var(--sage);font-weight:800;font-size:10.5px;cursor:pointer;text-decoration:underline">전체 보기</button>' : '') + '</div>' +
        '</section>' +
      '</div>' +

      '<div class="read-col read-col-right">' +
        '<section class="card" aria-label="독서 기록 목록">' +
          '<div class="read-list-head"><span class="read-list-title">' + esc(listTitle) + ' <span class="sec-sub">· ' + list.reduce(function (a, r) { return a + (Number(r.count) || 0); }, 0) + '권</span></span>' +
            (ui.readDate ? '<button type="button" class="chip sub" data-action="read-show-all">전체 보기</button>' : '') + '</div>' +
          '<div style="display:flex;flex-direction:column;gap:7px">' + listHtml + '</div>' +
        '</section>' +
      '</div>' +

      '<div class="read-feature-grid">' +
        '<section class="card" aria-label="겨울방학 독서 빙고">' +
          '<div class="sec-head" style="margin-bottom:8px">' +
            '<div class="sec-head-l"><span class="sec-ico">🎯</span><div class="sec-title-wrap"><span class="micro">WINTER BINGO</span><span class="sec-title">겨울방학 독서 빙고</span></div></div>' +
            '<span class="sec-sub">' + stampedCount + '/9 · <b style="color:var(--mustard-deep)">' + lines.length + '줄</b></span>' +
          '</div>' +
          '<div class="sec-sub" style="margin-bottom:9px">칸을 누르면 도장이 찍히고, 읽은 책을 연결할 수 있어요. 빙고 3줄에 도전해 보세요!</div>' +
          (lines.length ? '<div class="g-best" style="margin-bottom:9px">🎉 빙고 ' + lines.length + '줄 완성! ' + esc(state.profile.childName) + ' 정말 대단해요!</div>' : '') +
          '<div class="bingo-grid">' + bingoCellHtml + '</div>' +
        '</section>' +

        '<section class="card rec-section" aria-label="초등 추천도서 큐레이션">' +
          '<div class="rec-head">' +
            '<div class="sec-head-l"><span class="sec-ico">🌿</span><div class="sec-title-wrap"><span class="micro">@twoai_mom CURATION</span><span class="sec-title">초등 추천도서</span><span class="sec-sub">투아이 독서록에서 고른 대표 20권 — 칸을 눌러 오늘 독서에 바로 담아 보세요</span></div></div>' +
          '</div>' +
          '<div class="chips">' +
            '<button type="button" class="chip sub' + (ui.recFilter === 'ko' ? ' is-on' : '') + '" data-action="rec-filter" data-lang="ko">📖 한글 추천 ' + koN + '</button>' +
            '<button type="button" class="chip sub' + (ui.recFilter === 'en' ? ' is-on' : '') + '" data-action="rec-filter" data-lang="en">🔤 영어 AR ' + enN + '</button>' +
          '</div>' +
          '<div class="rec-cards">' + recCards + '</div>' +
          '<div class="rec-foot">' +
            '<a href="' + READING_LOG_URL + '" target="_blank" rel="noopener">📚 투아이 독서록 전체 보기 →</a>' +
            '<small>한글 추천 42권 + 영어 AR 60권 · AR 퀴즈 번호와 무료 e-book까지 한 곳에</small>' +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  12. Tab: 오답
   * ------------------------------------------------------------------ */
  function renderWrong() {
    const counts = { all: state.wrong.length, pending: 0, done: 0 };
    state.wrong.forEach(function (w) { if (w.reviewed) counts.done++; else counts.pending++; });
    const list = state.wrong.filter(function (w) {
      if (ui.wrongReview === 'pending' && w.reviewed) return false;
      if (ui.wrongReview === 'done' && !w.reviewed) return false;
      if (ui.wrongSubject !== 'all' && w.subject !== ui.wrongSubject) return false;
      return true;
    }).sort(function (a, b) {
      if (a.reviewed !== b.reviewed) return a.reviewed ? 1 : -1;
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
      return 0;
    });

    const reviewChips = [{ k: 'all', l: '전체 ' + counts.all }, { k: 'pending', l: '복습 대기 ' + counts.pending }, { k: 'done', l: '✓ 복습 완료 ' + counts.done }].map(function (c) {
      return '<button type="button" class="chip' + (ui.wrongReview === c.k ? ' is-on' : '') + '" data-action="wrong-review-filter" data-value="' + c.k + '">' + c.l + '</button>';
    }).join('');
    const subjChips = [{ k: 'all', l: '과목 전체' }].concat(SUBJECT_ORDER.map(function (sk) { return { k: sk, l: SUBJECTS[sk].label }; })).map(function (c) {
      return '<button type="button" class="chip sub' + (ui.wrongSubject === c.k ? ' is-on' : '') + '" data-action="wrong-subject-filter" data-value="' + c.k + '">' + c.l + '</button>';
    }).join('');

    const gridHtml = list.length ? '<div class="wrong-grid">' + list.map(function (w) {
      const pic = w.photo
        ? '<img src="' + w.photo + '" alt="' + escAttr(w.memo || '오답 문제 사진') + '">'
        : '<div class="wp-empty" aria-hidden="true">📝</div>';
      return '<article class="wrong-card">' +
        '<button type="button" class="wrong-pic" data-action="wrong-view" data-id="' + escAttr(w.id) + '" aria-label="오답 사진 크게 보기">' + pic + '<span class="wp-expand">🔍 크게 보기</span></button>' +
        '<div class="wrong-body">' +
          '<div class="wrong-tags"><span class="subj-tag ' + w.subject + '">' + esc(SUBJECTS[w.subject].label) + '</span>' +
            '<span class="review-state ' + (w.reviewed ? 'done' : 'pending') + '">' + (w.reviewed ? '✓ 복습 완료' : '복습 대기') + '</span>' +
            '<span class="wrong-date">' + fmtShort(w.createdAt) + ' 기록</span></div>' +
          '<div class="wrong-memo' + (w.memo ? '' : ' blank') + '">' + (w.memo ? esc(w.memo) : '메모 없이 사진만 저장했어요.') + '</div>' +
          '<div class="wrong-foot">' +
            '<button type="button" class="wrong-review-btn' + (w.reviewed ? ' is-reviewed' : '') + '" data-action="wrong-toggle" data-id="' + escAttr(w.id) + '">' + (w.reviewed ? '✓ 복습 완료됨 — 다시 대기로' : '복습 완료 체크') + '</button>' +
            '<button type="button" class="icon-mini del" data-action="ask-delete-wrong" data-id="' + escAttr(w.id) + '" aria-label="오답 삭제">🗑</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>'
      : '<div class="empty">' + (state.wrong.length ? '조건에 맞는 오답이 없어요.<br>필터를 바꿔 보세요.' : '<b>아직 올린 오답 사진이 없어요.</b><br>‘＋ 오답 추가’를 눌러 첫 문제를 올려 보세요!') + '</div>';

    return '<div class="tab-wrong" style="display:flex;flex-direction:column;gap:12px">' +
      '<section class="card tight" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<div class="sec-head-l" style="flex:1;min-width:200px"><span class="sec-ico">✏️</span><div class="sec-title-wrap"><span class="micro">WRONG NOTE</span><span class="sec-title">' + esc(state.profile.childName) + ' 오답노트</span><span class="sec-sub">틀린 문제 사진을 찍어 모아 두고, 복습이 끝나면 체크해요</span></div></div>' +
        '<button type="button" class="btn primary" data-action="open-wrong-form">＋ 오답 추가</button>' +
      '</section>' +
      '<section class="card tight" style="display:flex;flex-direction:column;gap:8px">' +
        '<div class="chips">' + reviewChips + '</div>' +
        '<div class="chips">' + subjChips + '</div>' +
      '</section>' +
      gridHtml +
    '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  13. Modal renderers
   * ------------------------------------------------------------------ */
  function renderModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (!modal) { root.classList.remove('is-open'); root.innerHTML = ''; return; }
    root.classList.add('is-open');
    let inner = '';
    if (modal.type === 'profile') inner = modalProfile();
    else if (modal.type === 'settings') inner = modalSettings();
    else if (modal.type === 'dday') inner = modalDday();
    else if (modal.type === 'bookForm') inner = modalBookForm();
    else if (modal.type === 'bookDetail') inner = modalBookDetail();
    else if (modal.type === 'readingForm') inner = modalReadingForm();
    else if (modal.type === 'wrongForm') inner = modalWrongForm();
    else if (modal.type === 'wrongView') inner = modalWrongView();
    else if (modal.type === 'photoView') inner = modalPhotoView();
    else if (modal.type === 'scheduleForm') inner = modalScheduleForm();
    else if (modal.type === 'bingoCell') inner = modalBingoCell();
    else if (modal.type === 'missionForm') inner = modalMissionForm();
    else if (modal.type === 'confirm') inner = modalConfirm();
    root.innerHTML = '<div class="modal-backdrop" data-action="modal-close"></div>' +
      '<div class="modal-sheet" role="dialog" aria-modal="true" aria-label="' + escAttr(modalTitle(modal)) + '">' +
      '<div class="modal-grip" aria-hidden="true"></div>' + inner + '</div>';
  }

  function modalTitle(m) {
    switch (m.type) {
      case 'profile': return '프로필 편집';
      case 'settings': return '설정과 백업';
      case 'dday': return 'D-Day와 초등 수학 과정';
      case 'bookForm': return m.id ? '문제집 편집' : '문제집 추가';
      case 'bookDetail': return '문제집 정보';
      case 'readingForm': return '독서 기록하기';
      case 'wrongForm': return '오답 추가';
      case 'wrongView': return '오답 크게 보기';
      case 'photoView': return '사진 보기';
      case 'scheduleForm': return '주간 학원 시간표 편집';
      case 'bingoCell': return '독서 빙고 칸';
      case 'missionForm': return m.id ? '미션 수정' : '새 미션 추가';
      case 'confirm': return m.title || '확인';
      default: return '창';
    }
  }
  function modalHead(ico, title, sub) {
    return '<div class="modal-head"><span class="modal-head-ico">' + ico + '</span><div><div class="modal-title">' + title + '</div>' + (sub ? '<div class="modal-sub">' + sub + '</div>' : '') + '</div>' +
      '<button type="button" class="modal-x" data-action="modal-close" aria-label="닫기">✕</button></div>';
  }

  function modalProfile() {
    const p = state.profile;
    return modalHead('🌿', '프로필 편집', '앱 이름과 아이 정보를 바꾸면 배움 노트 전체에 바로 반영돼요.') +
      '<div class="modal-body">' +
        '<div class="field"><label for="pf-apptitle">앱 이름</label><input class="input" id="pf-apptitle" data-draft="appTitle" maxlength="24" value="' + escAttr(p.appTitle) + '"></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="pf-child">아이 이름</label><input class="input" id="pf-child" data-draft="childName" maxlength="12" value="' + escAttr(p.childName) + '"></div>' +
          '<div class="field"><label for="pf-grade">학년 · 과정</label><input class="input" id="pf-grade" data-draft="gradeLabel" maxlength="24" value="' + escAttr(p.gradeLabel) + '"></div>' +
        '</div>' +
        '<div class="field"><label for="pf-goal">하루 기본 목표 (권)</label><input class="input" id="pf-goal" type="number" inputmode="numeric" min="1" max="20" data-draft="dailyGoal" value="' + p.dailyGoal + '"><div class="field-hint">기본값 7권 · ‘딱 1개만 하는 날’은 1권, ‘쉬는 날’은 0권이에요.</div></div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-profile">저장</button></div>';
  }

  function modalSettings() {
    return modalHead('⚙️', '설정과 백업', '기록은 이 기기의 브라우저(localStorage)에만 저장돼요. 기기를 바꾸거나 혹시 모를 때를 대비해 JSON으로 백업해 두세요.') +
      '<div class="modal-body">' +
        '<div class="set-list">' +
          '<div class="set-row"><span class="sr-ico">🌿</span><div class="sr-main"><div class="sr-title">프로필 편집</div><div class="sr-desc">앱 이름 · 아이 이름 · 학년 · 하루 목표</div></div><button type="button" class="btn ghost sm" data-action="open-profile">편집</button></div>' +
          '<div class="set-row"><span class="sr-ico">💾</span><div class="sr-main"><div class="sr-title">JSON 백업 내보내기</div><div class="sr-desc">문제집 · 일별 기록 · 사진 · 독서 · 오답 · 빙고까지 파일 하나로 저장</div></div><button type="button" class="btn primary sm" data-action="export-json">내보내기</button></div>' +
          '<div class="set-row"><span class="sr-ico">📂</span><div class="sr-main"><div class="sr-title">JSON 백업 불러오기</div><div class="sr-desc">내보낸 백업 파일을 골라 기존 기록을 복원해요</div></div><label class="btn butter sm" style="cursor:pointer">불러오기<input type="file" accept="application/json,.json" data-change="import-json" hidden></label></div>' +
          '<div class="set-row"><span class="sr-ico">🎒</span><div class="sr-main"><div class="sr-title">예시 데이터로 미리보기</div><div class="sr-desc">둘러보기용 샘플로 현재 기록을 바꿔요 (백업 후 사용 추천)</div></div><button type="button" class="btn ghost sm" data-action="ask-load-demo">채우기</button></div>' +
          '<div class="set-row"><span class="sr-ico">🧹</span><div class="sr-main"><div class="sr-title">전체 초기화</div><div class="sr-desc">모든 기록을 지우고 처음 상태로 되돌려요</div></div><button type="button" class="btn danger sm" data-action="ask-reset-all">초기화</button></div>' +
        '</div>' +
        '<div class="info-note">🔒 이 앱은 서버가 없어요. 적은 내용과 사진은 이 브라우저에만 남고 밖으로 나가지 않아요.<br>홈 화면에 추가하면 앱처럼 열 수 있고, 인터넷이 없어도 열려요. · v' + APP_VERSION + '</div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">닫기</button></div>';
  }

  function modalDday() {
    const cur = state.curriculum.selectedTerm;
    const termObj = state.curriculum.terms[cur];
    const units = MATH_UNITS[cur];
    const doneN = termObj.units.filter(Boolean).length;
    const dd = ddayInfo(modal.goalDate);
    const tiles = TERMS.map(function (t) {
      const obj = state.curriculum.terms[t];
      const uDone = obj.units.filter(Boolean).length;
      return '<div class="term-tile' + (obj.done ? ' is-done' : '') + (t === cur ? ' is-cur' : '') + '" data-action="term-select" data-term="' + t + '" role="button" tabindex="0" aria-label="' + t + ' 과정 선택">' +
        (t === cur ? '<span style="font-size:11px">🎯</span>' : '') +
        '<span>' + t + '</span><small>' + (obj.done ? '완료 ✓' : uDone + '/' + MATH_UNITS[t].length + ' 단원') + '</small>' +
        '<button type="button" class="term-check" data-action="term-done" data-term="' + t + '" aria-label="' + t + ' 과정 완료 표시">✓</button>' +
      '</div>';
    }).join('');
    const unitRows = units.map(function (u, i) {
      const on = termObj.units[i];
      return '<button type="button" class="unit-row' + (on ? ' is-done' : '') + '" data-action="unit-toggle" data-index="' + i + '">' +
        '<span class="ur-num">' + (i + 1) + '</span><span class="ur-name">' + esc(u) + '</span><span class="ur-state">' + (on ? '완료 ✓' : '미완료') + '</span></button>';
    }).join('');
    return modalHead('🎯', 'D-Day &amp; 초등 수학 과정', '@twoai_mom 배움 노트 로드맵') +
      '<div class="modal-body">' +
        '<div class="field-row">' +
          '<div class="field" style="flex:1.4"><label for="dd-title">목표 이름</label><input class="input" id="dd-title" data-dday="goalTitle" maxlength="30" value="' + escAttr(modal.goalTitle) + '"></div>' +
          '<div class="field"><label for="dd-date">목표 날짜</label><input class="input" id="dd-date" type="date" data-dday="goalDate" value="' + escAttr(modal.goalDate) + '"></div>' +
        '</div>' +
        '<div class="g-best" style="margin-bottom:12px">🎯 ' + esc(modal.goalTitle || '목표') + ' · <b>' + dd.label + '</b>' + (dd.days !== null && dd.days > 0 ? ' (' + dd.days + '일 남음)' : '') + '</div>' +
        '<div class="roadmap-head"><h4>📘 초등 수학 ' + cur + ' 단원 체크</h4><span>' + doneN + ' / ' + units.length + '</span></div>' +
        '<div class="unit-list">' + unitRows + '</div>' +
        '<div class="roadmap-head"><h4>🎓 초등학교 수학 전체 과정 (1~6학년)</h4><span>과정을 누르면 단원 · ✓는 완료</span></div>' +
        '<div class="roadmap-grid">' + tiles + '</div>' +
        '<div class="field-hint" style="margin-top:8px">1-1 ~ 6-2 12학기를 모두 담았어요. 지금은 <b style="color:var(--green)">' + cur + '</b> 과정을 보고 있어요.</div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">닫기</button><button type="button" class="btn primary" data-action="save-dday">저장</button></div>';
  }

  function modalBookForm() {
    const d = modal.draft;
    const subj = SUBJECTS[d.subject] || SUBJECTS.math;
    const areaOpts = subj.areas.map(function (a) { return '<option value="' + escAttr(a) + '"' + (d.area === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('');
    const colorOpts = '<option value="auto"' + (d.color === 'auto' ? ' selected' : '') + '>자동 (책마다 랜덤)</option>' + SPINE_COLORS.map(function (c, i) {
      return '<option value="' + i + '"' + (String(d.color) === String(i) ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('');
    const img = d.coverImg || d.coverUrl || '';
    const cs = COVER_STYLES[d.subject] || COVER_STYLES.math;
    const preview = '<div class="cover-preview">' +
      '<div class="cp-art" style="background:' + cs.c1 + ';color:' + cs.fg + '">' + (img ? '<img src="' + escAttr(img) + '" alt="" onerror="this.style.display=\'none\'">' : '') + '<span>' + esc(d.title || '문제집 제목') + '</span></div>' +
      '<div class="cp-info">표지 이미지를 넣으면 실제 표지로 보여요.<br>비워 두면 과목 색 감성 타이포 표지로 자동 완성돼요.</div>' +
    '</div>';
    return modalHead('📕', modal.id ? '문제집 편집' : '문제집 추가', '책장과 오늘의 체크 목록에 바로 나타나요.') +
      '<div class="modal-body">' +
        '<div class="field"><label for="bf-title">문제집 제목 *</label><input class="input" id="bf-title" data-draft="title" maxlength="60" placeholder="예: 바쁜 초등학생을 위한 빠른 구구단" value="' + escAttr(d.title) + '"></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="bf-subject">과목</label><select class="select" id="bf-subject" data-change="book-draft-subject">' +
            SUBJECT_ORDER.map(function (sk) { return '<option value="' + sk + '"' + (d.subject === sk ? ' selected' : '') + '>' + SUBJECTS[sk].label + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="bf-area">세부 영역</label><select class="select" id="bf-area" data-change="book-draft-area">' + areaOpts + '</select></div>' +
        '</div>' +
        '<div class="field"><span class="field-label">진행 상태</span><div class="seg" role="group">' +
          [['waiting', '대기'], ['active', '⭐ 푸는 중'], ['done', '✓ 완북']].map(function (s) {
            return '<button type="button" class="seg-btn' + (d.status === s[0] ? ' is-on' : '') + '" data-action="book-draft-status" data-status="' + s[0] + '">' + s[1] + '</button>';
          }).join('') + '</div></div>' +
        '<div class="field"><span class="field-label">책등 색 (책장 책등 모드)</span><select class="select" data-change="book-draft-color">' + colorOpts + '</select></div>' +
        '<div class="field"><label for="bf-cover-url">표지 이미지 URL (선택)</label><input class="input" id="bf-cover-url" data-draft="coverUrl" placeholder="https://…" value="' + escAttr(d.coverUrl) + '"></div>' +
        '<div class="field"><span class="field-label">또는 표지 이미지 파일 첨부</span>' +
          '<div class="field-row" style="align-items:center"><label class="btn ghost sm" style="cursor:pointer">🖼️ 파일 선택<input type="file" accept="image/*" data-change="book-cover-file" hidden></label>' +
          (d.coverImg ? '<button type="button" class="btn danger sm" data-action="book-cover-clear">첨부 지우기</button>' : '<span class="field-hint">자동으로 600px로 압축돼요</span>') + '</div>' +
        '</div>' +
        preview +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-book">' + (modal.id ? '수정 저장' : '책장에 추가') + '</button></div>';
  }

  function modalBookDetail() {
    const b = bookById(modal.id);
    if (!b) return modalHead('📕', '문제집 정보', '') + '<div class="empty">문제집을 찾을 수 없어요.</div><div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">닫기</button></div>';
    const ld = lastDoneMap();
    const last = ld[b.id];
    const doneDays = Object.keys(state.days).filter(function (k) { return state.days[k].done && state.days[k].done[b.id]; }).length;
    const staleDays = diffDays(todayYMD(), last || b.createdAt) ;
    const checkedToday = isDoneOn(todayYMD(), b.id);
    const confirmHtml = modal.confirmDelete
      ? '<div class="g-best" style="background:#FBE5DA;border-color:#EFC5B3;color:#8A3A22;display:block">🗑 <b>' + esc(b.title) + '</b>을(를) 정말 삭제할까요?<br><span style="font-weight:600">지금까지의 이 문제집 체크 기록도 함께 지워져요.</span>' +
        '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn danger sm" data-action="delete-book-now" data-id="' + escAttr(b.id) + '">삭제</button><button type="button" class="btn ghost sm" data-action="book-cancel-delete">취소</button></div></div>'
      : '';
    const sub = SUBJECTS[b.subject].label + (b.area !== SUBJECTS[b.subject].label ? ' · ' + b.area : '');
    return modalHead('📕', esc(b.title), esc(sub)) +
      '<div class="modal-body">' +
        '<div class="cover-preview" style="margin-bottom:6px">' + coverArtHTML(b, { small: true, inModal: true }) +
          '<div class="cp-info">' + (last ? '마지막 완료 ' + fmtShort(last) + ' (' + (staleDays >= 7 && b.status === 'active' ? staleDays + '일째 안 함 🔥' : staleDays + '일 전') + ')' : '아직 푼 기록이 없어요') + '<br>지금까지 ' + doneDays + '일 풀었어요 · ' + (b.status === 'active' ? '⭐ 푸는 중' : (b.status === 'done' ? '✓ 완북' : '대기 중')) + '</div>' +
        '</div>' +
        '<div class="field"><span class="field-label">상태 바꾸기</span><div class="seg" role="group">' +
          [['waiting', '대기'], ['active', '⭐ 푸는 중'], ['done', '✓ 완북']].map(function (s) {
            return '<button type="button" class="seg-btn' + (b.status === s[0] ? ' is-on' : '') + '" data-action="book-set-status" data-id="' + escAttr(b.id) + '" data-status="' + s[0] + '">' + s[1] + '</button>';
          }).join('') + '</div></div>' +
        confirmHtml +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn butter' + (checkedToday ? '' : '') + '" data-action="toggle-done" data-id="' + escAttr(b.id) + '">' + (checkedToday ? '✓ 오늘 완료 취소' : '오늘 체크하기') + '</button>' +
        '<button type="button" class="btn ghost" data-action="open-book-form" data-id="' + escAttr(b.id) + '">✎ 편집</button>' +
        '<button type="button" class="btn danger" data-action="ask-delete-book" data-id="' + escAttr(b.id) + '">🗑 삭제</button>' +
      '</div>';
  }

  function modalReadingForm() {
    const d = modal.draft;
    const imgHtml = d.photo ? '<div class="photo-thumb" style="width:84px"><img src="' + d.photo + '" alt="독서 사진"><button type="button" class="photo-del" data-action="reading-photo-clear" aria-label="사진 지우기">×</button></div>' : '';
    const dateVal = d.date || todayYMD();
    return modalHead('📖', '독서 기록하기', '읽은 책 제목과 권수를 남겨 보세요. 사진도 한 장 붙일 수 있어요.') +
      '<div class="modal-body">' +
        '<div class="field"><label for="rf-title">책 제목 *</label><input class="input" id="rf-title" data-draft="title" maxlength="60" placeholder="예: 구름빵" value="' + escAttr(d.title) + '"></div>' +
        '<div class="field-row">' +
          '<div class="field" style="flex:.7"><label for="rf-count">권수</label><input class="input" id="rf-count" type="number" inputmode="numeric" min="1" max="99" data-draft="count" value="' + esc(d.count || 1) + '"></div>' +
          '<div class="field" style="flex:1.3"><label for="rf-date">날짜</label><input class="input" id="rf-date" type="date" data-draft="date" value="' + escAttr(dateVal) + '"></div>' +
        '</div>' +
        '<div class="field"><span class="field-label">사진 (선택)</span><div class="field-row" style="align-items:center;gap:10px"><label class="btn ghost sm" style="cursor:pointer">📷 사진 선택<input type="file" accept="image/*" data-change="reading-photo" hidden></label>' + imgHtml + '</div></div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-reading">기록 저장</button></div>';
  }

  function modalWrongForm() {
    const d = modal.draft;
    const imgHtml = d.photo ? '<div class="photo-thumb" style="width:100%"><img src="' + d.photo + '" alt="오답 문제 미리보기" style="aspect-ratio:4/3"><button type="button" class="photo-del" data-action="wrong-photo-clear" aria-label="사진 지우기">×</button></div>' : '<div class="field-hint">사진 없이 메모만 남겨도 돼요.</div>';
    return modalHead('✏️', '오답 추가', '틀린 문제를 찍어 두고, 틀린 이유나 다시 풀 때 기억할 점을 메모해 두세요.') +
      '<div class="modal-body">' +
        '<div class="field"><span class="field-label">오답 문제 사진</span><div style="display:flex;flex-direction:column;gap:7px"><label class="btn butter sm" style="cursor:pointer;align-self:flex-start">📷 사진 찍기 / 선택<input type="file" accept="image/*" data-change="wrong-photo" hidden></label>' + imgHtml + '</div></div>' +
        '<div class="field"><label for="wf-subject">과목</label><select class="select" id="wf-subject" data-change="wrong-draft-subject">' +
          SUBJECT_ORDER.map(function (sk) { return '<option value="' + sk + '"' + (d.subject === sk ? ' selected' : '') + '>' + SUBJECTS[sk].label + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="wf-memo">메모</label><textarea class="textarea" id="wf-memo" data-draft="memo" maxlength="300" placeholder="예: 받아올림을 잊고 계산했어요. 십의 자리 위에 작은 수를 꼭 적기!">' + esc(d.memo) + '</textarea></div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-wrong">오답 저장</button></div>';
  }

  function modalWrongView() {
    const w = state.wrong.find(function (x) { return x.id === modal.id; });
    if (!w) return modalHead('✏️', '오답', '') + '<div class="empty">오답을 찾을 수 없어요.</div>';
    return modalHead('✏️', esc(SUBJECTS[w.subject].label) + ' 오답 · ' + fmtDate(w.createdAt), w.reviewed ? '✓ 복습 완료' : '복습 대기 중') +
      '<div class="modal-body"><div class="lightbox">' +
        (w.photo ? '<img src="' + w.photo + '" alt="오답 문제 사진">' : '<div class="empty" style="width:100%">사진 없이 메모만 저장된 오답이에요.</div>') +
        '<div class="lightbox-memo">' + (w.memo ? esc(w.memo) : '메모가 없어요.') + '</div>' +
      '</div></div>' +
      '<div class="modal-actions"><button type="button" class="btn primary" data-action="wrong-toggle" data-id="' + escAttr(w.id) + '">' + (w.reviewed ? '복습 대기로 되돌리기' : '✓ 복습 완료 체크') + '</button><button type="button" class="btn ghost" data-action="modal-close">닫기</button></div>';
  }

  function modalPhotoView() {
    return modalHead('📸', esc(modal.title || '사진 보기'), modal.sub || '') +
      '<div class="modal-body"><div class="lightbox"><img src="' + modal.src + '" alt="' + escAttr(modal.title || '사진') + '"></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">닫기</button></div>';
  }

  function modalScheduleForm() {
    const d = modal.draft;
    return modalHead('🎒', '주간 학원 시간표 편집', '월~금 학원 이름을 쉼표(,)로 구분해 적어 주세요. 비워 두면 자유 시간이 돼요.') +
      '<div class="modal-body">' +
        SCHEDULE_KEYS.map(function (k) {
          return '<div class="field"><label for="sf-' + k + '">' + SCHEDULE_LABELS[k] + '요일</label><input class="input" id="sf-' + k + '" data-draft-sched="' + k + '" placeholder="예: 영어, 피아노, 미술" value="' + escAttr(d[k] || '') + '"></div>';
        }).join('') +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-schedule">저장</button></div>';
  }

  function modalBingoCell() {
    const idx = modal.index;
    const ch = BINGO_CHALLENGES[idx];
    const cell = state.bingo.cells[idx] || { stamp: null, readId: null };
    const recs = readingListSorted();
    const options = '<option value="">연결 안 함 (나중에 연결)</option>' + recs.map(function (r) {
      return '<option value="' + escAttr(r.id) + '"' + (cell.readId === r.id ? ' selected' : '') + '>' + esc(fmtShort(r.date) + ' · ' + r.title + ' (' + (Number(r.count) || 1) + '권)') + '</option>';
    }).join('');
    if (cell.stamp) {
      const rec = cell.readId ? state.reading.find(function (r) { return r.id === cell.readId; }) : null;
      return modalHead('🎯', esc(ch.full), '도장 날짜 ' + fmtDate(cell.stamp) + (rec ? ' · 연결한 책: ' + esc(rec.title) : ' · 연결한 책 없음')) +
        '<div class="modal-body">' +
          '<div class="field"><label for="bingo-read-select">읽은 책 연결 바꾸기</label><select class="select" id="bingo-read-select">' + options + '</select></div>' +
        '</div>' +
        '<div class="modal-actions"><button type="button" class="btn danger" data-action="bingo-unstamp">도장 취소</button><button type="button" class="btn primary" data-action="bingo-update">연결 저장</button></div>';
    }
    return modalHead('🎯', esc(ch.full), '칸을 누르면 오늘 날짜로 도장이 찍혀요. 읽은 책을 연결해 두면 빙고판에서 바로 보여요.') +
      '<div class="modal-body">' +
        '<div class="field"><label for="bingo-read-select">읽은 책 연결 (선택)</label><select class="select" id="bingo-read-select">' + options + '</select>' +
          '<div class="field-hint">연결할 책이 아직 없다면 <b>새 독서 기록으로 연결</b>을 눌러 바로 기록하고 도장까지 찍어 보세요.</div></div>' +
        '<button type="button" class="btn ghost block" data-action="bingo-new-reading">＋ 새 독서 기록으로 연결하기</button>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn butter" data-action="bingo-stamp">⭐ 도장 찍기</button></div>';
  }

  function modalConfirm() {
    return modalHead(modal.danger ? '🧹' : '❓', modal.title || '확인', '') +
      '<div class="modal-body"><div class="sec-sub" style="font-size:12.5px;line-height:1.65;color:var(--ink-soft)">' + modal.message + '</div></div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn ' + (modal.danger ? 'danger' : 'primary') + '" data-action="confirm-yes">' + esc(modal.confirmLabel || '확인') + '</button></div>';
  }

  function openModal(m) { modal = m; renderModal(); }
  function closeModal() { modal = null; renderModal(); }
  function refreshModal() { if (modal) renderModal(); }

  /* ------------------------------------------------------------------ *
   *  14. Actions
   * ------------------------------------------------------------------ */
  function setTab(tab) { if (TAB_DEFS.some(function (t) { return t.id === tab; })) { ui.tab = tab; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }

  function toggleDone(bookId) {
    const ymd = ui.selectedDate;
    const b = bookById(bookId);
    if (!b) return;
    const d = ensureDay(ymd);
    const was = !!d.done[bookId];
    if (was) delete d.done[bookId];
    else {
      d.done[bookId] = 1;
      if (b.status === 'waiting') b.status = 'active';
    }
    syncDayStamp(ymd);
    recomputeMaxStreak();
    save();
    renderAll();
    if (!was) {
      const cnt = doneCount(ymd);
      const goal = goalFor(ymd);
      if (dayMode(ymd) !== 'rest' && cnt === goal) {
        showToast('🎉 목표 ' + goal + '권 달성! ' + state.profile.childName + ' 정말 잘했어요!');
        confetti(30);
      } else if (cnt === goal) {
        showToast('🎉 오늘 목표 달성! ' + cnt + '권 완료');
        confetti(26);
      } else {
        showToast('✓ 완료 체크! 오늘 ' + cnt + '권 풀었어요');
      }
    } else {
      showToast('체크를 풀었어요');
    }
  }

  function syncDayStamp(ymd) {
    const d = state.days[ymd];
    const cnt = doneCount(ymd);
    const hasDay = state.stamps.cells.some(function (c) { return c.type === 'day' && c.date === ymd; });
    if (cnt > 0) {
      if (!hasDay) addStampCell({ type: 'day', date: ymd }, true);
      if (d && d.doubleStamp && !state.stamps.cells.some(function (c) { return c.type === 'double' && c.date === ymd; })) addStampCell({ type: 'double', date: ymd }, true);
    } else {
      state.stamps.cells = state.stamps.cells.filter(function (c) { return !((c.type === 'day' || c.type === 'double') && c.date === ymd); });
    }
  }

  function addStampCell(cell, silent) {
    if (state.stamps.cells.length >= 20) {
      state.stamps.archive.push({ cells: state.stamps.cells, rewardMemo: state.stamps.rewardMemo || '', completedAt: todayYMD() });
      state.stamps.panelsDone = (state.stamps.panelsDone || 0) + 1;
      state.stamps.rewardMemo = '';
      state.stamps.cells = [];
    }
    state.stamps.cells.push(cell);
    const pos = state.stamps.cells.length;
    if (!silent) {
      if (pos === 20) { showToast('🎉 20칸 완성! 성실상판 한 판을 다 채웠어요!'); confetti(30); }
      else if (isLuckyPos(pos)) showToast('🎁 ' + pos + '번 럭키 칸! 도장이 찍혔어요');
      else showToast('✨ 성실상 도장이 찍혔어요!');
    } else if (pos === 20) {
      // 자동 적립으로 20칸이 꽉 찬 경우도 살짝 알려줘요
      setTimeout(function () { showToast('🎉 20칸 완성! 성실상판 한 판을 다 채웠어요!'); confetti(26); }, 500);
    }
    save();
  }

  function setMode(ymd, mode) {
    const d = ensureDay(ymd);
    const cur = d.mode || 'normal';
    const next = cur === mode ? 'normal' : mode;
    d.mode = next;
    save(); renderAll();
    if (next === 'one') showToast('⚡ 딱 1개만 하는 날 — 목표는 1권!');
    else if (next === 'rest') showToast('🌿 오늘은 쉬는 날 — 연속 도전은 그대로 이어져요');
    else showToast('기본 목표로 돌아왔어요');
  }

  function adjustVocab(delta) {
    const ymd = ui.selectedDate;
    const d = ensureDay(ymd);
    d.vocab = Math.max(0, Math.min(999, (Number(d.vocab) || 0) + delta));
    save(); renderAll();
  }
  function setVocabValue(v) {
    const ymd = ui.selectedDate;
    const d = ensureDay(ymd);
    const n = Math.max(0, Math.min(999, Math.round(Number(v) || 0)));
    const same = (Number(d.vocab) || 0) === n;
    d.vocab = n;
    save(); renderAll();
    if (!same) showToast('외운 영단어 ' + n + '개로 저장했어요');
  }

  /* ---------- timer ---------- */
  function startTimer(minutes) {
    const sec = Math.round(minutes * 60);
    state.timer = { date: todayYMD(), targetSec: sec, remainingSec: sec, running: true, lastTick: Date.now() };
    save(); renderAll();
    showToast('⏱ ' + minutes + '분 타이머 시작! 집중해 볼까요?');
  }
  function timerMain() {
    const tm = state.timer;
    if (tm.running) {
      tm.remainingSec = timerRemainingSec();
      tm.running = false; tm.lastTick = null;
      save(); renderAll(); showToast('⏸ 타이머를 잠시 멈췄어요');
    } else if (timerIsPaused()) {
      tm.running = true; tm.lastTick = Date.now();
      save(); renderAll(); showToast('▶ 타이머를 이어서 시작해요');
    } else {
      startTimer(Math.max(1, Math.round(tm.targetSec / 60)));
    }
  }
  function timerFinish() {
    const tm = state.timer;
    const spent = Math.round(tm.targetSec - timerRemainingSec());
    if (spent < 1) { showToast('아직 흐른 시간이 없어요'); return; }
    const ymd = tm.date || todayYMD();
    const d = ensureDay(ymd);
    d.studySec = (Number(d.studySec) || 0) + spent;
    state.timer = { date: todayYMD(), targetSec: tm.targetSec, remainingSec: tm.targetSec, running: false, lastTick: null };
    if (ui.missionFocus) ui.missionFocus = null;
    save(); renderAll();
    showToast('⏱ ' + fmtMin(spent) + ' 공부 완료! 오늘 누적 ' + fmtMin(d.studySec));
  }
  function timerReset() {
    const tm = state.timer;
    state.timer = { date: todayYMD(), targetSec: tm.targetSec || 600, remainingSec: tm.targetSec || 600, running: false, lastTick: null };
    if (ui.missionFocus) ui.missionFocus = null;
    save(); renderAll(); showToast('타이머를 초기화했어요');
  }
  function completeTimer() {
    const tm = state.timer;
    const ymd = tm.date || todayYMD();
    const d = ensureDay(ymd);
    d.studySec = (Number(d.studySec) || 0) + tm.targetSec;
    state.timer = { date: todayYMD(), targetSec: tm.targetSec, remainingSec: tm.targetSec, running: false, lastTick: null };
    const focus = ui.missionFocus;
    if (focus) focus.finished = true;
    save(); renderAll();
    if (focus) {
      showToast('🎉 ' + Math.round(tm.targetSec / 60) + '분 집중 완료! 이제 ⭐ 미션 클리어!를 눌러요');
      confetti(24);
      playChime();
      speak('시간이 다 됐어요! 정말 집중 잘했어요. 미션 클리어를 눌러 볼까요?');
    } else {
      showToast('⏰ 타이머 완료! ' + Math.round(tm.targetSec / 60) + '분을 공부 시간에 더했어요');
      confetti(18);
    }
  }
  function tickTimer() {
    const tm = state.timer;
    if (!tm || !tm.running) return;
    const rem = timerRemainingSec();
    if (rem <= 0) { completeTimer(); return; }
    const clock = document.getElementById('timer-clock');
    if (clock) clock.textContent = fmtClock(rem);
  }

  /* ---------- photos ---------- */
  function onStudyPhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const ymd = ui.selectedDate;
    compressImageFile(file, 1100, 0.7).then(function (data) {
      const d = ensureDay(ymd);
      d.photos.push(data);
      if (!save()) { d.photos.pop(); renderAll(); return; }
      renderAll(); showToast('📸 공부 사진을 저장했어요 (' + d.photos.length + '장)');
    }).catch(function (err) { showToast('⚠️ ' + (err && err.message ? err.message : '사진을 올리지 못했어요')); });
  }
  function delStudyPhoto(index) {
    const ymd = ui.selectedDate;
    const d = peekDay(ymd); if (!d || !d.photos) return;
    d.photos.splice(index, 1);
    save(); renderAll(); showToast('사진을 삭제했어요');
  }

  /* ---------- books ---------- */
  function openBookForm(id) {
    const b = id ? bookById(id) : null;
    let draft;
    if (b) {
      draft = { title: b.title, subject: b.subject, area: b.area, status: b.status, coverUrl: b.coverUrl || '', coverImg: b.coverImg || '', color: b.color || 'auto' };
    } else {
      const subj = (SUBJECTS[ui.bookFilter] ? ui.bookFilter : 'math');
      draft = { title: '', subject: subj, area: (SUBJECTS[subj].areas.indexOf(ui.areaFilter) >= 0 ? ui.areaFilter : SUBJECTS[subj].areas[0]), status: 'waiting', coverUrl: '', coverImg: '', color: 'auto' };
    }
    openModal({ type: 'bookForm', id: id || null, draft: draft });
  }
  function saveBook() {
    const d = modal.draft;
    const title = String(d.title || '').trim();
    if (!title) { showToast('문제집 제목을 적어 주세요'); const el = document.getElementById('bf-title'); if (el) el.focus(); return; }
    const subj = SUBJECTS[d.subject] ? d.subject : 'math';
    const area = SUBJECTS[subj].areas.indexOf(d.area) >= 0 ? d.area : SUBJECTS[subj].areas[0];
    if (modal.id) {
      const b = bookById(modal.id);
      if (b) { b.title = title; b.subject = subj; b.area = area; b.status = d.status; b.coverUrl = (d.coverUrl || '').trim(); b.coverImg = d.coverImg || ''; b.color = d.color || 'auto'; }
      showToast('문제집을 수정했어요');
    } else {
      state.books.push({ id: uid('bk'), title: title, subject: subj, area: area, status: d.status || 'waiting', coverUrl: (d.coverUrl || '').trim(), coverImg: d.coverImg || '', color: d.color || 'auto', createdAt: todayYMD() });
      showToast('📚 문제집을 책장에 추가했어요');
    }
    save(); closeModal(); renderAll();
  }
  function deleteBookNow(id) {
    state.books = state.books.filter(function (b) { return b.id !== id; });
    Object.keys(state.days).forEach(function (ymd) { const d = state.days[ymd]; if (d && d.done && d.done[id]) { delete d.done[id]; } });
    // 삭제로 0권이 된 날의 자동 도장 정리
    Object.keys(state.days).forEach(function (ymd) { const d = state.days[ymd]; if (d && Object.keys(d.done || {}).length === 0) { state.stamps.cells = state.stamps.cells.filter(function (c) { return !((c.type === 'day' || c.type === 'double') && c.date === ymd); }); } });
    recomputeMaxStreak();
    save(); closeModal(); renderAll(); showToast('문제집을 삭제했어요');
  }

  /* ---------- stamps ---------- */
  function toggleDouble() {
    const t = todayYMD();
    const d = ensureDay(t);
    if (d.doubleStamp) {
      d.doubleStamp = false;
      state.stamps.cells = state.stamps.cells.filter(function (c) { return !(c.type === 'double' && c.date === t); });
      save(); renderAll(); showToast('더블 적립 이벤트를 껐어요');
    } else {
      d.doubleStamp = true;
      if (doneCount(t) > 0 && !state.stamps.cells.some(function (c) { return c.type === 'double' && c.date === t; })) {
        addStampCell({ type: 'double', date: t }, true);
        renderAll(); showToast('⚡ 더블 적립! 오늘 도장이 1+1로 찍혔어요');
      } else {
        save(); renderAll(); showToast('⚡ 오늘 더블 적립 ON — 오늘 첫 도장은 1+1!');
      }
    }
  }
  function addBonusStamp() {
    addStampCell({ type: 'bonus', date: todayYMD() }, false);
    renderAll();
  }
  function startNewPanel() {
    if (state.stamps.cells.length < 20) return;
    state.stamps.archive.push({ cells: state.stamps.cells.slice(), rewardMemo: state.stamps.rewardMemo || '', completedAt: todayYMD() });
    state.stamps.panelsDone = (state.stamps.panelsDone || 0) + 1;
    state.stamps.rewardMemo = '';
    state.stamps.cells = [];
    save(); renderAll(); showToast('🎉 ' + state.stamps.panelsDone + '번째 성실상판 완성! 새 판을 시작해요'); confetti(30);
  }

  /* ---------- reading ---------- */
  function openReadingForm(prefill) {
    const date = prefill && prefill.date ? prefill.date : (ui.readDate || todayYMD());
    openModal({ type: 'readingForm', draft: { title: (prefill && prefill.title) || '', count: 1, date: date, photo: '' }, fromBingo: prefill && prefill.fromBingo != null ? prefill.fromBingo : null });
  }
  function saveReading() {
    const d = modal.draft;
    const title = String(d.title || '').trim();
    if (!title) { showToast('책 제목을 적어 주세요'); const el = document.getElementById('rf-title'); if (el) el.focus(); return; }
    const count = Math.max(1, Math.min(99, Math.round(Number(d.count) || 1)));
    const date = isValidYMD(d.date) ? d.date : todayYMD();
    const rec = { id: uid('rd'), title: title, count: count, date: date, photo: d.photo || '', createdAt: new Date().toISOString() };
    state.reading.push(rec);
    const bingoIdx = modal.fromBingo;
    let bingoLineHit = 0;
    if (bingoIdx != null) {
      const before = bingoLines(state.bingo.cells).length;
      state.bingo.cells[bingoIdx] = { stamp: todayYMD(), readId: rec.id };
      const after = bingoLines(state.bingo.cells).length;
      bingoLineHit = Math.max(0, after - before);
    }
    save(); closeModal(); renderAll();
    if (bingoLineHit > 0) { showToast('🎉 빙고 ' + bingoLineHit + '줄 완성! 독서 기록도 저장했어요'); confetti(30); }
    else if (bingoIdx != null) showToast('📖 독서 기록 저장 + 빙고 도장 완료!');
    else showToast('📖 독서 기록을 저장했어요: ' + title + ' ' + count + '권');
  }
  function recAdd(recId) {
    const b = REC_BOOKS.find(function (x) { return x.id === recId; });
    if (!b) return;
    openReadingForm({ title: b.title, date: ui.readDate || todayYMD() });
  }

  /* ---------- bingo ---------- */
  function bingoStamp() {
    const idx = modal.index;
    const sel = document.getElementById('bingo-read-select');
    const readId = sel ? (sel.value || null) : null;
    const before = bingoLines(state.bingo.cells).length;
    state.bingo.cells[idx] = { stamp: todayYMD(), readId: readId };
    const after = bingoLines(state.bingo.cells).length;
    save(); closeModal(); renderAll();
    if (after > before) { showToast('🎉 빙고 ' + after + '줄 완성! 정말 대단해요!'); confetti(30); }
    else showToast('⭐ 독서 빙고 도장을 찍었어요!');
  }
  function bingoUpdate() {
    const idx = modal.index;
    const sel = document.getElementById('bingo-read-select');
    const cell = state.bingo.cells[idx];
    if (cell) cell.readId = sel ? (sel.value || null) : null;
    save(); closeModal(); renderAll(); showToast('연결된 책을 저장했어요');
  }
  function bingoUnstamp() {
    const idx = modal.index;
    const before = bingoLines(state.bingo.cells).length;
    state.bingo.cells[idx] = { stamp: null, readId: null };
    const after = bingoLines(state.bingo.cells).length;
    save(); closeModal(); renderAll();
    showToast(before !== after ? '도장을 취소했어요 (빙고 ' + (before - 1) + '줄)' : '도장을 취소했어요');
  }

  /* ---------- wrong notes ---------- */
  function openWrongForm() { openModal({ type: 'wrongForm', draft: { subject: 'math', memo: '', photo: '' } }); }
  function saveWrong() {
    const d = modal.draft;
    if (!d.photo && !String(d.memo || '').trim()) { showToast('사진이나 메모 중 하나는 있어야 해요'); return; }
    state.wrong.push({ id: uid('wr'), subject: SUBJECTS[d.subject] ? d.subject : 'math', memo: String(d.memo || '').trim(), photo: d.photo || '', createdAt: todayYMD(), reviewed: false, reviewedAt: null });
    save(); closeModal(); renderAll(); showToast('✏️ 오답을 저장했어요');
  }

  /* ---------- settings / backup ---------- */
  function exportJSON() {
    try {
      const data = JSON.stringify(state, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'twoai-learning-note-backup-' + todayYMD().replace(/-/g, '') + '.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast('💾 JSON 백업 파일을 내려받았어요');
    } catch (e) { showToast('⚠️ 백업을 만들지 못했어요'); }
  }
  function importJSON(file) {
    if (!file) return;
    readFileText(file).then(function (txt) {
      let obj;
      try { obj = JSON.parse(txt); } catch (e) { showToast('⚠️ JSON 파일을 읽을 수 없어요'); return; }
      if (!obj || typeof obj !== 'object' || (!obj.days && !obj.books && !obj.profile && !obj.reading)) { showToast('⚠️ 투아이 배움 노트 백업 파일이 아니에요'); return; }
      state = normalize(obj);
      recomputeMaxStreak();
      save(); closeModal(); renderAll();
      showToast('📂 백업을 불러왔어요 — 문제집 ' + state.books.length + '권, 기록 ' + Object.keys(state.days).length + '일');
    }).catch(function () { showToast('⚠️ 파일을 읽지 못했어요'); });
  }

  function resetAll() { state = defaultState(); ui.missionPop = null; ui.missionFocus = null; ui.missionBoard = false; save(); closeModal(); ui.selectedDate = todayYMD(); ui.calSel = todayYMD(); ui.calMonth = todayYMD().slice(0, 7); ui.readMonth = todayYMD().slice(0, 7); ui.readDate = null; renderAll(); showToast('🧹 모든 기록을 초기화했어요'); }

  /* ---------- demo data ---------- */
  function makeDemoCanvas(kind, lines) {
    try {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 480;
      const x = c.getContext('2d');
      if (kind === 'photo') {
        const g = x.createLinearGradient(0, 0, 640, 480);
        g.addColorStop(0, '#F7F0DD'); g.addColorStop(1, '#EADFC4');
        x.fillStyle = g; x.fillRect(0, 0, 640, 480);
        x.fillStyle = '#FFFEFB'; x.strokeStyle = 'rgba(30,61,46,.18)'; x.lineWidth = 2;
        x.beginPath(); x.roundRect(70, 54, 500, 372, 16); x.fill(); x.stroke();
        x.fillStyle = '#1E3D2E'; x.font = '800 30px sans-serif'; x.fillText(lines[0] || '오늘의 공부', 104, 122);
        x.fillStyle = '#54665A'; x.font = '600 21px sans-serif';
        for (let i = 1; i < lines.length; i++) x.fillText(lines[i], 104, 122 + i * 48);
        x.fillStyle = '#F6DA7F'; x.beginPath(); x.arc(500, 96, 26, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#1E3D2E'; x.font = '800 26px sans-serif'; x.fillText('★', 487, 105);
      } else {
        x.fillStyle = '#FBF5E6'; x.fillRect(0, 0, 640, 480);
        x.strokeStyle = 'rgba(30,61,46,.12)'; x.lineWidth = 2;
        for (let yy = 120; yy < 460; yy += 46) { x.beginPath(); x.moveTo(44, yy); x.lineTo(596, yy); x.stroke(); }
        x.fillStyle = '#1E3D2E'; x.font = '800 32px sans-serif'; x.fillText(lines[0] || '오답 노트', 48, 76);
        x.fillStyle = '#2C5740'; x.font = '700 26px sans-serif';
        for (let i = 1; i < lines.length; i++) x.fillText(lines[i], 48, 76 + i * 80);
        x.strokeStyle = '#B5654A'; x.lineWidth = 5; x.beginPath(); x.moveTo(420, 130); x.lineTo(470, 180); x.moveTo(470, 130); x.lineTo(420, 180); x.stroke();
      }
      return c.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }

  function buildDemoState() {
    const t = todayYMD();
    const d = function (off) { return addDays(t, off); };
    const s = defaultState();
    const today = new Date();
    const ym = todayYMD().slice(0, 7);
    s.profile = Object.assign({}, s.profile, { appTitle: '투아이 배움 노트', childName: '율토끼', gradeLabel: '초등 2학년 과정', goalTitle: '수학 2학년 마스터하기', goalDate: '2027-07-31', dailyGoal: 7 });

    const defs = [
      ['b1', '따라 하면 풀리는 초등 수학 2-1 상', 'math', '교과·문장제', 'active', -22],
      ['b2', '나 혼자 푼다 바빠 수학 문장제 2-1', 'math', '교과·문장제', 'active', -22],
      ['b3', '바쁜 초등학생을 위한 빠른 시계와 시간', 'math', '연산·영역', 'active', -30],
      ['b4', '바쁜 초등학생을 위한 빠른 구구단', 'math', '연산·영역', 'active', -25],
      ['b5', '원리셈 초등 1학년 6 (두 자리 수 ± 한 자리 수)', 'math', '연산·영역', 'active', -28],
      ['b6', '창의사고력 초등수학 팩토 Lv.1 영역 A', 'math', '경시·사고력', 'active', -20],
      ['b7', '기적의 수학 문장제 2', 'math', '심화', 'waiting', -8],
      ['b8', '쎈 연산 2-1', 'math', '연산·영역', 'done', -40],
      ['k1', '기적의 독해력 2A', 'korean', '독해', 'active', -20],
      ['k2', '뿌리깊은 초등국어 독해력 2단계', 'korean', '독해', 'active', -20],
      ['k3', '뿌리깊은 초등국어 어휘 2단계', 'korean', '어휘·한자', 'active', -15],
      ['k4', '세 마리 토끼 잡는 독서 논술 2단계', 'korean', '쓰기·논술', 'waiting', -6],
      ['k5', '신문으로 배우는 초등 배경지식', 'korean', '배경지식·신문', 'waiting', -5],
      ['e1', '기적의 영단어 500', 'english', '영단어', 'active', -18],
      ['e2', '바쁜 초등학생을 위한 빠른 파닉스', 'english', '영단어', 'active', -12],
      ['e3', '초등 영어 문장 따라쓰기 노트', 'english', '파라쓰기·문장', 'active', -14],
      ['s1', '우등생 과학 2-2', 'science', '과학·전과목', 'active', -10],
      ['s2', '백점 초등 사회 2-2', 'science', '과학·전과목', 'waiting', -9],
    ];
    s.books = defs.map(function (x) { return { id: x[0], title: x[1], subject: x[2], area: x[3], status: x[4], createdAt: d(x[5]), coverUrl: '', coverImg: '', color: 'auto' }; });

    function setDay(off, doneList, extra) {
      const ymd = d(off);
      s.days[ymd] = Object.assign({ done: {}, studySec: 0, vocab: 0, mode: 'normal', memo: '', photos: [], doubleStamp: false }, extra || {});
      doneList.forEach(function (id) { s.days[ymd].done[id] = 1; });
    }
    setDay(-1, ['b1', 'b2', 'b4', 'k1', 'k3'], { studySec: 1800, vocab: 12, memo: '오늘은 스스로 문제집을 펼쳐서 기특했어요 💛', photos: [makeDemoCanvas('photo', ['12월 19일 공부 기록', '따라 하면 풀리는 초등 수학 2-1 상', '기적의 독해력 2A · 2쪽', '오늘도 해냈어! ⭐'])] });
    setDay(-2, ['b1', 'b4', 'b5', 'e3'], { studySec: 1200, vocab: 8, memo: '구슬이 5개 남았는지 스스로 검산했어요.' });
    setDay(-3, [], { mode: 'rest', memo: '오늘은 푹 쉬는 날 🌿' });
    setDay(-4, ['b1', 'b2', 'b6', 'e1', 'k1', 'k2', 'b4'], { studySec: 2400, vocab: 15 });
    setDay(-5, ['b2', 'e1', 'e2', 's1'], { studySec: 900, vocab: 5 });
    setDay(-8, ['b1', 'b2', 'b4', 'k1', 'k2', 'k4'], { studySec: 1800, vocab: 10 });
    setDay(-9, ['b3'], { studySec: 600 });
    setDay(-10, ['b1', 'b2', 'k1', 'k3'], { studySec: 1500, vocab: 6 });

    // 성실상: 공부한 날(도장) 순서대로 쌓기
    Object.keys(s.days).sort().forEach(function (ymd) {
      if (Object.keys(s.days[ymd].done).length > 0) s.stamps.cells.push({ type: 'day', date: ymd });
    });
    s.stamps.rewardMemo = '아이스크림 맛있는 거 먹기 🍦';

    // 독서
    s.reading = [
      { id: 'rd1', title: '수학도둑 1', count: 4, date: d(-1), photo: '', createdAt: new Date().toISOString() },
      { id: 'rd2', title: '구름빵', count: 1, date: d(-2), photo: '', createdAt: new Date().toISOString() },
      { id: 'rd3', title: '만복이네 떡집', count: 2, date: d(-5), photo: '', createdAt: new Date().toISOString() },
      { id: 'rd4', title: 'Dog Man 1', count: 1, date: d(-8), photo: '', createdAt: new Date().toISOString() },
    ];

    // 오답
    s.wrong = [
      { id: 'wr1', subject: 'math', memo: '받아올림을 잊고 계산했어요. 다음엔 십의 자리 위에 작은 수를 꼭 적기!', photo: makeDemoCanvas('wrong', ['틀린 문제 · 2학년 수학', '37 + 25 = 52  (✗)', '→ 37 + 25 = 62', '십의 자리 올림수를 꼭 적자!']), createdAt: d(-2), reviewed: false, reviewedAt: null },
      { id: 'wr2', subject: 'korean', memo: '주어와 서술어의 짝을 찾는 문제. 문제에서 누가 무엇을 했는지 먼저 동그라미 치기.', photo: makeDemoCanvas('wrong', ['틀린 문제 · 초등 국어', '누가 무엇을 했을까요?', '→ 주어: 토끼 · 서술어: 뛰어갔다']), createdAt: d(-4), reviewed: true, reviewedAt: d(-3) },
      { id: 'wr3', subject: 'math', memo: '시계 보기에서 긴바늘이 7, 짧은바늘이 3이면 3시 35분인데 7시 15분으로 적었어요.', photo: '', createdAt: d(-6), reviewed: false, reviewedAt: null },
    ];

    // 독서 빙고 일부 도장
    s.bingo.cells[0] = { stamp: d(-2), readId: 'rd2' };
    s.bingo.cells[4] = { stamp: d(-5), readId: 'rd3' };
    s.bingo.cells[5] = { stamp: d(-8), readId: 'rd4' };
    s.bingo.cells[1] = { stamp: d(-1), readId: null };

    s.stats.maxStreak = 5;
    s.curriculum = defaultCurriculum();
    return s;
  }

  function loadDemo() { state = buildDemoState(); recomputeMaxStreak(); save(); closeModal(); ui.selectedDate = todayYMD(); ui.calSel = todayYMD(); ui.calMonth = todayYMD().slice(0, 7); ui.readMonth = todayYMD().slice(0, 7); ui.readDate = null; ui.tab = 'daily'; renderAll(); showToast('🎒 예시 데이터를 채웠어요 — 마음껏 둘러보세요!'); }

  /* ------------------------------------------------------------------ *
   *  14.5 거실 미션 보드 — 시간 알림 + 음성 안내 + 미션 클리어
   * ------------------------------------------------------------------ */
  let audioCtx = null;
  let audioUnlocked = false;
  const missionDebug = { chimes: 0, fanfares: 0, blips: 0, spoken: [] };
  const MISSION_ICONS = [['🔢', '수학'], ['✏️', '국어·쓰기'], ['🔤', '영어'], ['📚', '독서'], ['🧮', '연산'], ['🎨', '미술'], ['🎵', '음악'], ['🧩', '퍼즐'], ['🌟', '기타']];

  function defaultMissions() {
    return [
      { id: 'ms_math', time: '10:00', title: '수학 10분 미션', icon: '🔢', minutes: 10, on: true },
      { id: 'ms_korean', time: '10:30', title: '국어 10분 미션', icon: '✏️', minutes: 10, on: true },
      { id: 'ms_english', time: '16:00', title: '영어 리딩 미션', icon: '🔤', minutes: 15, on: true },
      { id: 'ms_reading', time: '19:30', title: '자유독서 15분 미션', icon: '📚', minutes: 15, on: true },
    ];
  }
  function defaultMissionState() {
    return { sound: true, voice: true, missions: defaultMissions(), done: {}, lastFired: {} };
  }

  /* ---------- Web Audio 차임벨 · 팡파레 · 블립 ---------- */
  function getAudioCtx() {
    if (audioCtx) return audioCtx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    } catch (e) { audioCtx = null; }
    return audioCtx;
  }
  function unlockAudio() {
    const ctx = getAudioCtx();
    if (ctx) {
      try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) { /* noop */ }
      try {
        // 아주 짧은 무음 톤 — iOS 사파리에서도 소리 잠금이 풀려요
        const o = ctx.createOscillator(); const g = ctx.createGain();
        g.gain.value = 0.0001; o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.02);
      } catch (e) { /* noop */ }
    }
    audioUnlocked = true;
    if ('speechSynthesis' in window) { try { window.speechSynthesis.getVoices(); } catch (e) { /* noop */ } }
    return audioUnlocked;
  }
  function playTone(freq, offset, dur, type, vol) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (offset || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.18), t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.3));
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + (dur || 0.3) + 0.06);
    } catch (e) { /* noop */ }
  }
  function resumeAudio() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) { /* noop */ }
  }
  function playBlip() {
    if (!state.mission.sound) return;
    resumeAudio();
    if (!getAudioCtx()) return;
    playTone(880, 0, 0.12, 'sine', 0.11);
    playTone(1174.66, 0.09, 0.2, 'sine', 0.11);
    missionDebug.blips++;
  }
  function playChime() {
    if (!state.mission.sound) return;
    resumeAudio();
    if (!getAudioCtx()) return;
    // 학교 종소리 느낌의 차임벨 (도-미-솔-도-솔-도-미)
    const notes = [
      [523.25, 0.00, 0.55], [659.25, 0.20, 0.55], [783.99, 0.40, 0.6], [1046.5, 0.60, 0.9],
      [783.99, 0.98, 0.55], [1046.5, 1.18, 0.6], [1318.5, 1.38, 1.25],
    ];
    notes.forEach(function (n) {
      playTone(n[0], n[1], n[2], 'triangle', 0.19);
      playTone(n[0] * 2, n[1], n[2] * 0.55, 'sine', 0.055);
    });
    missionDebug.chimes++;
  }
  function playFanfare() {
    if (!state.mission.sound) return;
    resumeAudio();
    if (!getAudioCtx()) return;
    // 경쾌한 팡파레: 따따따-따-따-따-쨘!
    const notes = [
      [523.25, 0.00, 0.16], [523.25, 0.15, 0.16], [523.25, 0.30, 0.16],
      [659.25, 0.45, 0.2], [783.99, 0.66, 0.2], [1046.5, 0.88, 0.42],
      [1318.5, 1.18, 0.9],
    ];
    notes.forEach(function (n) {
      playTone(n[0], n[1], n[2], 'triangle', 0.2);
      playTone(n[0] * 0.5, n[1], n[2], 'sine', 0.05);
    });
    [1046.5, 1318.5, 1567.98].forEach(function (f, i) { playTone(f, 1.18 + i * 0.015, 0.95, 'sine', 0.07); });
    missionDebug.fanfares++;
  }

  /* ---------- Web Speech 음성 안내 ---------- */
  function speak(text) {
    if (!state.mission.voice || !text) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') return;
    try {
      const syn = window.speechSynthesis;
      if (syn.cancel) syn.cancel();
      const u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.95;
      u.pitch = 1.08;
      const voices = syn.getVoices ? (syn.getVoices() || []) : [];
      const ko = voices.find ? voices.find(function (v) { return /^ko/i.test(String(v.lang || '')); }) : null;
      if (ko) u.voice = ko;
      syn.speak(u);
      missionDebug.spoken.push(String(text));
      if (missionDebug.spoken.length > 20) missionDebug.spoken.shift();
    } catch (e) { /* noop */ }
  }

  /* ---------- 미션 목록 도우미 ---------- */
  function sortedMissions() {
    return state.mission.missions.slice().sort(function (a, b) {
      if (a.time !== b.time) return a.time < b.time ? -1 : 1;
      return String(a.title).localeCompare(String(b.title));
    });
  }
  function missionById(id) { return state.mission.missions.find(function (m) { return m.id === id; }) || null; }
  function missionDoneToday(id) { const d = state.mission.done[todayYMD()]; return !!(d && d[id]); }
  function nextMissionInfo(now) {
    const done = state.mission.done[todayYMD()] || {};
    const nowMin = now.getHours() * 60 + now.getMinutes();
    let best = null, bestDiff = Infinity;
    sortedMissions().forEach(function (m) {
      if (!m.on || done[m.id]) return;
      const p = m.time.split(':').map(Number);
      const diff = (p[0] * 60 + p[1]) - nowMin;
      if (diff >= 0 && diff < bestDiff) { best = m; bestDiff = diff; }
    });
    return best ? { mission: best, diff: bestDiff } : null;
  }
  function nextMissionLabel(now) {
    const done = state.mission.done[todayYMD()] || {};
    const active = state.mission.missions.filter(function (m) { return m.on; });
    if (!active.length) return '🔕 알림이 켜진 미션이 없어요 · 미션을 켜거나 추가해 보세요';
    if (active.every(function (m) { return !!done[m.id]; })) return '🎉 오늘 미션을 모두 클리어했어요! 최고예요!';
    const info = nextMissionInfo(now);
    if (!info) return '🌙 오늘 예정된 알림은 모두 지났어요 · 남은 미션은 카드에서 직접 클리어해요';
    const m = info.mission;
    if (info.diff === 0) return '⏰ 지금 <b>' + esc(m.title) + '</b> 시간이에요!';
    const h = Math.floor(info.diff / 60), mm = info.diff % 60;
    return '⏰ 다음 미션 <b>' + esc(m.title) + '</b> · ' + esc(m.time) + '까지 ' + (h > 0 ? h + '시간 ' : '') + (mm > 0 ? mm + '분 ' : '') + '남았어요';
  }

  /* ---------- 거실 미션 보드 렌더 ---------- */
  function renderMissionBoard() {
    const el = document.getElementById('mission-board');
    if (!el) return;
    if (!ui.missionBoard) {
      el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = '';
      document.documentElement.classList.remove('mb-locked');
      return;
    }
    el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('mb-locked');

    const now = new Date();
    const t = todayYMD();
    const p = state.profile;
    const ms = state.mission;
    const list = sortedMissions();
    const doneToday = ms.done[t] || {};
    const cleared = list.filter(function (m) { return !!doneToday[m.id]; }).length;
    const activeN = list.filter(function (m) { return m.on; }).length;
    const cellN = state.stamps.cells ? state.stamps.cells.length : 0;
    const panelNo = (state.stamps.panelsDone || 0) + 1;

    const focusHtml = ui.missionFocus ? (function () {
      const f = ui.missionFocus;
      return '<section class="mb-focus' + (f.finished ? ' is-finished' : '') + '" aria-label="집중 타이머">' +
        '<div class="mb-focus-l">' +
          '<div class="mb-focus-kicker">' + (f.finished ? '🎉 시간 완료! 정말 잘했어요' : '⏱ 지금 집중 중') + '</div>' +
          '<div class="mb-focus-title">' + esc(f.icon) + ' ' + esc(f.title) + '</div>' +
          '<div class="mb-focus-clock" id="mb-focus-time">' + (f.finished ? '완료!' : fmtClock(timerRemainingSec())) + '</div>' +
          '<div class="mb-focus-sub">' + (f.finished ? '아래 ⭐ 미션 클리어! 버튼을 눌러 오늘의 미션을 마무리해요.' : f.minutes + '분 집중 타이머 · 다 하면 ⭐ 미션 클리어!를 눌러요') + '</div>' +
        '</div>' +
        '<div class="mb-focus-actions">' +
          '<button type="button" class="mb-btn clear xl" data-action="mission-clear">⭐ 미션 클리어!</button>' +
          '<button type="button" class="mb-btn ghost" data-action="mission-focus-stop">그만하기</button>' +
        '</div>' +
      '</section>';
    })() : '';

    const cards = list.length ? list.map(function (m) {
      const done = doneToday[m.id];
      return '<div class="mb-mission' + (done ? ' is-done' : '') + (m.on ? ' is-on' : ' is-off') + '">' +
        '<div class="mb-m-ico" aria-hidden="true">' + esc(m.icon) + '</div>' +
        '<div class="mb-m-body">' +
          '<div class="mb-m-time">' + esc(m.time) + '</div>' +
          '<div class="mb-m-title">' + esc(m.title) + '</div>' +
          '<div class="mb-m-meta">' + m.minutes + '분' + (done ? ' · ' + esc(done.at) + ' 클리어 ✓' : (m.on ? ' · 알림 ON' : ' · 알림 OFF')) + '</div>' +
        '</div>' +
        '<div class="mb-m-actions">' +
          (done
            ? '<span class="mb-done-tag">✓ 클리어</span>'
            : '<button type="button" class="mb-mini toggle' + (m.on ? ' is-on' : '') + '" data-action="mission-toggle" data-id="' + escAttr(m.id) + '" aria-pressed="' + (m.on ? 'true' : 'false') + '" aria-label="' + escAttr(m.title + ' 알림 ' + (m.on ? '끄기' : '켜기')) + '">' + (m.on ? 'ON' : 'OFF') + '</button>') +
          '<button type="button" class="mb-mini" data-action="mission-edit" data-id="' + escAttr(m.id) + '" aria-label="' + escAttr(m.title + ' 수정') + '">✏️</button>' +
          '<button type="button" class="mb-mini" data-action="mission-delete" data-id="' + escAttr(m.id) + '" aria-label="' + escAttr(m.title + ' 삭제') + '">🗑️</button>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="mb-empty">아직 미션이 없어요.<br><b>＋ 미션 추가</b>로 오늘의 공부 미션을 만들어 보세요.</div>';

    const unlockHtml = (!audioUnlocked && ms.sound)
      ? '<button type="button" class="mb-unlock" data-action="mission-unlock">🔈 소리 켜기 — 처음 한 번만 눌러 주세요</button>'
      : '';

    el.innerHTML = '<div class="mb-inner">' +
      '<header class="mb-top">' +
        '<div class="mb-brand">' +
          '<span class="mb-logo" aria-hidden="true">📺</span>' +
          '<div class="mb-brand-txt">' +
            '<div class="mb-title display">거실 미션 보드</div>' +
            '<div class="mb-sub">' + esc(p.childName || '우리 아이') + ' · ' + esc(fmtDate(t)) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mb-top-btns">' +
          '<button type="button" class="mb-pill-btn' + (ms.sound ? ' is-on' : '') + '" data-action="mission-toggle-sound" aria-pressed="' + (ms.sound ? 'true' : 'false') + '">' + (ms.sound ? '🔊 소리 켜짐' : '🔇 소리 꺼짐') + '</button>' +
          '<button type="button" class="mb-pill-btn' + (ms.voice ? ' is-on' : '') + '" data-action="mission-toggle-voice" aria-pressed="' + (ms.voice ? 'true' : 'false') + '">' + (ms.voice ? '🗣️ 음성 켜짐' : '🤫 음성 꺼짐') + '</button>' +
          '<button type="button" class="mb-close" data-action="close-mission-board" aria-label="거실 미션 보드 닫기">✕ 닫기</button>' +
        '</div>' +
      '</header>' +
      unlockHtml +
      focusHtml +
      '<section class="mb-clock-card" aria-label="현재 시각">' +
        '<div class="mb-clock-row"><span class="mb-clock" id="mb-clock">' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + '</span><span class="mb-seconds" id="mb-seconds">' + pad2(now.getSeconds()) + '</span></div>' +
        '<div class="mb-next" id="mb-next">' + nextMissionLabel(now) + '</div>' +
      '</section>' +
      '<section class="mb-missions" aria-label="오늘의 공부 미션">' +
        '<div class="mb-sec-head">' +
          '<div class="mb-sec-title">🌿 오늘의 공부 미션</div>' +
          '<div class="mb-sec-count">⭐ 오늘 클리어 <b>' + cleared + '</b> / ' + list.length + ' · 알림 ' + activeN + '개 ON</div>' +
        '</div>' +
        '<div class="mb-list">' + cards + '</div>' +
        '<div class="mb-add-row">' +
          '<button type="button" class="mb-btn add" data-action="mission-add">＋ 미션 추가</button>' +
          '<button type="button" class="mb-btn test" data-action="mission-test">🔔 미션 테스트</button>' +
        '</div>' +
      '</section>' +
      '<section class="mb-stars" aria-label="성실상 진행도">' +
        '<div class="mb-stars-head"><span>🌟 별·성실상 진행도</span><span><b>' + cellN + '</b> / 20 · ' + panelNo + '번째 성실상판</span></div>' +
        '<div class="mb-star-bar" role="progressbar" aria-valuemin="0" aria-valuemax="20" aria-valuenow="' + cellN + '"><i style="width:' + Math.round((cellN / 20) * 100) + '%"></i></div>' +
        '<div class="mb-stars-note">미션을 클리어하면 성실상 도장이 하나 찍혀요 · 지금까지 총 ' + totalStamps() + '개 🌟</div>' +
      '</section>' +
      '<div class="mb-tip">💡 태블릿을 거실에 세워 두세요. 정해진 시각이 되면 차임벨과 목소리로 알려 주고, 아이가 직접 <b>👋 알았어요!</b> · <b>⭐ 미션 클리어!</b>를 눌러요.</div>' +
    '</div>';
  }

  /* ---------- 미션 팝업 렌더 ---------- */
  function renderMissionPop() {
    const root = document.getElementById('mission-pop-root');
    if (!root) return;
    const pop = ui.missionPop;
    if (!pop) { root.classList.remove('is-open'); root.innerHTML = ''; return; }
    root.classList.add('is-open');
    root.innerHTML = '<div class="mp-backdrop"></div>' +
      '<div class="mp-card" role="alertdialog" aria-modal="true" aria-label="' + escAttr(pop.title + ' 미션 알림') + '">' +
        '<div class="mp-spark" aria-hidden="true"><span>✨</span><span>⭐</span><span>✨</span></div>' +
        '<div class="mp-time">⏰ ' + esc(pop.time) + '</div>' +
        '<div class="mp-ico" aria-hidden="true">' + esc(pop.icon) + '</div>' +
        '<div class="mp-title display">' + esc(pop.title) + '</div>' +
        '<div class="mp-line">공부 시작할 시간이에요!<br>오늘의 미션을 확인해 볼까요?</div>' +
        (pop.sample ? '<div class="mp-test-tag">🔔 미션 테스트</div>' : '') +
        '<div class="mp-actions">' +
          '<button type="button" class="mp-btn ok" data-action="mission-ack">👋 알았어요!</button>' +
          '<button type="button" class="mp-btn clear" data-action="mission-clear">⭐ 미션 클리어!</button>' +
        '</div>' +
      '</div>';
  }

  /* ---------- 실시간 시계 · 알림 체크 ---------- */
  function tickMission() {
    checkMissionAlerts();
    if (!ui.missionBoard) return;
    const now = new Date();
    const c = document.getElementById('mb-clock');
    if (c) c.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    const sec = document.getElementById('mb-seconds');
    if (sec) sec.textContent = pad2(now.getSeconds());
    const ft = document.getElementById('mb-focus-time');
    if (ft && ui.missionFocus) ft.textContent = ui.missionFocus.finished ? '완료!' : fmtClock(timerRemainingSec());
    const nx = document.getElementById('mb-next');
    if (nx) nx.innerHTML = nextMissionLabel(now);
  }

  function checkMissionAlerts() {
    const ms = state.mission;
    if (!ms || !Array.isArray(ms.missions) || !ms.missions.length) return;
    const now = new Date();
    const hhmm = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    const t = todayYMD();
    const doneToday = ms.done[t] || {};
    let due = null;
    ms.missions.forEach(function (m) {
      if (!m.on || m.time !== hhmm) return;
      if (doneToday[m.id]) return;
      if (ms.lastFired[m.id] === t) return;
      if (!due) due = m;
      ms.lastFired[m.id] = t;
    });
    if (!due) return;
    save();
    fireMissionAlert(due, false);
  }

  function fireMissionAlert(m, isTest) {
    const now = new Date();
    const time = (m && m.time) ? m.time : (pad2(now.getHours()) + ':' + pad2(now.getMinutes()));
    ui.missionPop = {
      id: (m && m.id) ? m.id : null,
      title: (m && m.title) ? m.title : '수학 10분 미션',
      icon: (m && m.icon) ? m.icon : '🌟',
      minutes: (m && m.minutes) ? m.minutes : 10,
      time: time,
      sample: !(m && m.id),
      test: !!isTest,
    };
    playChime();
    speak('공부 시작할 시간이에요! 오늘의 미션을 확인해 볼까요? ' + (m && m.title ? m.title + ' 시작해요!' : ''));
    try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) { /* noop */ }
    renderMissionPop();
  }

  /* ---------- 보드 · 팝업 열고 닫기 ---------- */
  function openMissionBoard() {
    ui.missionBoard = true;
    renderAll();
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
    showToast('📺 거실 미션 보드를 열었어요');
  }
  function closeMissionBoard() {
    ui.missionBoard = false;
    renderAll();
  }

  /* ---------- 소리 · 음성 ---------- */
  function toggleMissionSound() {
    state.mission.sound = !state.mission.sound;
    save();
    if (state.mission.sound) { unlockAudio(); playBlip(); }
    renderMissionBoard();
    showToast(state.mission.sound ? '🔊 소리를 켰어요' : '🔇 소리를 껐어요 (팝업은 그대로 떠요)');
  }
  function toggleMissionVoice() {
    state.mission.voice = !state.mission.voice;
    save();
    if (state.mission.voice) speak('음성 안내를 켰어요');
    renderMissionBoard();
    showToast(state.mission.voice ? '🗣️ 음성 안내를 켰어요' : '🤫 음성 안내를 껐어요');
  }

  /* ---------- 미션 추가 · 수정 · 삭제 · ON/OFF ---------- */
  function openMissionForm(id) {
    const m = id ? missionById(id) : null;
    const d = m
      ? { time: m.time, title: m.title, icon: m.icon, minutes: m.minutes, on: m.on }
      : { time: '15:00', title: '', icon: '🌟', minutes: 10, on: true };
    openModal({ type: 'missionForm', id: m ? m.id : null, draft: d });
  }
  function saveMissionForm() {
    if (!modal || modal.type !== 'missionForm') return;
    const titleEl = document.getElementById('mission-form-title');
    const timeEl = document.getElementById('mission-form-time');
    const minEl = document.getElementById('mission-form-minutes');
    const iconEl = document.getElementById('mission-form-icon');
    const onEl = document.getElementById('mission-form-on');
    const time = String(timeEl ? timeEl.value : '').slice(0, 5);
    if (!/^\d{2}:\d{2}$/.test(time)) { showToast('알림 시각을 정해 주세요'); if (timeEl) timeEl.focus(); return; }
    const title = String(titleEl ? titleEl.value : '').trim().slice(0, 30) || '공부 미션';
    const minutes = Math.max(1, Math.min(120, Math.round(Number(minEl ? minEl.value : 10) || 10)));
    const icon = (iconEl && iconEl.value) ? iconEl.value : '🌟';
    const on = !!(onEl && onEl.checked);
    const ms = state.mission;
    if (modal.id) {
      const m = missionById(modal.id);
      if (m) {
        m.time = time; m.title = title; m.minutes = minutes; m.icon = icon; m.on = on;
        if (ms.lastFired[m.id]) delete ms.lastFired[m.id];
      }
      showToast('⏰ 미션을 수정했어요');
    } else {
      ms.missions.push({ id: uid('ms'), time: time, title: title, icon: icon, minutes: minutes, on: on });
      showToast('⏰ 새 미션을 추가했어요');
    }
    save(); closeModal(); renderMissionBoard();
  }
  function askDeleteMission(id) {
    const m = missionById(id);
    if (!m) return;
    openModal({ type: 'confirm', title: '미션 삭제', message: '<b>' + esc(m.title) + '</b> (' + esc(m.time) + ') 미션을 삭제할까요?<br>오늘 클리어한 기록과 성실상 도장은 그대로 남아요.', confirmLabel: '삭제', danger: true, confirmAction: 'delete-mission-now', confirmPayload: id });
  }
  function deleteMissionNow(id) {
    state.mission.missions = state.mission.missions.filter(function (m) { return m.id !== id; });
    if (state.mission.lastFired) delete state.mission.lastFired[id];
    save(); closeModal(); renderMissionBoard();
    showToast('🗑️ 미션을 삭제했어요');
  }
  function toggleMissionOn(id) {
    const m = missionById(id);
    if (!m) return;
    m.on = !m.on;
    save(); renderMissionBoard();
    showToast(m.on ? '⏰ ' + m.title + ' 알림을 켰어요' : '🔕 ' + m.title + ' 알림을 껐어요');
  }

  /* ---------- 미션 테스트 · 알았어요 · 미션 클리어 ---------- */
  function missionTest() {
    unlockAudio();
    const done = state.mission.done[todayYMD()] || {};
    const list = sortedMissions();
    const pick = list.find(function (m) { return m.on && !done[m.id]; })
      || list.find(function (m) { return !done[m.id]; })
      || null;
    fireMissionAlert(pick, true);
  }
  function settleFocusTimer() {
    const f = ui.missionFocus;
    const tm = state.timer;
    if (!f || !tm) return 0;
    let spent = 0;
    if (!f.finished) {
      spent = timerElapsedSec();
      if (spent >= 1) {
        const d = ensureDay(todayYMD());
        d.studySec = (Number(d.studySec) || 0) + spent;
      }
    }
    state.timer = { date: todayYMD(), targetSec: tm.targetSec || 600, remainingSec: tm.targetSec || 600, running: false, lastTick: null };
    return spent;
  }
  function missionAck() {
    const pop = ui.missionPop;
    if (!pop) return;
    ui.missionPop = null; renderMissionPop();
    if (ui.missionFocus) { settleFocusTimer(); ui.missionFocus = null; }
    ui.missionBoard = true;
    const mins = Math.max(1, Math.round(Number(pop.minutes) || 10));
    state.timer = { date: todayYMD(), targetSec: mins * 60, remainingSec: mins * 60, running: true, lastTick: Date.now() };
    ui.missionFocus = { id: pop.id || null, title: pop.title, icon: pop.icon, minutes: mins, finished: false, sample: !!pop.sample, startedAt: Date.now() };
    ui.selectedDate = todayYMD();
    save();
    renderAll();
    playBlip();
    showToast('⏱ ' + mins + '분 집중 타이머 시작! 다 하면 ⭐ 미션 클리어!를 눌러요');
  }
  function missionFocusStop() {
    if (!ui.missionFocus) return;
    const spent = settleFocusTimer();
    ui.missionFocus = null;
    save(); renderMissionBoard();
    showToast(spent >= 1 ? '⏹ 집중을 멈췄어요 · ' + fmtMin(spent) + '을 오늘 공부 시간에 담았어요' : '⏹ 집중 타이머를 닫았어요');
  }
  function missionClear() {
    const pop = ui.missionPop;
    const f = ui.missionFocus;
    const src = pop
      ? { id: pop.id || null, title: pop.title, icon: pop.icon, minutes: pop.minutes, sample: !!pop.sample }
      : (f ? { id: f.id || null, title: f.title, icon: f.icon, minutes: f.minutes, sample: !!f.sample } : null);
    if (!src) return;
    const t = todayYMD();
    const now = new Date();
    const at = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    if (pop) { ui.missionPop = null; renderMissionPop(); }
    if (f) { settleFocusTimer(); ui.missionFocus = null; }
    if (!src.id) {
      // 남은 미션이 없을 때의 테스트 클리어 — 기록에는 담지 않아요
      playFanfare(); confetti(40);
      speak('미션 클리어! 정말 잘했어요! 최고예요!');
      renderMissionBoard();
      showToast('⭐ 미션 클리어! 정말 잘했어요! (테스트라 기록에는 담지 않았어요)');
      return;
    }
    const ms = state.mission;
    if (!ms.done[t]) ms.done[t] = {};
    if (ms.done[t][src.id]) {
      renderMissionBoard();
      showToast('이미 오늘 클리어한 미션이에요 ✓');
      return;
    }
    ms.done[t][src.id] = { at: at, title: src.title, minutes: Math.round(Number(src.minutes) || 0) };
    ms.lastFired[src.id] = t;
    addStampCell({ type: 'mission', date: t, missionId: src.id, title: src.title }, true);
    save();
    playFanfare(); confetti(44);
    speak('미션 클리어! 정말 잘했어요! 최고예요!');
    renderAll();
    showToast('⭐ 미션 클리어! 성실상 도장 +1 🌟');
  }
  function modalMissionForm() {
    const d = modal.draft || {};
    const icons = MISSION_ICONS.slice();
    if (d.icon && !icons.some(function (x) { return x[0] === d.icon; })) icons.push([d.icon, '직접 고른 아이콘']);
    const iconOpts = icons.map(function (x) {
      return '<option value="' + escAttr(x[0]) + '"' + (d.icon === x[0] ? ' selected' : '') + '>' + esc(x[0]) + ' ' + esc(x[1]) + '</option>';
    }).join('');
    return modalHead('⏰', modal.id ? '미션 수정' : '새 미션 추가', '정한 시각이 되면 차임벨과 음성으로 알려 주고, 아이가 누르는 미션 팝업이 떠요.') +
      '<div class="modal-body">' +
        '<div class="field"><label for="mission-form-title">미션 이름</label><input class="input" id="mission-form-title" maxlength="30" placeholder="예: 수학 10분 미션" value="' + escAttr(d.title || '') + '"></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="mission-form-time">알림 시각</label><input class="input" id="mission-form-time" type="time" value="' + escAttr(d.time || '15:00') + '" step="60"></div>' +
          '<div class="field"><label for="mission-form-minutes">집중 시간(분)</label><input class="input" id="mission-form-minutes" type="number" inputmode="numeric" min="1" max="120" value="' + escAttr(d.minutes || 10) + '"></div>' +
        '</div>' +
        '<div class="field"><label for="mission-form-icon">아이콘</label><select class="select" id="mission-form-icon">' + iconOpts + '</select></div>' +
        '<label class="mb-check" for="mission-form-on"><input type="checkbox" id="mission-form-on"' + (d.on !== false ? ' checked' : '') + '><span>이 미션 알림 켜기 (ON)</span></label>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn ghost" data-action="modal-close">취소</button><button type="button" class="btn primary" data-action="save-mission">저장</button></div>';
  }

  /* ------------------------------------------------------------------ *
   *  15. Event delegation
   * ------------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const act = t.getAttribute('data-action');
    const id = t.getAttribute('data-id');
    switch (act) {
      /* navigation */
      case 'set-tab': setTab(t.getAttribute('data-tab')); break;
      case 'go-day': {
        const ymd = t.getAttribute('data-date');
        if (isValidYMD(ymd)) { ui.selectedDate = ymd; ui.calSel = ymd; ui.tab = 'daily'; renderAll(); }
        break;
      }
      case 'goto-day': {
        const ymd = t.getAttribute('data-date');
        if (isValidYMD(ymd)) { ui.selectedDate = ymd; ui.tab = 'daily'; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        break;
      }
      case 'goto-today': ui.selectedDate = todayYMD(); ui.calSel = todayYMD(); renderAll(); break;
      case 'shift-date': {
        const delta = Number(t.getAttribute('data-delta')) || 0;
        ui.selectedDate = addDays(ui.selectedDate, delta);
        ui.calSel = ui.selectedDate;
        renderAll();
        break;
      }
      case 'shift-month': {
        ui.calMonth = shiftYM(ui.calMonth, Number(t.getAttribute('data-delta')) || 0);
        renderAll(); break;
      }
      case 'cal-select': {
        const ymd = t.getAttribute('data-date');
        if (ymd) { ui.calSel = ymd; if (monthOf(ymd) !== ui.calMonth) ui.calMonth = monthOf(ymd); renderAll(); }
        break;
      }
      case 'graph-range': ui.graphRange = t.getAttribute('data-range') === 'month' ? 'month' : 'all'; renderAll(); break;

      /* daily */
      case 'set-book-filter':
        ui.bookFilter = t.getAttribute('data-filter') || 'all';
        ui.areaFilter = 'all';
        renderAll(); break;
      case 'set-area-filter': ui.areaFilter = t.getAttribute('data-area') || 'all'; renderAll(); break;
      case 'toggle-done': toggleDone(id); break;
      case 'set-mode': setMode(ui.selectedDate, t.getAttribute('data-mode')); break;
      case 'vocab-add': adjustVocab(Number(t.getAttribute('data-delta')) || 0); break;
      case 'view-study-photo': {
        const idx = Number(t.getAttribute('data-index'));
        const d = peekDay(ui.selectedDate);
        if (d && d.photos && d.photos[idx]) openModal({ type: 'photoView', src: d.photos[idx], title: fmtDate(ui.selectedDate) + ' 공부 사진 ' + (idx + 1) });
        break;
      }
      case 'del-study-photo': delStudyPhoto(Number(t.getAttribute('data-index'))); break;
      case 'timer-start': startTimer(Number(t.getAttribute('data-min')) || 15); break;
      case 'timer-custom': {
        const inp = document.getElementById('timer-minutes');
        const v = Math.round(Number(inp ? inp.value : NaN));
        if (!(v >= 1 && v <= 240)) { showToast('1~240분 사이로 입력해 주세요'); if (inp) inp.focus(); break; }
        startTimer(v);
        break;
      }
      case 'timer-main': timerMain(); break;
      case 'timer-finish': timerFinish(); break;
      case 'timer-reset': timerReset(); break;

      /* books */
      case 'open-book-form': openBookForm(id || null); break;
      case 'ask-delete-book':
        if (modal && modal.type === 'bookDetail') { modal.confirmDelete = true; refreshModal(); }
        else {
          const b = bookById(id);
          if (b) openModal({ type: 'confirm', title: '문제집 삭제', message: '<b>' + esc(b.title) + '</b>을(를) 정말 삭제할까요?<br>이 문제집의 체크 기록도 함께 지워져요.', confirmLabel: '삭제', danger: true, confirmAction: 'delete-book-now', confirmPayload: id });
        }
        break;
      case 'book-cancel-delete': if (modal) { modal.confirmDelete = false; refreshModal(); } break;
      case 'delete-book-now': deleteBookNow(id || (modal && modal.confirmPayload)); break;
      case 'book-draft-status': if (modal && modal.type === 'bookForm') { modal.draft.status = t.getAttribute('data-status'); refreshModal(); } break;
      case 'book-cover-clear': if (modal && modal.type === 'bookForm') { modal.draft.coverImg = ''; modal.draft.coverUrl = ''; refreshModal(); } break;
      case 'save-book': saveBook(); break;
      case 'open-book': {
        const b = bookById(id);
        if (b) openModal({ type: 'bookDetail', id: id, confirmDelete: false });
        break;
      }
      case 'book-set-status': {
        const b = bookById(id);
        if (b) { b.status = t.getAttribute('data-status'); save(); refreshModal(); renderHero(); renderTabContent(); showToast('상태를 ‘' + (b.status === 'active' ? '푸는 중' : (b.status === 'done' ? '완북' : '대기')) + '’으로 바꿨어요'); }
        break;
      }

      /* shelf */
      case 'shelf-mode': ui.shelfMode = t.getAttribute('data-mode') === 'spine' ? 'spine' : 'cover'; renderAll(); break;
      case 'shelf-subject': ui.shelfSubject = t.getAttribute('data-subject') || 'all'; renderAll(); break;

      /* stamps */
      case 'toggle-double': toggleDouble(); break;
      case 'stamp-bonus': addBonusStamp(); break;
      case 'new-panel': startNewPanel(); break;

      /* reading */
      case 'open-reading-form': openReadingForm(); break;
      case 'save-reading': saveReading(); break;
      case 'ask-delete-reading': {
        const r = state.reading.find(function (x) { return x.id === id; });
        if (r) openModal({ type: 'confirm', title: '독서 기록 삭제', message: '<b>' + esc(r.title) + '</b> (' + r.count + '권 · ' + fmtShort(r.date) + ') 기록을 삭제할까요?', confirmLabel: '삭제', danger: true, confirmAction: 'delete-reading-now', confirmPayload: id });
        break;
      }
      case 'delete-reading-now': {
        state.reading = state.reading.filter(function (r) { return r.id !== id; });
        save(); closeModal(); renderAll(); showToast('독서 기록을 삭제했어요'); break;
      }
      case 'read-select': {
        const ymd = t.getAttribute('data-date');
        if (ymd) { ui.readDate = (ui.readDate === ymd) ? null : ymd; renderAll(); }
        break;
      }
      case 'read-show-all': ui.readDate = null; renderAll(); break;
      case 'read-shift-month': ui.readMonth = shiftYM(ui.readMonth, Number(t.getAttribute('data-delta')) || 0); renderAll(); break;
      case 'view-read-photo': {
        const r = state.reading.find(function (x) { return x.id === id; });
        if (r && r.photo) openModal({ type: 'photoView', src: r.photo, title: r.title, sub: fmtDate(r.date) + ' · ' + r.count + '권' });
        break;
      }
      case 'reading-photo-clear': if (modal && modal.type === 'readingForm') { modal.draft.photo = ''; refreshModal(); } break;
      case 'rec-filter': ui.recFilter = t.getAttribute('data-lang') === 'en' ? 'en' : 'ko'; renderAll(); break;
      case 'rec-add': recAdd(id); break;

      /* bingo */
      case 'bingo-cell': openModal({ type: 'bingoCell', index: Number(t.getAttribute('data-index')) || 0 }); break;
      case 'bingo-stamp': bingoStamp(); break;
      case 'bingo-update': bingoUpdate(); break;
      case 'bingo-unstamp': bingoUnstamp(); break;
      case 'bingo-new-reading': {
        const idx = modal && modal.type === 'bingoCell' ? modal.index : null;
        if (idx != null) { modal = null; openReadingForm({ title: '', date: ui.readDate || todayYMD(), fromBingo: idx }); }
        break;
      }

      /* wrong */
      case 'open-wrong-form': openWrongForm(); break;
      case 'save-wrong': saveWrong(); break;
      case 'wrong-review-filter': ui.wrongReview = t.getAttribute('data-value') || 'all'; renderAll(); break;
      case 'wrong-subject-filter': ui.wrongSubject = t.getAttribute('data-value') || 'all'; renderAll(); break;
      case 'wrong-toggle': {
        const w = state.wrong.find(function (x) { return x.id === id; });
        if (w) { w.reviewed = !w.reviewed; w.reviewedAt = w.reviewed ? todayYMD() : null; save(); renderAll(); if (modal && modal.type === 'wrongView') refreshModal(); showToast(w.reviewed ? '✓ 복습 완료! 다음에 또 틀리지 않게 기억해요' : '복습 대기로 되돌렸어요'); }
        break;
      }
      case 'wrong-view': openModal({ type: 'wrongView', id: id }); break;
      case 'wrong-photo-clear': if (modal && modal.type === 'wrongForm') { modal.draft.photo = ''; refreshModal(); } break;
      case 'ask-delete-wrong': {
        const w = state.wrong.find(function (x) { return x.id === id; });
        if (w) openModal({ type: 'confirm', title: '오답 삭제', message: '이 오답' + (w.memo ? ' (‘' + esc(w.memo.slice(0, 28)) + (w.memo.length > 28 ? '…' : '') + '’)' : '') + '을(를) 삭제할까요?', confirmLabel: '삭제', danger: true, confirmAction: 'delete-wrong-now', confirmPayload: id });
        break;
      }
      case 'delete-wrong-now': {
        state.wrong = state.wrong.filter(function (w) { return w.id !== id; });
        save(); closeModal(); renderAll(); showToast('오답을 삭제했어요'); break;
      }

      /* living-room mission board */
      case 'open-mission-board': openMissionBoard(); break;
      case 'close-mission-board': closeMissionBoard(); break;
      case 'mission-unlock': unlockAudio(); playBlip(); speak('소리를 켰어요! 이제 미션 시간을 알려 줄게요.'); renderMissionBoard(); showToast('🔊 소리와 음성 안내를 켰어요'); break;
      case 'mission-toggle-sound': toggleMissionSound(); break;
      case 'mission-toggle-voice': toggleMissionVoice(); break;
      case 'mission-add': openMissionForm(null); break;
      case 'mission-edit': openMissionForm(id); break;
      case 'mission-delete': askDeleteMission(id); break;
      case 'mission-toggle': toggleMissionOn(id); break;
      case 'save-mission': saveMissionForm(); break;
      case 'mission-test': missionTest(); break;
      case 'mission-ack': missionAck(); break;
      case 'mission-clear': missionClear(); break;
      case 'mission-focus-stop': missionFocusStop(); break;

      /* profile / dday / schedule */
      case 'open-profile': {
        const p = state.profile;
        openModal({ type: 'profile', draft: { appTitle: p.appTitle, childName: p.childName, gradeLabel: p.gradeLabel, dailyGoal: p.dailyGoal } });
        break;
      }
      case 'save-profile': {
        const d = modal.draft;
        const title = String(d.appTitle || '').trim() || '투아이 배움 노트';
        const child = String(d.childName || '').trim() || '우리 아이';
        const grade = String(d.gradeLabel || '').trim() || '초등 과정';
        const goal = Math.max(1, Math.min(20, Math.round(Number(d.dailyGoal) || 7)));
        state.profile.appTitle = title; state.profile.childName = child; state.profile.gradeLabel = grade; state.profile.dailyGoal = goal;
        save(); closeModal(); renderAll(); showToast('🌿 프로필을 저장했어요');
        break;
      }
      case 'open-dday': {
        const p = state.profile;
        openModal({ type: 'dday', goalTitle: p.goalTitle, goalDate: p.goalDate });
        break;
      }
      case 'term-select': {
        const term = t.getAttribute('data-term');
        if (TERMS.indexOf(term) >= 0) { state.curriculum.selectedTerm = term; save(); refreshModal(); renderHero(); }
        break;
      }
      case 'term-done': {
        e.stopPropagation();
        const term = t.getAttribute('data-term');
        const obj = state.curriculum.terms[term];
        if (obj) {
          obj.done = !obj.done;
          obj.units = obj.units.map(function () { return obj.done; });
          save(); refreshModal(); renderHero(); renderTabContent();
          showToast(term + ' 과정을 ' + (obj.done ? '완료로 표시했어요 ✓' : '미완료로 바꿨어요'));
        }
        break;
      }
      case 'unit-toggle': {
        const i = Number(t.getAttribute('data-index'));
        const cur = state.curriculum.selectedTerm;
        const obj = state.curriculum.terms[cur];
        if (obj && i >= 0 && i < obj.units.length) {
          obj.units[i] = !obj.units[i];
          obj.done = obj.units.every(Boolean);
          save(); refreshModal(); renderHero(); renderTabContent();
        }
        break;
      }
      case 'save-dday': {
        const d = modal;
        state.profile.goalTitle = String(d.goalTitle || '').trim() || state.profile.goalTitle;
        if (isValidYMD(d.goalDate)) state.profile.goalDate = d.goalDate;
        save(); closeModal(); renderAll(); showToast('🎯 목표와 과정을 저장했어요');
        break;
      }
      case 'open-schedule': {
        const draft = {};
        SCHEDULE_KEYS.forEach(function (k) { draft[k] = (state.schedule[k] || []).join(', '); });
        openModal({ type: 'scheduleForm', draft: draft });
        break;
      }
      case 'save-schedule': {
        const d = modal.draft;
        SCHEDULE_KEYS.forEach(function (k) {
          state.schedule[k] = String(d[k] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 8);
        });
        save(); closeModal(); renderAll(); showToast('🎒 주간 학원 시간표를 저장했어요');
        break;
      }

      /* settings & backup */
      case 'open-settings': openModal({ type: 'settings' }); break;
      case 'export-json': exportJSON(); break;
      case 'ask-load-demo': openModal({ type: 'confirm', title: '예시 데이터로 미리보기', message: '지금 기록되어 있는 내용이 <b>예시 데이터로 바뀌어요.</b><br>중요한 기록이 있다면 먼저 JSON 백업을 해 두세요.', confirmLabel: '예시 데이터 채우기', danger: false, confirmAction: 'load-demo' }); break;
      case 'ask-reset-all': openModal({ type: 'confirm', title: '전체 초기화', message: '문제집 · 모든 날의 기록 · 사진 · 독서 · 오답 · 빙고까지 <b>전부 지워지고 처음 상태로</b> 돌아가요. 되돌릴 수 없어요.', confirmLabel: '모두 지우기', danger: true, confirmAction: 'reset-all' }); break;
      case 'confirm-yes': {
        const a = modal && modal.confirmAction;
        const p = modal && modal.confirmPayload;
        if (a === 'load-demo') loadDemo();
        else if (a === 'reset-all') resetAll();
        else if (a === 'delete-book-now') deleteBookNow(p);
        else if (a === 'delete-reading-now') { state.reading = state.reading.filter(function (r) { return r.id !== p; }); save(); closeModal(); renderAll(); showToast('독서 기록을 삭제했어요'); }
        else if (a === 'delete-wrong-now') { state.wrong = state.wrong.filter(function (w) { return w.id !== p; }); save(); closeModal(); renderAll(); showToast('오답을 삭제했어요'); }
        else if (a === 'delete-mission-now') deleteMissionNow(p);
        break;
      }
      case 'modal-close': closeModal(); break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal) { closeModal(); return; }
    if (e.key === 'Escape' && !modal && ui.missionPop) { ui.missionPop = null; renderMissionPop(); return; }
    if (e.key === 'Escape' && !modal && ui.missionBoard) { closeMissionBoard(); return; }
    if (e.key === 'Enter' && e.target && e.target.id && e.target.id.indexOf('mission-form-') === 0 && e.target.tagName !== 'BUTTON') { e.preventDefault(); saveMissionForm(); return; }
    if (e.key === 'Enter' || e.key === ' ') {
      const tile = e.target.closest && e.target.closest('.term-tile[role="button"]');
      if (tile && e.target === tile) { e.preventDefault(); tile.click(); return; }
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'vocab-input') {
      e.preventDefault();
      const el = e.target;
      const v = Math.max(0, Math.min(999, Math.round(Number(el.value) || 0)));
      const before = Number(ensureDay(ui.selectedDate).vocab) || 0;
      el.blur(); // 값이 바뀌었으면 change 핸들러가 저장·토스트를 처리해요
      if (before === v) showToast('외운 영단어 ' + v + '개');
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'timer-minutes') { e.preventDefault(); const v = Math.round(Number(e.target.value)); if (v >= 1 && v <= 240) startTimer(v); else showToast('1~240분 사이로 입력해 주세요'); }
  });

  /* draft inputs (typing — no re-render so typing is never interrupted) */
  const _debounce = {};
  document.addEventListener('input', function (e) {
    const el = e.target;
    if (!el || !el.getAttribute) return;
    const draftKey = el.getAttribute('data-draft');
    if (draftKey && modal) {
      if (modal.type === 'profile' || modal.type === 'bookForm' || modal.type === 'readingForm' || modal.type === 'wrongForm') {
        modal.draft[draftKey] = el.value;
        return;
      }
    }
    const schedKey = el.getAttribute('data-draft-sched');
    if (schedKey && modal && modal.type === 'scheduleForm') { modal.draft[schedKey] = el.value; return; }
    if (el.getAttribute('data-dday') && modal && modal.type === 'dday') {
      modal[el.getAttribute('data-dday')] = el.value;
      // 목표 날짜/이름이 바뀌면 D-Day 미리보기 갱신
      clearTimeout(_debounce.dday);
      _debounce.dday = setTimeout(function () { if (modal && modal.type === 'dday') refreshModal(); }, 350);
      return;
    }
    if (el.getAttribute('data-input') === 'memo') {
      const ymd = ui.selectedDate;
      const d = ensureDay(ymd);
      d.memo = el.value;
      const stateEl = document.getElementById('memo-state');
      if (stateEl) stateEl.textContent = '저장 중…';
      clearTimeout(_debounce.memo);
      _debounce.memo = setTimeout(function () { save(); const st = document.getElementById('memo-state'); if (st) st.textContent = '저장됨 ✓'; }, 350);
      return;
    }
    if (el.getAttribute('data-input') === 'reward') {
      state.stamps.rewardMemo = el.value;
      clearTimeout(_debounce.reward);
      _debounce.reward = setTimeout(function () { save(); }, 350);
      return;
    }
    if (el.getAttribute('data-input') === 'shelf-search') {
      ui.shelfQuery = el.value;
      renderTabContent();
      const again = document.getElementById('shelf-search');
      if (again) { again.focus(); try { again.setSelectionRange(again.value.length, again.value.length); } catch (err) { /* noop */ } }
      return;
    }
  });

  document.addEventListener('change', function (e) {
    const el = e.target;
    if (!el || !el.getAttribute) return;
    const ch = el.getAttribute('data-change');
    if (!ch) {
      if (el.id === 'vocab-input') setVocabValue(el.value);
      return;
    }
    if (ch === 'study-photo') { onStudyPhoto(e); return; }
    if (ch === 'book-draft-subject') {
      if (modal && modal.type === 'bookForm') {
        modal.draft.subject = el.value;
        modal.draft.area = SUBJECTS[el.value].areas[0];
        refreshModal();
      }
      return;
    }
    if (ch === 'book-draft-area') { if (modal && modal.type === 'bookForm') { modal.draft.area = el.value; } return; }
    if (ch === 'book-draft-color') { if (modal && modal.type === 'bookForm') { modal.draft.color = el.value; } return; }
    if (ch === 'book-cover-file') {
      const file = el.files && el.files[0]; el.value = '';
      if (file && modal && modal.type === 'bookForm') {
        compressImageFile(file, 520, 0.74).then(function (data) { modal.draft.coverImg = data; refreshModal(); showToast('🖼️ 표지 이미지를 첨부했어요'); }).catch(function (err) { showToast('⚠️ ' + (err && err.message ? err.message : '이미지를 올리지 못했어요')); });
      }
      return;
    }
    if (ch === 'reading-photo') {
      const file = el.files && el.files[0]; el.value = '';
      if (file && modal && modal.type === 'readingForm') {
        compressImageFile(file, 900, 0.7).then(function (data) { modal.draft.photo = data; refreshModal(); }).catch(function (err) { showToast('⚠️ ' + (err && err.message ? err.message : '사진을 올리지 못했어요')); });
      }
      return;
    }
    if (ch === 'wrong-photo') {
      const file = el.files && el.files[0]; el.value = '';
      if (file && modal && modal.type === 'wrongForm') {
        compressImageFile(file, 1000, 0.72).then(function (data) { modal.draft.photo = data; refreshModal(); }).catch(function (err) { showToast('⚠️ ' + (err && err.message ? err.message : '사진을 올리지 못했어요')); });
      }
      return;
    }
    if (ch === 'wrong-draft-subject') { if (modal && modal.type === 'wrongForm') modal.draft.subject = el.value; return; }
    if (ch === 'import-json') { const file = el.files && el.files[0]; el.value = ''; importJSON(file); return; }
  });

  /* ------------------------------------------------------------------ *
   *  16. Init
   * ------------------------------------------------------------------ */
  recomputeMaxStreak();
  renderAll();
  setInterval(tickTimer, 250);
  setInterval(tickMission, 500);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) { console.warn('서비스 워커를 등록하지 못했어요:', err); });
    });
  }

  // 테스트·디버그용 훅 (읽기 전용)
  window.__twoaiNote = {
    version: APP_VERSION,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    getUi: function () { return JSON.parse(JSON.stringify(ui)); },
    hasModal: function () { return !!modal; },
    getMissionDebug: function () {
      return { audioUnlocked: audioUnlocked, audioState: audioCtx ? audioCtx.state : null, chimes: missionDebug.chimes, fanfares: missionDebug.fanfares, blips: missionDebug.blips, spoken: missionDebug.spoken.slice() };
    },
  };
})();
