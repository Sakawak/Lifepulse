// ======================== UNIFIED AI ENGINE, MORNING BRIEFING & LIFE ACADEMY ========================
window.LP = window.LP || {};

LP.ai = {
  async discoverGeminiModels(key) {
    const fallback = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'];
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`);
      if (!r.ok) return fallback;
      const d = await r.json();
      const exclude = ['embedding', 'aqa', 'imagen', 'veo', 'tts', 'audio', 'robotics', 'computer-use', '2.0-flash', '1.0', '1.5'];
      const valid = (d.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => (m.name || '').replace(/^models\//, ''))
        .filter(name => name.includes('gemini') && !exclude.some(ex => name.toLowerCase().includes(ex)));
      if (!valid.length) return fallback;
      const score = name => {
        let s = 0;
        if (name.includes('flash')) s += 50;
        if (name.includes('2.5')) s += 30;
        if (name.includes('3')) s += 35;
        if (name.includes('lite')) s -= 5;
        if (name.includes('exp') || name.includes('preview') || name.includes('thinking')) s -= 10;
        return s;
      };
      valid.sort((a, b) => score(b) - score(a));
      return [...new Set([...valid.slice(0, 5), ...fallback])];
    } catch {
      return fallback;
    }
  },

  async discoverGroqModels(key) {
    const fallback = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b', 'meta-llama/llama-4-scout-17b-16e-instruct'];
    try {
      const r = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: 'Bearer ' + key }
      });
      if (!r.ok) return fallback;
      const d = await r.json();
      const exclude = ['whisper', 'tts', 'guard', 'safeguard', 'playai', 'orpheus', 'allam', 'vision', 'compound'];
      const valid = (d.data || []).map(m => m.id || '').filter(id => id && !exclude.some(ex => id.toLowerCase().includes(ex)));
      if (!valid.length) return fallback;
      const score = id => {
        const l = id.toLowerCase();
        let s = 0;
        if (l.includes('llama-4')) s += 60;
        if (l.includes('llama-3.3')) s += 55;
        if (l.includes('llama-3.1-8b')) s += 45;
        if (l.includes('qwen')) s += 40;
        if (l.includes('gpt-oss')) s += 38;
        if (l.includes('deepseek')) s += 35;
        if (l.includes('llama')) s += 20;
        return s;
      };
      valid.sort((a, b) => score(b) - score(a));
      return [...new Set([...valid.slice(0, 5), ...fallback])];
    } catch {
      return fallback;
    }
  },

  async callProvider(provider, promptText) {
    const key = (LP.state.apiKeys[provider] || '').trim();
    if (!key) return { ok: false, error: `${provider}: no key` };
    const errors = [];

    if (provider === 'gemini') {
      const cached = LP.state.activeModels?.gemini;
      const discovered = await this.discoverGeminiModels(key);
      const models = cached ? [cached, ...discovered.filter(m => m !== cached)] : discovered;
      for (const model of models.slice(0, 3)) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
          });
          if (r.ok) {
            const d = await r.json();
            const out = d.candidates?.[0]?.content?.parts?.[0]?.text;
            if (out) {
              LP.state.activeModels.gemini = model;
              LP.saveState();
              return { ok: true, provider: `Gemini (${model})`, text: out };
            }
          } else {
            const err = await r.json().catch(() => ({}));
            errors.push(`Gemini (${model}): HTTP ${r.status} ${err.error?.message?.slice(0, 60) || ''}`);
            if (r.status === 401 || r.status === 403) break;
          }
        } catch (e) {
          errors.push(`Gemini (${model}): ${e.message}`);
        }
      }
    } else if (provider === 'groq') {
      const cached = LP.state.activeModels?.groq;
      const discovered = await this.discoverGroqModels(key);
      const models = cached ? [cached, ...discovered.filter(m => m !== cached)] : discovered;
      for (const model of models.slice(0, 3)) {
        try {
          const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
            body: JSON.stringify({ model, messages: [{ role: 'user', content: promptText }] })
          });
          if (r.ok) {
            const d = await r.json();
            const out = d.choices?.[0]?.message?.content;
            if (out) {
              LP.state.activeModels.groq = model;
              LP.saveState();
              return { ok: true, provider: `Groq (${model})`, text: out };
            }
          } else {
            const err = await r.json().catch(() => ({}));
            errors.push(`Groq (${model}): HTTP ${r.status} ${err.error?.message?.slice(0, 60) || ''}`);
            if (r.status === 401 || r.status === 403) break;
          }
        } catch (e) {
          errors.push(`Groq (${model}): ${e.message}`);
        }
      }
    } else if (provider === 'openrouter') {
      try {
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
          body: JSON.stringify({ model: 'openrouter/free', messages: [{ role: 'user', content: promptText }] })
        });
        if (r.ok) {
          const d = await r.json();
          const out = d.choices?.[0]?.message?.content;
          if (out) return { ok: true, provider: 'OpenRouter', text: out };
        } else {
          const err = await r.json().catch(() => ({}));
          errors.push(`OpenRouter: HTTP ${r.status} ${err.error?.message?.slice(0, 60) || ''}`);
        }
      } catch (e) {
        errors.push(`OpenRouter: ${e.message}`);
      }
    }

    return { ok: false, error: errors.join('; ') || `${provider} failed` };
  },

  async callAny(promptText) {
    const active = ['gemini', 'groq', 'openrouter'].filter(p => (LP.state.apiKeys[p] || '').trim());
    if (!active.length) {
      return 'لم تقم بإضافة أي مفتاح AI بعد. افتح صفحة الإعدادات والمفاتيح وأضف مفتاح Gemini أو Groq المجاني.';
    }
    const errs = [];
    for (const p of active) {
      const res = await this.callProvider(p, promptText);
      if (res.ok) return res.text;
      errs.push(res.error);
    }
    return 'تعذر الاتصال بمفاتيح الـ AI:\n- ' + errs.join('\n- ') + '\n\nراجع صفحة المفاتيح واضغط Test.';
  },

  openModal() {
    this.renderChat();
    LP.openDialog('aiDialog');
  },

  askAbout(promptText) {
    this.openModal();
    const inp = document.getElementById('aiInput');
    if (inp) inp.value = promptText;
    this.sendMessage();
  },

  // 1-Tap Personalized Morning Briefing!
  async runMorningBriefing() {
    const w = LP.state.weather;
    const weatherLine = w?.current
      ? `${w.city?.name}: ${w.current.temp}°C (${w.current.desc}, feels ${w.current.feelsLike}°, humidity ${w.current.humidity}%)`
      : 'Weather not loaded yet';
    const pendingTasks = (LP.state.tasks || []).filter(t => !t.done).slice(0, 5).map(t => `- [${t.priority}] ${t.title}`).join('\n') || 'No pending tasks';
    const todayEvents = (LP.state.events || []).filter(e => e.date === LP.todayStr()).map(e => `- ${e.time}: ${e.title}`).join('\n') || 'No scheduled events';
    const topNews = [
      ...(LP.state.news?.egypt || []).slice(0, 2),
      ...(LP.state.news?.usa || []).slice(0, 1)
    ].map(n => `- ${n.title}`).join('\n') || 'No headlines fetched yet';
    const matches = (LP.state.football || []).slice(0, 3).map(m => `- ${m.home} vs ${m.away} (${m.time})`).join('\n') || 'No major matches today';

    const prompt = `اعملّي "ملخص يومي سريع وذكي" (Morning Briefing) بالعربي المصري المحترم والمنظم لليوم (${LP.todayStr()}) بناءً على بياناتي الحالية:

الطقس: ${weatherLine}
مهامي المتبقية:
${pendingTasks}

أحداث التقويم اليوم:
${todayEvents}

أبرز الأخبار:
${topNews}

أبرز المباريات:
${matches}

نسّق الإجابة في 4 نقاط سريعة: (1) نصيحة الطقس والخروج، (2) أهم أولوية أبدأ بيها يومي، (3) خلاصة الأخبار والمباريات، (4) جملة تحفيزية قصيرة.`;

    this.askAbout(prompt);
  },

  clearHistory() {
    LP.state.aiChat = [];
    LP.saveState();
    this.renderChat();
    LP.showToast('Chat cleared');
  },

  renderChat() {
    const chat = document.getElementById('aiChatBox');
    if (!chat) return;
    LP.resetRegistry('ai');
    const msgs = LP.state.aiChat || [];
    if (!msgs.length) {
      chat.innerHTML = `
        <div class="chat-msg ai rtl">
          <strong>أهلاً بيك في LifePulse AI Coach!</strong>
          <p style="margin-top:4px;">اضغط <strong>Morning Brief</strong> للحصول على ملخص يومك بالكامل (الطقس + المهام + الأخبار + المباريات)، أو اسألني لتلخيص أي خبر أو كتاب أو خطة يوم.</p>
        </div>
      `;
      return;
    }

    chat.innerHTML = msgs.map(m => {
      const rtlCls = LP.isArabic(m.text) ? 'rtl' : '';
      if (m.role === 'user') {
        return `<div class="chat-msg user ${rtlCls}">${LP.esc(m.text)}</div>`;
      }
      const saveRef = LP.reg('ai', { type: 'AI Note', title: m.title || 'LifePulse AI Insight', url: '', note: m.text });
      return `
        <div class="chat-msg ai ${rtlCls}">
          <div>${LP.renderMarkdown(m.text)}</div>
          <div class="chat-msg-footer">
            <button type="button" class="btn btn-soft btn-xs" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save to Vault</button>
          </div>
        </div>
      `;
    }).join('');
    chat.scrollTop = chat.scrollHeight;
  },

  async sendMessage() {
    const input = document.getElementById('aiInput');
    const q = (input?.value || '').trim();
    if (!q) return;
    input.value = '';

    LP.state.aiChat = (LP.state.aiChat || []).slice(-28);
    LP.state.aiChat.push({ role: 'user', text: q });
    this.renderChat();

    const chat = document.getElementById('aiChatBox');
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'chat-msg ai';
    loadingDiv.innerHTML = '<div class="skeleton" style="width:70%;"></div><div class="skeleton" style="width:50%;"></div>';
    chat.appendChild(loadingDiv);
    chat.scrollTop = chat.scrollHeight;

    const reply = await this.callAny(q);
    LP.state.aiChat.push({ role: 'ai', text: reply, title: q.slice(0, 60) });
    LP.saveState();
    this.renderChat();
  },

  // ======================== 3-AI RESEARCH ENGINE (LIFE ACADEMY) ========================
  setMultiStatus(msg) {
    const el = document.getElementById('multiAiStatus');
    if (!el) return;
    if (!msg) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.textContent = msg;
  },

  async findCourses() {
    const active = ['gemini', 'groq', 'openrouter'].filter(p => (LP.state.apiKeys[p] || '').trim());
    if (!active.length) {
      LP.showToast('Add a Gemini, Groq, or OpenRouter key in Settings first');
      return LP.switchView('apis');
    }
    const topic = (document.getElementById('academyAiTopic')?.value || '').trim() || 'التفكير النقدي، إدارة الوقت، المذاكرة، والقيادة';
    this.setMultiStatus(`Searching via (${active.join(' + ')}) for free courses on: ${topic}...`);

    const prompt = `Return ONLY a valid JSON array (no markdown, no extra text) of 2 real, FREE, NON-TECHNICAL online courses (Coursera free audit, Edraak, edX, or YouTube full course) about: "${topic}". Format: [{"title":"...","provider":"...","topic":"...","desc":"وصف عملي مختصر بالعربي","url":"https://..."}]`;
    const results = await Promise.all(active.map(p => this.callProvider(p, prompt)));
    let added = 0;
    const used = [];
    results.forEach(res => {
      if (!res?.ok) return;
      try {
        const match = res.text.match(/\[[\s\S]*\]/);
        if (!match) return;
        const arr = JSON.parse(match[0]);
        if (Array.isArray(arr)) {
          used.push(res.provider);
          arr.forEach((c, i) => {
            if (!c.title) return;
            LP.state.courses.unshift({
              id: 'm3c_' + Date.now() + '_' + added + '_' + i,
              title: c.title,
              provider: `${c.provider || 'Free Course'} • via ${res.provider}`,
              topic: c.topic || topic.slice(0, 22),
              desc: c.desc || '',
              url: c.url || 'https://www.coursera.org/search?query=' + encodeURIComponent(c.title),
              status: 'Want to Learn'
            });
            added++;
          });
        }
      } catch {}
    });

    if (added > 0) {
      LP.saveState();
      LP.academy.selectTab('courses');
      this.setMultiStatus(`Added ${added} free courses via ${used.join(' + ')}`);
      LP.showToast(`Added ${added} free courses`);
    } else {
      this.setMultiStatus('Could not extract courses — check your AI keys with Test in Settings.');
    }
  },

  async summarizeBook() {
    const active = ['gemini', 'groq', 'openrouter'].filter(p => (LP.state.apiKeys[p] || '').trim());
    if (!active.length) {
      LP.showToast('Add a Gemini, Groq, or OpenRouter key in Settings first');
      return LP.switchView('apis');
    }
    const book = (document.getElementById('academyAiTopic')?.value || '').trim() || 'العادات الذرية (Atomic Habits)';
    this.openModal();
    LP.state.aiChat.push({ role: 'user', text: `لخّص كتاب "${book}" بأسلوب الزيتونة / دروس أونلاين (${active.join(' + ')})` });
    this.renderChat();

    const chat = document.getElementById('aiChatBox');
    const loader = document.createElement('div');
    loader.className = 'chat-msg ai';
    loader.innerHTML = '<div class="skeleton" style="width:80%;"></div><div class="skeleton" style="width:60%;"></div>';
    chat.appendChild(loader);
    chat.scrollTop = chat.scrollHeight;

    const prompt = `لخّص كتاب "${book}" بأسلوب شيّق وعملي جداً يشبه قنوات "الزيتونة" و"أخضر" و"دوباميكافين":\n1. الفكرة المركزية في سطرين.\n2. أهم 5 قواعد عملية قابلة للتطبيق اليوم.\n3. خطوة واحدة أبدأ بها النهاردة.`;
    const results = await Promise.all(active.map(p => this.callProvider(p, prompt)));
    const valid = results.filter(r => r?.ok);
    const combined = valid.length
      ? valid.map(v => `## ${v.provider}\n${v.text}`).join('\n\n')
      : 'تعذر الاتصال بمفاتيح الـ AI — راجع صفحة المفاتيح واضغط Test.';
    LP.state.aiChat.push({ role: 'ai', text: combined, title: `Book Summary: ${book}` });
    LP.saveState();
    this.renderChat();
  },

  async curateVideos() {
    const active = ['gemini', 'groq', 'openrouter'].filter(p => (LP.state.apiKeys[p] || '').trim());
    if (!active.length) {
      LP.showToast('Add a Gemini, Groq, or OpenRouter key in Settings first');
      return LP.switchView('apis');
    }
    const topic = (document.getElementById('academyAiTopic')?.value || '').trim() || 'إدارة الوقت والمذاكرة والتفكير النقدي';
    this.setMultiStatus(`Curating trending videos & playlists via (${active.join(' + ')}) for: ${topic}...`);

    const prompt = `Return ONLY a valid JSON array (no markdown) of 4 popular, trending YouTube learning videos or full playlists about "${topic}" from diverse world-class global & Arabic educators (TED, Veritasium, Kurzgesagt, Huberman Lab, Ali Abdaal, CrashCourse, Harvard Business Review, دروس أونلاين, الدحيح, أخضر, دوباميكافين, ثمانية, etc.). Format: [{"title":"...","channel":"...","category":"Productivity|Study & Learning|Thinking & Science|Habits & Mindset|Business & Leadership|Arabic Top","isPlaylist":false,"query":"exact youtube search query"}]`;
    const results = await Promise.all(active.map(p => this.callProvider(p, prompt)));
    let addedVids = 0;
    let addedPls = 0;
    results.forEach(res => {
      if (!res?.ok) return;
      try {
        const match = res.text.match(/\[[\s\S]*\]/);
        if (!match) return;
        const arr = JSON.parse(match[0]);
        if (Array.isArray(arr)) {
          arr.forEach((v, i) => {
            if (!v.title) return;
            const q = encodeURIComponent(v.query || v.title);
            if (v.isPlaylist) {
              LP.state.playlists.unshift({
                id: 'm3pl_' + Date.now() + '_' + addedPls + '_' + i,
                title: v.title,
                channel: `${v.channel || 'YouTube'} • via ${res.provider}`,
                category: v.category || 'Study & Learning',
                itemsLabel: 'AI Playlist',
                thumb: '',
                url: `https://www.youtube.com/results?search_query=${q}&sp=EgIQAw%253D%253D`
              });
              addedPls++;
            } else {
              LP.state.videos.unshift({
                id: 'm3v_' + Date.now() + '_' + addedVids + '_' + i,
                title: v.title,
                channel: `${v.channel || 'YouTube'} • via ${res.provider}`,
                category: v.category || 'Study & Learning',
                views: 0,
                thumb: '',
                url: `https://www.youtube.com/results?search_query=${q}`
              });
              addedVids++;
            }
          });
        }
      } catch {}
    });

    if (addedVids + addedPls > 0) {
      LP.saveState();
      LP.ui.videoMode = 'all';
      LP.ui.videoCategory = 'ALL';
      LP.academy.selectTab('videos');
      this.setMultiStatus(`Added ${addedVids} videos & ${addedPls} playlists to YouTube & Playlists`);
      LP.showToast(`Added ${addedVids + addedPls} learning picks`);
    } else {
      this.setMultiStatus('Could not curate videos — verify your AI keys in Settings.');
    }
  }
};

