// ======================== WEATHER ENGINE (WeatherAPI / OpenWeatherMap / Free Open-Meteo) + PRAYER TIMES ========================
window.LP = window.LP || {};

LP.weather = {
  mapWeatherApiCondition(text = '', isDay = 1) {
    const t = text.toLowerCase();
    if (t.includes('thunder')) return 'storm';
    if (t.includes('rain') || t.includes('drizzle') || t.includes('shower')) return 'cloudRain';
    if (t.includes('fog') || t.includes('mist') || t.includes('haze') || t.includes('dust')) return 'wind';
    if (t.includes('overcast') || t.includes('cloudy')) return t.includes('partly') ? (isDay ? 'cloudSun' : 'cloud') : 'cloud';
    if (t.includes('clear') || t.includes('sunny')) return isDay ? 'sun' : 'moon';
    return isDay ? 'cloudSun' : 'cloud';
  },

  mapOwmCode(id = 800, isDay = true) {
    if (id >= 200 && id < 300) return 'storm';
    if (id >= 300 && id < 600) return 'cloudRain';
    if (id >= 700 && id < 800) return 'wind';
    if (id === 800) return isDay ? 'sun' : 'moon';
    if (id === 801 || id === 802) return isDay ? 'cloudSun' : 'cloud';
    return 'cloud';
  },

  getDailyAdvice(cur, todayDaily) {
    if (!cur) return '';
    const tips = [];
    if ((todayDaily?.rainProb ?? 0) >= 40) tips.push('Chance of rain today — keep an umbrella handy.');
    if ((cur.uv ?? todayDaily?.uvMax ?? 0) >= 7) tips.push('High UV index — wear sunglasses & sunscreen.');
    if ((cur.wind ?? 0) >= 30) tips.push('Breezy/windy conditions — expect dust outdoors.');
    if ((cur.temp ?? 22) >= 34) tips.push('Hot weather — prioritize hydration today.');
    else if ((todayDaily?.min ?? 16) <= 13) tips.push('Cool evening ahead — bring a light jacket.');
    if (cur.aqiLabel && /unhealthy|poor/i.test(cur.aqiLabel)) tips.push(`Air Quality: ${cur.aqiLabel} — limit intense outdoor cardio.`);
    return tips[0] || 'Comfortable weather conditions for your day.';
  },

  async fetchViaWeatherApi(city, key) {
    const q = `${city.lat},${city.lon}`;
    const r = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&days=3&aqi=yes&alerts=yes`);
    if (!r.ok) throw new Error(`WeatherAPI HTTP ${r.status}`);
    const d = await r.json();
    const cur = d.current;
    const days = d.forecast?.forecastday || [];
    const today = days[0];
    const nowEpoch = Math.floor(Date.now() / 1000);

    const allHours = days.flatMap(fd => fd.hour || [])
      .filter(h => h.time_epoch >= nowEpoch - 1800)
      .slice(0, 18)
      .map(h => ({
        time: (h.time || '').slice(11, 16),
        temp: Math.round(h.temp_c),
        rainProb: h.chance_of_rain ?? 0,
        icon: this.mapWeatherApiCondition(h.condition?.text, h.is_day)
      }));

    const daily = days.map(fd => ({
      date: fd.date,
      max: Math.round(fd.day?.maxtemp_c ?? 0),
      min: Math.round(fd.day?.mintemp_c ?? 0),
      rainProb: fd.day?.daily_chance_of_rain ?? 0,
      uvMax: Math.round(fd.day?.uv ?? 0),
      label: fd.day?.condition?.text || '',
      icon: this.mapWeatherApiCondition(fd.day?.condition?.text, 1)
    }));

    const epa = cur.air_quality?.['us-epa-index'];
    const aqiMap = { 1: 'Good', 2: 'Moderate', 3: 'Sensitive', 4: 'Unhealthy', 5: 'Very Unhealthy', 6: 'Hazardous' };

    return {
      provider: 'WeatherAPI.com',
      current: {
        temp: Math.round(cur.temp_c),
        feelsLike: Math.round(cur.feelslike_c),
        humidity: cur.humidity,
        wind: Math.round(cur.wind_kph),
        uv: Math.round(cur.uv ?? 0),
        desc: cur.condition?.text || 'Clear',
        icon: this.mapWeatherApiCondition(cur.condition?.text, cur.is_day),
        aqiLabel: epa ? aqiMap[epa] || '' : '',
        alert: d.alerts?.alert?.[0]?.headline || ''
      },
      hourly: allHours,
      daily
    };
  },

  async fetchViaOpenWeather(city, key) {
    const [rCur, rFc] = await Promise.all([
      fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${city.lat}&lon=${city.lon}&units=metric&appid=${encodeURIComponent(key)}`),
      fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${city.lat}&lon=${city.lon}&units=metric&appid=${encodeURIComponent(key)}`)
    ]);
    if (!rCur.ok) throw new Error(`OpenWeather HTTP ${rCur.status}`);
    const c = await rCur.json();
    const fc = rFc.ok ? await rFc.json() : { list: [] };
    const isDay = c.dt >= (c.sys?.sunrise || 0) && c.dt <= (c.sys?.sunset || Infinity);
    const w0 = c.weather?.[0] || {};

    const hourly = (fc.list || []).slice(0, 12).map(it => ({
      time: new Date(it.dt * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      temp: Math.round(it.main?.temp ?? 0),
      rainProb: Math.round((it.pop ?? 0) * 100),
      icon: this.mapOwmCode(it.weather?.[0]?.id, true)
    }));

    const byDay = new Map();
    (fc.list || []).forEach(it => {
      const dayKey = (it.dt_txt || '').slice(0, 10);
      if (!dayKey) return;
      const curDay = byDay.get(dayKey) || { date: dayKey, max: -99, min: 99, rainProb: 0, label: it.weather?.[0]?.main || '', icon: this.mapOwmCode(it.weather?.[0]?.id, true) };
      curDay.max = Math.max(curDay.max, Math.round(it.main?.temp_max ?? curDay.max));
      curDay.min = Math.min(curDay.min, Math.round(it.main?.temp_min ?? curDay.min));
      curDay.rainProb = Math.max(curDay.rainProb, Math.round((it.pop ?? 0) * 100));
      byDay.set(dayKey, curDay);
    });

    return {
      provider: 'OpenWeatherMap',
      current: {
        temp: Math.round(c.main?.temp ?? 0),
        feelsLike: Math.round(c.main?.feels_like ?? 0),
        humidity: c.main?.humidity ?? 0,
        wind: Math.round((c.wind?.speed ?? 0) * 3.6),
        uv: null,
        desc: w0.description ? w0.description.replace(/\b\w/g, ch => ch.toUpperCase()) : 'Clear',
        icon: this.mapOwmCode(w0.id, isDay),
        aqiLabel: '',
        alert: ''
      },
      hourly,
      daily: Array.from(byDay.values()).slice(0, 5)
    };
  },

  async fetchViaOpenMeteo(city) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&timezone=auto&forecast_days=7`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Open-Meteo HTTP ${r.status}`);
    const d = await r.json();
    const c = d.current || {};
    const meta = LP.wmoMeta(c.weather_code, c.is_day === 0);

    // Build next 18 hours starting from current hour
    const nowIsoHour = new Date().toISOString().slice(0, 13);
    const hTimes = d.hourly?.time || [];
    let startIdx = hTimes.findIndex(t => t.slice(0, 13) >= nowIsoHour);
    if (startIdx < 0) startIdx = 0;

    const hourly = [];
    for (let i = startIdx; i < Math.min(hTimes.length, startIdx + 18); i++) {
      const hrStr = (hTimes[i] || '').slice(11, 16);
      const hrNum = Number(hrStr.slice(0, 2));
      const hm = LP.wmoMeta(d.hourly.weather_code?.[i], hrNum < 6 || hrNum >= 19);
      hourly.push({
        time: hrStr,
        temp: Math.round(d.hourly.temperature_2m?.[i] ?? 0),
        rainProb: d.hourly.precipitation_probability?.[i] ?? 0,
        icon: hm.icon
      });
    }

    const daily = (d.daily?.time || []).map((dt, i) => {
      const dm = LP.wmoMeta(d.daily.weather_code?.[i], false);
      return {
        date: dt,
        max: Math.round(d.daily.temperature_2m_max?.[i] ?? 0),
        min: Math.round(d.daily.temperature_2m_min?.[i] ?? 0),
        rainProb: d.daily.precipitation_probability_max?.[i] ?? 0,
        uvMax: Math.round(d.daily.uv_index_max?.[i] ?? 0),
        label: dm.label,
        icon: dm.icon
      };
    });

    return {
      provider: 'Open-Meteo (Free)',
      current: {
        temp: Math.round(c.temperature_2m ?? 0),
        feelsLike: Math.round(c.apparent_temperature ?? 0),
        humidity: c.relative_humidity_2m ?? 0,
        wind: Math.round(c.wind_speed_10m ?? 0),
        uv: daily[0]?.uvMax ?? null,
        desc: meta.label,
        icon: meta.icon,
        aqiLabel: '',
        alert: ''
      },
      hourly,
      daily
    };
  },

  async fetchViaWttr(city) {
    const q = encodeURIComponent(`${city.lat},${city.lon}`);
    const r = await fetch(`https://wttr.in/${q}?format=j1`);
    if (!r.ok) throw new Error(`wttr HTTP ${r.status}`);
    const d = await r.json();
    const cur = d.current_condition?.[0];
    if (!cur) throw new Error('wttr empty');
    const desc = cur.weatherDesc?.[0]?.value || 'Clear';
    const hrNow = new Date().getHours();
    const isDay = hrNow >= 6 && hrNow < 19 ? 1 : 0;

    const daily = (d.weather || []).map(day => ({
      date: day.date,
      max: Number(day.maxtempC),
      min: Number(day.mintempC),
      rainProb: Math.max(...(day.hourly || []).map(h => Number(h.chanceofrain || 0)), 0),
      uvMax: Number(day.uvIndex || 0),
      label: day.hourly?.[4]?.weatherDesc?.[0]?.value || desc,
      icon: this.mapWeatherApiCondition(day.hourly?.[4]?.weatherDesc?.[0]?.value || desc, 1)
    }));

    const hourly = (d.weather?.[0]?.hourly || []).map(h => {
      const hh = String(Math.floor(Number(h.time || 0) / 100)).padStart(2, '0');
      const hDesc = h.weatherDesc?.[0]?.value || desc;
      return {
        time: `${hh}:00`,
        temp: Number(h.tempC),
        rainProb: Number(h.chanceofrain || 0),
        icon: this.mapWeatherApiCondition(hDesc, Number(hh) >= 6 && Number(hh) < 19 ? 1 : 0)
      };
    });

    return {
      provider: 'wttr.in (Free)',
      current: {
        temp: Number(cur.temp_C),
        feelsLike: Number(cur.FeelsLikeC),
        humidity: Number(cur.humidity),
        wind: Number(cur.windspeedKmph),
        uv: Number(cur.uvIndex || 0),
        desc,
        icon: this.mapWeatherApiCondition(desc, isDay),
        aqiLabel: '',
        alert: ''
      },
      hourly,
      daily
    };
  },

  async fetchLive() {
    const city = LP.state.weather?.city || { name: 'Cairo', country: 'Egypt', lat: 30.0444, lon: 31.2357 };
    const keys = LP.state.apiKeys || {};
    let result = null;

    if ((keys.weatherapi || '').trim()) {
      try { result = await this.fetchViaWeatherApi(city, keys.weatherapi.trim()); } catch {}
    }
    if (!result && (keys.openweather || '').trim()) {
      try { result = await this.fetchViaOpenWeather(city, keys.openweather.trim()); } catch {}
    }
    if (!result) {
      try { result = await this.fetchViaOpenMeteo(city); } catch {}
    }
    if (!result) {
      try { result = await this.fetchViaWttr(city); } catch {}
    }

    if (result) {
      LP.state.weather = {
        ...LP.state.weather,
        city,
        current: result.current,
        hourly: result.hourly,
        daily: result.daily,
        provider: result.provider,
        updatedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      };
      LP.saveState();
    }

    if (LP.state.prefs?.showPrayerTimes !== false) {
      await this.fetchPrayerTimes(city);
    }
    return result;
  },

  async fetchPrayerTimes(city) {
    try {
      const today = LP.todayStr();
      // Method 5 = Egyptian General Authority of Survey
      const url = `https://api.aladhan.com/v1/timings?latitude=${city.lat}&longitude=${city.lon}&method=5`;
      const r = await fetch(url);
      if (!r.ok) return;
      const d = await r.json();
      const t = d.data?.timings;
      if (t) {
        LP.state.prayer = {
          date: today,
          timings: {
            Fajr: (t.Fajr || '').slice(0, 5),
            Dhuhr: (t.Dhuhr || '').slice(0, 5),
            Asr: (t.Asr || '').slice(0, 5),
            Maghrib: (t.Maghrib || '').slice(0, 5),
            Isha: (t.Isha || '').slice(0, 5)
          }
        };
        LP.saveState();
      }
    } catch {}
  },

  async searchCities(query) {
    const q = (query || '').trim();
    if (q.length < 2) return [];
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
      if (!r.ok) return [];
      const d = await r.json();
      return (d.results || []).map(x => ({
        name: x.name,
        country: x.country || x.country_code || '',
        admin1: x.admin1 || '',
        lat: x.latitude,
        lon: x.longitude
      }));
    } catch {
      return [];
    }
  },

  async setCity(city) {
    LP.state.weather.city = {
      name: city.name,
      country: city.country || '',
      lat: Number(city.lat),
      lon: Number(city.lon)
    };
    LP.saveState();
    LP.showToast(`Updating weather for ${city.name}...`);
    await this.fetchLive();
    this.renderHero();
    this.renderModal();
    if (typeof LP.renderHome === 'function') LP.renderHome();
    LP.showToast(`Weather updated for ${city.name}`);
  },

  useMyLocation() {
    if (!navigator.geolocation) {
      return LP.showToast('GPS location is not available on this device');
    }
    LP.showToast('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        let cityName = 'My Location';
        let country = '';
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
          if (r.ok) {
            const d = await r.json();
            cityName = d.address?.city || d.address?.town || d.address?.state || 'My Location';
            country = d.address?.country || '';
          }
        } catch {}
        await this.setCity({ name: cityName, country, lat, lon });
      },
      () => LP.showToast('Location permission denied — search a city manually'),
      { timeout: 10000 }
    );
  },

  renderHero() {
    const el = document.getElementById('weatherHeroContainer');
    if (!el) return;
    const w = LP.state.weather || {};
    const cur = w.current;
    const city = w.city || { name: 'Cairo', country: 'Egypt' };
    const todayD = w.daily?.[0];

    if (!cur) {
      el.innerHTML = `
        <div class="weather-hero" data-action="open-weather">
          <div class="weather-hero-top">
            <div>
              <div class="weather-city-pill">${LP.icon('mapPin', 'icon-sm')} ${LP.esc(city.name)}${city.country ? ', ' + LP.esc(city.country) : ''}</div>
              <div class="weather-temp">--°</div>
              <div class="weather-desc">Tap Refresh or tap here to load live weather</div>
            </div>
            <div class="weather-hero-icon">${LP.icon('cloudSun', 'icon-xl')}</div>
          </div>
        </div>
      `;
      return;
    }

    const hiLo = todayD ? `H: ${todayD.max}°  •  L: ${todayD.min}°` : '';
    const thirdMetricLabel = cur.aqiLabel ? 'Air Quality' : (cur.uv !== null && cur.uv !== undefined ? 'UV Index' : 'Rain');
    const thirdMetricVal = cur.aqiLabel ? cur.aqiLabel : (cur.uv !== null && cur.uv !== undefined ? cur.uv : `${todayD?.rainProb ?? 0}%`);

    el.innerHTML = `
      <div class="weather-hero" data-action="open-weather" role="button" tabindex="0" aria-label="Open detailed weather forecast">
        <div class="weather-hero-top">
          <div>
            <div class="weather-city-pill">
              ${LP.icon('mapPin', 'icon-sm')}
              <span>${LP.esc(city.name)}${city.country ? ', ' + LP.esc(city.country) : ''}</span>
              <span style="opacity:0.75;">• ${LP.esc(w.provider || 'Live')}</span>
            </div>
            <div class="weather-temp-row">
              <div class="weather-temp">${cur.temp}°</div>
              <div>
                <div class="weather-desc">${LP.esc(cur.desc)}</div>
                <div class="weather-hi-lo">Feels ${cur.feelsLike}° ${hiLo ? '• ' + hiLo : ''}</div>
              </div>
            </div>
          </div>
          <div class="weather-hero-icon">${LP.icon(cur.icon || 'cloudSun', 'icon-xl')}</div>
        </div>
        <div class="weather-metrics">
          <div class="weather-metric">Humidity<strong>${cur.humidity}%</strong></div>
          <div class="weather-metric">Wind<strong>${cur.wind} km/h</strong></div>
          <div class="weather-metric">${LP.esc(thirdMetricLabel)}<strong>${LP.esc(thirdMetricVal)}</strong></div>
        </div>
      </div>
    `;
  },

  renderPrayerStrip() {
    const box = document.getElementById('prayerCard');
    if (!box) return;
    if (LP.state.prefs?.showPrayerTimes === false || !LP.state.prayer?.timings) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    const timings = LP.state.prayer.timings;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const order = [
      { key: 'Fajr', ar: 'الفجر' },
      { key: 'Dhuhr', ar: 'الظهر' },
      { key: 'Asr', ar: 'العصر' },
      { key: 'Maghrib', ar: 'المغرب' },
      { key: 'Isha', ar: 'العشاء' }
    ];
    let nextKey = order[0].key;
    for (const p of order) {
      const [h, m] = (timings[p.key] || '00:00').split(':').map(Number);
      if (h * 60 + m > nowMin) {
        nextKey = p.key;
        break;
      }
    }
    document.getElementById('prayerStripList').innerHTML = order.map(p => `
      <div class="prayer-chip ${p.key === nextKey ? 'next' : ''}">
        <div class="p-name">${p.key}</div>
        <div class="p-time">${LP.esc(timings[p.key] || '--:--')}</div>
      </div>
    `).join('');
  },

  renderModal() {
    const body = document.getElementById('weatherModalBody');
    if (!body) return;
    const w = LP.state.weather || {};
    const cur = w.current;
    const city = w.city || { name: 'Cairo', country: 'Egypt' };
    const advice = this.getDailyAdvice(cur, w.daily?.[0]);

    const presets = [
      { name: 'Cairo', country: 'Egypt', lat: 30.0444, lon: 31.2357 },
      { name: 'Alexandria', country: 'Egypt', lat: 31.2001, lon: 29.9187 },
      { name: 'Giza', country: 'Egypt', lat: 30.0131, lon: 31.2089 },
      { name: 'Sharm El-Sheikh', country: 'Egypt', lat: 27.9158, lon: 34.3300 },
      { name: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lon: 46.6753 },
      { name: 'Dubai', country: 'UAE', lat: 25.2048, lon: 55.2708 }
    ];

    LP.resetRegistry('city');
    const presetHtml = presets.map(p => {
      const ref = LP.reg('city', p);
      const active = p.name.toLowerCase() === (city.name || '').toLowerCase();
      return `<button type="button" class="pill ${active ? 'active' : ''}" data-action="pick-city" data-ref="${ref}">${LP.esc(p.name)}</button>`;
    }).join('');

    const hourlyHtml = (w.hourly || []).length ? `
      <div style="font-size:12px; font-weight:800; color:var(--text-muted); margin-top:12px;">NEXT HOURS</div>
      <div class="hourly-strip">
        ${w.hourly.map(h => `
          <div class="hour-pill">
            <span style="color:var(--text-muted);">${LP.esc(h.time)}</span>
            <span style="color:var(--brand);">${LP.icon(h.icon || 'cloudSun')}</span>
            <span style="font-size:13.5px;">${h.temp}°</span>
            ${h.rainProb > 15 ? `<span style="font-size:10px; color:var(--brand);">${h.rainProb}%</span>` : ''}
          </div>
        `).join('')}
      </div>
    ` : '';

    const dailyHtml = (w.daily || []).length ? `
      <div style="font-size:12px; font-weight:800; color:var(--text-muted); margin:10px 0 4px;">UPCOMING FORECAST</div>
      <div>
        ${w.daily.map((d, idx) => {
          const dayLabel = idx === 0 ? 'Today' : new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
          return `
            <div class="daily-row">
              <div style="font-weight:700;">${LP.esc(dayLabel)} <span style="font-size:11.5px; color:var(--text-muted); font-weight:600;">• ${LP.esc(d.label)}</span></div>
              <span style="color:var(--brand);">${LP.icon(d.icon || 'cloudSun')}</span>
              <div style="font-weight:800; white-space:nowrap;">${d.max}° <span style="color:var(--text-muted); font-weight:600;">/ ${d.min}°</span></div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    body.innerHTML = `
      <div class="search-box" style="margin-bottom:8px;">
        ${LP.icon('search', 'icon-sm')}
        <input type="search" id="weatherCityInput" placeholder="Search any city (e.g. Cairo, Mansoura, London)..." />
        <button type="button" class="btn btn-primary btn-sm" id="btnWeatherCitySearch">Find</button>
        <button type="button" class="btn btn-soft btn-sm" data-action="weather-gps" title="Use GPS">${LP.icon('locate', 'icon-sm')}</button>
      </div>
      <div id="weatherCityResults" style="margin-bottom:10px;"></div>
      <div class="pill-row">${presetHtml}</div>

      ${cur ? `
        <div class="card card-accent" style="margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-size:12px; font-weight:700; color:var(--brand);">${LP.esc(city.name)}${city.country ? ', ' + LP.esc(city.country) : ''} • ${LP.esc(w.provider)}</div>
              <div style="font-size:34px; font-weight:800; line-height:1.1; margin:4px 0;">${cur.temp}°C <span style="font-size:14px; font-weight:700; color:var(--text-secondary);">${LP.esc(cur.desc)}</span></div>
              <div style="font-size:12.5px; color:var(--text-secondary);">${LP.esc(advice)}</div>
              ${cur.alert ? `<div class="badge badge-red" style="margin-top:8px;">Alert: ${LP.esc(cur.alert)}</div>` : ''}
            </div>
            <div style="color:var(--brand);">${LP.icon(cur.icon || 'cloudSun', 'icon-xl')}</div>
          </div>
        </div>
      ` : '<div class="empty-state">No weather loaded yet. Tap Refresh or pick a city above.</div>'}

      ${hourlyHtml}
      ${dailyHtml}

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:14px; padding-top:10px; border-top:1px solid var(--border); font-size:12px; color:var(--text-muted);">
        <span>Engine: <strong>${LP.esc(w.provider || 'Open-Meteo')}</strong></span>
        <button type="button" class="btn btn-soft btn-sm" data-action="go-weather-key">${LP.icon('key', 'icon-sm')} Weather API Key</button>
      </div>
    `;

    const inp = document.getElementById('weatherCityInput');
    const runCitySearch = async () => {
      const q = inp.value.trim();
      if (q.length < 2) return LP.showToast('Type at least 2 letters');
      const box = document.getElementById('weatherCityResults');
      box.innerHTML = '<div class="skeleton"></div>';
      const hits = await LP.weather.searchCities(q);
      if (!hits.length) {
        box.innerHTML = '<div style="font-size:12px; color:var(--text-muted); padding:4px;">No cities found.</div>';
        return;
      }
      box.innerHTML = hits.map(h => {
        const ref = LP.reg('city', h);
        return `
          <button type="button" class="folder-card" style="width:100%; margin-bottom:6px; padding:9px 12px;" data-action="pick-city" data-ref="${ref}">
            <span style="font-weight:700; font-size:13px;">${LP.esc(h.name)}${h.admin1 ? ', ' + LP.esc(h.admin1) : ''}</span>
            <span class="badge badge-blue">${LP.esc(h.country)}</span>
          </button>
        `;
      }).join('');
    };

    document.getElementById('btnWeatherCitySearch')?.addEventListener('click', runCitySearch);
    inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runCitySearch(); });
  }
};
