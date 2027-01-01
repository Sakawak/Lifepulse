// ======================== VAULT, API KEYS & SETTINGS, HOME DASHBOARD & APP CONTROLLER ========================
window.LP = window.LP || {};

// ======================== VAULT ========================
LP.vault = {
  openSaveModal(item) {
    if (!item) return;
    LP.ui.pendingSaveItem = item;
    document.getElementById('saveItemPreview').textContent = `[${item.type}] ${item.title}`;
    document.getElementById('saveItemNote').value = item.note || '';
    document.getElementById('saveFolderSelect').innerHTML = LP.state.folders.map(f =>
      `<option value="${LP.esc(f.id)}">${LP.esc(f.name)}</option>`
    ).join('');
    LP.openDialog('saveDialog');
  },

  confirmSave() {
    if (!LP.ui.pendingSaveItem) return;
    const folderId = document.getElementById('saveFolderSelect').value;
    const note = document.getElementById('saveItemNote').value.trim();
    LP.state.vault.unshift({
      id: 'v_' + Date.now(),
      folderId,
      type: LP.ui.pendingSaveItem.type,
      title: LP.ui.pendingSaveItem.title,
      url: LP.ui.pendingSaveItem.url || '',
      note,
      savedAt: LP.todayStr()
    });
    LP.saveState();
    LP.closeDialog('saveDialog');
    LP.showToast('Saved to Vault');
    if (LP.ui.currentView === 'vault') this.render();
  },

  openFolderDialog(editId = null) {
    LP.ui.editingFolderId = editId;
    const titleEl = document.getElementById('folderDialogTitle');
    const inp = document.getElementById('folderNameInput');
    if (editId) {
      const f = LP.state.folders.find(x => x.id === editId);
      if (!f) return;
      titleEl.textContent = 'Rename Folder';
      inp.value = f.name;
    } else {
      titleEl.textContent = 'Create New Folder';
      inp.value = '';
    }
    LP.openDialog('folderDialog');
  },

  saveFolderDialog() {
    const name = (document.getElementById('folderNameInput')?.value || '').trim();
    if (!name) return LP.showToast('Enter a folder name');
    if (LP.ui.editingFolderId) {
      const f = LP.state.folders.find(x => x.id === LP.ui.editingFolderId);
      if (f) f.name = name;
      LP.showToast('Folder renamed');
    } else {
      const id = 'f_' + Date.now();
      LP.state.folders.push({ id, name, color: '#0EA5E9' });
      LP.ui.activeFolderId = id;
      LP.showToast('Folder created');
    }
    LP.saveState();
    LP.closeDialog('folderDialog');
    this.render();
  },

  deleteFolder(id) {
    if (LP.state.folders.length <= 1) {
      return LP.showToast('Keep at least one folder');
    }
    LP.state.folders = LP.state.folders.filter(f => f.id !== id);
    const fallbackId = LP.state.folders[0].id;
    LP.state.vault.forEach(v => { if (v.folderId === id) v.folderId = fallbackId; });
    if (LP.ui.activeFolderId === id) LP.ui.activeFolderId = fallbackId;
    LP.saveState();
    this.render();
    LP.showToast('Folder removed (items moved to first folder)');
  },

  deleteItem(id) {
    LP.state.vault = LP.state.vault.filter(v => v.id !== id);
    LP.saveState();
    this.render();
    LP.showToast('Item removed');
  },

  render() {
    const grid = document.getElementById('foldersGrid');
    if (!grid) return;
    grid.innerHTML = LP.state.folders.map(f => {
      const count = LP.state.vault.filter(v => v.folderId === f.id).length;
      const active = f.id === LP.ui.activeFolderId;
      return `
        <div class="folder-card ${active ? 'active' : ''}" data-action="select-folder" data-id="${LP.esc(f.id)}">
          <div style="min-width:0; flex:1;">
            <div style="font-weight:700; font-size:13.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${LP.esc(f.name)}</div>
          </div>
          <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
            <span class="badge badge-blue">${count}</span>
            <button type="button" class="btn btn-outline btn-xs" style="border:none; padding:4px;" data-action="rename-folder" data-id="${LP.esc(f.id)}" title="Rename folder">${LP.icon('edit', 'icon-sm')}</button>
            ${LP.state.folders.length > 1 ? `<button type="button" class="btn btn-danger btn-xs" style="padding:4px;" data-action="delete-folder" data-id="${LP.esc(f.id)}" title="Delete folder">${LP.icon('trash', 'icon-sm')}</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    const folder = LP.state.folders.find(f => f.id === LP.ui.activeFolderId) || LP.state.folders[0];
    document.getElementById('activeFolderTitle').textContent = folder ? folder.name : 'Saved Items';
    const items = LP.state.vault.filter(v => v.folderId === (folder ? folder.id : ''));

    document.getElementById('vaultItemsList').innerHTML = items.length ? items.map(v => `
      <article class="feed-item">
        <div class="feed-meta">
          <span class="badge badge-blue">${LP.esc(v.type)}</span>
          <span>Saved ${LP.esc(v.savedAt)}</span>
        </div>
        <div class="feed-title ${LP.isArabic(v.title) ? 'rtl' : ''}">${LP.esc(v.title)}</div>
        ${v.note ? `<div class="feed-desc ${LP.isArabic(v.note) ? 'rtl' : ''}">${LP.esc(v.note)}</div>` : ''}
        <div class="feed-actions">
          ${v.url ? `<a href="${LP.esc(LP.safeUrl(v.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">${LP.icon('external', 'icon-sm')} Open Link</a>` : ''}
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-vault-item" data-id="${LP.esc(v.id)}">${LP.icon('trash', 'icon-sm')} Remove</button>
        </div>
      </article>
    `).join('') : '<div class="empty-state">Folder is empty. Save any news, course, book, match, or AI answer here!</div>';
  }
};

// ======================== API KEYS & SETTINGS ========================
LP.apis = {
  setStatus(k, type, text) {
    const el = document.getElementById('status-' + k);
    if (!el) return;
    const colors = { ok: 'var(--mint)', err: 'var(--coral)', warn: 'var(--amber)', idle: 'var(--text-muted)' };
    el.style.color = colors[type] || colors.idle;
    el.textContent = text;
  },

  render() {
    LP.theme.syncUI();
    const prayerToggle = document.getElementById('togglePrayerTimes');
    if (prayerToggle) prayerToggle.checked = LP.state.prefs?.showPrayerTimes !== false;
    const nameInput = document.getElementById('prefUserName');
    if (nameInput) nameInput.value = LP.state.prefs?.userName || '';

    Object.keys(LP.state.apiKeys).forEach(k => {
      const el = document.getElementById('key-' + k);
      const val = LP.state.apiKeys[k] || '';
      if (el) el.value = val;
      if (!val) this.setStatus(k, 'idle', 'Not configured');
      else if (LP.state.keyStatus?.[k]) this.setStatus(k, LP.state.keyStatus[k].type, LP.state.keyStatus[k].text);
      else this.setStatus(k, 'warn', 'Saved — Tap Test to verify');
    });
  },

  saveKey(k) {
    const val = (document.getElementById('key-' + k)?.value || '').trim();
    LP.state.apiKeys[k] = val;
    LP.state.keyStatus = LP.state.keyStatus || {};
    delete LP.state.keyStatus[k];
    LP.saveState();
    this.render();
    LP.showToast(val ? `${k.toUpperCase()} saved — testing...` : `${k.toUpperCase()} cleared`);
    if (val) this.testKey(k);
  },

  async testKey(k) {
    const val = (document.getElementById('key-' + k)?.value || LP.state.apiKeys[k] || '').trim();
    if (!val) {
      this.setStatus(k, 'idle', 'Enter a key first');
      return;
    }
    LP.state.apiKeys[k] = val;
    LP.state.keyStatus = LP.state.keyStatus || {};
    this.setStatus(k, 'warn', 'Testing connection...');

    let ok = false;
    let detail = '';
    try {
      if (k === 'weatherapi') {
        const city = LP.state.weather?.city || { lat: 30.0444, lon: 31.2357 };
        const r = await fetch(`https://api.weatherapi.com/v1/current.json?key=${encodeURIComponent(val)}&q=${city.lat},${city.lon}&aqi=yes`);
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.current) {
          ok = true;
          detail = `Working (${d.location?.name}: ${Math.round(d.current.temp_c)}°C, ${d.current.condition?.text})`;
          LP.weather.fetchLive().then(() => LP.weather.renderHero());
        } else {
          detail = `HTTP ${r.status}: ${d.error?.message || 'Invalid WeatherAPI key'}`;
        }
      } else if (k === 'openweather') {
        const city = LP.state.weather?.city || { lat: 30.0444, lon: 31.2357 };
        const r = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&units=metric&appid=${encodeURIComponent(val)}`);
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.main) {
          ok = true;
          detail = `Working (${d.name}: ${Math.round(d.main.temp)}°C)`;
          LP.weather.fetchLive().then(() => LP.weather.renderHero());
        } else {
          detail = `HTTP ${r.status}: ${d.message || 'Invalid OpenWeatherMap key'}`;
        }
      } else if (k === 'gemini') {
        this.setStatus(k, 'warn', 'Auto-discovering active Gemini models...');
        const models = await LP.ai.discoverGeminiModels(val);
        for (const m of models) {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(val)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply OK' }] }] })
          });
          if (r.ok) {
            ok = true;
            LP.state.activeModels.gemini = m;
            detail = `Working (${m})`;
            break;
          }
          const errJson = await r.json().catch(() => ({}));
          detail = `[${m}] HTTP ${r.status}: ${errJson.error?.message?.slice(0, 65) || r.statusText}`;
          if (r.status === 400 || r.status === 401 || r.status === 403) break;
        }
      } else if (k === 'groq') {
        this.setStatus(k, 'warn', 'Auto-discovering active Groq models...');
        const models = await LP.ai.discoverGroqModels(val);
        for (const m of models) {
          const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + val },
            body: JSON.stringify({ model: m, messages: [{ role: 'user', content: 'OK' }], max_tokens: 5 })
          });
          if (r.ok) {
            ok = true;
            LP.state.activeModels.groq = m;
            detail = `Working (${m})`;
            break;
          }
          const errJson = await r.json().catch(() => ({}));
          detail = `[${m}] HTTP ${r.status}: ${errJson.error?.message?.slice(0, 65) || r.statusText}`;
          if (r.status === 401 || r.status === 403) break;
        }
      } else if (k === 'openrouter') {
        const r = await fetch('https://openrouter.ai/api/v1/auth/key', { headers: { Authorization: 'Bearer ' + val } });
        if (r.ok) { ok = true; detail = 'Working (Valid Key)'; }
        else detail = `HTTP ${r.status}: Invalid or unauthorized key`;
      } else if (k === 'newsdata') {
        const r = await fetch(`https://newsdata.io/api/1/latest?apikey=${encodeURIComponent(val)}&country=eg&size=1`);
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.status === 'success') { ok = true; detail = 'Working (Egypt News Live)'; }
        else detail = `HTTP ${r.status}: ${d.results?.message || d.message || 'Invalid key'}`;
      } else if (k === 'gnews') {
        const r = await fetch(`https://gnews.io/api/v4/top-headlines?max=1&apikey=${encodeURIComponent(val)}`);
        if (r.ok) { ok = true; detail = 'Working (GNews Live)'; }
        else detail = `HTTP ${r.status}: Invalid or limit reached`;
      } else if (k === 'newsapi') {
        const r = await fetch(`https://newsapi.org/v2/top-headlines?country=us&pageSize=1&apiKey=${encodeURIComponent(val)}`);
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.status === 'ok') { ok = true; detail = 'Working (NewsAPI Live)'; }
        else detail = `HTTP ${r.status}: ${d.message?.slice(0, 70) || 'Invalid key'}`;
      } else if (k === 'youtube') {
        const r = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=1&q=study&key=${encodeURIComponent(val)}`);
        if (r.ok) { ok = true; detail = 'Working (YouTube v3 Live)'; }
        else {
          const d = await r.json().catch(() => ({}));
          detail = `HTTP ${r.status}: ${d.error?.message?.slice(0, 70) || 'Invalid key'}`;
        }
      } else if (k === 'apifootball') {
        const r = await fetch('https://v3.football.api-sports.io/status', { headers: { 'x-apisports-key': val } });
        const d = await r.json().catch(() => ({}));
        const hasErr = d.errors && Object.keys(d.errors).length > 0;
        if (r.ok && !hasErr && d.response?.account) {
          const reqs = d.response.requests || {};
          ok = true;
          detail = `Working (${reqs.current ?? 0}/${reqs.limit_day ?? 100} used today)`;
        } else {
          const errMsg = hasErr ? Object.values(d.errors).join(', ') : `HTTP ${r.status}`;
          detail = errMsg.slice(0, 75);
        }
      } else if (k === 'football') {
        const r = await fetch('https://api.football-data.org/v4/competitions/PL', { headers: { 'X-Auth-Token': val } });
        if (r.ok) { ok = true; detail = 'Working (Football-Data Live)'; }
        else detail = `HTTP ${r.status}: Invalid token`;
      }
    } catch (e) {
      detail = 'Network/CORS Error: ' + (e.message || 'Failed to connect');
    }

    const resObj = ok ? { type: 'ok', text: 'Active — ' + detail } : { type: 'err', text: 'Failed — ' + detail };
    LP.state.keyStatus[k] = resObj;
    LP.saveState();
    this.setStatus(k, resObj.type, resObj.text);
  },

  async testAllSaved() {
    const saved = Object.keys(LP.state.apiKeys).filter(k => (LP.state.apiKeys[k] || '').trim());
    if (!saved.length) return LP.showToast('No API keys saved yet');
    LP.showToast(`Testing ${saved.length} saved keys...`);
    await Promise.allSettled(saved.map(k => this.testKey(k)));
    LP.showToast('Finished testing all saved keys');
  }
};

// ======================== PULSE HOME RENDERER ========================
LP.renderHome = function () {
  LP.resetRegistry('home');

  // Time-aware Greeting
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good Morning' : (hr < 17 ? 'Good Afternoon' : 'Good Evening');
  const uname = (LP.state.prefs?.userName || '').trim();
  const greetEl = document.getElementById('homeGreeting');
  if (greetEl) greetEl.textContent = uname ? `${greet}, ${uname}` : greet;
  const subEl = document.getElementById('homeDateSubtitle');
  if (subEl) {
    subEl.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }

  // Weather Hero & Prayer Strip
  LP.weather.renderHero();
  LP.weather.renderPrayerStrip();

  // Glance Strip (Tasks, Habits, Focus Sessions)
  const totalT = LP.state.tasks.length;
  const doneT = LP.state.tasks.filter(t => t.done).length;
  const pctT = totalT ? Math.round((doneT / totalT) * 100) : 0;
  const totalH = (LP.state.habits || []).length;
  const doneH = (LP.state.habits || []).filter(h => LP.habits.isDoneToday(h)).length;
  const pomoToday = LP.state.pomodoro?.date === LP.todayStr() ? (LP.state.pomodoro.sessions || 0) : 0;

  const gTask = document.getElementById('glanceTasksVal');
  const gHabit = document.getElementById('glanceHabitsVal');
  const gFocus = document.getElementById('glanceFocusVal');
  if (gTask) gTask.textContent = `${doneT}/${totalT}`;
  if (gHabit) gHabit.textContent = `${doneH}/${totalH}`;
  if (gFocus) gFocus.textContent = `${pomoToday}x`;

  // Daily Mental Model / Life Skill
  const hack = LP.state.hacks[LP.ui.dailyHackIdx % LP.state.hacks.length];
  if (hack) {
    const hRef = LP.reg('home', { type: 'Life Hack', title: hack.title, note: hack.text, url: '' });
    document.getElementById('dailyHackBox').innerHTML = `
      <span class="badge badge-blue" style="margin-bottom:6px;">${LP.esc(hack.category)}</span>
      <div class="feed-title ${LP.isArabic(hack.title) ? 'rtl' : ''}">${LP.esc(hack.title)}</div>
      <div class="feed-desc ${LP.isArabic(hack.text) ? 'rtl' : ''}" style="margin-bottom:10px;">${LP.esc(hack.text)}</div>
      <button type="button" class="btn btn-soft btn-sm" data-action="save-item" data-ref="${hRef}">${LP.icon('vault', 'icon-sm')} Save to Vault</button>
    `;
  }

  // Tasks Snapshot
  const bar = document.getElementById('homeTaskBar');
  if (bar) bar.style.width = pctT + '%';
  const topTasks = LP.state.tasks.filter(t => !t.done).slice(0, 3);
  document.getElementById('homeTaskList').innerHTML = topTasks.length ? topTasks.map(t => `
    <div class="todo-row">
      <input type="checkbox" class="todo-check" ${t.done ? 'checked' : ''} data-action="toggle-task" data-id="${LP.esc(t.id)}" aria-label="Complete task" />
      <div style="flex:1; min-width:0;">
        <div class="todo-title ${LP.isArabic(t.title) ? 'rtl' : ''}" style="font-size:13.5px; font-weight:700;">${LP.esc(t.title)}</div>
        <div style="font-size:11px; color:var(--text-muted);">${LP.esc(t.category)} • ${LP.esc(t.priority)}${t.time ? ' • ' + LP.esc(t.time) : ''}</div>
      </div>
    </div>
  `).join('') : '<div style="font-size:13px; color:var(--mint); font-weight:700; padding:6px 0;">All tasks completed for today!</div>';

  // Football Snapshot
  document.getElementById('homeMatchesList').innerHTML = (LP.state.football || []).slice(0, 2).map(m => `
    <div class="match-card ${m.isLive ? 'live' : ''}" style="padding:11px; margin-bottom:8px; box-shadow:none;">
      <div class="match-top" style="margin-bottom:6px;">
        <span style="color:var(--brand);">${LP.esc(m.league)}</span>
        <span>${LP.esc(m.time)}</span>
      </div>
      <div class="match-teams" style="margin-bottom:0;">
        <div class="team-side" style="font-size:12.5px;">
          ${LP.football.crestHtml(m.homeLogo, m.home)}
          <span class="team-name">${LP.esc(m.home)}</span>
        </div>
        <div class="match-score-pill ${m.isLive ? 'live' : ''}" style="font-size:11.5px; padding:4px 9px;">${LP.esc(m.status)}</div>
        <div class="team-side away" style="font-size:12.5px;">
          <span class="team-name">${LP.esc(m.away)}</span>
          ${LP.football.crestHtml(m.awayLogo, m.away)}
        </div>
      </div>
    </div>
  `).join('') || '<div class="empty-state" style="padding:12px;">Tap Refresh to pull live matches.</div>';

  // Top Headlines Snapshot
  const snapNews = [
    ...(LP.state.news.egypt || []).slice(0, 1).map(n => ({ ...n, region: 'Egypt' })),
    ...(LP.state.news.arab || []).slice(0, 1).map(n => ({ ...n, region: 'Arab' })),
    ...(LP.state.news.usa || []).slice(0, 1).map(n => ({ ...n, region: 'Global' }))
  ];
  document.getElementById('homeNewsList').innerHTML = snapNews.map(n => {
    const aiRef = LP.reg('home', { prompt: `لخّص واشرح بأسلوب بسيط وعملي:\n${n.title}` });
    return `
      <div class="feed-item" style="padding:11px 12px;">
        <div class="feed-meta"><span class="badge badge-blue">${n.region}</span><span>${LP.esc(n.source)}</span><span>• ${LP.esc(n.time)}</span></div>
        <div class="feed-title ${LP.isArabic(n.title) ? 'rtl' : ''}" style="margin-bottom:6px;">${LP.esc(n.title)}</div>
        <div class="feed-actions">
          <a href="${LP.esc(LP.safeUrl(n.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-xs">${LP.icon('external', 'icon-sm')} Read</a>
          <button type="button" class="btn btn-outline btn-xs" data-action="ask-ai" data-ref="${aiRef}">${LP.icon('sparkles', 'icon-sm')} AI Brief</button>
        </div>
      </div>
    `;
  }).join('');

  // Featured Course
  const c = LP.state.courses[0];
  if (c) {
    const cRef = LP.reg('home', { type: 'Course', title: c.title, url: c.url, note: c.desc });
    document.getElementById('homeLearnList').innerHTML = `
      <div class="feed-item" style="margin-bottom:0;">
        <div class="feed-meta"><span class="badge badge-purple">${LP.esc(c.topic)}</span><span>${LP.esc(c.provider)}</span></div>
        <div class="feed-title">${LP.esc(c.title)}</div>
        <div class="feed-desc ${LP.isArabic(c.desc) ? 'rtl' : ''}">${LP.esc(c.desc)}</div>
        <div class="feed-actions">
          <a href="${LP.esc(LP.safeUrl(c.url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${LP.icon('external', 'icon-sm')} Open Course</a>
          <button type="button" class="btn btn-soft btn-sm" data-action="save-item" data-ref="${cRef}">${LP.icon('vault', 'icon-sm')} Save</button>
        </div>
      </div>
    `;
  }
};

// ======================== NAVIGATION & MASTER REFRESH ========================
LP.switchView = function (viewId) {
  LP.ui.currentView = viewId;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById('view-' + viewId);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === viewId);
  });

  if (viewId === 'home') LP.renderHome();
  if (viewId === 'tasks') { LP.tasks.render(); LP.habits.render(); LP.calendar.render(); }
  if (viewId === 'news') LP.news.render();
  if (viewId === 'football') LP.football.render();
  if (viewId === 'learn') LP.academy.render();
  if (viewId === 'vault') LP.vault.render();
  if (viewId === 'apis') LP.apis.render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

LP.switchTaskSub = function (sub) {
  LP.ui.taskSubTab = sub;
  ['todo', 'habits', 'cal'].forEach(k => {
    document.getElementById('subtab-' + k)?.classList.toggle('active', sub === k);
    const panel = document.getElementById('panel-' + k);
    if (panel) panel.style.display = sub === k ? 'block' : 'none';
  });
  if (sub === 'cal') LP.calendar.render();
  if (sub === 'habits') LP.habits.render();
};

LP.renderAll = function () {
  LP.renderHome();
  LP.tasks.render();
  LP.habits.render();
  LP.calendar.render();
  LP.news.render();
  LP.football.render();
  LP.academy.render();
  LP.vault.render();
  LP.apis.render();
};

LP.refreshAll = async function (silent = false) {
  const iconEl = document.getElementById('refreshIcon');
  const txtEl = document.getElementById('refreshText');
  const dotEl = document.getElementById('syncDot');
  const labelEl = document.getElementById('syncLabel');

  iconEl?.classList.add('spin');
  dotEl?.classList.add('syncing');
  if (txtEl) txtEl.textContent = 'Syncing';
  if (labelEl) labelEl.textContent = 'Syncing live feeds...';

  await Promise.allSettled([
    LP.weather.fetchLive(),
    LP.news.fetchLiveAll(),
    LP.football.fetchLive(),
    LP.academy.fetchLiveBooksAndVideos()
  ]);

  const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  LP.state.lastSync = now;
  LP.saveState();

  iconEl?.classList.remove('spin');
  dotEl?.classList.remove('syncing');
  if (txtEl) txtEl.textContent = 'Sync';
  if (labelEl) labelEl.textContent = `Updated ${now}`;
  LP.renderAll();
  if (!silent) LP.showToast('LifePulse updated with live data');
};

// ======================== GLOBAL SAFE EVENT DELEGATION ========================
LP.bindEvents = function () {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;
    const ref = el.dataset.ref;

    switch (action) {
      case 'open-weather':
        LP.weather.renderModal();
        LP.openDialog('weatherDialog');
        break;
      case 'pick-city': {
        const c = LP.getReg(ref);
        if (c) LP.weather.setCity(c);
        break;
      }
      case 'weather-gps':
        LP.weather.useMyLocation();
        break;
      case 'go-weather-key':
        LP.closeDialog('weatherDialog');
        LP.switchView('apis');
        setTimeout(() => document.getElementById('weatherApiKeysSection')?.scrollIntoView({ behavior: 'smooth' }), 120);
        break;
      case 'unpin-topic':
        e.stopPropagation();
        LP.news.removePinnedTopic(id);
        break;
      case 'news-tab':
        LP.news.selectTab(id);
        break;
      case 'pin-search':
        LP.news.pinCurrentSearch();
        break;
      case 'clear-news-search': {
        const inp = document.getElementById('newsSearchInput');
        if (inp) inp.value = '';
        LP.ui.newsSearchQuery = '';
        LP.ui.newsSearchResults = null;
        LP.news.selectTab('egypt');
        break;
      }
      case 'refresh-pinned-topic': {
        const tp = (LP.state.newsTopics || []).find(t => t.id === id);
        if (tp) {
          LP.ui.newsSearching = true;
          LP.news.render();
          LP.news.searchTopic(tp.query, tp.lang || 'auto', tp.range || '7d', 10).then(items => {
            LP.state.topicNewsCache[id] = items;
            LP.saveState();
            LP.ui.newsSearching = false;
            LP.news.render();
            LP.showToast(`Updated: ${tp.label}`);
          });
        }
        break;
      }
      case 'fb-league':
        LP.football.selectLeague(id);
        break;
      case 'fb-range':
        LP.football.setRange(id);
        break;
      case 'match-cal': {
        const m = LP.getReg(ref);
        if (m) LP.calendar.addMatch(m.home, m.away, m.league, m.time, m.date);
        break;
      }
      case 'edit-task':
        LP.tasks.openEdit(id);
        break;
      case 'delete-task':
        LP.tasks.remove(id);
        break;
      case 'focus-task': {
        const t = LP.state.tasks.find(x => x.id === id);
        LP.pomodoro.open(t ? t.title : '');
        break;
      }
      case 'delete-habit':
        e.stopPropagation();
        LP.habits.remove(id);
        break;
      case 'toggle-habit':
        LP.habits.toggle(id);
        break;
      case 'cal-day':
        LP.calendar.selectDay(id);
        break;
      case 'delete-event':
        LP.calendar.deleteEvent(id);
        break;
      case 'cycle-course':
        LP.academy.cycleCourseStatus(Number(id));
        break;
      case 'yt-mode':
        LP.ui.videoMode = id;
        LP.academy.render();
        break;
      case 'yt-cat':
        LP.ui.videoCategory = id;
        LP.academy.render();
        break;
      case 'yt-search':
        LP.academy.searchYouTube();
        break;
      case 'yt-clear':
        LP.ui.ytSearchQuery = '';
        LP.ui.ytSearchResults = null;
        LP.academy.render();
        break;
      case 'yt-refresh':
        LP.academy.refreshTrendingOnly();
        break;
      case 'add-hack':
        LP.academy.addCustomHack();
        break;
      case 'ask-ai': {
        const p = LP.getReg(ref);
        if (p?.prompt) LP.ai.askAbout(p.prompt);
        break;
      }
      case 'save-item': {
        const item = LP.getReg(ref);
        if (item) LP.vault.openSaveModal(item);
        break;
      }
      case 'rename-folder':
        e.stopPropagation();
        LP.vault.openFolderDialog(id);
        break;
      case 'delete-folder':
        e.stopPropagation();
        LP.vault.deleteFolder(id);
        break;
      case 'select-folder':
        LP.ui.activeFolderId = id;
        LP.vault.render();
        break;
      case 'delete-vault-item':
        LP.vault.deleteItem(id);
        break;
      case 'save-key':
        LP.apis.saveKey(id);
        break;
      case 'test-key':
        LP.apis.testKey(id);
        break;
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.matches('[data-action="toggle-task"]')) {
      LP.tasks.toggle(el.dataset.id);
    }
  });

  // Static UI bindings
  document.getElementById('btnRefreshAll')?.addEventListener('click', () => LP.refreshAll(false));
  document.getElementById('btnThemeQuick')?.addEventListener('click', () => LP.theme.quickToggle());
  document.getElementById('btnTestNotif')?.addEventListener('click', () => LP.notify.testNow());
  document.getElementById('btnOpenSettings')?.addEventListener('click', () => LP.switchView('apis'));
  document.getElementById('fabAi')?.addEventListener('click', () => LP.ai.openModal());

  // Navigation buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => LP.switchView(btn.dataset.view));
  });

  // Home Quick Capture
  const quickCaptureSubmit = () => {
    const inp = document.getElementById('quickCaptureInput');
    const txt = (inp?.value || '').trim();
    if (!txt) return;
    inp.value = '';
    LP.tasks.add(txt);
  };
  document.getElementById('btnQuickCapture')?.addEventListener('click', quickCaptureSubmit);
  document.getElementById('quickCaptureInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') quickCaptureSubmit();
  });

  // News Search & Filters
  document.getElementById('btnNewsSearch')?.addEventListener('click', () => LP.news.runLiveSearch());
  document.getElementById('newsSearchInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') LP.news.runLiveSearch();
  });
  document.getElementById('newsRangeSelect')?.addEventListener('change', (e) => {
    LP.ui.newsSearchRange = e.target.value;
    if (LP.ui.currentNewsTab === '__search__' && LP.ui.newsSearchQuery) LP.news.runLiveSearch();
  });
  document.getElementById('newsLangSelect')?.addEventListener('change', (e) => {
    LP.ui.newsSearchLang = e.target.value;
    if (LP.ui.currentNewsTab === '__search__' && LP.ui.newsSearchQuery) LP.news.runLiveSearch();
  });

  // Settings Preferences
  document.querySelectorAll('[data-theme-opt]').forEach(btn => {
    btn.addEventListener('click', () => LP.theme.apply(btn.dataset.themeOpt));
  });
  document.getElementById('togglePrayerTimes')?.addEventListener('change', async (e) => {
    LP.state.prefs.showPrayerTimes = e.target.checked;
    LP.saveState();
    if (e.target.checked && !LP.state.prayer?.timings) {
      await LP.weather.fetchPrayerTimes(LP.state.weather.city);
    }
    LP.weather.renderPrayerStrip();
  });
  document.getElementById('btnSaveUserName')?.addEventListener('click', () => {
    LP.state.prefs.userName = (document.getElementById('prefUserName')?.value || '').trim();
    LP.saveState();
    LP.renderHome();
    LP.showToast('Profile greeting updated');
  });

  // Backup Dialog Controls
  document.getElementById('btnExportShare')?.addEventListener('click', () => {
    const includeApiKeys = Boolean(document.getElementById('backupIncludeKeys')?.checked);
    LP.backup.exportJson({ includeApiKeys, mode: 'share' });
  });
  document.getElementById('btnExportDocs')?.addEventListener('click', () => {
    const includeApiKeys = Boolean(document.getElementById('backupIncludeKeys')?.checked);
    LP.backup.exportJson({ includeApiKeys, mode: 'documents' });
  });
  document.getElementById('btnExportCopy')?.addEventListener('click', () => {
    const includeApiKeys = Boolean(document.getElementById('backupIncludeKeys')?.checked);
    LP.backup.exportJson({ includeApiKeys, mode: 'copy' });
  });
  document.getElementById('importFile')?.addEventListener('change', (e) => LP.backup.importFromFileEvent(e));
  document.getElementById('btnRestorePaste')?.addEventListener('click', () => {
    const txt = (document.getElementById('restoreJsonTextarea')?.value || '').trim();
    if (!txt) return LP.showToast('Paste backup JSON first');
    if (LP.backup.restoreFromText(txt)) {
      document.getElementById('restoreJsonTextarea').value = '';
      LP.closeDialog('backupDialog');
    }
  });

  // AI Dialog Controls
  document.getElementById('aiInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') LP.ai.sendMessage();
  });
  document.getElementById('btnAiSend')?.addEventListener('click', () => LP.ai.sendMessage());

  // Sync theme if changed in another tab / OS change
  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') LP.theme.apply(e.newValue || 'system');
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => LP.theme.syncUI());
};

// ======================== BOOT ========================
window.addEventListener('DOMContentLoaded', () => {
  LP.initDialogFallbacks();
  LP.bindEvents();
  LP.theme.syncUI();

  const newTaskDate = document.getElementById('newTaskDate');
  if (newTaskDate) newTaskDate.value = LP.todayStr();
  const syncLabel = document.getElementById('syncLabel');
  if (syncLabel) syncLabel.textContent = LP.state.lastSync && LP.state.lastSync !== '--:--' ? `Synced ${LP.state.lastSync}` : 'Live';

  LP.renderAll();
  LP.notify.init();
  LP.setupBackButton();

  // Auto-fetch Weather silently on first launch if no weather cached yet
  if (!LP.state.weather?.current) {
    LP.weather.fetchLive().then(() => {
      LP.weather.renderHero();
      LP.weather.renderPrayerStrip();
    });
  }
});
