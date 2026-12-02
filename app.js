(function () {
  'use strict';

  const RANGE_CONFIG = {
    '7d': { label: '一週內趨勢', days: 7, chartBucket: 'day', tableBucket: 'day', note: '每日早晚數值' },
    '4w': { label: '4週趨勢', days: 28, chartBucket: 'day', tableBucket: 'week', note: '圖表顯示每日數值，表格依週統計平均' },
    '3m': { label: '三個月趨勢', days: 90, chartBucket: 'week', tableBucket: 'week', note: '依每週統計早晚平均值' },
    '6m': { label: '半年趨勢', days: 180, chartBucket: 'week', tableBucket: 'month', note: '圖表依每週平均，表格依月份統計' },
    '1y': { label: '一年趨勢', days: 365, chartBucket: 'month', tableBucket: 'month', note: '依月份統計早晚平均值' }
  };

  const COLORS = {
    morning: '#2563eb',       // 藍色（早上）
    morningLight: '#60a5fa',
    evening: '#eab308',       // 黃色（晚上）
    eveningStroke: '#ca8a04', // 深黃以提高白底對比
    eveningLight: '#fde047'
  };

  // App State
  let records = [];
  let settings = {
    morningEnabled: true,
    eveningEnabled: true,
    morningTime: '08:00',
    eveningTime: '19:00',
    soundEnabled: true
  };
  let firedMap = {};
  let userName = '';
  let currentRange = '7d';
  let detailsGenerated = false;
  let snoozeUntil = 0;
  let dismissedBannerSlot = '';
  let activeRecognition = null;
  let latestTranscript = '';

  // DOM References
  const el = {
    userGreeting: document.getElementById('userGreeting'),
    storageBadge: document.getElementById('storageBadge'),
    clockDisplay: document.getElementById('clockDisplay'),
    nextReminderText: document.getElementById('nextReminderText'),
    morningCheckStatus: document.getElementById('morningCheckStatus'),
    morningLatestValue: document.getElementById('morningLatestValue'),
    morningLatestTime: document.getElementById('morningLatestTime'),
    eveningCheckStatus: document.getElementById('eveningCheckStatus'),
    eveningLatestValue: document.getElementById('eveningLatestValue'),
    eveningLatestTime: document.getElementById('eveningLatestTime'),

    toggleMorningReminder: document.getElementById('toggleMorningReminder'),
    toggleEveningReminder: document.getElementById('toggleEveningReminder'),
    toggleSoundReminder: document.getElementById('toggleSoundReminder'),
    morningTimeInput: document.getElementById('morningTimeInput'),
    eveningTimeInput: document.getElementById('eveningTimeInput'),

    missedBanner: document.getElementById('missedBanner'),
    missedBannerBadge: document.getElementById('missedBannerBadge'),
    missedBannerTitle: document.getElementById('missedBannerTitle'),
    missedBannerText: document.getElementById('missedBannerText'),
    btnBannerQuickLog: document.getElementById('btnBannerQuickLog'),
    btnBannerDismiss: document.getElementById('btnBannerDismiss'),

    btnNotificationPerm: document.getElementById('btnNotificationPerm'),
    btnTestReminder: document.getElementById('btnTestReminder'),
    btnExportExcel: document.getElementById('btnExportExcel'),
    btnExportExcelMobile: document.getElementById('btnExportExcelMobile'),

    bpForm: document.getElementById('bpForm'),
    formTitle: document.getElementById('formTitle'),
    editingId: document.getElementById('editingId'),
    btnVoiceInput: document.getElementById('btnVoiceInput'),
    btnCancelEdit: document.getElementById('btnCancelEdit'),
    btnSubmitForm: document.getElementById('btnSubmitForm'),
    inputDate: document.getElementById('inputDate'),
    timeMeridiemTag: document.getElementById('timeMeridiemTag'),
    inputHour: document.getElementById('inputHour'),
    inputMinute: document.getElementById('inputMinute'),
    btnMinUp: document.getElementById('btnMinUp'),
    btnMinDown: document.getElementById('btnMinDown'),
    inputSys: document.getElementById('inputSys'),
    inputDia: document.getElementById('inputDia'),
    inputPulse: document.getElementById('inputPulse'),
    inputNote: document.getElementById('inputNote'),
    liveCategoryPreview: document.getElementById('liveCategoryPreview'),
    formError: document.getElementById('formError'),
    btnLoadDemo: document.getElementById('btnLoadDemo'),
    btnClearAll: document.getElementById('btnClearAll'),

    rangeTabs: document.getElementById('rangeTabs'),
    trendSummaryStrip: document.getElementById('trendSummaryStrip'),
    bpTrendChart: document.getElementById('bpTrendChart'),
    bpChartWrapper: document.getElementById('bpChartWrapper'),
    bpChartScroll: document.getElementById('bpChartScroll'),
    bpChartTooltip: document.getElementById('bpChartTooltip'),
    bpChartEmptyState: document.getElementById('bpChartEmptyState'),
    pulseTrendChart: document.getElementById('pulseTrendChart'),
    pulseChartWrapper: document.getElementById('pulseChartWrapper'),
    pulseChartScroll: document.getElementById('pulseChartScroll'),
    pulseChartTooltip: document.getElementById('pulseChartTooltip'),
    pulseChartEmptyState: document.getElementById('pulseChartEmptyState'),
    trendGroupingNote: document.getElementById('trendGroupingNote'),
    trendTableBody: document.getElementById('trendTableBody'),

    filterSlot: document.getElementById('filterSlot'),
    filterRange: document.getElementById('filterRange'),
    filterSearch: document.getElementById('filterSearch'),
    btnGenerateDetails: document.getElementById('btnGenerateDetails'),
    recordsTableWrap: document.getElementById('recordsTableWrap'),
    recordsTableBody: document.getElementById('recordsTableBody'),
    recordsEmptyState: document.getElementById('recordsEmptyState'),
    recordsCountLabel: document.getElementById('recordsCountLabel'),

    reminderModal: document.getElementById('reminderModal'),
    modalBadge: document.getElementById('modalBadge'),
    modalTitle: document.getElementById('modalTitle'),
    modalDesc: document.getElementById('modalDesc'),
    btnModalLogNow: document.getElementById('btnModalLogNow'),
    btnModalSnooze: document.getElementById('btnModalSnooze'),
    btnModalClose: document.getElementById('btnModalClose'),

    voiceModal: document.getElementById('voiceModal'),
    voiceListenBadge: document.getElementById('voiceListenBadge'),
    voiceStatusText: document.getElementById('voiceStatusText'),
    voiceListeningBox: document.getElementById('voiceListeningBox'),
    voiceSlotsRow: document.getElementById('voiceSlotsRow'),
    voiceSlotVal0: document.getElementById('voiceSlotVal0'),
    voiceSlotVal1: document.getElementById('voiceSlotVal1'),
    voiceSlotVal2: document.getElementById('voiceSlotVal2'),
    voiceTranscript: document.getElementById('voiceTranscript'),
    btnVoiceStop: document.getElementById('btnVoiceStop'),
    btnVoiceRetry: document.getElementById('btnVoiceRetry'),
    btnVoiceCancel: document.getElementById('btnVoiceCancel'),

    nameModal: document.getElementById('nameModal'),
    nameForm: document.getElementById('nameForm'),
    inputUserName: document.getElementById('inputUserName'),
    nameError: document.getElementById('nameError'),

    mobileTabBar: document.getElementById('mobileTabBar'),

    toast: document.getElementById('toast')
  };

  // --- Utilities ---
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateStr(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function toDisplayDate(dateStr) {
    return dateStr.replace(/-/g, '/');
  }

  function toTimeStr(d) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function parseDateTime(dateStr, timeStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = (timeStr || '00:00').split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }

  function addDays(date, delta) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + delta);
    return d;
  }

  function generateId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // --- 12-Hour Time Picker Helpers (01~12 不重複, 00~59 不重複且循環) ---
  function populateTimeSelects(hourEl, minuteEl) {
    if (hourEl && hourEl.options.length === 0) {
      for (let h = 1; h <= 12; h++) {
        const opt = document.createElement('option');
        const val = pad2(h);
        opt.value = val;
        opt.textContent = val;
        hourEl.appendChild(opt);
      }
    }
    if (minuteEl && minuteEl.options.length === 0) {
      for (let m = 0; m <= 59; m++) {
        const opt = document.createElement('option');
        const val = pad2(m);
        opt.value = val;
        opt.textContent = val;
        minuteEl.appendChild(opt);
      }
    }
  }

  function stepSelectCircular(selectEl, delta) {
    const len = selectEl.options.length;
    if (!len) return;
    const nextIdx = (selectEl.selectedIndex + delta + len) % len;
    selectEl.selectedIndex = nextIdx;
  }

  function enableCircularSelect(selectEl) {
    if (!selectEl) return;
    selectEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        stepSelectCircular(selectEl, 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        stepSelectCircular(selectEl, -1);
      }
    });
    selectEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      stepSelectCircular(selectEl, e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
  }

  function to24HourTime(slot, hour12Str, minuteStr) {
    const h12 = Number(hour12Str) || 12;
    const mm = Number(minuteStr) || 0;
    let h24;
    if (slot === 'morning') {
      h24 = h12 === 12 ? 0 : h12;
    } else {
      h24 = h12 === 12 ? 12 : h12 + 12;
    }
    return `${pad2(h24)}:${pad2(mm)}`;
  }

  function from24HourTime(timeStr) {
    const [hhRaw, mmRaw] = (timeStr || '08:00').split(':').map(Number);
    const hh = Number.isFinite(hhRaw) ? hhRaw : 8;
    const mm = Number.isFinite(mmRaw) ? mmRaw : 0;
    const slot = hh < 12 ? 'morning' : 'evening';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return { slot, hour12: pad2(h12), minute: pad2(mm) };
  }

  function syncMeridiemTag(tagEl, slot) {
    if (!tagEl) return;
    if (slot === 'morning') {
      tagEl.textContent = '上午';
      tagEl.className = 'meridiem-tag morning';
    } else {
      tagEl.textContent = '下午';
      tagEl.className = 'meridiem-tag evening';
    }
  }

  function formatDisplayTime(timeStr) {
    const { slot, hour12, minute } = from24HourTime(timeStr);
    return `${slot === 'morning' ? '上午' : '下午'} ${hour12}:${minute}`;
  }

  // --- Digits-Only Field Enforcement ---
  function bindDigitsOnly(inputEl) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => {
      const normalized = inputEl.value
        .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
        .replace(/[^0-9]/g, '');
      if (inputEl.value !== normalized) {
        inputEl.value = normalized;
      }
    });
  }

  // --- Speech Number Extraction (supports Arabic, mixed, merged digits, Chinese numerals & homophones) ---
  function normalizeSpeechText(text) {
    if (!text) return '';
    return text
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/壹/g, '一')
      .replace(/貳/g, '二')
      .replace(/[參叁]/g, '三')
      .replace(/肆/g, '四')
      .replace(/伍/g, '五')
      .replace(/陸/g, '六')
      .replace(/柒/g, '七')
      .replace(/捌/g, '八')
      .replace(/玖/g, '九')
      .replace(/拾/g, '十')
      .replace(/佰/g, '百')
      .replace(/廿/g, '二十')
      .replace(/卅/g, '三十')
      // Taiwan Mandarin ASR homophones for 90, 94, 70, 40, etc.
      .replace(/(?:就是|酒時|舊時|久時|救世|舊式)/g, '九十')
      .replace(/其實/g, '七十')
      .replace(/事實/g, '四十')
      .replace(/([一二兩三四五六七八九\d])時/g, '$1十')
      .replace(/([十\d])[事死]/g, '$1四')
      .replace(/洞/g, '零')
      .replace(/拐/g, '七')
      .replace(/勾/g, '九');
  }

  function parseMixedNumeralSegment(token) {
    const digitMap = { '零': 0, '〇': 0, '一': 1, '二': 2, '兩': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
    if (!token) return [];

    // Pure digits or digit-by-digit Chinese without 百/十 (e.g. 113, 一一三 -> 113)
    if (!/[十百]/.test(token)) {
      if (/^\d+$/.test(token)) return [token];
      let digits = '';
      for (const ch of token) {
        if (/\d/.test(ch)) digits += ch;
        else if (digitMap[ch] !== undefined) digits += String(digitMap[ch]);
      }
      return digits ? [digits] : [];
    }

    const parts = token.match(/\d+|[零〇一二兩三四五六七八九十百]/g) || [];
    const results = [];
    let total = 0;
    let current = null;
    let hasHundred = false;
    let hasTen = false;
    let onesAfterUnit = false;

    const flush = () => {
      const val = total + (current || 0);
      if (val > 0) results.push(String(val));
      total = 0;
      current = null;
      hasHundred = false;
      hasTen = false;
      onesAfterUnit = false;
    };

    for (const part of parts) {
      if (/^\d+$/.test(part)) {
        if (hasHundred && !hasTen && current === null && part.length === 2) {
          // Handle e.g. "1百13" -> 113, "1百20" -> 120, "1百03" -> 103
          total += Number(part);
          hasTen = true;
          onesAfterUnit = true;
        } else if (part.length === 1) {
          if (onesAfterUnit || (current !== null && !hasHundred && !hasTen)) {
            flush();
          }
          current = Number(part);
          if (hasHundred || hasTen) onesAfterUnit = true;
        } else {
          flush();
          results.push(part);
        }
      } else if (digitMap[part] !== undefined) {
        if (onesAfterUnit || (current !== null && !hasHundred && !hasTen)) {
          flush();
        }
        current = digitMap[part];
        if (hasHundred || hasTen) onesAfterUnit = true;
      } else if (part === '百') {
        if (hasHundred || hasTen) {
          const carry = onesAfterUnit ? current : null;
          if (onesAfterUnit) current = null;
          flush();
          if (carry !== null) current = carry;
        }
        total += (current !== null ? current : 1) * 100;
        current = null;
        hasHundred = true;
        onesAfterUnit = false;
      } else if (part === '十') {
        if (hasTen) {
          const carry = onesAfterUnit ? current : null;
          if (onesAfterUnit) current = null;
          flush();
          if (carry !== null) current = carry;
        }
        total += (current !== null ? current : 1) * 10;
        current = null;
        hasTen = true;
        onesAfterUnit = false;
      }
    }
    flush();
    return results;
  }

  function splitMergedDigitChunks(tokens) {
    // Expand merged digits like "1138072" -> [113, 80, 72] or ["113", "8072"] -> [113, 80, 72]
    const expanded = [];
    for (const raw of tokens) {
      if (raw.length <= 3) {
        expanded.push(Number(raw));
        continue;
      }
      const needCount = Math.max(2, 3 - expanded.length);
      let splitFound = null;

      if (needCount === 3 && raw.length >= 6 && raw.length <= 9) {
        for (const l1 of [3, 2]) {
          for (const l2 of [2, 3]) {
            const l3 = raw.length - l1 - l2;
            if (l3 < 2 || l3 > 3) continue;
            const n1 = Number(raw.slice(0, l1));
            const n2 = Number(raw.slice(l1, l1 + l2));
            const n3 = Number(raw.slice(l1 + l2));
            if (n1 >= 60 && n1 <= 260 && n2 >= 30 && n2 <= 180 && n1 > n2 && n3 >= 30 && n3 <= 220) {
              splitFound = [n1, n2, n3];
              break;
            }
          }
          if (splitFound) break;
        }
      } else if (needCount === 2 && raw.length >= 4 && raw.length <= 6) {
        const sysKnown = expanded.length === 1 ? expanded[0] : 260;
        for (const l1 of [2, 3]) {
          const l2 = raw.length - l1;
          if (l2 < 2 || l2 > 3) continue;
          const n1 = Number(raw.slice(0, l1));
          const n2 = Number(raw.slice(l1));
          if (n1 >= 30 && n1 <= 180 && n1 < sysKnown && n2 >= 30 && n2 <= 220) {
            splitFound = [n1, n2];
            break;
          }
        }
      }

      if (splitFound) {
        expanded.push(...splitFound);
      } else {
        expanded.push(Number(raw));
      }
    }
    return expanded;
  }

  function mergeSplitSpokenFragments(nums) {
    // Merge pause-split fragments like "一百 一十三" -> [100, 13] -> [113], "八十 二" -> [80, 2] -> [82]
    const merged = [];
    for (let i = 0; i < nums.length; i++) {
      const cur = nums[i];
      const next = nums[i + 1];
      if (cur >= 100 && cur % 100 === 0 && next !== undefined && next > 0 && next < 30) {
        merged.push(cur + next);
        i++;
      } else if (cur >= 20 && cur < 100 && cur % 10 === 0 && next !== undefined && next > 0 && next < 10) {
        merged.push(cur + next);
        i++;
      } else {
        merged.push(cur);
      }
    }
    return merged;
  }

  function extractNumbersFromSpeech(transcript) {
    if (!transcript) return [];
    const normalized = normalizeSpeechText(transcript);
    const matches = normalized.match(/[\d零〇一二兩三四五六七八九十百]+/g) || [];
    const rawDigitTokens = [];
    for (const m of matches) {
      rawDigitTokens.push(...parseMixedNumeralSegment(m));
    }
    const expanded = splitMergedDigitChunks(rawDigitTokens).filter(n => Number.isFinite(n) && n > 0);
    return mergeSplitSpokenFragments(expanded);
  }

  function pickBestTranscriptFromResult(result, expectedCount = 3) {
    if (!result || result.length === 0) return '';
    let bestText = result[0].transcript || '';
    let bestScore = -1;
    for (let a = 0; a < result.length; a++) {
      const txt = result[a].transcript || '';
      const nums = extractNumbersFromSpeech(txt);
      let score = 0;
      if (expectedCount === 1) {
        const valid = nums.find(n => n >= 30 && n <= 260);
        if (valid !== undefined) score += 20;
        if (nums.length === 1) score += 5;
        if (/\d/.test(txt)) score += 2;
      } else {
        score = Math.min(3, nums.length) * 10;
        if (nums.length >= 2 && nums[0] >= 50 && nums[0] <= 260 && nums[1] >= 30 && nums[1] <= 180 && nums[0] > nums[1]) {
          score += 5;
        }
        if (nums.length >= 3 && nums[2] >= 30 && nums[2] <= 220) {
          score += 5;
        }
        if (/\d/.test(txt)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestText = txt;
      }
    }
    return bestText;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 3200);
  }

  function classifyBP(sys, dia) {
    if (sys < 90 || dia < 60) {
      return { label: '血壓偏低', cls: 'bp-low' };
    }
    if (sys >= 140 || dia >= 90) {
      return { label: '高血壓二期', cls: 'bp-high2' };
    }
    if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) {
      return { label: '高血壓一期', cls: 'bp-high1' };
    }
    if (sys >= 120 && sys <= 129 && dia < 80) {
      return { label: '血壓偏高', cls: 'bp-elevated' };
    }
    return { label: '正常血壓', cls: 'bp-normal' };
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // --- Storage (PWA: IndexedDB / Native App: Local SQLite) ---
  function sortRecordsInMemory() {
    records.sort((a, b) => (b.date + ' ' + b.time).localeCompare(a.date + ' ' + a.time));
  }

  function saveSettings() {
    window.BPStorage.saveSettings(settings).catch(() => {});
  }

  function markReminderFired(dateStr, slot) {
    firedMap[`${dateStr}_${slot}`] = true;
    window.BPStorage.saveFiredMap(firedMap).catch(() => {});
  }

  function wasReminderFired(dateStr, slot) {
    return !!firedMap[`${dateStr}_${slot}`];
  }

  // --- Sound & Notifications ---
  function playChime() {
    if (!settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 880]; // D5 -> A5 pleasant chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.18;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });
    } catch {
      // Audio playback blocked before user gesture
    }
  }

  function updateNotificationButton() {
    if (!('Notification' in window)) {
      el.btnNotificationPerm.textContent = '🔕 瀏覽器不支援推播';
      el.btnNotificationPerm.disabled = true;
      return;
    }
    if (Notification.permission === 'granted') {
      el.btnNotificationPerm.textContent = '🔔 系統提醒已開啟';
      el.btnNotificationPerm.classList.add('btn-outline');
    } else if (Notification.permission === 'denied') {
      el.btnNotificationPerm.textContent = '🔕 通知已被封鎖';
    } else {
      el.btnNotificationPerm.textContent = '🔔 開啟系統提醒';
    }
  }

  async function requestNotificationPermission() {
    if (!('Notification' in window)) {
      showToast('此瀏覽器不支援桌面推播，將使用頁面彈窗與提示音提醒。');
      return;
    }
    if (window.location.protocol === 'file:') {
      showToast('提示：若直接以檔案開啟，部分瀏覽器會限制推播；建議使用「啟動血壓App.bat」開啟完整提醒功能。');
    }
    try {
      const perm = await Notification.requestPermission();
      updateNotificationButton();
      if (perm === 'granted') {
        showToast('已開啟系統桌面提醒！每日 08:00 與 19:00 將準時通知您。');
        new Notification('血壓紀錄提醒已啟用', {
          body: `每日早上 ${settings.morningTime} 與晚上 ${settings.eveningTime} 將提醒您回報血壓。`
        });
      } else {
        showToast('未授予桌面推播權限，系統仍會在頁面內彈出提醒與提示音。');
      }
    } catch {
      showToast('目前環境無法啟用桌面推播，將使用頁面內提醒。');
    }
  }

  function sendSystemNotification(slot, title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, {
        body,
        tag: `bp-reminder-${slot}`,
        requireInteraction: true
      });
      n.onclick = () => {
        window.focus();
        openQuickLogForSlot(slot);
        n.close();
      };
    } catch {
      // Ignore notification failure
    }
  }

  function triggerReminderModal(slot, isTest = false) {
    const isMorning = slot === 'morning';
    const timeLabel = isMorning ? settings.morningTime : settings.eveningTime;
    el.modalBadge.className = `slot-pill ${isMorning ? 'slot-morning' : 'slot-evening'}`;
    el.modalBadge.textContent = isMorning
      ? `☀️ 早上 ${timeLabel} 血壓提醒${isTest ? '（測試）' : ''}`
      : `🌙 晚上 ${timeLabel} 血壓提醒${isTest ? '（測試）' : ''}`;
    el.modalTitle.textContent = isMorning ? '早安！該量測早上血壓囉' : '晚安！該量測晚上血壓囉';
    el.modalDesc.textContent = '請靜坐休息 5 分鐘後，量測並記錄您的收縮壓、舒張壓與心律。';
    el.reminderModal.dataset.slot = slot;
    el.reminderModal.classList.remove('hidden');

    playChime();
    sendSystemNotification(
      slot,
      el.modalTitle.textContent,
      `現在是${isMorning ? '早上' : '晚上'} ${timeLabel}，請回報收縮壓、舒張壓與心律。`
    );
  }

  function setMobilePage(page) {
    if (!page) return;
    document.body.setAttribute('data-active-page', page);
    if (el.mobileTabBar) {
      el.mobileTabBar.querySelectorAll('.mobile-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === page);
      });
    }
    if (page === 'bp-chart' || page === 'pulse-chart' || page === 'trend-table') {
      renderTrendSection();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openQuickLogForSlot(slot) {
    el.reminderModal.classList.add('hidden');
    setMobilePage('input');
    resetFormDefaults(slot);
    el.inputSys.focus();
    el.bpForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // --- Reminder Clock & Scheduler ---
  function getNextReminderInfo(now) {
    const candidates = [];
    const todayStr = toDateStr(now);
    const tomorrowStr = toDateStr(addDays(now, 1));

    if (settings.morningEnabled) {
      const mToday = parseDateTime(todayStr, settings.morningTime);
      candidates.push({
        slot: 'morning',
        label: `早上 ${settings.morningTime}`,
        time: mToday > now ? mToday : parseDateTime(tomorrowStr, settings.morningTime)
      });
    }
    if (settings.eveningEnabled) {
      const eToday = parseDateTime(todayStr, settings.eveningTime);
      candidates.push({
        slot: 'evening',
        label: `晚上 ${settings.eveningTime}`,
        time: eToday > now ? eToday : parseDateTime(tomorrowStr, settings.eveningTime)
      });
    }

    if (candidates.length === 0) {
      return null;
    }
    candidates.sort((a, b) => a.time - b.time);
    return candidates[0];
  }

  function checkRemindersTick() {
    const now = new Date();
    el.clockDisplay.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

    const next = getNextReminderInfo(now);
    if (!next) {
      el.nextReminderText.textContent = '提醒已全部關閉';
    } else {
      el.nextReminderText.textContent = `下次提醒：${next.label}`;
    }

    const todayStr = toDateStr(now);
    const hhmm = toTimeStr(now);

    // Check exact scheduled trigger
    const slots = [
      { key: 'morning', enabled: settings.morningEnabled, time: settings.morningTime },
      { key: 'evening', enabled: settings.eveningEnabled, time: settings.eveningTime }
    ];

    for (const s of slots) {
      if (!s.enabled) continue;
      if (hhmm === s.time && !wasReminderFired(todayStr, s.key)) {
        const alreadyLogged = records.some(r => r.date === todayStr && r.slot === s.key);
        markReminderFired(todayStr, s.key);
        if (!alreadyLogged) {
          triggerReminderModal(s.key, false);
        }
      }
    }

    // Check snooze wakeup
    if (snoozeUntil > 0 && Date.now() >= snoozeUntil) {
      const snoozeSlot = el.reminderModal.dataset.slot || 'morning';
      snoozeUntil = 0;
      triggerReminderModal(snoozeSlot, false);
    }

    // Update missed-slot gentle banner
    updateMissedBanner(now);
  }

  function updateMissedBanner(now) {
    const todayStr = toDateStr(now);
    const hasMorning = records.some(r => r.date === todayStr && r.slot === 'morning');
    const hasEvening = records.some(r => r.date === todayStr && r.slot === 'evening');

    const mTarget = parseDateTime(todayStr, settings.morningTime);
    const eTarget = parseDateTime(todayStr, settings.eveningTime);

    let pendingSlot = null;
    if (settings.eveningEnabled && now >= eTarget && !hasEvening) {
      pendingSlot = 'evening';
    } else if (settings.morningEnabled && now >= mTarget && !hasMorning) {
      pendingSlot = 'morning';
    }

    if (!pendingSlot || dismissedBannerSlot === `${todayStr}_${pendingSlot}`) {
      el.missedBanner.classList.add('hidden');
      return;
    }

    const isMorning = pendingSlot === 'morning';
    el.missedBanner.classList.remove('hidden', 'evening-mode');
    if (!isMorning) el.missedBanner.classList.add('evening-mode');

    el.missedBannerBadge.className = `slot-badge ${isMorning ? 'slot-morning' : 'slot-evening'}`;
    el.missedBannerBadge.textContent = isMorning ? '☀️ 早上未紀錄' : '🌙 晚上未紀錄';
    el.missedBannerTitle.textContent = isMorning
      ? `今日早上（${settings.morningTime}）尚未完成血壓回報`
      : `今日晚上（${settings.eveningTime}）尚未完成血壓回報`;
    el.missedBannerText.textContent = '建議現在花 1 分鐘量測並儲存，讓早晚趨勢更完整。';
    el.missedBanner.dataset.slot = pendingSlot;
  }

  // --- Form Logic ---
  function validateBPFields({ date, time, sys, dia, pulse }) {
    if (!date || !time) return '請填寫完整的日期（年/月/日）與時間。';
    if (!Number.isFinite(sys) || sys < 50 || sys > 260) return '收縮壓請輸入 50 至 260 之間的數值。';
    if (!Number.isFinite(dia) || dia < 30 || dia > 180) return '舒張壓請輸入 30 至 180 之間的數值。';
    if (!Number.isFinite(pulse) || pulse < 30 || pulse > 220) return '心律請輸入 30 至 220 bpm 之間的數值。';
    return null;
  }

  function resetFormDefaults(forcedSlot) {
    const now = new Date();
    el.editingId.value = '';
    el.formTitle.textContent = '新增血壓回報紀錄';
    el.btnSubmitForm.textContent = '💾 儲存紀錄';
    el.btnCancelEdit.classList.add('hidden');

    const parsed = from24HourTime(toTimeStr(now));
    const slot = forcedSlot || parsed.slot;

    el.inputDate.value = toDateStr(now);
    el.inputHour.value = parsed.hour12;
    el.inputMinute.value = parsed.minute;

    const radio = el.bpForm.querySelector(`input[name="slot"][value="${slot}"]`);
    if (radio) radio.checked = true;
    syncMeridiemTag(el.timeMeridiemTag, slot);

    el.inputSys.value = '';
    el.inputDia.value = '';
    el.inputPulse.value = '';
    el.inputNote.value = '';
    el.formError.classList.add('hidden');
    el.liveCategoryPreview.classList.add('hidden');
  }

  function updateLivePreview() {
    const sys = Number(el.inputSys.value);
    const dia = Number(el.inputDia.value);
    if (!sys || !dia || dia < sys) {
      el.liveCategoryPreview.classList.add('hidden');
      return;
    }
    el.liveCategoryPreview.className = 'bp-preview bp-warn';
    el.liveCategoryPreview.textContent = '⚠️ 提醒：舒張壓高於或等於收縮壓，請確認數值是否輸入顛倒（仍可儲存）';
    el.liveCategoryPreview.classList.remove('hidden');
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    el.formError.classList.add('hidden');

    const slot = el.bpForm.querySelector('input[name="slot"]:checked')?.value || 'morning';
    const date = el.inputDate.value;
    const time = to24HourTime(slot, el.inputHour.value, el.inputMinute.value);
    const sys = Number(el.inputSys.value);
    const dia = Number(el.inputDia.value);
    const pulse = Number(el.inputPulse.value);
    const note = el.inputNote.value.trim();

    const err = validateBPFields({ date, time, sys, dia, pulse });
    if (err) return showFormError(err);

    const editId = el.editingId.value;
    let targetRecord;
    if (editId) {
      const idx = records.findIndex(r => r.id === editId);
      if (idx !== -1) {
        targetRecord = { ...records[idx], date, time, slot, sys, dia, pulse, note };
        records[idx] = targetRecord;
      }
    } else {
      targetRecord = {
        id: generateId(),
        date,
        time,
        slot,
        sys,
        dia,
        pulse,
        note,
        createdAt: new Date().toISOString()
      };
      records.push(targetRecord);
    }

    try {
      if (targetRecord) await window.BPStorage.saveRecord(targetRecord);
      sortRecordsInMemory();
      resetFormDefaults();
      renderAll();
      if (dia >= sys) {
        showToast('⚠️ 已儲存紀錄（提醒：舒張壓高於或等於收縮壓，如需修改可至明細編輯）');
      } else {
        showToast(editId ? '已更新血壓紀錄！' : `已儲存${slot === 'morning' ? '早上' : '晚上'}血壓紀錄！`);
      }
    } catch {
      showFormError('儲存失敗，請確認瀏覽器或本機資料庫權限。');
    }
  }

  function showFormError(msg) {
    el.formError.textContent = msg;
    el.formError.classList.remove('hidden');
  }

  function startEditRecord(id) {
    const rec = records.find(r => r.id === id);
    if (!rec) return;
    setMobilePage('input');
    el.editingId.value = rec.id;
    el.formTitle.textContent = '編輯血壓紀錄';
    el.btnSubmitForm.textContent = '✅ 更新紀錄';
    el.btnCancelEdit.classList.remove('hidden');

    const parsed = from24HourTime(rec.time);
    const radio = el.bpForm.querySelector(`input[name="slot"][value="${rec.slot}"]`);
    if (radio) radio.checked = true;
    syncMeridiemTag(el.timeMeridiemTag, rec.slot);

    el.inputDate.value = rec.date;
    el.inputHour.value = parsed.hour12;
    el.inputMinute.value = parsed.minute;
    el.inputSys.value = rec.sys;
    el.inputDia.value = rec.dia;
    el.inputPulse.value = rec.pulse;
    el.inputNote.value = rec.note || '';
    updateLivePreview();
    el.bpForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function deleteRecord(id) {
    const rec = records.find(r => r.id === id);
    if (!rec) return;
    if (!confirm(`確定要刪除 ${toDisplayDate(rec.date)} ${formatDisplayTime(rec.time)}（${rec.slot === 'morning' ? '早上' : '晚上'}）的紀錄嗎？`)) {
      return;
    }
    try {
      await window.BPStorage.deleteRecord(id);
      records = records.filter(r => r.id !== id);
      if (el.editingId.value === id) resetFormDefaults();
      renderAll();
      showToast('已刪除該筆紀錄。');
    } catch {
      showToast('刪除紀錄失敗。');
    }
  }

  // --- Today's Status Cards ---
  function renderTodayStatus() {
    const todayStr = toDateStr(new Date());
    const todayMorning = records.filter(r => r.date === todayStr && r.slot === 'morning');
    const todayEvening = records.filter(r => r.date === todayStr && r.slot === 'evening');

    if (todayMorning.length > 0) {
      const latest = todayMorning[0];
      el.morningCheckStatus.textContent = '今日已完成';
      el.morningCheckStatus.className = 'check-badge done';
      el.morningLatestValue.innerHTML = `${latest.sys} / ${latest.dia} <small>mmHg</small> · ${latest.pulse} <small>bpm</small>`;
      el.morningLatestTime.textContent = `回報時間：${toDisplayDate(latest.date)} ${formatDisplayTime(latest.time)}`;
    } else {
      el.morningCheckStatus.textContent = '尚未紀錄';
      el.morningCheckStatus.className = 'check-badge pending';
      el.morningLatestValue.innerHTML = `-- / -- <small>mmHg</small> · -- <small>bpm</small>`;
      el.morningLatestTime.textContent = '今日尚無早上量測紀錄';
    }

    if (todayEvening.length > 0) {
      const latest = todayEvening[0];
      el.eveningCheckStatus.textContent = '今日已完成';
      el.eveningCheckStatus.className = 'check-badge done';
      el.eveningLatestValue.innerHTML = `${latest.sys} / ${latest.dia} <small>mmHg</small> · ${latest.pulse} <small>bpm</small>`;
      el.eveningLatestTime.textContent = `回報時間：${toDisplayDate(latest.date)} ${formatDisplayTime(latest.time)}`;
    } else {
      el.eveningCheckStatus.textContent = '尚未紀錄';
      el.eveningCheckStatus.className = 'check-badge pending';
      el.eveningLatestValue.innerHTML = `-- / -- <small>mmHg</small> · -- <small>bpm</small>`;
      el.eveningLatestTime.textContent = '今日尚無晚上量測紀錄';
    }
  }

  // --- Trend Bucketing & Aggregation ---
  function filterRecordsByDays(days) {
    const today = new Date();
    const startDate = addDays(today, -(days - 1));
    const startStr = toDateStr(startDate);
    const endStr = toDateStr(today);
    return {
      startDate,
      endDate: today,
      items: records.filter(r => r.date >= startStr && r.date <= endStr)
    };
  }

  function avgStats(list) {
    if (!list || list.length === 0) return null;
    const sum = list.reduce((acc, r) => {
      acc.sys += r.sys;
      acc.dia += r.dia;
      acc.pulse += r.pulse;
      return acc;
    }, { sys: 0, dia: 0, pulse: 0 });
    const count = list.length;
    return {
      sys: Math.round(sum.sys / count),
      dia: Math.round(sum.dia / count),
      pulse: Math.round(sum.pulse / count),
      count
    };
  }

  function buildBuckets(rangeKey, mode) {
    const cfg = RANGE_CONFIG[rangeKey];
    const { startDate, endDate, items } = filterRecordsByDays(cfg.days);
    const bucketType = mode === 'chart' ? cfg.chartBucket : cfg.tableBucket;
    const isChart = mode === 'chart';
    const today = new Date();
    const todayKey = toDateStr(today);

    const effectiveStart = isChart ? addDays(startDate, -7) : startDate;
    const effectiveEnd = isChart ? addDays(endDate, 7) : endDate;
    const effectiveStartStr = toDateStr(effectiveStart);
    const effectiveEndStr = toDateStr(effectiveEnd);
    const scopedItems = isChart
      ? records.filter(r => r.date >= effectiveStartStr && r.date <= effectiveEndStr)
      : items;

    const buckets = [];
    let todayIdx = -1;

    if (bucketType === 'day') {
      const totalDays = isChart ? cfg.days + 14 : cfg.days;
      for (let i = 0; i < totalDays; i++) {
        const d = addDays(effectiveStart, i);
        const key = toDateStr(d);
        const label = `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
        const fullLabel = toDisplayDate(key);
        const dayItems = scopedItems.filter(r => r.date === key);
        if (key === todayKey) todayIdx = buckets.length;
        buckets.push({
          key,
          label,
          fullLabel,
          morning: avgStats(dayItems.filter(r => r.slot === 'morning')),
          evening: avgStats(dayItems.filter(r => r.slot === 'evening'))
        });
      }
    } else if (bucketType === 'week') {
      let cursor = new Date(effectiveStart);
      let weekIndex = 1;
      while (cursor <= effectiveEnd) {
        const wEnd = addDays(cursor, 6);
        const actualEnd = wEnd > effectiveEnd ? effectiveEnd : wEnd;
        const sKey = toDateStr(cursor);
        const eKey = toDateStr(actualEnd);
        const wItems = scopedItems.filter(r => r.date >= sKey && r.date <= eKey);
        if (todayKey >= sKey && todayKey <= eKey) todayIdx = buckets.length;
        buckets.push({
          key: `${sKey}_${eKey}`,
          label: `${pad2(cursor.getMonth() + 1)}/${pad2(cursor.getDate())}`,
          fullLabel: `第${weekIndex}週 (${pad2(cursor.getMonth() + 1)}/${pad2(cursor.getDate())}~${pad2(actualEnd.getMonth() + 1)}/${pad2(actualEnd.getDate())})`,
          morning: avgStats(wItems.filter(r => r.slot === 'morning')),
          evening: avgStats(wItems.filter(r => r.slot === 'evening'))
        });
        cursor = addDays(cursor, 7);
        weekIndex++;
      }
    } else {
      // month buckets (for chart, include leading -1 week and trailing +1 week timeline)
      if (isChart) {
        const preEnd = addDays(startDate, -1);
        const sKey = toDateStr(effectiveStart);
        const eKey = toDateStr(preEnd);
        const preItems = scopedItems.filter(r => r.date >= sKey && r.date <= eKey);
        buckets.push({
          key: `${sKey}_${eKey}`,
          label: `${pad2(effectiveStart.getMonth() + 1)}/${pad2(effectiveStart.getDate())}`,
          fullLabel: `前1週 (${toDisplayDate(sKey)}~${toDisplayDate(eKey)})`,
          morning: avgStats(preItems.filter(r => r.slot === 'morning')),
          evening: avgStats(preItems.filter(r => r.slot === 'evening'))
        });
      }

      const startMonth = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
      const endMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
      const currentYm = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}`;
      let cursor = new Date(startMonth);
      while (cursor <= endMonth) {
        const ym = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}`;
        const mItems = items.filter(r => r.date.startsWith(ym));
        if (ym === currentYm) todayIdx = buckets.length;
        buckets.push({
          key: ym,
          label: `${cursor.getFullYear()}/${pad2(cursor.getMonth() + 1)}`,
          fullLabel: `${cursor.getFullYear()}年${pad2(cursor.getMonth() + 1)}月`,
          morning: avgStats(mItems.filter(r => r.slot === 'morning')),
          evening: avgStats(mItems.filter(r => r.slot === 'evening'))
        });
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      }

      if (isChart) {
        const postStart = addDays(endDate, 1);
        const sKey = toDateStr(postStart);
        const eKey = toDateStr(effectiveEnd);
        const postItems = scopedItems.filter(r => r.date >= sKey && r.date <= eKey);
        buckets.push({
          key: `${sKey}_${eKey}`,
          label: `${pad2(effectiveEnd.getMonth() + 1)}/${pad2(effectiveEnd.getDate())}`,
          fullLabel: `後1週 (${toDisplayDate(sKey)}~${toDisplayDate(eKey)})`,
          morning: avgStats(postItems.filter(r => r.slot === 'morning')),
          evening: avgStats(postItems.filter(r => r.slot === 'evening'))
        });
      }
    }

    return { buckets, items: scopedItems, todayIdx };
  }

  // --- Trend Summary & SVG Chart ---
  function renderTrendSection() {
    const cfg = RANGE_CONFIG[currentRange];
    el.trendGroupingNote.textContent = `${cfg.label} · ${cfg.note}（圖表時間軸含前+後一週）`;

    const { buckets: chartBuckets, items: chartItems, todayIdx } = buildBuckets(currentRange, 'chart');
    const { buckets: tableBuckets, items } = buildBuckets(currentRange, 'table');

    const morningAll = avgStats(items.filter(r => r.slot === 'morning'));
    const eveningAll = avgStats(items.filter(r => r.slot === 'evening'));

    el.trendSummaryStrip.innerHTML = `
      <div class="summary-box morning-box">
        <div class="summary-label">☀️ 早上平均血壓（藍）</div>
        <div class="summary-value">${morningAll ? `${morningAll.sys} / ${morningAll.dia} mmHg` : '-- / --'}</div>
      </div>
      <div class="summary-box morning-box">
        <div class="summary-label">☀️ 早上平均心律（${morningAll ? morningAll.count : 0}筆）</div>
        <div class="summary-value">${morningAll ? `${morningAll.pulse} bpm` : '--'}</div>
      </div>
      <div class="summary-box evening-box">
        <div class="summary-label">🌙 晚上平均血壓（黃）</div>
        <div class="summary-value">${eveningAll ? `${eveningAll.sys} / ${eveningAll.dia} mmHg` : '-- / --'}</div>
      </div>
      <div class="summary-box evening-box">
        <div class="summary-label">🌙 晚上平均心律（${eveningAll ? eveningAll.count : 0}筆）</div>
        <div class="summary-value">${eveningAll ? `${eveningAll.pulse} bpm` : '--'}</div>
      </div>
    `;

    const hasChartData = chartItems.length > 0;
    renderSingleTrendChart({
      svg: el.bpTrendChart,
      wrapper: el.bpChartWrapper,
      scrollEl: el.bpChartScroll,
      tooltip: el.bpChartTooltip,
      emptyEl: el.bpChartEmptyState,
      buckets: chartBuckets,
      hasData: hasChartData,
      todayIdx,
      mode: 'bp'
    });
    renderSingleTrendChart({
      svg: el.pulseTrendChart,
      wrapper: el.pulseChartWrapper,
      scrollEl: el.pulseChartScroll,
      tooltip: el.pulseChartTooltip,
      emptyEl: el.pulseChartEmptyState,
      buckets: chartBuckets,
      hasData: hasChartData,
      todayIdx,
      mode: 'pulse'
    });
    renderTrendTable(tableBuckets);
  }

  function isMobileChartView() {
    return window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024);
  }

  function getChartViewportConfig(mode, bucketCount, scrollEl) {
    const isMobile = isMobileChartView();
    const measuredW = scrollEl ? Math.floor(scrollEl.clientWidth) : 0;
    const fallbackW = isMobile ? Math.max(280, window.innerWidth - 56) : 820;
    const containerW = measuredW > 120 ? measuredW : fallbackW;

    if (isMobile) {
      const pointStep = 50;
      const neededW = bucketCount * pointStep + 72;
      const isOverflow = neededW > containerW + 2;
      const W = isOverflow ? neededW : containerW;
      const H = mode === 'bp' ? 300 : 250;
      return {
        isMobile: true,
        isOverflow,
        W,
        H,
        pad: { top: 28, right: 20, bottom: 38, left: 46 },
        axisFont: 12,
        guideFont: 11,
        legendFont: 12,
        todayFont: 11,
        pointR: 4.5,
        pointDiaR: 4
      };
    }

    const pointStep = 44;
    const neededW = bucketCount * pointStep + 80;
    const isOverflow = neededW > containerW + 2;
    const W = isOverflow ? neededW : containerW;
    const H = mode === 'bp' ? 320 : 260;
    return {
      isMobile: false,
      isOverflow,
      W,
      H,
      pad: { top: 28, right: 24, bottom: 40, left: 50 },
      axisFont: 12,
      guideFont: 11,
      legendFont: 12,
      todayFont: 11,
      pointR: 4,
      pointDiaR: 3.5
    };
  }

  function renderSingleTrendChart({ svg, wrapper, scrollEl, tooltip, emptyEl, buckets, hasData, todayIdx, mode }) {
    svg.innerHTML = '';
    tooltip.classList.add('hidden');

    if (!hasData) {
      svg.classList.add('hidden');
      if (scrollEl) scrollEl.classList.remove('is-scrollable');
      emptyEl.classList.remove('hidden');
      return;
    }

    svg.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    const cfg = getChartViewportConfig(mode, buckets.length, scrollEl);
    const { W, H, pad, isOverflow, axisFont, guideFont, legendFont, todayFont, pointR, pointDiaR } = cfg;

    // 1:1 SVG-to-CSS pixel sizing so Web and Mobile fonts always match page typography
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.width = `${W}px`;
    svg.style.minWidth = `${W}px`;
    svg.style.height = `${H}px`;
    if (scrollEl) {
      scrollEl.classList.toggle('is-scrollable', isOverflow);
    }

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Determine Y domain based on mode ('bp' or 'pulse')
    const values = [];
    for (const b of buckets) {
      for (const slot of ['morning', 'evening']) {
        const s = b[slot];
        if (!s) continue;
        if (mode === 'bp') {
          values.push(s.sys, s.dia);
        } else {
          values.push(s.pulse);
        }
      }
    }

    let minY = values.length ? Math.min(...values) : 60;
    let maxY = values.length ? Math.max(...values) : 140;
    if (mode === 'bp') {
      minY = Math.min(50, Math.floor((minY - 10) / 10) * 10);
      maxY = Math.max(150, Math.ceil((maxY + 10) / 10) * 10);
    } else {
      minY = Math.min(50, Math.floor((minY - 10) / 10) * 10);
      maxY = Math.max(110, Math.ceil((maxY + 10) / 10) * 10);
    }

    const xAt = (idx) => {
      if (buckets.length <= 1) return pad.left + plotW / 2;
      return pad.left + (idx / (buckets.length - 1)) * plotW;
    };
    const yAt = (val) => {
      return pad.top + ((maxY - val) / Math.max(1, maxY - minY)) * plotH;
    };

    const ns = 'http://www.w3.org/2000/svg';
    const createSvgEl = (tag, attrs) => {
      const node = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
      return node;
    };

    // Grid lines (5 ticks)
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = Math.round(minY + ((maxY - minY) * i) / ticks);
      const y = yAt(v);
      svg.appendChild(createSvgEl('line', {
        x1: pad.left, y1: y, x2: W - pad.right, y2: y,
        stroke: '#e2e8f0', 'stroke-width': 1
      }));
      const txt = createSvgEl('text', {
        x: pad.left - 8, y: y + 4,
        'text-anchor': 'end', fill: '#64748b', 'font-size': axisFont
      });
      txt.textContent = v;
      svg.appendChild(txt);
    }

    // Reference threshold guide lines
    const guides = mode === 'bp'
      ? [
          { val: 120, label: '正常收縮 120', color: '#16a34a' },
          { val: 140, label: '高血壓 140', color: '#dc2626' },
          { val: 80, label: '正常舒張 80', color: '#0284c7' }
        ]
      : [
          { val: 60, label: '靜息心律下限 60', color: '#0284c7' },
          { val: 100, label: '靜息心律上限 100', color: '#d97706' }
        ];

    for (const g of guides) {
      if (g.val < minY || g.val > maxY) continue;
      const y = yAt(g.val);
      svg.appendChild(createSvgEl('line', {
        x1: pad.left, y1: y, x2: W - pad.right, y2: y,
        stroke: g.color, 'stroke-width': 1, 'stroke-dasharray': '5 4', opacity: 0.55
      }));
      const lbl = createSvgEl('text', {
        x: W - pad.right - 2, y: y - 4,
        'text-anchor': 'end', fill: g.color, 'font-size': guideFont, opacity: 0.85
      });
      lbl.textContent = g.label;
      svg.appendChild(lbl);
    }

    // X-axis labels (spaced to prevent label collision)
    const maxLabels = Math.max(6, Math.floor(plotW / 54));
    const step = Math.max(1, Math.ceil(buckets.length / maxLabels));
    buckets.forEach((b, idx) => {
      if (idx % step !== 0 && idx !== buckets.length - 1 && idx !== todayIdx) return;
      const x = xAt(idx);
      const txt = createSvgEl('text', {
        x, y: H - 12,
        'text-anchor': 'middle',
        fill: idx === todayIdx ? '#0f172a' : '#64748b',
        'font-weight': idx === todayIdx ? '700' : '400',
        'font-size': axisFont
      });
      txt.textContent = b.label;
      svg.appendChild(txt);
    });

    // Today vertical marker line separating past/selected range from +1 week lookahead
    if (todayIdx >= 0 && todayIdx < buckets.length) {
      const tx = xAt(todayIdx);
      svg.appendChild(createSvgEl('line', {
        x1: tx, y1: pad.top, x2: tx, y2: H - pad.bottom,
        stroke: '#475569', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: 0.65
      }));
      const tLbl = createSvgEl('text', {
        x: tx + 4, y: pad.top + 13,
        'text-anchor': 'start', fill: '#334155', 'font-size': todayFont, 'font-weight': '700'
      });
      tLbl.textContent = '今日';
      svg.appendChild(tLbl);
    }

    // Helper to draw a series path + points
    const drawSeries = (slot, field, color, dashed, radius) => {
      let pathD = '';
      const pts = [];
      buckets.forEach((b, idx) => {
        const stats = b[slot];
        if (!stats) return;
        const val = stats[field];
        const x = xAt(idx);
        const y = yAt(val);
        pts.push({ x, y, val, idx });
        pathD += (pathD === '' ? `M ${x} ${y}` : ` L ${x} ${y}`);
      });

      if (pts.length > 1) {
        const pathAttrs = {
          d: pathD,
          fill: 'none',
          stroke: color,
          'stroke-width': dashed ? 2 : 2.6,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        };
        if (dashed) pathAttrs['stroke-dasharray'] = '5 4';
        svg.appendChild(createSvgEl('path', pathAttrs));
      }

      for (const pt of pts) {
        svg.appendChild(createSvgEl('circle', {
          cx: pt.x, cy: pt.y, r: radius,
          fill: dashed ? '#ffffff' : color,
          stroke: color,
          'stroke-width': 2
        }));
      }
    };

    // Draw lines: Blue for Morning, Yellow/Amber for Evening
    if (mode === 'bp') {
      drawSeries('morning', 'sys', COLORS.morning, false, pointR);
      drawSeries('morning', 'dia', COLORS.morning, true, pointDiaR);
      drawSeries('evening', 'sys', COLORS.eveningStroke, false, pointR);
      drawSeries('evening', 'dia', COLORS.eveningStroke, true, pointDiaR);
    } else {
      drawSeries('morning', 'pulse', COLORS.morning, false, pointR);
      drawSeries('evening', 'pulse', COLORS.eveningStroke, false, pointR);
    }

    // Legend note inside SVG top-left
    const note = createSvgEl('text', {
      x: pad.left + 4, y: 16, fill: '#475569', 'font-size': legendFont
    });
    note.textContent = mode === 'bp'
      ? '實線：收縮壓 ｜ 虛線：舒張壓 ｜ 藍：早上 ｜ 黃：晚上'
      : '心律 (bpm) ｜ 藍：早上 ｜ 黃：晚上';
    svg.appendChild(note);

    // Interactive hover columns
    const hoverLine = createSvgEl('line', {
      x1: 0, y1: pad.top, x2: 0, y2: H - pad.bottom,
      stroke: '#94a3b8', 'stroke-width': 1, 'stroke-dasharray': '3 3',
      class: 'hidden'
    });
    svg.appendChild(hoverLine);

    const colWidth = buckets.length > 1 ? plotW / (buckets.length - 1) : plotW;
    buckets.forEach((b, idx) => {
      if (!b.morning && !b.evening) return;
      const cx = xAt(idx);
      const rect = createSvgEl('rect', {
        x: Math.max(pad.left, cx - colWidth / 2),
        y: pad.top,
        width: Math.max(12, colWidth),
        height: plotH,
        fill: 'transparent',
        style: 'cursor: crosshair'
      });

      const showPointTooltip = () => {
        hoverLine.setAttribute('x1', String(cx));
        hoverLine.setAttribute('x2', String(cx));
        hoverLine.classList.remove('hidden');

        const mTxt = b.morning
          ? (mode === 'bp'
              ? `<span style="color:#93c5fd">☀️ 早上：</span>${b.morning.sys}/${b.morning.dia} mmHg`
              : `<span style="color:#93c5fd">☀️ 早上：</span>${b.morning.pulse} bpm`)
          : `<span style="color:#94a3b8">☀️ 早上：無紀錄</span>`;
        const eTxt = b.evening
          ? (mode === 'bp'
              ? `<span style="color:#fde047">🌙 晚上：</span>${b.evening.sys}/${b.evening.dia} mmHg`
              : `<span style="color:#fde047">🌙 晚上：</span>${b.evening.pulse} bpm`)
          : `<span style="color:#94a3b8">🌙 晚上：無紀錄</span>`;

        tooltip.innerHTML = `<strong>${escapeHtml(b.fullLabel)}</strong><br/>${mTxt}<br/>${eTxt}`;
        tooltip.classList.remove('hidden');

        const svgRect = svg.getBoundingClientRect();
        const wrapRect = wrapper.getBoundingClientRect();
        const px = (cx / W) * svgRect.width + (svgRect.left - wrapRect.left);
        const maxLeft = Math.max(8, wrapRect.width - tooltip.offsetWidth - 8);
        const rawLeft = px > wrapRect.width * 0.6 ? px - tooltip.offsetWidth - 12 : px + 12;
        tooltip.style.left = `${Math.min(maxLeft, Math.max(8, rawLeft))}px`;
        tooltip.style.top = `12px`;
      };

      rect.addEventListener('mouseenter', showPointTooltip);
      rect.addEventListener('click', showPointTooltip);

      rect.addEventListener('mouseleave', () => {
        hoverLine.classList.add('hidden');
        tooltip.classList.add('hidden');
      });

      svg.appendChild(rect);
    });

    // Auto-scroll chart near "today" when scrollable horizontally
    if (scrollEl && todayIdx >= 0 && buckets.length > 1) {
      requestAnimationFrame(() => {
        const maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth;
        if (maxScroll > 0) {
          const targetX = (xAt(todayIdx) / W) * scrollEl.scrollWidth;
          scrollEl.scrollLeft = Math.max(0, Math.min(maxScroll, targetX - scrollEl.clientWidth * 0.72));
        }
      });
    }
  }

  function renderTrendTable(buckets) {
    // Show most recent periods at top, keeping only buckets or showing full period
    const rowsToShow = [...buckets].reverse().filter(b => b.morning || b.evening);
    if (rowsToShow.length === 0) {
      el.trendTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px;">此時間區間尚無數據</td></tr>`;
      return;
    }

    el.trendTableBody.innerHTML = rowsToShow.map(b => {
      const mBp = b.morning ? `${b.morning.sys} / ${b.morning.dia} mmHg` : '—';
      const mHr = b.morning ? `${b.morning.pulse} bpm` : '—';
      const mCnt = b.morning ? `${b.morning.count}` : '0';

      const eBp = b.evening ? `${b.evening.sys} / ${b.evening.dia} mmHg` : '—';
      const eHr = b.evening ? `${b.evening.pulse} bpm` : '—';
      const eCnt = b.evening ? `${b.evening.count}` : '0';

      return `
        <tr>
          <td><strong>${escapeHtml(b.fullLabel)}</strong></td>
          <td style="color:#1d4ed8;font-weight:700">${mBp}</td>
          <td style="color:#1d4ed8">${mHr}</td>
          <td>${mCnt}</td>
          <td style="color:#a16207;font-weight:700">${eBp}</td>
          <td style="color:#a16207">${eHr}</td>
          <td>${eCnt}</td>
        </tr>
      `;
    }).join('');
  }

  // --- Records Table ---
  function getFilteredRecords() {
    const slotFilter = el.filterSlot.value;
    const rangeFilter = el.filterRange.value;
    const query = el.filterSearch.value.trim().toLowerCase();

    let minDateStr = null;
    if (rangeFilter !== 'all' && RANGE_CONFIG[rangeFilter]) {
      minDateStr = toDateStr(addDays(new Date(), -(RANGE_CONFIG[rangeFilter].days - 1)));
    }

    return records.filter(r => {
      if (slotFilter !== 'all' && r.slot !== slotFilter) return false;
      if (minDateStr && r.date < minDateStr) return false;
      if (query) {
        const hay = `${toDisplayDate(r.date)} ${r.time} ${r.note || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderRecordsTable() {
    if (!detailsGenerated) {
      el.recordsTableBody.innerHTML = '';
      if (el.recordsTableWrap) el.recordsTableWrap.classList.add('hidden');
      const rangeLabel = el.filterRange.options[el.filterRange.selectedIndex]?.text || '所選區間';
      el.recordsEmptyState.textContent = `已選擇「${rangeLabel}」，請點擊「明細」按鈕產出紀錄明細。`;
      el.recordsEmptyState.classList.remove('hidden');
      el.recordsCountLabel.textContent = `尚未產出明細（總計 ${records.length} 筆紀錄）`;
      return;
    }

    const list = getFilteredRecords();
    const rangeLabel = el.filterRange.options[el.filterRange.selectedIndex]?.text || '';
    el.recordsCountLabel.textContent = `已產出「${rangeLabel}」：顯示 ${list.length} 筆（總計 ${records.length} 筆紀錄）`;

    if (list.length === 0) {
      el.recordsTableBody.innerHTML = '';
      if (el.recordsTableWrap) el.recordsTableWrap.classList.add('hidden');
      el.recordsEmptyState.textContent = '此區間目前尚無符合條件的紀錄。';
      el.recordsEmptyState.classList.remove('hidden');
      return;
    }

    if (el.recordsTableWrap) el.recordsTableWrap.classList.remove('hidden');
    el.recordsEmptyState.classList.add('hidden');
    el.recordsTableBody.innerHTML = list.map(r => {
      const isMorning = r.slot === 'morning';
      return `
        <tr class="${isMorning ? 'row-morning' : 'row-evening'}">
          <td><strong>${toDisplayDate(r.date)}</strong></td>
          <td>${escapeHtml(formatDisplayTime(r.time))}</td>
          <td>
            <span class="slot-badge ${isMorning ? 'slot-morning' : 'slot-evening'}">
              ${isMorning ? '☀️ 早上' : '🌙 晚上'}
            </span>
          </td>
          <td><strong>${r.sys}</strong></td>
          <td><strong>${r.dia}</strong></td>
          <td>${r.pulse}</td>
          <td>${escapeHtml(r.note || '—')}</td>
          <td>
            <div class="action-btns">
              <button class="btn btn-outline btn-xs" type="button" data-action="edit" data-id="${r.id}">編輯</button>
              <button class="btn btn-ghost btn-xs danger-text" type="button" data-action="delete" data-id="${r.id}">刪除</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function buildExcelSheetName(baseTitle, name) {
    const cleanName = String(name || '').replace(/[:\\/?*\[\]]/g, '').trim();
    if (!cleanName) return baseTitle.slice(0, 31);
    const suffix = `(${cleanName})`;
    if (baseTitle.length + suffix.length <= 31) {
      return `${baseTitle}${suffix}`;
    }
    const maxNameLen = Math.max(1, 31 - baseTitle.length - 2);
    return `${baseTitle}(${cleanName.slice(0, maxNameLen)})`;
  }

  // --- Excel Export (.xlsx) ---
  function handleExportExcel() {
    if (records.length === 0) {
      showToast('目前尚無任何血壓紀錄可匯出！');
      return;
    }

    const sheet1Header = [
      { v: '日期 (年/月/日)', s: 1 },
      { v: '時間', s: 1 },
      { v: '時段', s: 1 },
      { v: '收縮壓 (mmHg)', s: 1 },
      { v: '舒張壓 (mmHg)', s: 1 },
      { v: '心律 (bpm)', s: 1 },
      { v: '備註', s: 1 }
    ];

    const sheet1Rows = [sheet1Header];
    for (const r of records) {
      const isMorning = r.slot === 'morning';
      const rowStyle = isMorning ? 2 : 3;
      const badgeStyle = isMorning ? 4 : 5;

      sheet1Rows.push([
        { v: toDisplayDate(r.date), s: rowStyle },
        { v: r.time, s: rowStyle },
        { v: isMorning ? '早上' : '晚上', s: badgeStyle },
        { v: r.sys, s: rowStyle },
        { v: r.dia, s: rowStyle },
        { v: r.pulse, s: rowStyle },
        { v: r.note || '', s: rowStyle }
      ]);
    }

    const sheet2Rows = [
      [
        { v: '統計區間', s: 1 },
        { v: '早上筆數', s: 4 },
        { v: '早上平均收縮壓', s: 4 },
        { v: '早上平均舒張壓', s: 4 },
        { v: '早上平均心律', s: 4 },
        { v: '晚上筆數', s: 5 },
        { v: '晚上平均收縮壓', s: 5 },
        { v: '晚上平均舒張壓', s: 5 },
        { v: '晚上平均心律', s: 5 }
      ]
    ];

    for (const [key, cfg] of Object.entries(RANGE_CONFIG)) {
      const { items } = filterRecordsByDays(cfg.days);
      const m = avgStats(items.filter(r => r.slot === 'morning'));
      const e = avgStats(items.filter(r => r.slot === 'evening'));
      sheet2Rows.push([
        { v: cfg.label, s: 0 },
        { v: m ? m.count : 0, s: 2 },
        { v: m ? m.sys : '—', s: 2 },
        { v: m ? m.dia : '—', s: 2 },
        { v: m ? m.pulse : '—', s: 2 },
        { v: e ? e.count : 0, s: 3 },
        { v: e ? e.sys : '—', s: 3 },
        { v: e ? e.dia : '—', s: 3 },
        { v: e ? e.pulse : '—', s: 3 }
      ]);
    }

    const blob = window.SimpleXLSX.generateWorkbookBlob([
      {
        name: buildExcelSheetName('血壓紀錄明細', userName),
        rows: sheet1Rows,
        colWidths: [16, 10, 14, 15, 15, 13, 24]
      },
      {
        name: buildExcelSheetName('早晚趨勢統計', userName),
        rows: sheet2Rows,
        colWidths: [16, 15, 16, 16, 15, 15, 16, 16, 15]
      }
    ]);

    const todayTag = toDateStr(new Date()).replace(/-/g, '');
    const safeFileNamePrefix = userName ? `${userName.replace(/[\\/:*?"<>|]/g, '')}_` : '';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileNamePrefix}血壓紀錄與趨勢表_${todayTag}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Excel (.xlsx) 檔案已匯出！');
  }

  // --- Demo Data Generator ---
  async function loadDemoData() {
    if (records.length > 0 && !confirm('這將會加入近一年的早晚範例數據，確定要載入嗎？')) {
      return;
    }
    const today = new Date();
    const generated = [];
    for (let i = 364; i >= 0; i--) {
      const d = addDays(today, -i);
      const dateStr = toDateStr(d);
      const wave = Math.sin(i / 22) * 5;
      const mSys = Math.round(118 + wave + (Math.random() * 10 - 5));
      const mDia = Math.round(76 + wave * 0.5 + (Math.random() * 8 - 4));
      const mPulse = Math.round(68 + (Math.random() * 10 - 5));
      generated.push({
        id: generateId(),
        date: dateStr,
        time: '08:05',
        slot: 'morning',
        sys: mSys,
        dia: mDia,
        pulse: mPulse,
        note: i % 15 === 0 ? '起床後量測' : ''
      });

      const eSys = Math.round(124 + wave + (Math.random() * 12 - 6));
      const eDia = Math.round(80 + wave * 0.5 + (Math.random() * 8 - 4));
      const ePulse = Math.round(74 + (Math.random() * 10 - 5));
      generated.push({
        id: generateId(),
        date: dateStr,
        time: '19:10',
        slot: 'evening',
        sys: eSys,
        dia: eDia,
        pulse: ePulse,
        note: i % 20 === 0 ? '晚餐前休息量測' : ''
      });
    }

    try {
      await window.BPStorage.saveManyRecords(generated);
      records = records.concat(generated);
      sortRecordsInMemory();
      renderAll();
      showToast('已載入一年（早/晚共 730 筆）範例數據！');
    } catch {
      showToast('載入範例數據失敗，請確認儲存權限。');
    }
  }

  async function clearAllData() {
    if (records.length === 0) return;
    if (!confirm('確定要清空所有血壓紀錄嗎？此動作無法復原。')) return;
    try {
      await window.BPStorage.clearAllRecords();
      records = [];
      resetFormDefaults();
      renderAll();
      showToast('已清空全部紀錄。');
    } catch {
      showToast('清空紀錄失敗。');
    }
  }

  // --- Render All ---
  function renderAll() {
    renderTodayStatus();
    renderTrendSection();
    renderRecordsTable();
    updateMissedBanner(new Date());
  }

  // --- Voice Input Workflow (0.5s Breakpoint Auto-Switching: 收縮 -> 舒張 -> 心律) ---
  const VOICE_PAUSE_MS = 500;
  let voiceListeningActive = false;
  let voiceAccumulatedTranscript = '';
  let voiceSettleTimer = null;
  let voiceBreakpointTimer = null;
  let voiceRestartCount = 0;
  let lockedSlotCount = 0;
  let activeMicBtn = null;

  function playTone(freq, durationSec, volume) {
    if (!settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + durationSec + 0.01);
    } catch {
      // Ignore audio block
    }
  }

  function playMicReadyBeep() {
    playTone(880, 0.085, 0.12);
  }

  function playSlotAdvanceTick() {
    playTone(1046.5, 0.055, 0.08);
  }

  function stopActiveRecognition() {
    voiceListeningActive = false;
    clearTimeout(voiceSettleTimer);
    clearTimeout(voiceBreakpointTimer);
    voiceSettleTimer = null;
    voiceBreakpointTimer = null;
    if (activeMicBtn) {
      activeMicBtn.classList.remove('listening');
      activeMicBtn = null;
    }
    if (activeRecognition) {
      try {
        activeRecognition.onstart = null;
        activeRecognition.onresult = null;
        activeRecognition.onerror = null;
        activeRecognition.onend = null;
        activeRecognition.stop();
      } catch {
        // Ignore stop failure
      }
      activeRecognition = null;
    }
  }

  function applyCurrentTimeToVoiceModal() {
    const now = new Date();
    const parsed = from24HourTime(toTimeStr(now));
    const isMorning = parsed.slot === 'morning';
    el.voiceListenBadge.className = `slot-pill ${isMorning ? 'slot-morning' : 'slot-evening'}`;
    el.voiceListenBadge.textContent = isMorning ? '🎙️ 語音輸入（目前：上午／早上）' : '🎙️ 語音輸入（目前：下午／晚上）';
  }

  function updateVoiceSlotUI(nums, activeIdx) {
    const vals = [el.voiceSlotVal0, el.voiceSlotVal1, el.voiceSlotVal2];
    for (let i = 0; i < 3; i++) {
      if (vals[i]) vals[i].textContent = nums[i] !== undefined ? String(nums[i]) : '--';
    }
    if (el.voiceSlotsRow) {
      el.voiceSlotsRow.querySelectorAll('.voice-slot-chip').forEach((chip) => {
        const idx = Number(chip.dataset.slotIdx);
        chip.classList.toggle('active', idx === activeIdx);
        chip.classList.toggle('filled', idx < activeIdx && nums[idx] !== undefined);
      });
    }
  }

  function formatLiveNumericPreview(nums, activeIdx) {
    const fieldNames = ['收縮壓', '舒張壓', '心律'];
    if (!nums || nums.length === 0) {
      return `請唸「${fieldNames[activeIdx] || '收縮壓'}」數字...`;
    }
    if (activeIdx < 3 && nums.length <= activeIdx) {
      return `請唸「${fieldNames[activeIdx]}」數字...`;
    }
    const s = nums[0] !== undefined ? nums[0] : '--';
    const d = nums[1] !== undefined ? nums[1] : '--';
    const p = nums[2] !== undefined ? nums[2] : '--';
    return `已辨識：${s} / ${d} · 心律 ${p}`;
  }

  function showVoiceConfirmStep(transcript, infoMsg) {
    stopActiveRecognition();
    const nums = extractNumbersFromSpeech(transcript);

    // 關閉語音彈窗，將辨識數字與現在時間帶入主頁面表單供確認並儲存
    el.voiceModal.classList.add('hidden');
    setMobilePage('input');

    const now = new Date();
    const parsed = from24HourTime(toTimeStr(now));
    el.editingId.value = '';
    el.formTitle.textContent = '新增血壓回報紀錄';
    el.btnSubmitForm.textContent = '💾 儲存紀錄';
    el.btnCancelEdit.classList.add('hidden');

    el.inputDate.value = toDateStr(now);
    el.inputHour.value = parsed.hour12;
    el.inputMinute.value = parsed.minute;
    const radio = el.bpForm.querySelector(`input[name="slot"][value="${parsed.slot}"]`);
    if (radio) radio.checked = true;
    syncMeridiemTag(el.timeMeridiemTag, parsed.slot);

    el.inputSys.value = nums[0] !== undefined ? String(nums[0]) : '';
    el.inputDia.value = nums[1] !== undefined ? String(nums[1]) : '';
    el.inputPulse.value = nums[2] !== undefined ? String(nums[2]) : '';
    el.formError.classList.add('hidden');
    updateLivePreview();

    requestAnimationFrame(() => {
      el.bpForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    if (nums.length >= 3) {
      showToast(`語音已帶入（${nums[0]} / ${nums[1]} · 心律 ${nums[2]}），請確認後點「儲存紀錄」！`);
    } else if (infoMsg) {
      showToast(infoMsg);
    } else if (nums.length > 0) {
      showToast(`已帶入 ${nums.length} 組語音數字，請補充其餘欄位後儲存。`);
    } else {
      showToast('未偵測到語音數字，請直接輸入數字或再試一次。');
    }
  }

  function startVoiceRecognition() {
    stopActiveRecognition();
    latestTranscript = '';
    voiceAccumulatedTranscript = '';
    voiceRestartCount = 0;
    lockedSlotCount = 0;
    applyCurrentTimeToVoiceModal();
    updateVoiceSlotUI([], 0);

    el.voiceListeningBox.classList.remove('hidden');
    el.voiceTranscript.textContent = '正在啟動麥克風...';
    el.voiceStatusText.textContent = '依序唸出「收縮壓 → 舒張壓 → 心律」，每欄停頓 0.5 秒即自動切換下一欄';

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showVoiceConfirmStep('', '此瀏覽器不支援網頁語音辨識，您可直接點欄位使用鍵盤聽寫或手動輸入。');
      return;
    }

    const isIOS = /(iPhone|iPad|iPod)/i.test(navigator.userAgent);
    voiceListeningActive = true;

    const launchSession = (isRestart) => {
      if (!voiceListeningActive) return;
      const rec = new SpeechRec();
      rec.lang = 'zh-TW';
      rec.interimResults = true;
      rec.continuous = !isIOS;
      rec.maxAlternatives = 5;
      activeRecognition = rec;

      rec.onstart = () => {
        if (!isRestart) {
          playMicReadyBeep();
          const currentNums = extractNumbersFromSpeech(latestTranscript);
          updateVoiceSlotUI(currentNums, lockedSlotCount);
          el.voiceTranscript.textContent = formatLiveNumericPreview(currentNums, lockedSlotCount);
        }
      };

      rec.onresult = (event) => {
        let sessionText = '';
        for (let i = 0; i < event.results.length; i++) {
          sessionText += pickBestTranscriptFromResult(event.results[i], 3) + ' ';
        }
        latestTranscript = `${voiceAccumulatedTranscript} ${sessionText}`.trim();
        const nums = extractNumbersFromSpeech(latestTranscript);

        clearTimeout(voiceSettleTimer);
        clearTimeout(voiceBreakpointTimer);

        const lastResult = event.results[event.results.length - 1];
        if (nums.length >= 3 && nums[2] >= 30) {
          lockedSlotCount = 2;
          updateVoiceSlotUI(nums, 2);
          el.voiceTranscript.textContent = formatLiveNumericPreview(nums, 2);
          const delay = (lastResult && lastResult.isFinal) ? 0 : VOICE_PAUSE_MS;
          voiceSettleTimer = setTimeout(() => {
            if (voiceListeningActive) {
              showVoiceConfirmStep(latestTranscript);
            }
          }, delay);
          return;
        }

        const activeIdx = Math.min(2, lockedSlotCount);
        updateVoiceSlotUI(nums, activeIdx);
        el.voiceTranscript.textContent = formatLiveNumericPreview(nums, activeIdx);

        if (nums.length > lockedSlotCount && nums[nums.length - 1] >= 30) {
          voiceBreakpointTimer = setTimeout(() => {
            if (!voiceListeningActive) return;
            const currentNums = extractNumbersFromSpeech(latestTranscript);
            if (currentNums.length >= 3 && currentNums[2] >= 30) {
              showVoiceConfirmStep(latestTranscript);
              return;
            }
            const nextIdx = Math.min(2, currentNums.length);
            if (nextIdx > lockedSlotCount) {
              lockedSlotCount = nextIdx;
              playSlotAdvanceTick();
              updateVoiceSlotUI(currentNums, lockedSlotCount);
              el.voiceTranscript.textContent = formatLiveNumericPreview(currentNums, lockedSlotCount);
            }
          }, VOICE_PAUSE_MS);
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'no-speech' && !isIOS && voiceListeningActive && voiceRestartCount < 3) {
          return;
        }
        const msg = event.error === 'not-allowed'
          ? '未取得麥克風權限，請允許瀏覽器使用麥克風，或直接手動輸入數字。'
          : `語音辨識結束（${event.error}），已跳回主畫面供確認。`;
        showVoiceConfirmStep(latestTranscript, msg);
      };

      rec.onend = () => {
        if (!voiceListeningActive || activeRecognition !== rec) return;
        voiceAccumulatedTranscript = latestTranscript;
        const nums = extractNumbersFromSpeech(latestTranscript);
        if (nums.length >= 3) {
          showVoiceConfirmStep(latestTranscript);
          return;
        }
        if (nums.length > lockedSlotCount) {
          lockedSlotCount = Math.min(2, nums.length);
          updateVoiceSlotUI(nums, lockedSlotCount);
          el.voiceTranscript.textContent = formatLiveNumericPreview(nums, lockedSlotCount);
        }
        if (voiceRestartCount < 4) {
          voiceRestartCount += 1;
          if (isIOS) {
            launchSession(true);
          } else {
            setTimeout(() => launchSession(true), 40);
          }
        } else {
          showVoiceConfirmStep(latestTranscript);
        }
      };

      try {
        rec.start();
      } catch {
        showVoiceConfirmStep(latestTranscript, '無法啟動麥克風語音辨識，請確認瀏覽器權限或直接手動輸入數字。');
      }
    };

    launchSession(false);
  }

  function startSingleFieldVoice(targetInput, fieldLabel, triggerBtn) {
    const wasSameBtn = activeMicBtn === triggerBtn;
    stopActiveRecognition();
    if (wasSameBtn) return;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('此瀏覽器不支援語音辨識（建議使用 Chrome 或 Edge）。');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'zh-TW';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    activeRecognition = rec;
    activeMicBtn = triggerBtn;
    voiceListeningActive = true;
    triggerBtn.classList.add('listening');

    let capturedNum = null;
    const applyNumber = (num) => {
      if (!Number.isFinite(num)) return;
      targetInput.value = String(num);
      targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      stopActiveRecognition();
      showToast(`${fieldLabel}已語音填入：${num}`);
    };

    rec.onstart = () => {
      playMicReadyBeep();
      showToast(`請唸出${fieldLabel}數字...`);
    };

    rec.onresult = (event) => {
      let txt = '';
      for (let i = 0; i < event.results.length; i++) {
        txt += pickBestTranscriptFromResult(event.results[i], 1) + ' ';
      }
      const nums = extractNumbersFromSpeech(txt.trim());
      const valid = nums.find(n => n >= 30 && n <= 260);
      if (valid !== undefined) {
        capturedNum = valid;
        targetInput.value = String(valid);
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
        const lastResult = event.results[event.results.length - 1];
        clearTimeout(voiceSettleTimer);
        const delay = (lastResult && lastResult.isFinal) ? 0 : VOICE_PAUSE_MS;
        voiceSettleTimer = setTimeout(() => {
          if (voiceListeningActive && capturedNum !== null) {
            applyNumber(capturedNum);
          }
        }, delay);
      }
    };

    rec.onerror = (event) => {
      stopActiveRecognition();
      showToast(event.error === 'not-allowed' ? '請允許麥克風權限後再試。' : `語音辨識未成功（${event.error}）`);
    };

    rec.onend = () => {
      if (voiceListeningActive) {
        if (capturedNum !== null) {
          applyNumber(capturedNum);
        } else {
          stopActiveRecognition();
        }
      }
    };

    try {
      rec.start();
    } catch {
      stopActiveRecognition();
      showToast('無法啟動麥克風語音辨識。');
    }
  }

  function openVoiceModal() {
    el.voiceModal.classList.remove('hidden');
    startVoiceRecognition();
  }

  function closeVoiceModal() {
    stopActiveRecognition();
    el.voiceModal.classList.add('hidden');
  }

  // --- Keep Bottom Tab Bar Pinned & Unscaled During Pinch-Zoom ---
  function bindMobileTabBarViewportLock() {
    const bar = el.mobileTabBar;
    if (!bar || !window.visualViewport) return;

    const updateBarPosition = () => {
      const style = window.getComputedStyle(bar);
      if (style.display === 'none') return;

      const vv = window.visualViewport;
      const isZoomed = vv.scale > 1.02;
      const isKeyboardOpen = !isZoomed && vv.height < window.innerHeight - 140;

      if (isKeyboardOpen) {
        bar.style.visibility = 'hidden';
        return;
      }
      bar.style.visibility = 'visible';

      if (!isZoomed && vv.offsetTop === 0 && vv.offsetLeft === 0) {
        bar.style.top = '';
        bar.style.left = '';
        bar.style.right = '';
        bar.style.bottom = '';
        bar.style.width = '';
        bar.style.transformOrigin = '';
        bar.style.transform = '';
        return;
      }

      const inv = 1 / vv.scale;
      bar.style.top = '0px';
      bar.style.left = '0px';
      bar.style.right = 'auto';
      bar.style.bottom = 'auto';
      bar.style.width = `${vv.width * vv.scale}px`;
      bar.style.transformOrigin = 'top left';
      bar.style.transform = `translate3d(${vv.offsetLeft}px, ${vv.offsetTop + vv.height}px, 0) scale(${inv}) translateY(-100%)`;
    };

    window.visualViewport.addEventListener('resize', updateBarPosition);
    window.visualViewport.addEventListener('scroll', updateBarPosition);
    window.addEventListener('resize', updateBarPosition);
    updateBarPosition();
  }

  // --- Mouse Drag-to-Scroll for Overflowing Charts (Desktop Web) ---
  function bindChartDragScroll(scrollEl) {
    if (!scrollEl) return;
    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let moved = false;

    scrollEl.addEventListener('mousedown', (e) => {
      if (!scrollEl.classList.contains('is-scrollable') || e.button !== 0) return;
      isDown = true;
      moved = false;
      startX = e.pageX;
      startScrollLeft = scrollEl.scrollLeft;
      scrollEl.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 4) moved = true;
      scrollEl.scrollLeft = startScrollLeft - dx;
    });

    window.addEventListener('mouseup', () => {
      if (!isDown) return;
      isDown = false;
      scrollEl.classList.remove('is-dragging');
    });

    scrollEl.addEventListener('click', (e) => {
      if (moved) {
        e.stopPropagation();
        moved = false;
      }
    }, true);
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Sync settings inputs
    el.toggleMorningReminder.checked = settings.morningEnabled;
    el.toggleEveningReminder.checked = settings.eveningEnabled;
    el.toggleSoundReminder.checked = settings.soundEnabled;
    el.morningTimeInput.value = settings.morningTime;
    el.eveningTimeInput.value = settings.eveningTime;

    const onSettingChange = () => {
      settings.morningEnabled = el.toggleMorningReminder.checked;
      settings.eveningEnabled = el.toggleEveningReminder.checked;
      settings.soundEnabled = el.toggleSoundReminder.checked;
      settings.morningTime = el.morningTimeInput.value || '08:00';
      settings.eveningTime = el.eveningTimeInput.value || '19:00';
      saveSettings();
      checkRemindersTick();
      showToast('已更新提醒設定');
    };

    [
      el.toggleMorningReminder,
      el.toggleEveningReminder,
      el.toggleSoundReminder,
      el.morningTimeInput,
      el.eveningTimeInput
    ].forEach(node => node.addEventListener('change', onSettingChange));

    el.btnNotificationPerm.addEventListener('click', requestNotificationPermission);
    el.btnTestReminder.addEventListener('click', () => {
      const slot = new Date().getHours() < 12 ? 'morning' : 'evening';
      triggerReminderModal(slot, true);
    });
    el.btnExportExcel.addEventListener('click', handleExportExcel);
    if (el.btnExportExcelMobile) {
      el.btnExportExcelMobile.addEventListener('click', handleExportExcel);
    }

    el.btnBannerQuickLog.addEventListener('click', () => {
      openQuickLogForSlot(el.missedBanner.dataset.slot || 'morning');
    });
    el.btnBannerDismiss.addEventListener('click', () => {
      const slot = el.missedBanner.dataset.slot || 'morning';
      dismissedBannerSlot = `${toDateStr(new Date())}_${slot}`;
      el.missedBanner.classList.add('hidden');
    });

    // Main form slot <-> AM/PM binding + circular 01~12 / 00~59 dropdowns
    el.bpForm.querySelectorAll('input[name="slot"]').forEach(radio => {
      radio.addEventListener('change', () => {
        syncMeridiemTag(el.timeMeridiemTag, radio.value);
      });
    });
    enableCircularSelect(el.inputHour);
    enableCircularSelect(el.inputMinute);
    el.btnMinUp.addEventListener('click', () => stepSelectCircular(el.inputMinute, -1));
    el.btnMinDown.addEventListener('click', () => stepSelectCircular(el.inputMinute, 1));

    [el.inputSys, el.inputDia, el.inputPulse].forEach(bindDigitsOnly);

    el.bpForm.addEventListener('submit', handleFormSubmit);
    el.btnCancelEdit.addEventListener('click', () => resetFormDefaults());
    el.inputSys.addEventListener('input', updateLivePreview);
    el.inputDia.addEventListener('input', updateLivePreview);

    el.btnLoadDemo.addEventListener('click', loadDemoData);
    el.btnClearAll.addEventListener('click', clearAllData);

    // Voice input bindings (completion populates main form and jumps back to input page)
    el.btnVoiceInput.addEventListener('click', openVoiceModal);
    el.btnVoiceStop.addEventListener('click', () => showVoiceConfirmStep(latestTranscript));
    el.btnVoiceRetry.addEventListener('click', startVoiceRecognition);
    el.btnVoiceCancel.addEventListener('click', closeVoiceModal);

    // Single-field voice input buttons (收縮壓 / 舒張壓 / 心律 on both form & confirm modal)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-voice-target]');
      if (!btn) return;
      const targetEl = document.getElementById(btn.dataset.voiceTarget);
      if (targetEl) {
        startSingleFieldVoice(targetEl, btn.dataset.voiceLabel || '數值', btn);
      }
    });

    // Mobile 5-page bottom tab navigation
    if (el.mobileTabBar) {
      el.mobileTabBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.mobile-tab-btn');
        if (!btn) return;
        setMobilePage(btn.dataset.page);
      });
    }

    // First-visit user name form + click greeting to rename
    if (el.nameForm) {
      el.nameForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        el.nameError.classList.add('hidden');
        const name = el.inputUserName.value.trim();
        if (!name) {
          el.nameError.textContent = '請輸入您的姓名。';
          el.nameError.classList.remove('hidden');
          el.inputUserName.focus();
          return;
        }
        userName = name;
        try {
          await window.BPStorage.saveUserName(userName);
        } catch {
          // Non-fatal if storage throws
        }
        renderUserGreeting();
        el.nameModal.classList.add('hidden');
        showToast(`${userName} 您好，歡迎開始記錄！`);
      });
    }

    if (el.userGreeting) {
      el.userGreeting.addEventListener('click', () => {
        openNameModal();
      });
    }

    // Trend tabs & chart drag-to-scroll + responsive resize
    el.rangeTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      currentRange = btn.dataset.range;
      el.rangeTabs.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderTrendSection();
    });
    bindChartDragScroll(el.bpChartScroll);
    bindChartDragScroll(el.pulseChartScroll);
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderTrendSection(), 120);
    });

    // Records filters, "明細" generate button & row actions
    [el.filterSlot, el.filterRange].forEach(node => node.addEventListener('change', () => {
      detailsGenerated = false;
      renderRecordsTable();
    }));
    el.filterSearch.addEventListener('input', () => {
      if (detailsGenerated) renderRecordsTable();
    });
    if (el.btnGenerateDetails) {
      el.btnGenerateDetails.addEventListener('click', () => {
        detailsGenerated = true;
        renderRecordsTable();
      });
    }
    el.recordsTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit') startEditRecord(id);
      if (action === 'delete') deleteRecord(id);
    });

    // Modal controls
    el.btnModalLogNow.addEventListener('click', () => {
      openQuickLogForSlot(el.reminderModal.dataset.slot || 'morning');
    });
    el.btnModalSnooze.addEventListener('click', () => {
      snoozeUntil = Date.now() + 10 * 60 * 1000;
      el.reminderModal.classList.add('hidden');
      showToast('已設定 10 分鐘後再次提醒');
    });
    el.btnModalClose.addEventListener('click', () => {
      el.reminderModal.classList.add('hidden');
    });
  }

  function renderUserGreeting() {
    if (!el.userGreeting) return;
    if (userName) {
      el.userGreeting.textContent = `${userName} 您好`;
      el.userGreeting.classList.remove('hidden');
    } else {
      el.userGreeting.classList.add('hidden');
    }
  }

  function openNameModal() {
    if (!el.nameModal) return;
    el.nameError.classList.add('hidden');
    el.inputUserName.value = userName || '';
    el.nameModal.classList.remove('hidden');
    setTimeout(() => el.inputUserName.focus(), 80);
  }

  // --- PWA Service Worker ---
  function registerSW() {
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // --- Init ---
  async function init() {
    populateTimeSelects(el.inputHour, el.inputMinute);

    try {
      const info = await window.BPStorage.init();
      if (el.storageBadge) {
        el.storageBadge.textContent = info.engine === 'sqlite'
          ? `🗄️ ${info.label}`
          : `💾 ${info.label}`;
        el.storageBadge.classList.toggle('sqlite', info.engine === 'sqlite');
      }
      records = await window.BPStorage.getAllRecords();
      settings = await window.BPStorage.getSettings();
      firedMap = await window.BPStorage.getFiredMap();
      userName = await window.BPStorage.getUserName();
      sortRecordsInMemory();
    } catch {
      if (el.storageBadge) {
        el.storageBadge.textContent = '⚠️ 儲存引擎初始化失敗';
      }
      showToast('資料庫初始化失敗，請確認瀏覽器支援 IndexedDB 或原生 SQLite 環境。');
    }

    renderUserGreeting();
    resetFormDefaults();
    bindEvents();
    bindMobileTabBarViewportLock();
    updateNotificationButton();
    renderAll();
    checkRemindersTick();
    setInterval(checkRemindersTick, 1000);
    registerSW();

    if (!userName) {
      openNameModal();
    }
  }

  init();
})();
