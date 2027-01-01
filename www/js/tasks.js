// ======================== TASKS, HABITS, POMODORO TIMER & CALENDAR ========================
window.LP = window.LP || {};

LP.tasks = {
  async add(overrideTitle = null) {
    const input = document.getElementById('newTaskTitle');
    const title = (overrideTitle !== null ? overrideTitle : (input?.value || '')).trim();
    if (!title) return LP.showToast('Write a task title first');

    const tDate = overrideTitle !== null ? LP.todayStr() : (document.getElementById('newTaskDate')?.value || LP.todayStr());
    const tTime = overrideTitle !== null ? '18:00' : (document.getElementById('newTaskTime')?.value || '09:00');
    const priority = overrideTitle !== null ? 'Medium' : (document.getElementById('newTaskPriority')?.value || 'Medium');
    const category = overrideTitle !== null ? 'Life' : (document.getElementById('newTaskCat')?.value || 'Life');

    const notifId = await LP.notify.schedule('LifePulse Task Reminder', title, tDate, tTime, 0);
    LP.state.tasks.unshift({
      id: 't_' + Date.now(),
      title,
      priority,
      category,
      date: tDate,
      time: tTime,
      notifId,
      done: false
    });
    if (overrideTitle === null && input) input.value = '';
    LP.saveState();
    this.render();
    LP.renderHome();
    LP.showToast(notifId ? 'Task added + reminder scheduled' : 'Task added');
  },

  async toggle(id) {
    const t = LP.state.tasks.find(x => x.id === id);
    if (!t) return;
    t.done = !t.done;
    if (t.done && t.notifId) {
      await LP.notify.cancel(t.notifId);
      t.notifId = null;
    }
    LP.saveState();
    this.render();
    LP.renderHome();
  },

  openEdit(id) {
    const t = LP.state.tasks.find(x => x.id === id);
    if (!t) return;
    LP.ui.editingTaskId = id;
    document.getElementById('editTaskTitle').value = t.title || '';
    document.getElementById('editTaskPriority').value = t.priority || 'Medium';
    document.getElementById('editTaskCat').value = t.category || 'Life';
    document.getElementById('editTaskDate').value = t.date || LP.todayStr();
    document.getElementById('editTaskTime').value = t.time || '09:00';
    LP.openDialog('taskEditDialog');
  },

  async saveEdit() {
    const t = LP.state.tasks.find(x => x.id === LP.ui.editingTaskId);
    if (!t) return;
    const title = document.getElementById('editTaskTitle').value.trim();
    if (!title) return LP.showToast('Task title cannot be empty');

    if (t.notifId) await LP.notify.cancel(t.notifId);
    t.title = title;
    t.priority = document.getElementById('editTaskPriority').value;
    t.category = document.getElementById('editTaskCat').value;
    t.date = document.getElementById('editTaskDate').value || LP.todayStr();
    t.time = document.getElementById('editTaskTime').value || '09:00';
    t.notifId = t.done ? null : await LP.notify.schedule('LifePulse Task Reminder', t.title, t.date, t.time, 0);

    LP.saveState();
    LP.closeDialog('taskEditDialog');
    this.render();
    LP.calendar.render();
    LP.renderHome();
    LP.showToast('Task updated');
  },

  async remove(id) {
    const t = LP.state.tasks.find(x => x.id === id);
    if (t?.notifId) await LP.notify.cancel(t.notifId);
    LP.state.tasks = LP.state.tasks.filter(x => x.id !== id);
    LP.saveState();
    this.render();
    LP.calendar.render();
    LP.renderHome();
    LP.showToast('Task removed');
  },

  setFilter(f) {
    LP.ui.taskFilter = f;
    document.querySelectorAll('[data-task-filter]').forEach(b => b.classList.toggle('active', b.dataset.taskFilter === f));
    this.render();
  },

  render() {
    const total = LP.state.tasks.length;
    const done = LP.state.tasks.filter(t => t.done).length;
    const badge = document.getElementById('taskCountBadge');
    if (badge) badge.textContent = `${done} / ${total} Done`;
    const bar = document.getElementById('mainTaskBar');
    if (bar) bar.style.width = (total ? Math.round((done / total) * 100) : 0) + '%';

    const today = LP.todayStr();
    const list = LP.state.tasks.filter(t => {
      if (LP.ui.taskFilter === 'active') return !t.done;
      if (LP.ui.taskFilter === 'done') return t.done;
      return true;
    });

    const box = document.getElementById('todoListContainer');
    if (!box) return;
    box.innerHTML = list.length ? list.map(t => {
      const pBadge = t.priority === 'High' ? 'badge-red' : (t.priority === 'Medium' ? 'badge-amber' : 'badge-green');
      const isOverdue = !t.done && t.date && t.date < today;
      return `
        <div class="todo-row ${t.done ? 'done' : ''}">
          <input type="checkbox" class="todo-check" ${t.done ? 'checked' : ''} data-action="toggle-task" data-id="${LP.esc(t.id)}" aria-label="Toggle task" />
          <div style="flex:1; min-width:0;">
            <div class="todo-title ${LP.isArabic(t.title) ? 'rtl' : ''}" style="font-weight:700; font-size:14px;">${LP.esc(t.title)}</div>
            <div style="display:flex; gap:6px; margin-top:5px; flex-wrap:wrap; align-items:center;">
              <span class="badge ${pBadge}">${LP.esc(t.priority)}</span>
              <span class="badge badge-blue">${LP.esc(t.category)}</span>
              ${isOverdue ? '<span class="badge badge-red">Overdue</span>' : ''}
              <span style="font-size:11.5px; color:var(--text-muted); display:inline-flex; align-items:center; gap:3px;">
                ${LP.icon('calendar', 'icon-sm')} ${LP.esc(t.date || today)}${t.time ? ' • ' + LP.esc(t.time) : ''}
              </span>
            </div>
          </div>
          <div style="display:flex; gap:4px; flex-shrink:0;">
            <button type="button" class="btn btn-soft btn-xs" data-action="focus-task" data-id="${LP.esc(t.id)}" title="Focus with Pomodoro">${LP.icon('timer', 'icon-sm')}</button>
            <button type="button" class="btn btn-outline btn-xs" data-action="edit-task" data-id="${LP.esc(t.id)}" title="Edit task">${LP.icon('edit', 'icon-sm')}</button>
            <button type="button" class="btn btn-danger btn-xs" data-action="delete-task" data-id="${LP.esc(t.id)}" title="Delete task">${LP.icon('trash', 'icon-sm')}</button>
          </div>
        </div>
      `;
    }).join('') : '<div class="empty-state">No tasks in this view. Add a goal above!</div>';
  }
};

