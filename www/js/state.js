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
    { id: 'vid_ted1', videoId: 'arj7oStGLkU', title: 'Inside the mind of a master procrastinator — Tim Urban', channel: 'TED', category: 'Productivity', views: 58000000, thumb: 'https://i.ytimg.com/vi/arj7oStGLkU/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=arj7oStGLkU' },
    { id: 'vid_ted2', videoId: '5MgBikgcWnY', title: 'The first 20 hours — how to learn anything | Josh Kaufman', channel: 'TEDx Talks', category: 'Study & Learning', views: 39000000, thumb: 'https://i.ytimg.com/vi/5MgBikgcWnY/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=5MgBikgcWnY' },
    { id: 'vid_ali1', videoId: 'ukLnPbIffxE', title: 'How to Study for Exams — Evidence-Based Revision Tips', channel: 'Ali Abdaal', category: 'Study & Learning', views: 11000000, thumb: 'https://i.ytimg.com/vi/ukLnPbIffxE/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=ukLnPbIffxE' },
    { id: 'vid_kurz1', videoId: 'dGiQaabX3_o', title: 'Optimistic Nihilism & Finding Meaning in Modern Life', channel: 'Kurzgesagt', category: 'Thinking & Science', views: 21000000, thumb: 'https://i.ytimg.com/vi/dGiQaabX3_o/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=dGiQaabX3_o' },
    { id: 'vid_tf1', videoId: 'lwX8d5ebnmc', title: 'How to Focus Better — Science-Based Deep Concentration', channel: 'Thomas Frank', category: 'Productivity', views: 3200000, thumb: 'https://i.ytimg.com/vi/lwX8d5ebnmc/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=lwX8d5ebnmc' },
    { id: 'vid_hub1', videoId: 'LGcT228mV1Y', title: 'Master Your Focus, Dopamine & Daily Energy Protocols', channel: 'Huberman Lab', category: 'Habits & Mindset', views: 4500000, thumb: 'https://i.ytimg.com/vi/LGcT228mV1Y/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=LGcT228mV1Y' },
    { id: 'vid_cc1', videoId: 'IhuwS5ZLwKY', title: 'Taking Notes & Studying Smarter: Crash Course Study Skills', channel: 'CrashCourse', category: 'Study & Learning', views: 5400000, thumb: 'https://i.ytimg.com/vi/IhuwS5ZLwKY/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=IhuwS5ZLwKY' },
    { id: 'vid_droos1', videoId: 'DU1cqe4WZik', title: 'كنت غلطان ورجعت للورق — دروس أونلاين (تنظيم الوقت والإنتاجية)', channel: 'دروس أونلاين', category: 'Arabic Top', views: 850000, thumb: 'https://i.ytimg.com/vi/DU1cqe4WZik/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=DU1cqe4WZik' },
    { id: 'vid_droos2', videoId: 'LLf3wPHrKus', title: 'سلسلة ذاكر معي وطرق المذاكرة العميقة — أحمد أبو زيد', channel: 'دروس أونلاين', category: 'Arabic Top', views: 1200000, thumb: 'https://i.ytimg.com/vi/LLf3wPHrKus/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=LLf3wPHrKus' },
    { id: 'vid_dupa1', videoId: 'XzBBRj41DVE', title: 'ملخص كتاب أغنى رجل في بابل — قواعد التفكير المالي والنجاح', channel: 'دوباميكافين', category: 'Arabic Top', views: 2400000, thumb: 'https://i.ytimg.com/vi/XzBBRj41DVE/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=XzBBRj41DVE' },
    { id: 'vid_thm1', videoId: 'X1AcYV0R7YY', title: 'البزنس بعيدًا عن التعقيد — كيف تفهم إدارة الأعمال والقرارات', channel: 'ثمانية', category: 'Arabic Top', views: 920000, thumb: 'https://i.ytimg.com/vi/X1AcYV0R7YY/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=X1AcYV0R7YY' },
    { id: 'vid_hbr1', videoId: '3dwhDeyeTWc', title: 'One-Minute Executive Coaching & Leadership Habits', channel: 'Harvard Business Review', category: 'Business & Leadership', views: 680000, thumb: 'https://i.ytimg.com/vi/3dwhDeyeTWc/hqdefault.jpg', url: 'https://www.youtube.com/watch?v=3dwhDeyeTWc' }
  ],
  playlists: [
    { id: 'pl_cc_study', playlistId: 'PL8dPuuaLjXtNcAJRf3bE1IJU6nMfHj86W', title: 'Crash Course: Study Skills (Full Learning Series)', channel: 'CrashCourse', category: 'Study & Learning', itemsLabel: 'Full Series', thumb: 'https://i.ytimg.com/vi/IhuwS5ZLwKY/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtNcAJRf3bE1IJU6nMfHj86W' },
    { id: 'pl_tf_focus', playlistId: 'PLx65qkgCWNJKI5fxFlnySgJ60hlYVzhFA', title: 'How to Focus — The Ultimate Productivity Guide', channel: 'Thomas Frank', category: 'Productivity', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/lwX8d5ebnmc/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLx65qkgCWNJKI5fxFlnySgJ60hlYVzhFA' },
    { id: 'pl_ali_life', playlistId: 'PL7BImOT2srcH-SkbtPMLQtdQoGwjxPoQU', title: 'How to Change Your Life — Habits & Brain Science', channel: 'Ali Abdaal', category: 'Habits & Mindset', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/l6BoSORXCUg/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL7BImOT2srcH-SkbtPMLQtdQoGwjxPoQU' },
    { id: 'pl_ali_ai', playlistId: 'PL7BImOT2srcHOJZZ-CHVt3v1IXAVgEuWy', title: 'Everyday AI — Practical Daily Productivity with AI', channel: 'Ali Abdaal', category: 'Productivity', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/WoNZUlRu168/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL7BImOT2srcHOJZZ-CHVt3v1IXAVgEuWy' },
    { id: 'pl_huberman', playlistId: 'PLPNW_gerXa4Pc8S2qoUQc5e8Ir97RLuVW', title: 'Huberman Lab — Brain, Focus, Sleep & Habits', channel: 'Huberman Lab', category: 'Habits & Mindset', itemsLabel: 'Full Series', thumb: 'https://i.ytimg.com/vi/LGcT228mV1Y/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLPNW_gerXa4Pc8S2qoUQc5e8Ir97RLuVW' },
    { id: 'pl_kurz', playlistId: 'PLFs4vir_WsTzcfD7ZE8uO3yX-GCKUk9xZ', title: 'Kurzgesagt: Best Science, Thinking & Big Ideas', channel: 'Kurzgesagt', category: 'Thinking & Science', itemsLabel: 'Top Picks', thumb: 'https://i.ytimg.com/vi/dGiQaabX3_o/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLFs4vir_WsTzcfD7ZE8uO3yX-GCKUk9xZ' },
    { id: 'pl_cc_phil', playlistId: 'PL8dPuuaLjXtNgK6MZucdYldNkMybYIHKR', title: 'Crash Course: Philosophy & Critical Thinking', channel: 'CrashCourse', category: 'Thinking & Science', itemsLabel: '46 Videos', thumb: 'https://i.ytimg.com/vi/BNYJQaZUDrI/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL8dPuuaLjXtNgK6MZucdYldNkMybYIHKR' },
    { id: 'pl_hbr_coach', playlistId: 'PLzAU8TPKsJuZ7o3u957cZRo2HCK8cT3nZ', title: 'One-Minute Executive Coaching & Management', channel: 'Harvard Business Review', category: 'Business & Leadership', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/3dwhDeyeTWc/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLzAU8TPKsJuZ7o3u957cZRo2HCK8cT3nZ' },
    { id: 'pl_tf_money', playlistId: 'PLx65qkgCWNJKDZtKBQ_9vqaIcRLmovo0q', title: 'Master Your Money — Personal Finance Essentials', channel: 'Thomas Frank', category: 'Business & Leadership', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/7EoBX13g0aw/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLx65qkgCWNJKDZtKBQ_9vqaIcRLmovo0q' },
    { id: 'pl_bigthink', playlistId: 'PLcyCZKSc-GvM', title: 'Master Visual Intelligence & Observation Skills', channel: 'Big Think', category: 'Thinking & Science', itemsLabel: 'Playlist', thumb: 'https://i.ytimg.com/vi/4ccoHiCRVqU/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLcyCZKSc-GvM' },
    { id: 'pl_droos_study', playlistId: 'PL5isa5XjlZ5oU0DSyjuNZU5VbgKgY_Lm2', title: 'سلسلة ذاكر معي (Study With Me) — دروس أونلاين', channel: 'دروس أونلاين', category: 'Arabic Top', itemsLabel: 'سلسلة كاملة', thumb: 'https://i.ytimg.com/vi/LLf3wPHrKus/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL5isa5XjlZ5oU0DSyjuNZU5VbgKgY_Lm2' },
    { id: 'pl_droos_zoom', playlistId: 'PL5isa5XjlZ5oQ8nCB9_yiu_Wvue3ZyjAJ', title: 'سلسلة Zoom Out — أفكار ومهارات حياتية', channel: 'دروس أونلاين', category: 'Arabic Top', itemsLabel: 'سلسلة كاملة', thumb: 'https://i.ytimg.com/vi/x0jz8cQje80/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PL5isa5XjlZ5oQ8nCB9_yiu_Wvue3ZyjAJ' },
    { id: 'pl_dupa_babylon', playlistId: 'PLZ-Sadqu1pLg', title: 'شرح كتاب أغنى رجل في بابل — دوباميكافين', channel: 'دوباميكافين', category: 'Arabic Top', itemsLabel: 'ملخص كتاب', thumb: 'https://i.ytimg.com/vi/XzBBRj41DVE/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLZ-Sadqu1pLg' },
    { id: 'pl_thm_biz', playlistId: 'PLI6w_EvZEMu0', title: 'البزنس بعيدًا عن التعقيد — ثمانية', channel: 'ثمانية', category: 'Arabic Top', itemsLabel: 'سلسلة بزنس', thumb: 'https://i.ytimg.com/vi/X1AcYV0R7YY/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLI6w_EvZEMu0' },
    { id: 'pl_thm_pol', playlistId: 'PLTT4jlHmAOTA', title: 'مدخلك لفهم السياسة والعالم — ثمانية', channel: 'ثمانية', category: 'Arabic Top', itemsLabel: 'سلسلة معرفية', thumb: 'https://i.ytimg.com/vi/gWXQfuoKuIU/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLTT4jlHmAOTA' },
    { id: 'pl_akhdar_compass', playlistId: 'PLSJajO4zl4r8', title: 'البوصلة — تطوير الذات والقرارات (أخضر)', channel: 'أخضر', category: 'Arabic Top', itemsLabel: 'سلسلة كاملة', thumb: 'https://i.ytimg.com/vi/bsL_052Pso8/hqdefault.jpg', url: 'https://www.youtube.com/playlist?list=PLSJajO4zl4r8' }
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
    videos: Array.isArray(parsed.videos) && parsed.videos.length >= 10 ? parsed.videos : base.videos,
    playlists: Array.isArray(parsed.playlists) && parsed.playlists.length ? parsed.playlists : base.playlists,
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
  videoMode: 'all',
  videoCategory: 'ALL',
  ytSearchQuery: '',
  ytSearchResults: null,
  ytLoading: false,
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
