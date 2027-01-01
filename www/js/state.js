// ======================== STATE, DATES, THEME & SAFE HELPERS ========================
window.LP = window.LP || {};

LP.STORAGE_KEY = 'lifepulse_v1_state';
LP.APP_VERSION = '2.0';

LP.todayStr = function (offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(d);
  } catch {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
};

LP.cairoCompactDate = function (offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
  return parts.replace(/-/g, '');
};

LP.cairoIsoDate = function (offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
};

LP.DEFAULT_STATE = {
  activeModels: { gemini: '', groq: '' },
  apiKeys: {
    weatherapi: '',
    openweather: '',
    gemini: '',
    groq: '',
    openrouter: '',
    newsdata: '',
    gnews: '',
    newsapi: '',
    youtube: '',
    apifootball: '',
    football: ''
  },
  keyStatus: {},
  prefs: {
    showPrayerTimes: true,
    userName: ''
  },
  weather: {
    city: { name: 'Cairo', country: 'Egypt', lat: 30.0444, lon: 31.2357 },
    current: null,
    hourly: [],
    daily: [],
    provider: 'Open-Meteo (Free)',
    aqi: null,
    updatedAt: ''
  },
  prayer: {
    timings: null,
    date: ''
  },
  tasks: [
    { id: 't1', title: 'Watch 20 mins of "Learning How to Learn" (Focused vs Diffuse Mode)', priority: 'High', category: 'Learning', date: LP.todayStr(), time: '10:00', done: false },
    { id: 't2', title: 'Plan top 3 priorities for tomorrow using Eisenhower Matrix', priority: 'Medium', category: 'Life', date: LP.todayStr(), time: '21:00', done: false },
    { id: 't3', title: 'Read 15 pages on Critical Thinking & Decision Making', priority: 'Medium', category: 'Learning', date: LP.todayStr(), time: '18:00', done: true }
  ],
  habits: [
    { id: 'hb1', name: 'Read 15 mins', history: [] },
    { id: 'hb2', name: 'Deep Work Block', history: [] },
    { id: 'hb3', name: 'Move / Walk 20m', history: [] },
    { id: 'hb4', name: 'Hydrate (2L)', history: [] }
  ],
  pomodoro: {
    date: LP.todayStr(),
    sessions: 0
  },
  events: [
    { id: 'e1', title: 'Weekly Personal Review & Goal Reset', date: LP.todayStr(), time: '20:00' }
  ],
  folders: [
    { id: 'f_think', name: 'التفكير والمذاكرة (Thinking & Study)', color: '#0EA5E9' },
    { id: 'f_time', name: 'إدارة الوقت والنجاح (Time & Success)', color: '#10B981' },
    { id: 'f_news', name: 'أخبار وتريندات مهمة (News)', color: '#F59E0B' },
    { id: 'f_books', name: 'كتب وكورسات (Books & Courses)', color: '#8B5CF6' }
  ],
  vault: [
    {
      id: 'v1',
      folderId: 'f_think',
      type: 'Course',
      title: 'Learning How to Learn — Dr. Barbara Oakley (Coursera)',
      url: 'https://www.coursera.org/learn/learning-how-to-learn',
      note: 'أفضل كورس عالمي لفهم كيف يعمل العقل، الذاكرة، والتغلب على التسويف.',
      savedAt: LP.todayStr()
    }
  ],
  news: {
    egypt: [
      { id: 'ne1', title: 'اضغط Refresh بالأعلى لجلب أحدث أخبار مصر الحية الآن من Google News و NewsData', source: 'LifePulse Live', time: 'Live Ready', url: 'https://news.google.com/topstories?hl=ar&gl=EG&ceid=EG:ar' }
    ],
    arab: [
      { id: 'na1', title: 'اضغط Refresh لجلب أبرز الأخبار السياسية والاقتصادية في العالم العربي', source: 'LifePulse Live', time: 'Live Ready', url: 'https://news.google.com/' }
    ],
    usa: [
      { id: 'nu1', title: 'Tap Refresh above to fetch live breaking headlines from the USA & Major World Powers', source: 'LifePulse Live', time: 'Live Ready', url: 'https://news.google.com/topstories?hl=en-US&gl=US&ceid=US:en' }
    ],
    trends: [
      { id: 'nt1', title: 'Tap Refresh to load today\'s viral & trending stories across Egypt and the World', source: 'Trends Radar', time: 'Live Ready', url: 'https://trends.google.com/trending?geo=EG' }
    ]
  },
  newsTopics: [
    { id: 'tp_gold', query: 'الذهب والدولار في مصر', label: 'الذهب والدولار', lang: 'ar', range: '2d' },
    { id: 'tp_ai', query: 'AI technology breakthroughs', label: 'AI & Tech', lang: 'en', range: '7d' }
  ],
  topicNewsCache: {},
  football: [
    { id: 'm1', league: 'Live Football Ready', home: 'Tap Refresh', away: 'to load live fixtures', time: 'Cairo Time', status: 'ESPN Free API', date: LP.todayStr() }
  ],
  courses: [
    { id: 'c1', title: 'Learning How to Learn (تعلّم كيف تتعلم)', provider: 'Coursera • Free Audit', topic: 'Study & Memory', desc: 'أشهر كورس في العالم عن تقنيات الفهم السريع، التركيز (Focused vs Diffuse Mode)، والتخلص من التسويف باستخدام Pomodoro و Chunking.', url: 'https://www.coursera.org/learn/learning-how-to-learn', status: 'In Progress' },
    { id: 'c2', title: 'Work Smarter, Not Harder: Time Management', provider: 'Coursera • UC Irvine', topic: 'Time Management', desc: 'إدارة الوقت بذكاء، ترتيب الأولويات، التخطيط الشخصي والمهني، والتغلب على تشتت الانتباه.', url: 'https://www.coursera.org/learn/work-smarter-not-harder', status: 'Want to Learn' },
    { id: 'c3', title: 'مهارات التفكير الناقد وحل المشكلات (مجاني)', provider: 'إدراك (Edraak)', topic: 'Critical Thinking', desc: 'كورس عربي مجاني ممتاز لتطوير التفكير التحليلي، تقييم الحجج، واتخاذ قرارات سليمة في الحياة والعمل.', url: 'https://www.edraak.org/programs/course/ctps-v1/', status: 'Want to Learn' },
    { id: 'c4', title: 'The Science of Well-Being', provider: 'Yale University (Free)', topic: 'Habits & Success', desc: 'كيف تبني عادات إيجابية مستدامة وتعيد برمجة تفكيرك لزيادة الإنتاجية والرضا النفسي.', url: 'https://www.coursera.org/learn/the-science-of-well-being', status: 'Want to Learn' },
    { id: 'c5', title: 'Successful Negotiation: Essential Strategies', provider: 'University of Michigan', topic: 'Management & Persuasion', desc: 'فن التفاوض والإقناع في الحياة والعمل، التخطيط قبل التفاوض، والوصول لاتفاقات مربحة.', url: 'https://www.coursera.org/learn/negotiation-skills', status: 'Want to Learn' },
    { id: 'c6', title: 'Mindshift: Break Through Obstacles to Learning', provider: 'McMaster University', topic: 'Critical Thinking', desc: 'تطوير العقلية المرنة، اكتشاف نقاط قوتك الخفية، وتعلم مهارات جديدة في أي مرحلة عمرية.', url: 'https://www.coursera.org/learn/mindshift', status: 'Want to Learn' },
    { id: 'c7', title: 'Think Again I: How to Understand Arguments', provider: 'Duke University', topic: 'Critical Thinking', desc: 'التفكير النقدي والتحليلي، كشف المغالطات المنطقية، واتخاذ قرارات سليمة مبنية على أدلة.', url: 'https://www.coursera.org/learn/understanding-arguments', status: 'Want to Learn' },
    { id: 'c8', title: 'الذكاء العاطفي والقيادة الفعالة (مجاني)', provider: 'إدراك (Edraak)', topic: 'Leadership & EQ', desc: 'إدارة المشاعر، فهم الآخرين، وبناء علاقات مهنية وشخصية ناجحة.', url: 'https://www.edraak.org/programs/course/eq-v1/', status: 'Want to Learn' },
    { id: 'c9', title: 'Introduction to Public Speaking', provider: 'University of Washington', topic: 'Communication', desc: 'فن الإلقاء والتحدث أمام الجمهور بثقة وتنظيم الأفكار بشكل مقنع.', url: 'https://www.coursera.org/learn/public-speaking', status: 'Want to Learn' },
    { id: 'c10', title: 'Financial Markets & Personal Finance Basics', provider: 'Yale University (Free)', topic: 'Financial Literacy', desc: 'مبادئ التفكير المالي وإدارة المخاطر والاستثمار الشخصي بأسلوب مبسط.', url: 'https://www.coursera.org/learn/financial-markets-global', status: 'Want to Learn' }
  ],
  videos: [
    { id: 'vid1', title: 'ملخص كورس تعلّم كيف تتعلم (Learning How to Learn) — أحمد أبو زيد', channel: 'دروس أونلاين', topic: 'دروس أونلاين', url: 'https://www.youtube.com/results?search_query=تعلم+كيف+تتعلم+دروس+اونلاين' },
    { id: 'vid2', title: 'كيف تنظم وقتك وتنجز ضعف مهامك؟ — سلسلة الإنتاجية', channel: 'دروس أونلاين', topic: 'دروس أونلاين', url: 'https://www.youtube.com/results?search_query=تنظيم+الوقت+دروس+اونلاين' },
    { id: 'vid3', title: 'الزيتونة: ملخص كتاب العادات الذرية (Atomic Habits)', channel: 'الزيتونة (El Zaytona)', topic: 'الزيتونة', url: 'https://www.youtube.com/results?search_query=الزيتونة+العادات+الذرية' },
    { id: 'vid4', title: 'الزيتونة: ملخص كتاب التفكير السريع والبطيء (Thinking Fast & Slow)', channel: 'الزيتونة (El Zaytona)', topic: 'الزيتونة', url: 'https://www.youtube.com/results?search_query=الزيتونة+التفكير+السريع+والبطيء' },
    { id: 'vid5', title: 'Inside the mind of a master procrastinator — Tim Urban', channel: 'TEDx / TED', topic: 'TEDx', url: 'https://www.youtube.com/results?search_query=Tim+Urban+Inside+the+mind+of+a+master+procrastinator+TED' },
    { id: 'vid6', title: 'The first 20 hours — how to learn anything | Josh Kaufman', channel: 'TEDx Talks', topic: 'TEDx', url: 'https://www.youtube.com/results?search_query=Josh+Kaufman+The+first+20+hours+TEDx' },
    { id: 'vid7', title: 'ملخص كتاب العمل العميق (Deep Work) — أخضر / دوباميكافين', channel: 'أخضر • دوباميكافين', topic: 'ملخصات كتب', url: 'https://www.youtube.com/results?search_query=ملخص+كتاب+العمل+العميق+اخضر+دوباميكافين' },
    { id: 'vid8', title: 'How to Study for Exams — Evidence-Based Active Recall', channel: 'Ali Abdaal', topic: 'Global', url: 'https://www.youtube.com/results?search_query=Ali+Abdaal+Active+Recall+study' }
  ],
  books: [
    { id: 'b1', title: 'Atomic Habits (العادات الذرية)', author: 'James Clear', topic: 'Habits & Success', desc: 'نظام عملي لبناء عادات جيدة بنسبة تحسن 1% يومياً والتخلص من العادات السلبية.', url: 'https://books.google.com/books?q=Atomic+Habits+James+Clear' },
    { id: 'b2', title: 'Make It Stick: The Science of Successful Learning', author: 'Peter C. Brown', topic: 'Learning & Study', desc: 'العلم الحقيقي وراء التعلم العميق: الاستدعاء النشط (Active Recall) والتكرار المتباعد.', url: 'https://books.google.com/books?q=Make+It+Stick+Successful+Learning' },
    { id: 'b3', title: 'Deep Work (العمل العميق)', author: 'Cal Newport', topic: 'Focus & Time', desc: 'قواعد التركيز الفائق في عالم مليء بالمشتتات لإنجاز مهام عالية القيمة في وقت أقل.', url: 'https://books.google.com/books?q=Deep+Work+Cal+Newport' },
    { id: 'b4', title: 'Thinking, Fast and Slow (التفكير السريع والبطيء)', author: 'Daniel Kahneman', topic: 'Critical Thinking', desc: 'كيف يعمل العقل بنظامين في التفكير وكيف تتجنب التحيزات النفسية في قراراتك.', url: 'https://books.google.com/books?q=Thinking+Fast+and+Slow+Daniel+Kahneman' }
  ],
  hacks: [
    { id: 'h1', title: 'تقنية فاينمان (Feynman Technique)', category: 'Learning & Study', text: 'عشان تتأكد إنك فهمت أي موضوع بعمق، حاول تشرحه على ورقة بأبسط لغة كأنك بتشرحه لطفل عمره 10 سنين. أي نقطة هتقف عندها هي الفجوة اللي محتاج تراجعها.' },
    { id: 'h2', title: 'قاعدة الدقيقتين (2-Minute Rule)', category: 'Time Management', text: 'أي مهمة صغيرة تاخد أقل من دقيقتين نفذها فوراً بدل ما تؤجلها وتزحم دماغك، ولو عادة كبيرة جديدة ابدأ بأول دقيقتين منها بس لكسر حاجز التسويف.' },
    { id: 'h3', title: 'الاستدعاء النشط (Active Recall)', category: 'Memory & Study', text: 'بدل ما تقرأ الصفحة 5 مرات وتخطط تحتها، اقفل الكتاب واسأل نفسك: إيه أهم 3 أفكار قرأتها؟ اختبار نفسك يضاعف التذكر 3 مرات أكثر من القراءة السلبية.' },
    { id: 'h4', title: 'مصفوفة أيزنهاور (Eisenhower Matrix)', category: 'Management', text: 'قسّم يومك لـ 4 مربعات: (عاجل ومهم: نفذ فوراً) — (مهم وغير عاجل: جدولها — وده مربع النجاح الحقيقي!) — (عاجل وغير مهم: فوّضه) — (غير عاجل وغير مهم: احذفه).' },
    { id: 'h5', title: 'التفكير بالمبادئ الأولى (First Principles)', category: 'Critical Thinking', text: 'بدل ما تقلد الحلول التقليدية، فكك المشكلة لأبسط حقائقها الأساسية وابني الحل من الصفر. دي الطريقة اللي بتصنع قرارات استثنائية في الحياة والإدارة.' }
  ],
  aiChat: [],
  lastSync: '--:--'
};