// ======================== DAILY HABITS & STREAKS ========================
LP.habits = {
  calcStreak(history = []) {
    const set = new Set(history);
    let streak = 0;
    let offset = set.has(LP.todayStr(0)) ? 0 : -1;
    while (set.has(LP.todayStr(offset))) {
      streak++;
      offset--;
    }
    return streak;
  },

  isDoneToday(habit) {
    return (habit.history || []).includes(LP.todayStr());
  },

  toggle(id) {
    const h = LP.state.habits.find(x => x.id === id);
    if (!h) return;
    const today = LP.todayStr();
    h.history = Array.isArray(h.history) ? h.history : [];
    if (h.history.includes(today)) {
      h.history = h.history.filter(d => d !== today);
    } else {
      h.history.push(today);
    }
    LP.saveState();
    this.render();
    LP.renderHome();
  },

  add() {
    const inp = document.getElementById('newHabitName');
    const name = (inp?.value || '').trim();
    if (!name) return LP.showToast('Enter a habit name');
    LP.state.habits.push({ id: 'hb_' + Date.now(), name, history: [] });
    inp.value = '';
    LP.saveState();
    this.render();
    LP.renderHome();
    LP.showToast('Habit added');
  },

  remove(id) {
    LP.state.habits = LP.state.habits.filter(h => h.id !== id);
    LP.saveState();
    this.render();
    LP.renderHome();
    LP.showToast('Habit removed');
  },

  render() {
    const box = document.getElementById('habitsContainer');
    if (!box) return;
    const list = LP.state.habits || [];
    box.innerHTML = list.length ? `
      <div class="habit-grid">
        ${list.map(h => {
          const checked = this.isDoneToday(h);
          const streak = this.calcStreak(h.history);
          return `
            <div class="habit-card ${checked ? 'checked' : ''}" data-action="toggle-habit" data-id="${LP.esc(h.id)}">
              <div class="habit-top">
                <span class="badge ${checked ? 'badge-green' : 'badge-blue'}">${checked ? 'Done' : 'Today'}</span>
                <button type="button" class="btn btn-outline btn-xs" style="padding:2px 5px; border:none;" data-action="delete-habit" data-id="${LP.esc(h.id)}" title="Remove habit">${LP.icon('close', 'icon-sm')}</button>
              </div>
              <div class="habit-name ${LP.isArabic(h.name) ? 'rtl' : ''}">${LP.esc(h.name)}</div>
              <div class="habit-streak">${LP.icon('flame', 'icon-sm')} ${streak} day streak</div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '<div class="empty-state">Add your first daily habit above!</div>';
  }
};

