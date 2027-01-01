// ======================== FOTMOB-STYLE FOOTBALL HUB (PARALLEL ESPN + API-FOOTBALL) ========================
window.LP = window.LP || {};

LP.football = {
  LEAGUES: [
    { slug: 'caf.nations', name: 'AFCON & National Teams' },
    { slug: 'fifa.worldq.caf', name: 'AFCON & National Teams' },
    { slug: 'fifa.world', name: 'AFCON & National Teams' },
    { slug: 'egy.1', name: 'Egyptian Premier League' },
    { slug: 'caf.champions', name: 'CAF Champions League' },
    { slug: 'ksa.1', name: 'Saudi Pro League' },
    { slug: 'uefa.champions', name: 'UEFA Champions League' },
    { slug: 'eng.1', name: 'Premier League' },
    { slug: 'esp.1', name: 'La Liga' }
  ],

  initials(name) {
    return String(name || 'FC').replace(/[^A-Za-z0-9\u0600-\u06FF ]/g, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'FC';
  },

  crestHtml(url, name) {
    if (url && /^https?:\/\//i.test(url)) {
      return `<img class="team-crest" src="${LP.esc(url)}" alt="" loading="lazy" onerror="this.style.display='none'">`;
    }
    return `<span class="team-crest-fallback">${LP.esc(this.initials(name))}</span>`;
  },

  async fetchLive() {
    const dateParam = LP.ui.footballRange === 'week'
      ? `${LP.cairoCompactDate(0)}-${LP.cairoCompactDate(6)}`
      : LP.cairoCompactDate(0);

    // Parallel fetch across all ESPN leagues (3-4x faster!)
    const espnJobs = this.LEAGUES.map(async (lg) => {
      try {
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.slug}/scoreboard?dates=${dateParam}`);
        if (!r.ok) return [];
        const d = await r.json();
        return (d.events || []).slice(0, 8).map(ev => {
          const comp = ev.competitions?.[0];
          if (!comp) return null;
          const home = comp.competitors?.find(c => c.homeAway === 'home');
          const away = comp.competitors?.find(c => c.homeAway === 'away');
          const dt = new Date(ev.date);
          const dateLabel = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' });
          const timeOnly = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
          const cairoIso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(dt);
          const stateType = comp.status?.type?.state;
          const clock = comp.status?.displayClock || '';
          const score = stateType === 'pre' ? timeOnly : `${home?.score ?? 0} - ${away?.score ?? 0}`;
          return {
            id: String(ev.id),
            league: lg.name,
            home: home?.team?.shortDisplayName || home?.team?.displayName || 'Home',
            away: away?.team?.shortDisplayName || away?.team?.displayName || 'Away',
            homeLogo: home?.team?.logo || '',
            awayLogo: away?.team?.logo || '',
            time: `${dateLabel} • ${timeOnly} Cairo`,
            rawTime: timeOnly,
            date: cairoIso,
            timestamp: dt.getTime(),
            isLive: stateType === 'in',
            isDone: stateType === 'post',
            status: stateType === 'in' ? `${clock || 'LIVE'} • ${score}` : (stateType === 'post' ? `FT ${score}` : score)
          };
        }).filter(Boolean);
      } catch {
        return [];
      }
    });

    const settled = await Promise.allSettled(espnJobs);
    let matches = settled.flatMap(s => s.status === 'fulfilled' ? s.value : []);

    // Optional API-Football enrichment for ALL Egyptian Football (Premier League, Egypt Cup, League Cup)
    const apiFbKey = (LP.state.apiKeys?.apifootball || '').trim();
    if (apiFbKey) {
      try {
        const isoDates = LP.ui.footballRange === 'week'
          ? [0, 1, 2].map(off => LP.cairoIsoDate(off))
          : [LP.cairoIsoDate(0)];

        const existingKeys = new Set(matches.map(m => `${m.date}_${(m.home || '').toLowerCase().slice(0, 5)}_${(m.away || '').toLowerCase().slice(0, 5)}`));
        const fbJobs = isoDates.map(async (isoD) => {
          const r = await fetch(`https://v3.football.api-sports.io/fixtures?date=${isoD}&timezone=Africa/Cairo`, {
            headers: { 'x-apisports-key': apiFbKey }
          });
          if (!r.ok) return [];
          const d = await r.json();
          const out = [];
          (d.response || []).forEach(fx => {
            const country = fx.league?.country || '';
            const lgName = fx.league?.name || '';
            if (country !== 'Egypt' && !lgName.toLowerCase().includes('egypt')) return;

            const homeName = fx.teams?.home?.name || 'Home';
            const awayName = fx.teams?.away?.name || 'Away';
            const dedupKey = `${isoD}_${homeName.toLowerCase().slice(0, 5)}_${awayName.toLowerCase().slice(0, 5)}`;
            if (existingKeys.has(dedupKey)) return;
            existingKeys.add(dedupKey);

            const dt = new Date(fx.fixture?.date || isoD);
            const dateLabel = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' });
            const timeOnly = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
            const shortStatus = fx.fixture?.status?.short || 'NS';
            const elapsed = fx.fixture?.status?.elapsed;
            const gHome = fx.goals?.home;
            const gAway = fx.goals?.away;
            const hasScore = gHome !== null && gHome !== undefined && gAway !== null && gAway !== undefined;
            const scoreStr = hasScore ? `${gHome} - ${gAway}` : timeOnly;
            const liveCodes = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE'];
            const ftCodes = ['FT', 'AET', 'PEN'];
            const isLive = liveCodes.includes(shortStatus);
            const isDone = ftCodes.includes(shortStatus);

            out.push({
              id: 'apifb_' + (fx.fixture?.id || Date.now()),
              league: `Egypt • ${lgName}`,
              country: 'Egypt',
              home: homeName,
              away: awayName,
              homeLogo: fx.teams?.home?.logo || '',
              awayLogo: fx.teams?.away?.logo || '',
              time: `${dateLabel} • ${timeOnly} Cairo`,
              rawTime: timeOnly,
              date: isoD,
              timestamp: dt.getTime(),
              isLive,
              isDone,
              status: isLive ? `${elapsed ? elapsed + "'" : 'LIVE'} • ${scoreStr}` : (isDone ? `FT ${scoreStr}` : scoreStr)
            });
          });
          return out;
        });

        const fbRes = await Promise.allSettled(fbJobs);
        fbRes.forEach(s => { if (s.status === 'fulfilled') matches.push(...s.value); });
      } catch {}
    }

    // Sort: Live matches first, then chronological
    matches.sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      return (a.timestamp || 0) - (b.timestamp || 0);
    });

    LP.state.football = matches;
  },

  async setRange(range) {
    LP.ui.footballRange = range;
    this.render();
    LP.showToast(range === 'today' ? "Loading today's matches..." : 'Loading next 7 days...');
    await this.fetchLive();
    LP.saveState();
    this.render();
    if (typeof LP.renderHome === 'function') LP.renderHome();
  },

  selectLeague(lg) {
    LP.ui.footballLeagueFilter = lg;
    document.querySelectorAll('[data-league]').forEach(p => p.classList.toggle('active', p.dataset.league === lg));
    this.render();
  },

  async refreshOnly() {
    LP.showToast('Updating live football fixtures...');
    await this.fetchLive();
    LP.saveState();
    this.render();
    if (typeof LP.renderHome === 'function') LP.renderHome();
    LP.showToast('Matches updated');
  },

  render() {
    const box = document.getElementById('footballContainer');
    if (!box) return;
    LP.resetRegistry('match');
    document.getElementById('fbrange-today')?.classList.toggle('active', LP.ui.footballRange === 'today');
    document.getElementById('fbrange-week')?.classList.toggle('active', LP.ui.footballRange === 'week');

    const all = LP.state.football || [];
    const filtered = LP.ui.footballLeagueFilter === 'ALL'
      ? all
      : all.filter(m => {
          if (LP.ui.footballLeagueFilter === 'Egyptian Premier League') {
            return (m.league || '').toLowerCase().includes('egypt') || m.country === 'Egypt';
          }
          return m.league === LP.ui.footballLeagueFilter;
        });

    if (!filtered.length) {
      box.innerHTML = `
        <div class="card empty-state">
          <div style="font-weight:800; color:var(--text-primary); margin-bottom:6px;">No matches in this filter right now</div>
          <div style="margin-bottom:12px;">Switch to <strong>All Leagues</strong> or <strong>Next 7 Days</strong> to see upcoming fixtures.</div>
          <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
            <button type="button" class="btn btn-soft btn-sm" data-action="fb-league" data-id="ALL">All Leagues</button>
            <button type="button" class="btn btn-primary btn-sm" data-action="fb-range" data-id="week">Next 7 Days</button>
          </div>
        </div>
      `;
      return;
    }

    // Group by league
    const groups = new Map();
    filtered.forEach(m => {
      const lg = m.league || 'Matches';
      if (!groups.has(lg)) groups.set(lg, []);
      groups.get(lg).push(m);
    });

    let html = '';
    for (const [leagueName, list] of groups.entries()) {
      html += `<div class="league-group-head"><span>${LP.esc(leagueName)}</span><span class="badge badge-blue">${list.length}</span></div>`;
      html += list.map(m => {
        const calRef = LP.reg('match', { home: m.home, away: m.away, league: m.league, time: m.rawTime || '20:00', date: m.date || LP.todayStr() });
        const saveRef = LP.reg('match', { type: 'Match', title: `${m.home} vs ${m.away} (${m.league})`, note: `${m.time} — ${m.status}`, url: '' });
        return `
          <article class="match-card ${m.isLive ? 'live' : ''}">
            <div class="match-top">
              <span>${LP.esc(m.time)}</span>
              ${m.isLive ? '<span class="badge badge-red">LIVE</span>' : (m.isDone ? '<span class="badge badge-green">Finished</span>' : '<span class="badge badge-blue">Scheduled</span>')}
            </div>
            <div class="match-teams">
              <div class="team-side">
                ${this.crestHtml(m.homeLogo, m.home)}
                <span class="team-name">${LP.esc(m.home)}</span>
              </div>
              <div class="match-score-pill ${m.isLive ? 'live' : ''}">
                ${m.isLive ? '<span class="live-pulse"></span>' : ''}
                <span>${LP.esc(m.status)}</span>
              </div>
              <div class="team-side away">
                <span class="team-name">${LP.esc(m.away)}</span>
                ${this.crestHtml(m.awayLogo, m.away)}
              </div>
            </div>
            <div class="feed-actions">
              <button type="button" class="btn btn-soft btn-sm" data-action="match-cal" data-ref="${calRef}">${LP.icon('calendar', 'icon-sm')} + Remind</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="save-item" data-ref="${saveRef}">${LP.icon('vault', 'icon-sm')} Save</button>
            </div>
          </article>
        `;
      }).join('');
    }

    box.innerHTML = html;
  }
};
