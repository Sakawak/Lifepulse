// ======================== NATIVE CAPACITOR BRIDGE (NOTIFICATIONS, BACKUP, BACK BUTTON) ========================
window.LP = window.LP || {};

LP.isNative = function () {
  return Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
};

LP.notify = {
  async init() {
    const LN = window.Capacitor?.Plugins?.LocalNotifications;
    if (!LN) return;
    try {
      const perm = await LN.requestPermissions();
      if (perm.display === 'granted') {
        await LN.createChannel({
          id: 'lifepulse_alerts',
          name: 'LifePulse Reminders',
          description: 'Task, Calendar, Focus Timer & Football Match Reminders',
          importance: 5,
          visibility: 1,
          sound: 'default',
          vibration: true
        });
      }
    } catch (e) {}
  },

  async schedule(title, body, dateStr, timeStr, minutesBefore = 0) {
    let targetDate = null;
    if (dateStr && timeStr) {
      const cleanTime = String(timeStr).replace(/[^0-9:]/g, '').trim() || '09:00';
      const [hh, mm] = cleanTime.split(':').map(Number);
      const [yy, mo, dd] = String(dateStr).split('-').map(Number);
      if (yy && mo && dd) {
        targetDate = new Date(yy, mo - 1, dd, isNaN(hh) ? 9 : hh, isNaN(mm) ? 0 : mm, 0);
        if (minutesBefore > 0) targetDate = new Date(targetDate.getTime() - minutesBefore * 60000);
      }
    }
    if (!targetDate || targetDate.getTime() <= Date.now() + 2000) return null;
    return this.scheduleAt(title, body, targetDate);
  },

  async scheduleAt(title, body, targetDate) {
    if (!targetDate || targetDate.getTime() <= Date.now() + 1000) return null;
    const notifId = Math.floor(10000 + Math.random() * 2147000000);
    const LN = window.Capacitor?.Plugins?.LocalNotifications;
    if (!LN) return null;
    try {
      const perm = await LN.requestPermissions();
      if (perm.display !== 'granted') return null;
      await LN.schedule({
        notifications: [{
          id: notifId,
          title,
          body,
          channelId: 'lifepulse_alerts',
          schedule: { at: targetDate, allowWhileIdle: true },
          sound: 'default'
        }]
      });
      return notifId;
    } catch {
      return null;
    }
  },

  async cancel(notifId) {
    if (!notifId) return;
    const LN = window.Capacitor?.Plugins?.LocalNotifications;
    if (!LN) return;
    try {
      await LN.cancel({ notifications: [{ id: Number(notifId) }] });
    } catch {}
  },

  async testNow() {
    const LN = window.Capacitor?.Plugins?.LocalNotifications;
    if (LN) {
      try {
        const perm = await LN.requestPermissions();
        if (perm.display !== 'granted') {
          return LP.showToast('Allow Notifications in Android Settings first');
        }
        await LN.schedule({
          notifications: [{
            id: Math.floor(Math.random() * 2147483000),
            title: 'LifePulse v2.0 Active',
            body: 'إشعارات المهام، التقويم، البومودورو والمباريات شغالة بنجاح على موبايلك.',
            channelId: 'lifepulse_alerts',
            schedule: { at: new Date(Date.now() + 4000), allowWhileIdle: true }
          }]
        });
        LP.showToast('Test notification will arrive in 4 seconds');
      } catch (e) {
        LP.showToast('Notification error: ' + e.message);
      }
    } else if ('Notification' in window) {
      const p = await Notification.requestPermission();
      if (p === 'granted') {
        setTimeout(() => new Notification('LifePulse v2.0 Active', { body: 'Browser notifications working!' }), 3000);
        LP.showToast('Browser test notification in 3 seconds');
      } else {
        LP.showToast('Native notifications run inside the Android APK');
      }
    } else {
      LP.showToast('Native notifications run inside the Android APK');
    }
  }
};