// ======================== POMODORO FOCUS TIMER ========================
LP.pomodoro = {
  durationSec: 25 * 60,
  remainingSec: 25 * 60,
  endAt: null,
  running: false,
  mode: 'Focus (25m)',
  taskLabel: '',
  notifId: null,
  intervalId: null,

  open(taskTitle = '') {
    if (taskTitle) this.taskLabel = taskTitle;
    this.render();
    LP.openDialog('pomodoroDialog');
  },

  setPreset(mins, label) {
    this.pause();
    this.durationSec = mins * 60;
    this.remainingSec = this.durationSec;
    this.mode = label;
    this.render();
  },

  async start() {
    if (this.running) return;
    if (this.remainingSec <= 0) this.remainingSec = this.durationSec;
    this.running = true;
    this.endAt = Date.now() + this.remainingSec * 1000;
    this.notifId = await LP.notify.scheduleAt(
      'Pomodoro Complete!',
      this.taskLabel ? `Finished focus block: ${this.taskLabel}` : `${this.mode} session complete — great work!`,
      new Date(this.endAt)
    );
    clearInterval(this.intervalId);
    this.intervalId = setInterval(() => this.tick(), 500);
    this.render();
  },

  async pause() {
    if (this.running && this.endAt) {
      this.remainingSec = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    }
    this.running = false;
    this.endAt = null;
    clearInterval(this.intervalId);
    if (this.notifId) {
      await LP.notify.cancel(this.notifId);
      this.notifId = null;
    }
    this.render();
  },

  async reset() {
    await this.pause();
    this.remainingSec = this.durationSec;
    this.render();
  },

  tick() {
    if (!this.running || !this.endAt) return;
    const left = Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000));
    this.remainingSec = left;
    if (left <= 0) {
      this.running = false;
      this.endAt = null;
      clearInterval(this.intervalId);
      if (this.durationSec >= 20 * 60) {
        const today = LP.todayStr();
        if (LP.state.pomodoro.date !== today) {
          LP.state.pomodoro = { date: today, sessions: 0 };
        }
        LP.state.pomodoro.sessions = (LP.state.pomodoro.sessions || 0) + 1;
        LP.saveState();
        LP.renderHome();
      }
      LP.showToast('Focus session complete!');
    }
    this.render();
  },

  render() {
    const mm = String(Math.floor(this.remainingSec / 60)).padStart(2, '0');
    const ss = String(this.remainingSec % 60).padStart(2, '0');
    const clockEl = document.getElementById('pomoClock');
    const phaseEl = document.getElementById('pomoPhase');
    const taskEl = document.getElementById('pomoTaskLabel');
    const ringEl = document.getElementById('pomoRingProgress');
    const btnToggle = document.getElementById('btnPomoToggle');
    const countEl = document.getElementById('pomoTodayCount');

    if (clockEl) clockEl.textContent = `${mm}:${ss}`;
    if (phaseEl) phaseEl.textContent = this.mode;
    if (taskEl) taskEl.textContent = this.taskLabel ? `Focusing on: ${this.taskLabel}` : 'Deep Work • Focused Mode';
    if (ringEl) {
      const r = 86;
      const circ = 2 * Math.PI * r;
      const progress = this.durationSec ? (1 - this.remainingSec / this.durationSec) : 0;
      ringEl.style.strokeDasharray = `${circ}`;
      ringEl.style.strokeDashoffset = `${circ * (1 - progress)}`;
    }
    if (btnToggle) {
      btnToggle.innerHTML = this.running ? `${LP.icon('clock', 'icon-sm')} Pause` : `${LP.icon('play', 'icon-sm')} Start Focus`;
    }
    if (countEl) {
      const sessions = LP.state.pomodoro?.date === LP.todayStr() ? (LP.state.pomodoro.sessions || 0) : 0;
      countEl.textContent = `${sessions} focus sessions today`;
    }
  }
};

