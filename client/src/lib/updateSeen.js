const KEY = 'laracine_updates_seen_v1';

function readMap() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function writeMap(map) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* the badge stays for this visit */
  }
}

/** Updates this account has not opened. The first visit treats older dates as already seen. */
export function unseenUpdateIds(userId, updates) {
  if (!userId || !Array.isArray(updates)) return [];
  const map = readMap();
  const stored = map[userId];
  if (!Array.isArray(stored)) {
    const newest = updates.reduce((max, item) => (item.date > max ? item.date : max), '');
    map[userId] = updates.filter((item) => item.date !== newest).map((item) => item.id);
    writeMap(map);
    return updates.filter((item) => item.date === newest).map((item) => item.id);
  }
  const seen = new Set(stored);
  return updates.filter((item) => !seen.has(item.id)).map((item) => item.id);
}

export function markUpdatesSeen(userId, ids) {
  if (!userId || !ids?.length) return;
  const map = readMap();
  const seen = new Set(Array.isArray(map[userId]) ? map[userId] : []);
  ids.forEach((id) => seen.add(id));
  map[userId] = [...seen];
  writeMap(map);
  window.dispatchEvent(new CustomEvent('laracine-updates-seen'));
}