// ======================== LIFE ACADEMY RENDERER & TRENDING YOUTUBE ENGINE ========================
LP.academy = {
  // 20 verified top Global & Arabic learning channels for live free RSS discovery (with real view counts!)
  YT_CHANNELS: [
    { id: 'UCAuUUnT6oDeKwE6v1NGQxug', name: 'TED', category: 'Thinking & Science' },
    { id: 'UCsooa4yRKGN_zEE8iknghZA', name: 'TED-Ed', category: 'Thinking & Science' },
    { id: 'UCsXVk37bltHxD1rDPwtNM8Q', name: 'Kurzgesagt', category: 'Thinking & Science' },
    { id: 'UCHnyfMqiRRG1u-2MsSQLbXA', name: 'Veritasium', category: 'Thinking & Science' },
    { id: 'UCvQECJukTDE2i6aCoMnS-Vg', name: 'Big Think', category: 'Thinking & Science' },
    { id: 'UC7IcJI8PUf5Z3zKxnZvTBog', name: 'The School of Life', category: 'Habits & Mindset' },
    { id: 'UCX6b17PVsYBQ0ip5gyeme-Q', name: 'CrashCourse', category: 'Study & Learning' },
    { id: 'UCY1kMZp36IQSyNx_9h4mpCg', name: 'Mark Rober', category: 'Thinking & Science' },
    { id: 'UCoOae5nYA7VqaXzerajD0lg', name: 'Ali Abdaal', category: 'Productivity' },
    { id: 'UCG-KntY7aVnIGXYEBQvmBAQ', name: 'Thomas Frank', category: 'Productivity' },
    { id: 'UCIhJnsJ0IHlVNnYfp-gw_5Q', name: 'Cal Newport', category: 'Productivity' },
    { id: 'UC2Zs9v2hL2qZZ7vsAENsg4w', name: 'Justin Sung', category: 'Study & Learning' },
    { id: 'UC2D2CMWXMOVWx7giW1n3LIg', name: 'Huberman Lab', category: 'Habits & Mindset' },
    { id: 'UCJ24N4O0bP7LGLBDvye7oCA', name: "Matt D'Avella", category: 'Habits & Mindset' },
    { id: 'UCWo4IA01TXzBeGJJKWHOG9g', name: 'Harvard Business Review', category: 'Business & Leadership' },
    { id: 'UCEHvaZ336u7TIsUQ2c6SAeQ', name: 'دروس أونلاين', category: 'Arabic Top' },
    { id: 'UCiIrBHE-gIczdC44c6k3HLQ', name: 'الدحيح • New Media', category: 'Arabic Top' },
    { id: 'UCtUor2SqesPS3b_SMFtLT_w', name: 'أخضر', category: 'Arabic Top' },
    { id: 'UCJlu6BjPWHZhzuCc0zVME0Q', name: 'دوباميكافين', category: 'Arabic Top' },
    { id: 'UCHtySJVmZ18uwGpXEpqD9kA', name: 'الزيتونة', category: 'Arabic Top' },
    { id: 'UCwjLh640nGXSGa9iHRS31ag', name: 'ثمانية • فنجان', category: 'Arabic Top' }
  ],

  formatViews(n) {
    const num = Number(n || 0);
    if (!num) return '';
    if (num >= 1000000) return (num / 1000000).toFixed(num >= 10000000 ? 0 : 1) + 'M views';
    if (num >= 1000) return Math.round(num / 1000) + 'K views';
    return num + ' views';
  },

  extractVideoId(url) {
    const m = String(url || '').match(/[?&]v=([A-Za-z0-9_-]{11})|youtu\.be\/([A-Za-z0-9_-]{11})|\/shorts\/([A-Za-z0-9_-]{11})/);
    return m ? (m[1] || m[2] || m[3]) : '';
  },

  async fetchYouTubeChannelRss(ch, limit = 3) {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`;
    // Strategy 1: Direct Atom XML (native Android CapacitorHttp — includes exact view counts!)
    try {
      const r = await fetch(rssUrl);
      if (r.ok) {
        const text = await r.text();
        if (text.includes('<entry>')) {
          const doc = new DOMParser().parseFromString(text, 'text/xml');
          const entries = Array.from(doc.querySelectorAll('entry'));
          const vids = entries.map(en => {
            const vid = en.getElementsByTagName('yt:videoId')[0]?.textContent?.trim() || '';
            const title = en.querySelector('title')?.textContent?.trim() || '';
            const link = en.querySelector('link')?.getAttribute('href') || (vid ? `https://www.youtube.com/watch?v=${vid}` : '');
            const pub = en.querySelector('published')?.textContent || '';
            const statEl = en.getElementsByTagName('media:statistics')[0];
            const views = Number(statEl?.getAttribute('views') || 0);
            if (!title || !link || link.includes('/shorts/')) return null;
            return {
              id: 'yt_' + (vid || Date.now()),
              videoId: vid,
              title,
              channel: ch.name,
              category: ch.category,
              views,
              ts: pub ? new Date(pub).getTime() : 0,
              time: LP.formatShortTime(pub),
              thumb: vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : '',
              url: link
            };
          }).filter(Boolean);
          // Pick top trending (highest views among recent uploads)
          vids.sort((a, b) => (b.views || 0) - (a.views || 0));
          return vids.slice(0, limit);
        }
      }
    } catch {}

    // Strategy 2: rss2json fallback (desktop browser preview)
    try {
      const r2 = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(rssUrl));
      if (r2.ok) {
        const d = await r2.json();
        if (d.status === 'ok' && d.items) {
          return d.items.slice(0, limit).map(it => {
            const vid = this.extractVideoId(it.link);
            return {
              id: 'yt_' + (vid || Date.now()),
              videoId: vid,
              title: it.title || '',
              channel: ch.name,
              category: ch.category,
              views: 0,
              ts: it.pubDate ? new Date(it.pubDate).getTime() : 0,
              time: LP.formatShortTime(it.pubDate),
              thumb: vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : (it.thumbnail || ''),
              url: it.link || '#'
            };
          }).filter(v => v.title && !v.url.includes('/shorts/'));
        }
      }
    } catch {}
    return [];
  },

  async fetchTrendingYouTube() {
    const ytKey = (LP.state.apiKeys?.youtube || '').trim();
    const collectedVids = [];
    const collectedPls = [];

    // 1. If user configured YouTube Data API v3 key: pull MOST POPULAR learning videos + playlists across broad topics!
    if (ytKey) {
      const topicQueries = [
        { q: 'how to learn faster productivity habits', cat: 'Productivity' },
        { q: 'critical thinking psychology decision making', cat: 'Thinking & Science' },
        { q: 'تطوير الذات تنظيم الوقت ملخص كتاب', cat: 'Arabic Top' },
        { q: 'leadership communication personal finance course', cat: 'Business & Leadership' }
      ];
      const pick = topicQueries[LP.ui.bookQueryIndex % topicQueries.length];
      const pick2 = topicQueries[(LP.ui.bookQueryIndex + 1) % topicQueries.length];

      const apiJobs = [
        // Popular videos (sorted by viewCount + relevance)
        fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&order=viewCount&maxResults=10&q=${encodeURIComponent(pick.q)}&key=${encodeURIComponent(ytKey)}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.items || []).forEach(it => {
            const vid = it.id?.videoId;
            if (!vid) return;
            collectedVids.push({
              id: 'ytapi_' + vid,
              videoId: vid,
              title: it.snippet.title,
              channel: it.snippet.channelTitle,
              category: pick.cat,
              views: 0,
              time: LP.formatShortTime(it.snippet.publishedAt),
              thumb: it.snippet.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${vid}`
            });
          })).catch(() => {}),
        // Popular full playlists
        fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&order=relevance&maxResults=8&q=${encodeURIComponent(pick2.q + ' playlist')}&key=${encodeURIComponent(ytKey)}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.items || []).forEach(it => {
            const pid = it.id?.playlistId;
            if (!pid) return;
            collectedPls.push({
              id: 'ytpl_' + pid,
              playlistId: pid,
              title: it.snippet.title,
              channel: it.snippet.channelTitle,
              category: pick2.cat,
              itemsLabel: 'Live Playlist',
              thumb: it.snippet.thumbnails?.high?.url || it.snippet.thumbnails?.medium?.url || '',
              url: `https://www.youtube.com/playlist?list=${pid}`
            });
          })).catch(() => {})
      ];
      await Promise.allSettled(apiJobs);
    }

    // 2. Always pull live trending uploads in parallel from our 20+ diverse top Global & Arabic learning channels
    const rssJobs = this.YT_CHANNELS.map(ch => this.fetchYouTubeChannelRss(ch, 3));
    const settled = await Promise.allSettled(rssJobs);
    settled.forEach(s => {
      if (s.status === 'fulfilled' && Array.isArray(s.value)) collectedVids.push(...s.value);
    });

    if (collectedVids.length) {
      // Merge with defaults, deduplicate by videoId/title, rank trending/popular first
      const seen = new Set();
      const merged = [];
      for (const v of [...collectedVids, ...LP.DEFAULT_STATE.videos]) {
        const key = v.videoId || (v.title || '').toLowerCase().slice(0, 42);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(v);
      }
      // Sort live items by popularity (views) and freshness
      merged.sort((a, b) => {
        const scoreA = (a.views || 0) + (a.ts ? Math.max(0, 500000 - (Date.now() - a.ts) / 3600000 * 1000) : 0);
        const scoreB = (b.views || 0) + (b.ts ? Math.max(0, 500000 - (Date.now() - b.ts) / 3600000 * 1000) : 0);
        return scoreB - scoreA;
      });
      LP.state.videos = merged.slice(0, 60);
    }

    if (collectedPls.length) {
      const seenP = new Set();
      const mergedP = [];
      for (const p of [...collectedPls, ...LP.DEFAULT_STATE.playlists]) {
        const key = p.playlistId || (p.title || '').toLowerCase().slice(0, 42);
        if (!key || seenP.has(key)) continue;
        seenP.add(key);
        mergedP.push(p);
      }
      LP.state.playlists = mergedP.slice(0, 36);
    }
  },

  async searchYouTube(rawQuery) {
    const q = (rawQuery ?? document.getElementById('ytSearchInput')?.value ?? '').trim();
    LP.ui.ytSearchQuery = q;
    if (!q) {
      LP.ui.ytSearchResults = null;
      this.render();
      return;
    }

    const ytKey = (LP.state.apiKeys?.youtube || '').trim();
    if (ytKey) {
      LP.ui.ytLoading = true;
      this.render();
      const vids = [];
      const pls = [];
      await Promise.allSettled([
        fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&order=viewCount&maxResults=10&q=${encodeURIComponent(q)}&key=${encodeURIComponent(ytKey)}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.items || []).forEach(it => {
            const vid = it.id?.videoId;
            if (!vid) return;
            vids.push({
              id: 'yts_' + vid,
              videoId: vid,
              title: it.snippet.title,
              channel: it.snippet.channelTitle,
              category: 'Search Result',
              views: 0,
              time: LP.formatShortTime(it.snippet.publishedAt),
              thumb: it.snippet.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${vid}`
            });
          })),
        fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&maxResults=8&q=${encodeURIComponent(q)}&key=${encodeURIComponent(ytKey)}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.items || []).forEach(it => {
            const pid = it.id?.playlistId;
            if (!pid) return;
            pls.push({
              id: 'ytsp_' + pid,
              playlistId: pid,
              title: it.snippet.title,
              channel: it.snippet.channelTitle,
              category: 'Search Playlist',
              itemsLabel: 'Playlist',
              thumb: it.snippet.thumbnails?.high?.url || '',
              url: `https://www.youtube.com/playlist?list=${pid}`
            });
          }))
      ]);
      LP.ui.ytLoading = false;
      LP.ui.ytSearchResults = { videos: vids, playlists: pls };
      this.render();
      return;
    }

    // Without API key: filter full local library immediately + offer direct YouTube Video & Playlist deep-search cards
    const lq = q.toLowerCase();
    const matchV = (LP.state.videos || []).filter(v =>
      (v.title || '').toLowerCase().includes(lq) ||
      (v.channel || '').toLowerCase().includes(lq) ||
      (v.category || '').toLowerCase().includes(lq)
    );
    const matchP = (LP.state.playlists || []).filter(p =>
      (p.title || '').toLowerCase().includes(lq) ||
      (p.channel || '').toLowerCase().includes(lq) ||
      (p.category || '').toLowerCase().includes(lq)
    );
    LP.ui.ytSearchResults = { videos: matchV, playlists: matchP };
    this.render();
  },

  async refreshTrendingOnly() {
    LP.ui.ytLoading = true;
    this.render();
    await this.fetchTrendingYouTube();
    LP.saveState();
    LP.ui.ytLoading = false;
    this.render();
    LP.showToast(`Loaded ${LP.state.videos.length} videos & ${LP.state.playlists.length} playlists`);
  },

  selectTab(tab) {
    LP.ui.currentLearnTab = tab;
    document.querySelectorAll('[data-learn]').forEach(p => p.classList.toggle('active', p.dataset.learn === tab));
    this.render();
  },

  cycleCourseStatus(idx) {
    const c = LP.state.courses[idx];
    if (!c) return;
    const order = ['Want to Learn', 'In Progress', 'Completed'];
    c.status = order[(order.indexOf(c.status || 'Want to Learn') + 1) % order.length];
    LP.saveState();
    this.render();
    LP.showToast('Course status: ' + c.status);
  },

  addCustomHack() {
    const title = document.getElementById('newHackTitle')?.value.trim();
    const text = document.getElementById('newHackText')?.value.trim();
    if (!title || !text) return LP.showToast('Fill both title and description');
    LP.state.hacks.unshift({ id: 'h_' + Date.now(), title, category: 'Personal Idea', text });
    LP.saveState();
    this.render();
    LP.showToast('Idea added');
  },

  async fetchLiveBooksAndVideos() {
    const queries = [
      'learning how to learn study memory',
      'time management productivity deep work',
      'critical thinking decision making mental models',
      'habits success leadership management',
      'negotiation communication emotional intelligence'
    ];
    const q = queries[LP.ui.bookQueryIndex % queries.length];
    LP.ui.bookQueryIndex++;

    const fetchBooks = async () => {
      try {
        const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&orderBy=relevance&maxResults=6&printType=books`);
        if (!r.ok) return;
        const d = await r.json();
        const fresh = (d.items || []).map(it => ({
          id: it.id,
          title: it.volumeInfo?.title || 'Book',
          author: (it.volumeInfo?.authors || ['Unknown']).join(', '),
          topic: q.split(' ').slice(0, 2).join(' '),
          desc: (it.volumeInfo?.description || 'Top rated non-technical life skills book.').slice(0, 160) + '...',
          url: it.volumeInfo?.infoLink || 'https://books.google.com'
        }));
        if (fresh.length) LP.state.books = [...fresh, ...LP.DEFAULT_STATE.books.slice(0, 2)];
      } catch {}
    };

    await Promise.allSettled([fetchBooks(), this.fetchTrendingYouTube()]);
  },

  renderMediaCard(item, isPlaylist = false) {
    const aiRef = LP.reg('learn', {
      prompt: isPlaylist
        ? `لخّص أهم الأفكار والمحاور اللي هتعلمها من سلسلة/بلايليست: ${item.title} (${item.channel})`
        : `لخّص أهم الأفكار العملية حول: ${item.title}`
    });
    const saveRef = LP.reg('learn', {
      type: isPlaylist ? 'Playlist' : 'YouTube',
      title: item.title,
      url: item.url,
      note: item.channel
    });
    const viewStr = !isPlaylist ? this.formatViews(item.views) : (item.itemsLabel || 'Playlist');
    const thumbHtml = item.thumb
      ? `<a class="yt-thumb-wrap" href="${LP.esc(LP.safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
           <img class="yt-thumb" src="${LP.esc(item.thumb)}" alt="" loading="lazy" />
           <span class="yt-overlay-left">${LP.esc(item.category || 'Learning')}</span>
           ${viewStr ? `<span class="yt-overlay-badge ${isPlaylist ? 'playlist' : ''}">${isPlaylist ? LP.icon('book', 'icon-sm') : LP.icon('play', 'icon-sm')} ${LP.esc(viewStr)}</span>` : ''}
         </a>`
      : '';

    return `
      <article class="yt-card">
        ${thumbHtml}
        <div class="yt-body">
          <div class="feed-meta" style="margin-bottom:5px;">
            <span class="badge ${isPlaylist ? 'badge-purple' : 'badge-red'}">${isPlaylist ? 'Playlist' : 'Video'}</span>
            <span>${LP.esc(item.channel)}</span>
            ${item.time ? `<span>• ${LP.esc(item.time)}</span>` : ''}
          </div>
          <div class="feed-title ${LP.isArabic(item.title) ? 'rtl' : ''}" style="margin-bottom:10px; flex:1;">${LP.esc(item.title)}</div>
          <div class="feed-actions">
            <a href="${LP.esc(LP.safeUrl(item.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('play', 'icon-sm')} ${isPlaylist ? 'Open Playlist' : 'Watch'}</a>
            <button type="button" class="btn btn-soft btn-sm" data-action="ask-ai" data-ref="${aiRef}">${LP.icon('sparkles', 'icon-sm')} Takeaways</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
          </div>
        </div>
      </article>
    `;
  },

  render() {
    const box = document.getElementById('learnContainer');
    if (!box) return;
    LP.resetRegistry('learn');

    if (LP.ui.currentLearnTab === 'courses') {
      box.innerHTML = LP.state.courses.map((c, idx) => {
        const saveRef = LP.reg('learn', { type: 'Course', title: c.title, url: c.url, note: c.desc });
        const stCls = c.status === 'Completed' ? 'badge-green' : (c.status === 'In Progress' ? 'badge-amber' : 'badge-blue');
        return `
          <article class="feed-item">
            <div class="feed-meta">
              <span class="badge badge-purple">${LP.esc(c.topic)}</span>
              <span>${LP.esc(c.provider)}</span>
              <span class="badge ${stCls}">${LP.esc(c.status)}</span>
            </div>
            <div class="feed-title ${LP.isArabic(c.title) ? 'rtl' : ''}">${LP.esc(c.title)}</div>
            <div class="feed-desc ${LP.isArabic(c.desc) ? 'rtl' : ''}">${LP.esc(c.desc)}</div>
            <div class="feed-actions">
              <a href="${LP.esc(LP.safeUrl(c.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('external', 'icon-sm')} Start Course</a>
              <button type="button" class="btn btn-soft btn-sm" data-action="cycle-course" data-id="${idx}">Progress</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
            </div>
          </article>
        `;
      }).join('');
    } else if (LP.ui.currentLearnTab === 'videos') {
      const modes = [
        { k: 'all', label: `All (${(LP.state.videos || []).length + (LP.state.playlists || []).length})` },
        { k: 'videos', label: `Videos (${(LP.state.videos || []).length})` },
        { k: 'playlists', label: `Playlists (${(LP.state.playlists || []).length})` }
      ];
      const cats = [
        { k: 'ALL', label: 'All Topics' },
        { k: 'Productivity', label: 'Productivity' },
        { k: 'Study & Learning', label: 'Study & Memory' },
        { k: 'Thinking & Science', label: 'Thinking & Science' },
        { k: 'Habits & Mindset', label: 'Habits & Mindset' },
        { k: 'Business & Leadership', label: 'Business & Finance' },
        { k: 'Arabic Top', label: 'Arabic Top' }
      ];

      const searchHtml = `
        <div class="search-box" style="margin-bottom:8px;">
          ${LP.icon('search', 'icon-sm')}
          <input type="search" id="ytSearchInput" value="${LP.esc(LP.ui.ytSearchQuery || '')}" placeholder="Search learning videos or playlists..." />
          <button type="button" class="btn btn-primary btn-sm" data-action="yt-search">Find</button>
          <button type="button" class="btn btn-soft btn-sm" data-action="yt-refresh" title="Pull latest trending videos">${LP.icon('refresh', 'icon-sm')}</button>
        </div>
        <div class="pill-row" style="margin-bottom:6px;">
          ${modes.map(m => `<button type="button" class="pill ${LP.ui.videoMode === m.k ? 'active' : ''}" data-action="yt-mode" data-id="${m.k}">${LP.esc(m.label)}</button>`).join('')}
        </div>
        <div class="pill-row">
          ${cats.map(c => `<button type="button" class="pill ${LP.ui.videoCategory === c.k ? 'active' : ''}" data-action="yt-cat" data-id="${LP.esc(c.k)}">${LP.esc(c.label)}</button>`).join('')}
        </div>
      `;

      if (LP.ui.ytLoading) {
        box.innerHTML = searchHtml + `
          <div class="card">
            <div class="skeleton" style="height:140px;"></div>
            <div class="skeleton" style="width:75%;"></div>
            <div class="skeleton" style="width:45%;"></div>
          </div>
        `;
        return;
      }

      const isSearching = Boolean(LP.ui.ytSearchQuery && LP.ui.ytSearchResults);
      const srcVideos = isSearching ? LP.ui.ytSearchResults.videos : (LP.state.videos || []);
      const srcPlaylists = isSearching ? LP.ui.ytSearchResults.playlists : (LP.state.playlists || []);

      const filterByCat = (arr) => LP.ui.videoCategory === 'ALL'
        ? arr
        : arr.filter(x => (x.category || '').toLowerCase() === LP.ui.videoCategory.toLowerCase());

      const showVideos = LP.ui.videoMode !== 'playlists' ? filterByCat(srcVideos) : [];
      const showPlaylists = LP.ui.videoMode !== 'videos' ? filterByCat(srcPlaylists) : [];

      let searchBanner = '';
      if (isSearching) {
        const encQ = encodeURIComponent(LP.ui.ytSearchQuery);
        searchBanner = `
          <div class="card card-accent" style="padding:12px 14px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <div style="font-size:13px; font-weight:700;">Results for <span style="color:var(--brand);">"${LP.esc(LP.ui.ytSearchQuery)}"</span> (${showVideos.length} videos, ${showPlaylists.length} playlists)</div>
              <button type="button" class="btn btn-outline btn-xs" data-action="yt-clear">Clear</button>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <a href="https://www.youtube.com/results?search_query=${encQ}&sp=CAM%253D" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-xs">${LP.icon('external', 'icon-sm')} Most Viewed on YouTube</a>
              <a href="https://www.youtube.com/results?search_query=${encQ}&sp=EgIQAw%253D%253D" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-xs">${LP.icon('book', 'icon-sm')} All Playlists on YouTube</a>
            </div>
          </div>
        `;
      }

      let contentHtml = '';
      if (showPlaylists.length && (LP.ui.videoMode === 'playlists' || LP.ui.videoMode === 'all')) {
        const plSlice = LP.ui.videoMode === 'all' ? showPlaylists.slice(0, 6) : showPlaylists;
        contentHtml += `
          <div class="league-group-head" style="margin-top:4px;">
            <span>Curated & Trending Playlists</span>
            ${LP.ui.videoMode === 'all' && showPlaylists.length > 6 ? `<button type="button" class="btn btn-soft btn-xs" data-action="yt-mode" data-id="playlists">View All ${showPlaylists.length}</button>` : `<span class="badge badge-purple">${showPlaylists.length}</span>`}
          </div>
          <div class="yt-grid" style="margin-bottom:14px;">${plSlice.map(p => this.renderMediaCard(p, true)).join('')}</div>
        `;
      }

      if (showVideos.length && (LP.ui.videoMode === 'videos' || LP.ui.videoMode === 'all')) {
        contentHtml += `
          <div class="league-group-head">
            <span>Popular & Trending Learning Videos</span>
            <span class="badge badge-blue">${showVideos.length}</span>
          </div>
          <div class="yt-grid">${showVideos.map(v => this.renderMediaCard(v, false)).join('')}</div>
        `;
      }

      if (!contentHtml) {
        contentHtml = '<div class="card empty-state">No matching videos or playlists in this filter. Try All Topics or search directly on YouTube above.</div>';
      }

      box.innerHTML = searchHtml + searchBanner + contentHtml;

      document.getElementById('ytSearchInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') LP.academy.searchYouTube();
      });
    } else if (LP.ui.currentLearnTab === 'books') {
      box.innerHTML = LP.state.books.map(b => {
        const aiRef = LP.reg('learn', { prompt: `اعطيني ملخص عملي في 5 نقاط لكتاب: ${b.title} للكاتب ${b.author}` });
        const saveRef = LP.reg('learn', { type: 'Book', title: b.title, url: b.url, note: b.author });
        return `
          <article class="feed-item">
            <div class="feed-meta">
              <span class="badge badge-green">Book</span>
              <span class="badge badge-blue">${LP.esc(b.topic || 'Growth')}</span>
              <span>by ${LP.esc(b.author)}</span>
            </div>
            <div class="feed-title ${LP.isArabic(b.title) ? 'rtl' : ''}">${LP.esc(b.title)}</div>
            <div class="feed-desc ${LP.isArabic(b.desc) ? 'rtl' : ''}">${LP.esc(b.desc)}</div>
            <div class="feed-actions">
              <a href="${LP.esc(LP.safeUrl(b.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('book', 'icon-sm')} Explore</a>
              <button type="button" class="btn btn-soft btn-sm" data-action="ask-ai" data-ref="${aiRef}">${LP.icon('sparkles', 'icon-sm')} AI Summary</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
            </div>
          </article>
        `;
      }).join('');
    } else {
      box.innerHTML = `
        <div class="card">
          <div class="card-title" style="margin-bottom:10px;"><span class="title-ico">${LP.icon('bulb', 'icon-sm')}</span> Add Your Own Mental Model</div>
          <div style="display:grid; gap:8px;">
            <input type="text" id="newHackTitle" placeholder="Idea / Mental Model Title" />
            <textarea id="newHackText" rows="2" placeholder="Write the actionable takeaway..."></textarea>
            <button type="button" class="btn btn-primary btn-sm" data-action="add-hack">${LP.icon('plus', 'icon-sm')} Save Mental Model</button>
          </div>
        </div>
      ` + LP.state.hacks.map(h => {
        const saveRef = LP.reg('learn', { type: 'Life Hack', title: h.title, url: '', note: h.text });
        return `
          <article class="feed-item">
            <div class="feed-meta"><span class="badge badge-amber">${LP.esc(h.category)}</span></div>
            <div class="feed-title ${LP.isArabic(h.title) ? 'rtl' : ''}">${LP.esc(h.title)}</div>
            <div class="feed-desc ${LP.isArabic(h.text) ? 'rtl' : ''}">${LP.esc(h.text)}</div>
            <div class="feed-actions">
              <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save to Vault</button>
            </div>
          </article>
        `;
      }).join('');
    }
  }
};