// ======================== CALENDAR ========================
LP.calendar = {
  changeMonth(delta) {
    LP.ui.calDate.setMonth(LP.ui.calDate.getMonth() + delta);
    this.render();
  },

  selectDay(dateStr) {
    LP.ui.selectedCalDate = dateStr;
    this.render();
  },

  async addEvent() {
    const inp = document.getElementById('newEventTitle');
    const title = (inp?.value || '').trim();
    if (!title) return LP.showToast('Enter event title');
    const evTime = document.getElementById('newEventTime')?.value || '18:00';
    const notifId = await LP.notify.schedule('LifePulse Calendar Event', title, LP.ui.selectedCalDate, evTime, 10);
    LP.state.events.push({
      id: 'e_' + Date.now(),
      title,
      date: LP.ui.selectedCalDate,
      time: evTime,
      notifId
    });
    inp.value = '';
    LP.saveState();
    this.render();
    LP.renderHome();
    LP.showToast(notifId ? 'Event saved + 10-min reminder set' : 'Event saved');
  },

  async addMatch(home, away, league, time, date) {
    const mDate = date || LP.todayStr();
    const mTime = time || '20:00';
    const notifId = await LP.notify.schedule('Match Kickoff in 15 mins!', `${home} vs ${away} — ${league}`, mDate, mTime, 15);
    LP.state.events.push({
      id: 'em_' + Date.now(),
      title: `${home} vs ${away} (${league})`,
      date: mDate,
      time: mTime,
      notifId
    });
    LP.saveState();
    this.render();
    LP.showToast(notifId ? 'Match added + 15-min kickoff alert set' : 'Match added to Calendar');
  },

  async deleteEvent(id) {
    const ev = LP.state.events.find(e => e.id === id);
    if (ev?.notifId) await LP.notify.cancel(ev.notifId);
    LP.state.events = LP.state.events.filter(e => e.id !== id);
    LP.saveState();
    this.render();
    LP.renderHome();
    LP.showToast('Event removed');
  },

  render() {
    const grid = document.getElementById('calGrid');
    if (!grid) return;
    const y = LP.ui.calDate.getFullYear(), m = LP.ui.calDate.getMonth();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('calMonthTitle').textContent = `${monthNames[m]} ${y}`;

    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    let html = days.map(d => `<div class="cal-head">${d}</div>`).join('');

    for (let i = 0; i < firstDay; i++) html += '<div></div>';
    const tStr = LP.todayStr();

    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const hasItems = LP.state.events.some(e => e.date === dStr) || LP.state.tasks.some(t => t.date === dStr);
      const cls = ['cal-day', dStr === tStr ? 'today' : '', dStr === LP.ui.selectedCalDate ? 'selected' : ''].join(' ');
      html += `<button type="button" class="${cls}" data-action="cal-day" data-id="${dStr}">${d}${hasItems ? '<div class="cal-dots"><span class="cal-dot"></span></div>' : ''}</button>`;
    }
    grid.innerHTML = html;

    document.getElementById('calSelectedTitle').textContent = `Schedule for ${LP.ui.selectedCalDate}`;
    const dayEvents = LP.state.events.filter(e => e.date === LP.ui.selectedCalDate);
    const dayTasks = LP.state.tasks.filter(t => t.date === LP.ui.selectedCalDate);

    let listHtml = '';
    dayEvents.forEach(e => {
      listHtml += `
        <div class="todo-row">
          <span class="badge badge-blue">${LP.esc(e.time)}</span>
          <div style="flex:1; font-weight:700; font-size:13.5px;">${LP.esc(e.title)}</div>
          <button type="button" class="btn btn-danger btn-xs" data-action="delete-event" data-id="${LP.esc(e.id)}" title="Delete event">${LP.icon('trash', 'icon-sm')}</button>
        </div>
      `;
    });
    dayTasks.forEach(t => {
      listHtml += `
        <div class="todo-row ${t.done ? 'done' : ''}">
          <span class="badge badge-green">Task</span>
          <div style="flex:1; font-size:13.5px;">${LP.esc(t.title)}</div>
          ${t.time ? `<span style="font-size:11.5px; color:var(--text-muted);">${LP.esc(t.time)}</span>` : ''}
        </div>
      `;
    });
    document.getElementById('calEventsList').innerHTML = listHtml || '<div class="empty-state" style="padding:14px;">No events or tasks on this day.</div>';
  }
};
