(function () {
  'use strict';

  const input = document.getElementById('scheduleFile');
  const select = document.getElementById('inName');
  const status = document.getElementById('scheduleStatus');
  if (!input || !select || !status) return;
  let boundaryTimer = null;

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23'
  });

  function localParts(timestamp) {
    const parts = {};
    formatter.formatToParts(new Date(timestamp)).forEach(part => {
      if (part.type !== 'literal') parts[part.type] = Number(part.value);
    });
    return parts;
  }

  function localTimestamp(parts) {
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  }

  function newYorkTime(parts) {
    const wallTime = localTimestamp(parts);
    const candidates = new Set();
    for (let hours = -36; hours <= 36; hours += 6) {
      const sample = wallTime + hours * 3600000;
      const offset = localTimestamp(localParts(sample)) - sample;
      const candidate = wallTime - offset;
      if (localTimestamp(localParts(candidate)) === wallTime) candidates.add(candidate);
    }
    if (candidates.size !== 1) throw new Error('A scheduled time is ambiguous or does not exist in New York time.');
    return candidates.values().next().value;
  }

  function dateParts(value, date1904) {
    if (typeof value === 'number' && Number.isInteger(value) && value >= 1) {
      const parsed = XLSX.SSF.parse_date_code(value, { date1904 });
      if (parsed && !(parsed.y === 1900 && parsed.m === 2 && parsed.d === 29)) {
        return { year: parsed.y, month: parsed.m, day: parsed.d };
      }
    }
    if (typeof value === 'string') {
      const text = value.trim();
      let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
      if (match) return { year: +match[1], month: +match[2], day: +match[3] };
      match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
      if (match) return { year: +match[3], month: +match[1], day: +match[2] };
    }
    throw new Error('Dates must be Excel dates, YYYY-MM-DD, or M/D/YYYY.');
  }

  function timeParts(value) {
    if (typeof value === 'number' && value >= 0 && value < 1) {
      const seconds = Math.round(value * 86400);
      if (seconds < 86400) {
        return { hour: Math.floor(seconds / 3600), minute: Math.floor(seconds / 60) % 60, second: seconds % 60 };
      }
    }
    if (typeof value === 'string') {
      const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(value.trim());
      if (match) {
        let hour = +match[1];
        const minute = +match[2];
        const second = +(match[3] || 0);
        const meridiem = (match[4] || '').toUpperCase();
        if (minute < 60 && second < 60 && (meridiem ? hour >= 1 && hour <= 12 : hour < 24)) {
          if (meridiem) hour = hour % 12 + (meridiem === 'PM' ? 12 : 0);
          return { hour, minute, second };
        }
      }
    }
    throw new Error('Times must be Excel times or text such as 9:00 AM or 09:00.');
  }

  function parseSchedule(buffer) {
    if (!window.XLSX) throw new Error('The Excel reader could not be loaded.');
    const signature = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 4));
    if (signature.length !== 4 || signature[0] !== 0x50 || signature[1] !== 0x4b ||
        signature[2] !== 0x03 || signature[3] !== 0x04) {
      throw new Error('Select a valid .xlsx workbook.');
    }
    const workbook = XLSX.read(buffer, { type: 'array' });
    if (!workbook.SheetNames.length) throw new Error('The workbook has no worksheets.');
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {
      header: 1, raw: true, defval: null, blankrows: true
    });
    const headers = (rows[0] || []).map(value => String(value == null ? '' : value).trim().toLowerCase());
    if (headers[0] !== 'name' || headers[1] !== 'date' || headers[2] !== 'time') {
      throw new Error('The first row must contain Name, Date, Time in columns A, B, C.');
    }
    const date1904 = !!(workbook.Workbook && workbook.Workbook.WBProps && workbook.Workbook.WBProps.date1904);
    return rows.slice(1).flatMap((row, index) => {
      if (row.every(value => value == null || String(value).trim() === '')) return [];
      try {
        if (typeof row[0] !== 'string' || !row[0].trim()) throw new Error('Name is required.');
        const date = dateParts(row[1], date1904);
        const time = timeParts(row[2]);
        const check = new Date(Date.UTC(date.year, date.month - 1, date.day));
        if (date.year < 1900 || check.getUTCFullYear() !== date.year ||
            check.getUTCMonth() + 1 !== date.month || check.getUTCDate() !== date.day) {
          throw new Error('Invalid date.');
        }
        return [{ name: row[0].trim(), start: newYorkTime(Object.assign(date, time)) }];
      } catch (error) {
        throw new Error(`Row ${index + 2}: ${error.message}`);
      }
    });
  }

  function displayNames(rows, now) {
    const selected = select.value;
    const names = new Map();
    rows.forEach(row => {
      const key = row.name.toLowerCase();
      if (key !== 'other' && now >= row.start - 5 * 60000 && now <= row.start + 8 * 3600000 && !names.has(key)) {
        names.set(key, row.name);
      }
    });
    select.replaceChildren();
    const placeholder = new Option('Select your name', '');
    placeholder.disabled = true;
    select.add(placeholder);
    names.forEach(name => select.add(new Option(name, name)));
    select.add(new Option('Other', 'Other'));
    select.value = Array.from(select.options).some(option => option.value === selected) ? selected : '';
  }

  function scheduleBoundaryRefresh(rows, now) {
    clearTimeout(boundaryTimer);
    let next = Infinity;
    rows.forEach(row => {
      [row.start - 5 * 60000, row.start + 8 * 3600000 + 1].forEach(boundary => {
        if (boundary > now) next = Math.min(next, boundary);
      });
    });
    if (Number.isFinite(next)) boundaryTimer = setTimeout(refresh, Math.min(next - now, 2147483647));
  }

  async function refresh() {
    const file = input.files[0];
    if (!file) {
      clearTimeout(boundaryTimer);
      displayNames([], Date.now());
      status.textContent = '';
      return;
    }
    try {
      const rows = parseSchedule(await file.arrayBuffer());
      if (input.files[0] !== file) return refresh();
      const now = Date.now();
      displayNames(rows, now);
      scheduleBoundaryRefresh(rows, now);
      status.textContent = '';
    } catch (error) {
      if (input.files[0] !== file) return refresh();
      clearTimeout(boundaryTimer);
      displayNames([], Date.now());
      status.textContent = `Schedule unavailable: ${error.message} Select the file again. Only Other is available.`;
      console.error('Unable to read the clock-in schedule:', error);
    }
  }

  input.addEventListener('change', refresh);
  setInterval(refresh, 30000);
  window.clockInSchedule = { refresh };
})();
