// ======================== LIVE NEWS & CUSTOM TOPIC SEARCH ENGINE ========================
window.LP = window.LP || {};

LP.news = {
  async fetchRssItems(rssUrl, limit = 8) {
    // Strategy 1: Direct XML fetch (works natively on Android CapacitorHttp with zero CORS limits)
    try {
      const res = await fetch(rssUrl);
      if (res.ok) {
        const text = await res.text();
        if (text.includes('<item>') || text.includes('<entry>')) {
          const doc = new DOMParser().parseFromString(text, 'text/xml');
          const nodes = Array.from(doc.querySelectorAll('item, entry'));
          const items = nodes.map((n, i) => {
            const rawDate = n.querySelector('pubDate, updated')?.textContent || '';
            const ts = rawDate ? new Date(rawDate).getTime() : 0;
            const approxTraffic = n.getElementsByTagName('ht:approx_traffic')[0]?.textContent || '';
            const newsTitle = n.getElementsByTagName('ht:news_item_title')[0]?.textContent || '';
            const newsUrl = n.getElementsByTagName('ht:news_item_url')[0]?.textContent || '';
            const titleRaw = (n.querySelector('title')?.textContent || '').replace(/ - [^-]+$/, '').trim();
            const finalTitle = newsTitle ? `${titleRaw} — ${newsTitle}` : titleRaw;
            const linkVal = newsUrl || n.querySelector('link')?.getAttribute('href') || n.querySelector('link')?.textContent || '#';
            const srcVal = approxTraffic
              ? `Google Trends (${approxTraffic})`
              : (n.querySelector('source')?.textContent || n.querySelector('author name')?.textContent || 'Live Feed');
            return {
              id: 'rss_' + Date.now() + '_' + i,
              title: finalTitle,
              source: srcVal,
              time: LP.formatShortTime(rawDate),
              ts: isNaN(ts) ? 0 : ts,
              url: linkVal.trim(),
              desc: ''
            };
          });
          items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
          return items.slice(0, limit);
        }
      }
    } catch {}

    // Strategy 2: Free rss2json proxy (browser fallback)
    try {
      const r2 = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(rssUrl));
      if (r2.ok) {
        const data = await r2.json();
        if (data.status === 'ok' && data.items) {
          const items = data.items.map((it, i) => {
            const ts = it.pubDate ? new Date(it.pubDate).getTime() : 0;
            return {
              id: 'r2j_' + Date.now() + '_' + i,
              title: (it.title || '').replace(/ - [^-]+$/, '').trim(),
              source: it.author || data.feed?.title || 'Google News',
              time: LP.formatShortTime(it.pubDate),
              ts: isNaN(ts) ? 0 : ts,
              url: it.link || '#',
              desc: ''
            };
          });
          items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
          return items.slice(0, limit);
        }
      }
    } catch {}
    return [];
  },

  buildTopicRssUrl(query, lang = 'auto', range = '7d') {
    const cleanQ = String(query || '').trim();
    const isAr = lang === 'ar' || (lang === 'auto' && LP.isArabic(cleanQ));
    const whenSuffix = range && range !== 'any' ? ` when:${range}` : '';
    const fullQ = encodeURIComponent(cleanQ + whenSuffix);
    if (isAr) {
      return `https://news.google.com/rss/search?q=${fullQ}&hl=ar&gl=EG&ceid=EG:ar`;
    }
    return `https://news.google.com/rss/search?q=${fullQ}&hl=en-US&gl=US&ceid=US:en`;
  },

  async searchTopic(query, lang = 'auto', range = '7d', limit = 10) {
    const cleanQ = String(query || '').trim();
    if (!cleanQ) return [];
    const keys = LP.state.apiKeys || {};
    const isAr = lang === 'ar' || (lang === 'auto' && LP.isArabic(cleanQ));
    const tasks = [this.fetchRssItems(this.buildTopicRssUrl(cleanQ, lang, range), limit)];

    if (keys.newsdata) {
      tasks.push(
        fetch(`https://newsdata.io/api/1/latest?apikey=${encodeURIComponent(keys.newsdata)}&q=${encodeURIComponent(cleanQ)}&language=${isAr ? 'ar' : 'en'}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.results || []).slice(0, 6).map((x, i) => ({
            id: 'nd_q_' + i + '_' + Date.now(),
            title: x.title,
            source: x.source_id || 'NewsData',
            time: LP.formatShortTime(x.pubDate),
            ts: x.pubDate ? new Date(x.pubDate).getTime() : 0,
            url: x.link,
            desc: (x.description || '').slice(0, 150)
          })))
          .catch(() => [])
      );
    } else if (keys.gnews) {
      tasks.push(
        fetch(`https://gnews.io/api/v4/search?q=${encodeURIComponent(cleanQ)}&lang=${isAr ? 'ar' : 'en'}&max=6&apikey=${encodeURIComponent(keys.gnews)}`)
          .then(r => r.ok ? r.json() : null)
          .then(d => (d?.articles || []).map((x, i) => ({
            id: 'gn_q_' + i + '_' + Date.now(),
            title: x.title,
            source: x.source?.name || 'GNews',
            time: LP.formatShortTime(x.publishedAt),
            ts: x.publishedAt ? new Date(x.publishedAt).getTime() : 0,
            url: x.url,
            desc: (x.description || '').slice(0, 150)
          })))
          .catch(() => [])
      );
    }

    const settled = await Promise.allSettled(tasks);
    const merged = [];
    const seen = new Set();
    for (const s of settled) {
      if (s.status !== 'fulfilled' || !Array.isArray(s.value)) continue;
      for (const item of s.value) {
        const key = (item.title || '').toLowerCase().slice(0, 48);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
    }
    merged.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    return merged.slice(0, limit);
  },

  async fetchLiveAll() {
    const keys = LP.state.apiKeys || {};

    const fetchEgypt = async () => {
      let egypt = [];
      if (keys.newsdata) {
        try {
          const r = await fetch(`https://newsdata.io/api/1/latest?apikey=${encodeURIComponent(keys.newsdata)}&country=eg&language=ar`);
          const d = await r.json();
          if (d.results) {
            egypt = d.results.slice(0, 8).map((x, i) => ({
              id: 'nd_eg_' + i,
              title: x.title,
              source: x.source_id || 'NewsData',
              time: LP.formatShortTime(x.pubDate),
              url: x.link,
              desc: (x.description || '').slice(0, 140)
            }));
          }
        } catch {}
      }
      if (!egypt.length) egypt = await this.fetchRssItems('https://news.google.com/rss?hl=ar&gl=EG&ceid=EG:ar', 8);
      if (egypt.length) LP.state.news.egypt = egypt;
    };

    const fetchArab = async () => {
      const arab = await this.fetchRssItems('https://news.google.com/rss/search?q=(الشرق+الأوسط+OR+العالم+العربي+OR+السعودية+OR+الإمارات)+when:2d&hl=ar&gl=EG&ceid=EG:ar', 8);
      if (arab.length) LP.state.news.arab = arab;
    };

    const fetchUsa = async () => {
      let usa = [];
      if (keys.gnews) {
        try {
          const r = await fetch(`https://gnews.io/api/v4/top-headlines?category=world&lang=en&country=us&max=8&apikey=${encodeURIComponent(keys.gnews)}`);
          const d = await r.json();
          if (d.articles) usa = d.articles.map((x, i) => ({ id: 'gn_us_' + i, title: x.title, source: x.source?.name || 'GNews', time: LP.formatShortTime(x.publishedAt), url: x.url, desc: (x.description || '').slice(0, 140) }));
        } catch {}
      } else if (keys.newsapi) {
        try {
          const r = await fetch(`https://newsapi.org/v2/top-headlines?country=us&pageSize=8&apiKey=${encodeURIComponent(keys.newsapi)}`);
          const d = await r.json();
          if (d.articles) usa = d.articles.map((x, i) => ({ id: 'na_us_' + i, title: x.title, source: x.source?.name || 'NewsAPI', time: LP.formatShortTime(x.publishedAt), url: x.url, desc: (x.description || '').slice(0, 140) }));
        } catch {}
      }
      if (!usa.length) usa = await this.fetchRssItems('https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en', 8);
      if (usa.length) LP.state.news.usa = usa;
    };

    const fetchTrends = async () => {
      const [egTrends, freshTrendsNews] = await Promise.all([
        this.fetchRssItems('https://trends.google.com/trending/rss?geo=EG', 6),
        this.fetchRssItems('https://news.google.com/rss/search?q=(تريند+OR+الأكثر+تداولا+OR+يتصدر+التريند)+when:2d&hl=ar&gl=EG&ceid=EG:ar', 6)
      ]);
      const combined = [...egTrends, ...freshTrendsNews];
      if (combined.length) LP.state.news.trends = combined;
    };

    const pinnedTasks = (LP.state.newsTopics || []).map(async (tp) => {
      const res = await this.searchTopic(tp.query, tp.lang || 'auto', tp.range || '7d', 8);
      if (res.length) LP.state.topicNewsCache[tp.id] = res;
    });

    await Promise.allSettled([fetchEgypt(), fetchArab(), fetchUsa(), fetchTrends(), ...pinnedTasks]);
  },

  async runLiveSearch() {
    const input = document.getElementById('newsSearchInput');
    const q = (input?.value || '').trim();
    if (!q) {
      LP.ui.newsSearchQuery = '';
      LP.ui.newsSearchResults = null;
      this.render();
      return;
    }
    LP.ui.newsSearchQuery = q;
    LP.ui.newsSearching = true;
    LP.ui.currentNewsTab = '__search__';
    this.render();

    const items = await this.searchTopic(q, LP.ui.newsSearchLang, LP.ui.newsSearchRange, 12);
    LP.ui.newsSearching = false;
    LP.ui.newsSearchResults = items;
    this.render();
  },

  pinCurrentSearch() {
    const q = (LP.ui.newsSearchQuery || document.getElementById('newsSearchInput')?.value || '').trim();
    if (!q) return LP.showToast('Search a topic first to pin it');
    const exists = (LP.state.newsTopics || []).some(t => t.query.toLowerCase() === q.toLowerCase());
    if (exists) return LP.showToast('Topic is already pinned');
    const id = 'tp_' + Date.now();
    const newTopic = {
      id,
      query: q,
      label: q.length > 22 ? q.slice(0, 22) + '…' : q,
      lang: LP.ui.newsSearchLang || 'auto',
      range: LP.ui.newsSearchRange || '7d'
    };
    LP.state.newsTopics.push(newTopic);
    if (LP.ui.newsSearchResults?.length) {
      LP.state.topicNewsCache[id] = LP.ui.newsSearchResults;
    }
    LP.saveState();
    LP.ui.currentNewsTab = id;
    LP.ui.newsSearchResults = null;
    this.render();
    LP.showToast(`Pinned topic: ${newTopic.label}`);
  },

  removePinnedTopic(id) {
    LP.state.newsTopics = (LP.state.newsTopics || []).filter(t => t.id !== id);
    delete LP.state.topicNewsCache[id];
    if (LP.ui.currentNewsTab === id) LP.ui.currentNewsTab = 'egypt';
    LP.saveState();
    this.render();
    LP.showToast('Topic unpinned');
  },

  async selectTab(tabId) {
    LP.ui.currentNewsTab = tabId;
    if (tabId !== '__search__') {
      LP.ui.newsSearchResults = null;
    }
    this.render();

    // If user clicked a pinned topic that has no cache yet, fetch it on demand
    const topic = (LP.state.newsTopics || []).find(t => t.id === tabId);
    if (topic && !(LP.state.topicNewsCache?.[tabId]?.length)) {
      LP.ui.newsSearching = true;
      this.render();
      const res = await this.searchTopic(topic.query, topic.lang || 'auto', topic.range || '7d', 10);
      LP.state.topicNewsCache[tabId] = res;
      LP.saveState();
      LP.ui.newsSearching = false;
      this.render();
    }
  },

  renderPills() {
    const row = document.getElementById('newsTabsRow');
    if (!row) return;
    const baseTabs = [
      { id: 'egypt', label: 'Egypt' },
      { id: 'arab', label: 'Arab World' },
      { id: 'usa', label: 'USA & Global' },
      { id: 'trends', label: 'Trends' }
    ];
    let html = baseTabs.map(t => `
      <button type="button" class="pill ${LP.ui.currentNewsTab === t.id ? 'active' : ''}" data-action="news-tab" data-id="${t.id}">${t.label}</button>
    `).join('');

    (LP.state.newsTopics || []).forEach(tp => {
      const active = LP.ui.currentNewsTab === tp.id;
      html += `
        <button type="button" class="pill ${active ? 'active' : ''}" data-action="news-tab" data-id="${LP.esc(tp.id)}">
          ${LP.icon('pin', 'icon-sm')}
          <span>${LP.esc(tp.label)}</span>
          <span class="pill-close" data-action="unpin-topic" data-id="${LP.esc(tp.id)}" title="Unpin topic">×</span>
        </button>
      `;
    });

    row.innerHTML = html;
  },

  render() {
    this.renderPills();
    const box = document.getElementById('newsContainer');
    if (!box) return;
    LP.resetRegistry('news');

    // Sync filter controls
    const rangeSel = document.getElementById('newsRangeSelect');
    const langSel = document.getElementById('newsLangSelect');
    if (rangeSel) rangeSel.value = LP.ui.newsSearchRange;
    if (langSel) langSel.value = LP.ui.newsSearchLang;

    if (LP.ui.newsSearching) {
      box.innerHTML = `
        <div class="card">
          <div class="skeleton" style="width:45%;"></div>
          <div class="skeleton" style="width:92%; height:18px;"></div>
          <div class="skeleton" style="width:76%;"></div>
        </div>
        <div class="card">
          <div class="skeleton" style="width:35%;"></div>
          <div class="skeleton" style="width:88%; height:18px;"></div>
          <div class="skeleton" style="width:65%;"></div>
        </div>
      `;
      return;
    }

    let list = [];
    let bannerHtml = '';

    if (LP.ui.currentNewsTab === '__search__') {
      list = LP.ui.newsSearchResults || [];
      bannerHtml = `
        <div class="card card-accent" style="padding:12px 14px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <div style="font-size:13px; font-weight:700;">
            Results for <span style="color:var(--brand);">"${LP.esc(LP.ui.newsSearchQuery)}"</span> (${list.length})
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-primary btn-sm" data-action="pin-search">${LP.icon('pin', 'icon-sm')} Pin Topic</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="clear-news-search">Clear</button>
          </div>
        </div>
      `;
    } else if (LP.state.news[LP.ui.currentNewsTab]) {
      list = LP.state.news[LP.ui.currentNewsTab] || [];
    } else {
      const topic = (LP.state.newsTopics || []).find(t => t.id === LP.ui.currentNewsTab);
      list = LP.state.topicNewsCache?.[LP.ui.currentNewsTab] || [];
      if (topic) {
        bannerHtml = `
          <div class="card card-accent" style="padding:11px 14px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <div style="font-size:12.5px; font-weight:700;">
              ${LP.icon('pin', 'icon-sm')} Pinned Topic: <span style="color:var(--brand);">${LP.esc(topic.query)}</span>
            </div>
            <button type="button" class="btn btn-soft btn-sm" data-action="refresh-pinned-topic" data-id="${LP.esc(topic.id)}">${LP.icon('refresh', 'icon-sm')} Refresh Topic</button>
          </div>
        `;
      }
    }

    if (!list.length) {
      box.innerHTML = bannerHtml + `
        <div class="card empty-state">
          <div style="font-weight:800; color:var(--text-primary); margin-bottom:6px;">No headlines found yet</div>
          <div>Tap Refresh above, try a broader timeframe (e.g. 7d), or search another topic.</div>
        </div>
      `;
      return;
    }

    box.innerHTML = bannerHtml + list.map(n => {
      const saveRef = LP.reg('news', { type: 'News', title: n.title, url: n.url, note: n.source });
      const aiRef = LP.reg('news', { prompt: `لخّص واشرح بأسلوب بسيط وعملي الخبر التالي:\n${n.title}` });
      return `
        <article class="feed-item">
          <div class="feed-meta">
            <span class="badge badge-blue">${LP.esc(n.source)}</span>
            <span>${LP.esc(n.time)}</span>
          </div>
          <div class="feed-title ${LP.isArabic(n.title) ? 'rtl' : ''}">${LP.esc(n.title)}</div>
          ${n.desc ? `<div class="feed-desc ${LP.isArabic(n.desc) ? 'rtl' : ''}">${LP.esc(n.desc)}</div>` : ''}
          <div class="feed-actions">
            <a href="${LP.esc(LP.safeUrl(n.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('external', 'icon-sm')} Read</a>
            <button type="button" class="btn btn-soft btn-sm" data-action="ask-ai" data-ref="${aiRef}">${LP.icon('sparkles', 'icon-sm')} AI Brief</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
          </div>
        </article>
      `;
    }).join('');
  }
};
