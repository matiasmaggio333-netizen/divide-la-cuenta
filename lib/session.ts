import type { HistoryEntry } from './types';

const HISTORY_KEY = 'dlc_history';
const SESSION_KEY_PREFIX = 'dlc_session_';

export function getOrCreateSessionId(mesaId: string): string {
  if (typeof window === 'undefined') return 'ssr';
  const key = `${SESSION_KEY_PREFIX}${mesaId}_sid`;
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(key, sid);
  }
  return sid;
}

export function saveHistory(entry: HistoryEntry) {
  if (typeof window === 'undefined') return;
  const raw = localStorage.getItem(HISTORY_KEY);
  const list: HistoryEntry[] = raw ? JSON.parse(raw) : [];
  // Keep last 20 entries
  const updated = [entry, ...list.filter(e => e.id !== entry.id)].slice(0, 20);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(HISTORY_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function clearHistory() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HISTORY_KEY);
}