LP.mergeState = function (parsed) {
  const base = JSON.parse(JSON.stringify(LP.DEFAULT_STATE));
  if (!parsed || typeof parsed !== 'object') return base;
  return {
    ...base,
    ...parsed,
    activeModels: { ...base.activeModels, ...(parsed.activeModels || {}) },
    apiKeys: { ...base.apiKeys, ...(parsed.apiKeys || {}) },
    keyStatus: { ...base.keyStatus, ...(parsed.keyStatus || {}) },
    prefs: { ...base.prefs, ...(parsed.prefs || {}) },
    weather: {
      ...base.weather,
      ...(parsed.weather || {}),
      city: { ...base.weather.city, ...(parsed.weather?.city || {}) }
    },
    prayer: { ...base.prayer, ...(parsed.prayer || {}) },
    pomodoro: { ...base.pomodoro, ...(parsed.pomodoro || {}) },
    news: { ...base.news, ...(parsed.news || {}) },
    newsTopics: Array.isArray(parsed.newsTopics) ? parsed.newsTopics : base.newsTopics,
    topicNewsCache: parsed.topicNewsCache && typeof parsed.topicNewsCache === 'object' ? parsed.topicNewsCache : {},
    habits: Array.isArray(parsed.habits) && parsed.habits.length ? parsed.habits : base.habits,
    aiChat: Array.isArray(parsed.aiChat) ? parsed.aiChat.slice(-30) : []
  };
};