// ======================== REAL ANDROID JSON BACKUP & RESTORE ========================
LP.backup = {
  buildPayload(includeApiKeys = false) {
    const copy = JSON.parse(JSON.stringify(LP.state));
    if (!includeApiKeys) {
      copy.apiKeys = Object.fromEntries(Object.keys(copy.apiKeys || {}).map(k => [k, '']));
      copy.keyStatus = {};
    }
    copy._meta = {
      app: 'LifePulse',
      version: LP.APP_VERSION,
      exportedAt: new Date().toISOString(),
      includesApiKeys: Boolean(includeApiKeys)
    };
    return JSON.stringify(copy, null, 2);
  },

  async exportJson({ includeApiKeys = false, mode = 'share' } = {}) {
    const jsonStr = this.buildPayload(includeApiKeys);
    const filename = `LifePulse_Backup_${LP.todayStr()}.json`;

    // Mode 1: Copy to Clipboard
    if (mode === 'copy') {
      try {
        await navigator.clipboard.writeText(jsonStr);
        LP.showToast('Backup JSON copied to clipboard');
        return true;
      } catch {
        const ta = document.createElement('textarea');
        ta.value = jsonStr;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        LP.showToast('Backup JSON copied to clipboard');
        return true;
      }
    }

    // Mode 2: Native Android via @capacitor/filesystem + @capacitor/share
    const FS = window.Capacitor?.Plugins?.Filesystem;
    const Share = window.Capacitor?.Plugins?.Share;

    if (FS && LP.isNative()) {
      try {
        if (mode === 'documents') {
          const res = await FS.writeFile({
            path: `LifePulse/${filename}`,
            data: jsonStr,
            directory: 'DOCUMENTS',
            encoding: 'utf8',
            recursive: true
          });
          LP.showToast(`Saved to Documents/LifePulse/${filename}`);
          return Boolean(res?.uri);
        }

        // Default: Write to Cache and launch native Android Share Sheet (Drive, Files, WhatsApp, Telegram...)
        const written = await FS.writeFile({
          path: filename,
          data: jsonStr,
          directory: 'CACHE',
          encoding: 'utf8'
        });

        if (Share && written?.uri) {
          await Share.share({
            title: 'LifePulse Backup',
            text: `LifePulse backup (${LP.todayStr()})`,
            url: written.uri,
            dialogTitle: 'Save or Share LifePulse Backup'
          });
          LP.showToast('Backup ready in Android Share Sheet');
          return true;
        }
      } catch (err) {
        console.warn('Native export fallback:', err);
        // Fallback: try Documents directly if Share was cancelled or unavailable
        if (err?.message && /cancel/i.test(err.message)) {
          LP.showToast('Share cancelled');
          return false;
        }
        try {
          await FS.writeFile({
            path: `LifePulse/${filename}`,
            data: jsonStr,
            directory: 'DOCUMENTS',
            encoding: 'utf8',
            recursive: true
          });
          LP.showToast(`Saved to Documents/LifePulse/${filename}`);
          return true;
        } catch (err2) {
          LP.showToast('Export failed: ' + (err2?.message || err?.message || 'Storage error'));
          return false;
        }
      }
    }

    // Mode 3: Web / Desktop Browser Download
    try {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1500);
      LP.showToast(`Downloaded ${filename}`);
      return true;
    } catch (e) {
      LP.showToast('Export failed: ' + e.message);
      return false;
    }
  },

  restoreFromText(rawText) {
    try {
      const data = JSON.parse(rawText);
      if (!data || typeof data !== 'object') throw new Error('Invalid JSON');
      // Keep current API keys if backup did not include them
      const backupHasKeys = data._meta?.includesApiKeys === true ||
        Object.values(data.apiKeys || {}).some(v => String(v || '').trim());
      const preservedKeys = backupHasKeys ? data.apiKeys : LP.state.apiKeys;
      LP.state = LP.mergeState({ ...data, apiKeys: preservedKeys });
      LP.saveState();
      if (typeof LP.renderAll === 'function') LP.renderAll();
      LP.showToast('Backup restored successfully');
      return true;
    } catch {
      LP.showToast('Invalid JSON backup file');
      return false;
    }
  },

  importFromFileEvent(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      LP.backup.restoreFromText(ev.target.result);
      LP.closeDialog('backupDialog');
    };
    reader.readAsText(file);
    e.target.value = '';
  }
};

// ======================== ANDROID HARDWARE BACK BUTTON ========================
LP.setupBackButton = function () {
  const CapApp = window.Capacitor?.Plugins?.App;
  if (!CapApp || typeof CapApp.addListener !== 'function') return;
  let lastBackPress = 0;
  CapApp.addListener('backButton', () => {
    const openDialog = document.querySelector('dialog[open]');
    if (openDialog) {
      openDialog.close();
      return;
    }
    if (LP.ui.currentView !== 'home') {
      LP.switchView('home');
      return;
    }
    const now = Date.now();
    if (now - lastBackPress < 1800) {
      CapApp.exitApp();
    } else {
      lastBackPress = now;
      LP.showToast('Press back again to exit LifePulse');
    }
  });
};
