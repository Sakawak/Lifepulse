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
    const topic = (document.getElementById('academyAiTopic')?.value || '').trim() || 'إدارة الوقت والمذاكرة والتفكير';
    this.setMultiStatus(`Curating videos via (${active.join(' + ')}) for: ${topic}...`);

    const prompt = `Return ONLY a valid JSON array (no markdown) of 3 famous YouTube talks/summaries about "${topic}" specifically from channels like "دروس أونلاين", "الزيتونة", "أخضر", "دوباميكافين", or "TEDx Talks". Format: [{"title":"...","channel":"دروس أونلاين / الزيتونة / TEDx","topic":"دروس أونلاين أو الزيتونة أو TEDx","query":"youtube search query"}]`;
    const results = await Promise.all(active.map(p => this.callProvider(p, prompt)));
    let added = 0;
    results.forEach(res => {
      if (!res?.ok) return;
      try {
        const match = res.text.match(/\[[\s\S]*\]/);
        if (!match) return;
        const arr = JSON.parse(match[0]);
        if (Array.isArray(arr)) {
          arr.forEach((v, i) => {
            if (!v.title) return;
            LP.state.videos.unshift({
              id: 'm3v_' + Date.now() + '_' + added + '_' + i,
              title: v.title,
              channel: `${v.channel || 'YouTube'} • via ${res.provider}`,
              topic: v.topic || 'TEDx',
              url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(v.query || v.title)
            });
            added++;
          });
        }
      } catch {}
    });

    if (added > 0) {
      LP.saveState();
      LP.ui.videoChannelFilter = 'ALL';
      LP.academy.selectTab('videos');
      this.setMultiStatus(`Added ${added} curated videos to YouTube Skills`);
      LP.showToast(`Added ${added} curated videos`);
    } else {
      this.setMultiStatus('Could not curate videos — verify your AI keys in Settings.');
    }
  }
};

// ======================== LIFE ACADEMY RENDERER & LIVE BOOKS/VIDEOS ========================
LP.academy = {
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

    const fetchVideos = async () => {
      if (LP.state.apiKeys.youtube) {
        try {
          const ytQ = ['learning how to learn study techniques', 'time management productivity habits', 'critical thinking decision making'][LP.ui.bookQueryIndex % 3];
          const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6&q=${encodeURIComponent(ytQ)}&key=${encodeURIComponent(LP.state.apiKeys.youtube)}`);
          if (r.ok) {
            const d = await r.json();
            const vids = (d.items || []).map(it => ({
              id: it.id.videoId,
              title: it.snippet.title,
              channel: it.snippet.channelTitle,
              topic: 'Live YouTube',
              url: `https://www.youtube.com/watch?v=${it.id.videoId}`
            }));
            if (vids.length) LP.state.videos = vids;
          }
        } catch {}
      } else {
        const ytRss = await LP.news.fetchRssItems('https://www.youtube.com/feeds/videos.xml?channel_id=UCoOae5nYA7VqaXzerajD0lg', 4);
        if (ytRss.length) {
          const mapped = ytRss.map(v => ({ id: v.id, title: v.title, channel: 'Ali Abdaal (Live)', topic: 'Productivity & Study', url: v.url }));
          LP.state.videos = [...mapped, ...LP.DEFAULT_STATE.videos.slice(1)];
        }
      }
    };

    await Promise.allSettled([fetchBooks(), fetchVideos()]);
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
      const filters = [
        { k: 'ALL', label: 'All' },
        { k: 'دروس أونلاين', label: 'دروس أونلاين' },
        { k: 'الزيتونة', label: 'الزيتونة' },
        { k: 'TEDx', label: 'TEDx' },
        { k: 'ملخصات كتب', label: 'أخضر / دوباميكافين' }
      ];
      const chFilterHtml = `<div class="pill-row">${filters.map(f => `
        <button type="button" class="pill ${LP.ui.videoChannelFilter === f.k ? 'active' : ''}" data-action="vid-filter" data-id="${LP.esc(f.k)}">${LP.esc(f.label)}</button>
      `).join('')}</div>`;
      const filtered = LP.ui.videoChannelFilter === 'ALL'
        ? LP.state.videos
        : LP.state.videos.filter(v => (v.topic || '').includes(LP.ui.videoChannelFilter) || (v.channel || '').includes(LP.ui.videoChannelFilter));

      box.innerHTML = chFilterHtml + filtered.map(v => {
        const aiRef = LP.reg('learn', { prompt: 'لخّص أهم الأفكار العملية حول: ' + v.title });
        const saveRef = LP.reg('learn', { type: 'YouTube', title: v.title, url: v.url, note: v.channel });
        return `
          <article class="feed-item">
            <div class="feed-meta">
              <span class="badge badge-red">YouTube</span>
              <span class="badge badge-blue">${LP.esc(v.topic || 'Life Skills')}</span>
              <span>${LP.esc(v.channel)}</span>
            </div>
            <div class="feed-title ${LP.isArabic(v.title) ? 'rtl' : ''}">${LP.esc(v.title)}</div>
            <div class="feed-actions">
              <a href="${LP.esc(LP.safeUrl(v.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('play', 'icon-sm')} Watch</a>
              <button type="button" class="btn btn-soft btn-sm" data-action="ask-ai" data-ref="${aiRef}">${LP.icon('sparkles', 'icon-sm')} Takeaways</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
            </div>
          </article>
        `;
      }).join('');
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