LP.loadState = function () {
  try {
    const raw = localStorage.getItem(LP.STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(LP.DEFAULT_STATE));
    return LP.mergeState(JSON.parse(raw));
  } catch {
    return JSON.parse(JSON.stringify(LP.DEFAULT_STATE));
  }
};

LP.state = LP.loadState();

LP.saveState = function () {
  try {
    localStorage.setItem(LP.STORAGE_KEY, JSON.stringify(LP.state));
  } catch (e) {
    console.warn('Failed to persist state', e);
  }
};

// Runtime UI state
LP.ui = {
  currentView: 'home',
  currentNewsTab: 'egypt',
  newsSearchQuery: '',
  newsSearchRange: '7d',
  newsSearchLang: 'auto',
  newsSearchResults: null,
  newsSearching: false,
  footballRange: 'today',
  footballLeagueFilter: 'ALL',
  currentLearnTab: 'courses',
  videoChannelFilter: 'ALL',
  taskSubTab: 'todo',
  taskFilter: 'all',
  activeFolderId: LP.state.folders[0]?.id || 'f_think',
  dailyHackIdx: 0,
  calDate: new Date(),
  selectedCalDate: LP.todayStr(),
  pendingSaveItem: null,
  editingTaskId: null,
  editingFolderId: null,
  bookQueryIndex: 0
};

