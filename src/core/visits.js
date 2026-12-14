// Works out when the last visit ended. Opening many tabs in a row counts as one visit,
// so the "new" markers stay put until you have been away for `gap` milliseconds.

export function nextVisit(saved, now, gap) {
  if (!saved) return { lastActive: now, newSince: now, first: true }; // nothing is "new" yet
  if (now - saved.lastActive > gap) return { lastActive: now, newSince: saved.lastActive };
  return { lastActive: now, newSince: saved.newSince, first: saved.first };
}

const KEY = 'visit';
let visit = { lastActive: 0, newSince: Date.now() };

export function startVisit(gap) {
  const touch = () => {
    if (document.hidden) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* unreadable: treat as first run */ }
    visit = nextVisit(saved, Date.now(), gap);
    localStorage.setItem(KEY, JSON.stringify(visit));
  };
  touch();
  document.addEventListener('visibilitychange', touch);
  setInterval(touch, 30_000);
}

const DAY = 86_400_000;

/** Some sources give only a date, so those items count until the end of that day. */
export function isNew(item) {
  if (!item?.ts || (item.dateOnly && visit.first)) return false;
  return item.ts + (item.dateOnly ? DAY : 0) > visit.newSince;
}
export const countNew = (items) => items.filter(isNew).length;
