export function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function yesterdayKey(d = new Date()) {
  const y = new Date(d);
  y.setDate(y.getDate() - 1);
  return todayKey(y);
}

export function nextStreak(lastLoginDay: string | null | undefined, current: number) {
  const today = todayKey();
  if (lastLoginDay === today) return current;
  if (lastLoginDay === yesterdayKey()) return current + 1;
  return 1;
}