// Safe Action Registry (eliminates inline JSON.stringify inside onclick)
LP._regMap = new Map();
LP._regSeq = 0;

LP.resetRegistry = function (prefix) {
  if (!prefix) {
    LP._regMap.clear();
    return;
  }
  for (const key of LP._regMap.keys()) {
    if (key.startsWith(prefix + '_')) LP._regMap.delete(key);
  }
};

LP.reg = function (prefix, payload) {
  const id = `${prefix}_${++LP._regSeq}`;
  LP._regMap.set(id, payload);
  return id;
};

LP.getReg = function (id) {
  return LP._regMap.get(id);
};

// Escaping & RTL
LP.esc = function (str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
};

LP.safeUrl = function (url) {
  const s = String(url || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  return '#';
};

LP.isArabic = function (text) {
  return /[\u0600-\u06FF]/.test(text || '');
};

// Safe Markdown renderer (escapes raw HTML first, then formats basic markdown)
LP.renderMarkdown = function (raw) {
  const safe = LP.esc(raw || '');
  const lines = safe.split(/\r?\n/);
  let html = '';
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };

  const inlineFmt = (line) => line
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (/^###\s+/.test(line)) {
      closeLists();
      html += `<h4>${inlineFmt(line.replace(/^###\s+/, ''))}</h4>`;
    } else if (/^##?\s+/.test(line)) {
      closeLists();
      html += `<h3>${inlineFmt(line.replace(/^##?\s+/, ''))}</h3>`;
    } else if (/^[-*•]\s+/.test(line)) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += `<li>${inlineFmt(line.replace(/^[-*•]\s+/, ''))}</li>`;
    } else if (/^\d+[.)]\s+/.test(line)) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol>'; inOl = true; }
      html += `<li>${inlineFmt(line.replace(/^\d+[.)]\s+/, ''))}</li>`;
    } else {
      closeLists();
      html += `<p style="margin-bottom:6px;">${inlineFmt(line)}</p>`;
    }
  }
  closeLists();
  return html || '<p></p>';
};

