export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export function offsetDateString(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(dateStr: string): string {
  const today = getTodayDateString();
  const yesterday = offsetDateString(1);
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';

  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime12Hour(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24;
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getLastNDaysScroller(days: number): Array<{
  date: string;
  weekdayShort: string;
  dayNumber: string;
  isToday: boolean;
}> {
  const today = getTodayDateString();
  const list: Array<{
    date: string;
    weekdayShort: string;
    dayNumber: string;
    isToday: boolean;
  }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const dateStr = offsetDateString(i);
    const [y, m, d] = dateStr.split('-').map(Number);
    const obj = new Date(y, m - 1, d);
    list.push({
      date: dateStr,
      weekdayShort: obj.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2),
      dayNumber: String(d),
      isToday: dateStr === today,
    });
  }
  return list;
}

export function sanitizeIdSegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}