LP.formatShortTime = function (dateStr) {
  if (!dateStr) return 'Live';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Live';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin >= 0 && diffMin < 60) return diffMin <= 1 ? 'Just now' : `${diffMin}m ago`;
    if (diffMin >= 60 && diffMin < 1440) return `${Math.floor(diffMin / 60)}h ago`;
    const dt = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' });
    const tm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
    return `${dt} • ${tm}`;
  } catch {
    return 'Live';
  }
};

// Toast
LP._toastTimer = null;
LP.showToast = function (msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(LP._toastTimer);
  LP._toastTimer = setTimeout(() => t.classList.remove('show'), 2900);
};

// ======================== THEME (Modern Web Guidance color-scheme) ========================
LP.theme = {
  getStored() {
    try { return localStorage.getItem('color-scheme'); } catch { return null; }
  },
  getSystem() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },
  getEffective() {
    const stored = this.getStored();
    if (!stored) return 'light';
    if (stored === 'light dark' || stored === 'system') return this.getSystem();
    return stored;
  },
  apply(mode) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    try {
      if (mode === 'system' || mode === 'light dark') {
        localStorage.setItem('color-scheme', 'light dark');
        if (meta) meta.content = 'light dark';
      } else if (mode === 'dark') {
        localStorage.setItem('color-scheme', 'dark');
        if (meta) meta.content = 'dark';
      } else {
        localStorage.setItem('color-scheme', 'light');
        if (meta) meta.content = 'light';
      }
    } catch {
      if (meta) meta.content = mode === 'system' ? 'light dark' : (mode || 'light');
    }
    const eff = this.getEffective();
    if (themeMeta) themeMeta.content = eff === 'dark' ? '#0B1120' : '#FFFFFF';
    this.syncUI();
  },
  quickToggle() {
    const target = this.getEffective() === 'dark' ? 'light' : 'dark';
    this.apply(target);
    LP.showToast(`Theme: ${target === 'dark' ? 'Midnight Dark' : 'Pure White Light'}`);
  },
  syncUI() {
    const stored = this.getStored();
    const activeOpt = stored === 'light dark' ? 'system' : (stored === 'dark' ? 'dark' : 'light');
    const eff = this.getEffective();
    const sys = this.getSystem();

    const quickBtn = document.getElementById('btnThemeQuick');
    if (quickBtn) {
      quickBtn.innerHTML = LP.icon(eff === 'dark' ? 'sun' : 'moon');
      quickBtn.title = eff === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      quickBtn.setAttribute('aria-label', quickBtn.title);
    }

    document.querySelectorAll('[data-theme-opt]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.themeOpt === activeOpt);
    });
    const sysHint = document.getElementById('themeSystemHint');
    if (sysHint) sysHint.textContent = `System (${sys})`;
  }
};

// ======================== NATIVE <dialog> HELPERS ========================
LP.openDialog = function (id) {
  const dlg = document.getElementById(id);
  if (!dlg) return;
  if (!dlg.open) {
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
};

LP.closeDialog = function (id) {
  const dlg = document.getElementById(id);
  if (!dlg) return;
  if (dlg.open) {
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }
};

LP.initDialogFallbacks = function () {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e, dialog) => {
    const inner = dialog.querySelector('.sheet-inner') || dialog;
    const r = inner.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
};
