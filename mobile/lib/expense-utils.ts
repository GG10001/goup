export type ExpenseSplit = {
  id: string;
  personName: string;
  shareCny: number;
  shareHkd: number;
  paid: boolean;
};

export type ExpenseItem = {
  id: string;
  title: string;
  amountCny: number;
  amountHkd: number;
  rate: number;
  createdAt: string;
  splits: ExpenseSplit[];
};

export type DayGroup = {
  key: string;
  label: string;
  expenses: ExpenseItem[];
  totalCny: number;
  totalHkd: number;
  unpaidCount: number;
  pendingCny: number;
  pendingHkd: number;
};

export function countUnpaidSplits(expenses: ExpenseItem[]) {
  let count = 0;
  for (const e of expenses) {
    for (const s of e.splits) {
      if (s.personName !== "我" && !s.paid) count++;
    }
  }
  return count;
}

export function collectUnpaidPeople(expenses: ExpenseItem[]) {
  const map = new Map<
    string,
    { totalCny: number; totalHkd: number; splitIds: string[] }
  >();
  for (const e of expenses) {
    for (const s of e.splits) {
      if (s.personName === "我" || s.paid) continue;
      const cur = map.get(s.personName) ?? {
        totalCny: 0,
        totalHkd: 0,
        splitIds: [],
      };
      cur.totalCny += s.shareCny;
      cur.totalHkd += s.shareHkd;
      cur.splitIds.push(s.id);
      map.set(s.personName, cur);
    }
  }
  return [...map.entries()].map(([name, v]) => ({
    name,
    totalCny: Math.round(v.totalCny * 100) / 100,
    totalHkd: Math.round(v.totalHkd * 100) / 100,
    splitIds: v.splitIds,
  }));
}

export function allSettled(expenses: ExpenseItem[]) {
  if (expenses.length === 0) return true;
  return expenses.every((e) =>
    e.splits.every((s) => s.personName === "我" || s.paid),
  );
}

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function formatDayLabel(key: string) {
  const d = new Date(`${key}T12:00:00`);
  const now = new Date();
  const todayKey = dayKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = dayKey(yesterday.toISOString());

  if (key === todayKey) return "今天";
  if (key === yesterdayKey) return "昨天";
  return d.toLocaleDateString("zh-HK", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

export function groupExpensesByDay(expenses: ExpenseItem[]): DayGroup[] {
  const map = new Map<string, ExpenseItem[]>();
  for (const e of expenses) {
    const key = dayKey(e.createdAt);
    const list = map.get(key) ?? [];
    list.push(e);
    map.set(key, list);
  }

  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, dayExpenses]) => {
      let totalCny = 0;
      let totalHkd = 0;
      let unpaidCount = 0;
      let pendingCny = 0;
      let pendingHkd = 0;

      for (const e of dayExpenses) {
        totalCny += e.amountCny;
        totalHkd += e.amountHkd;
        for (const s of e.splits) {
          if (s.personName === "我" || s.paid) continue;
          unpaidCount++;
          pendingCny += s.shareCny;
          pendingHkd += s.shareHkd;
        }
      }

      return {
        key,
        label: formatDayLabel(key),
        expenses: dayExpenses,
        totalCny: Math.round(totalCny * 100) / 100,
        totalHkd: Math.round(totalHkd * 100) / 100,
        unpaidCount,
        pendingCny: Math.round(pendingCny * 100) / 100,
        pendingHkd: Math.round(pendingHkd * 100) / 100,
      };
    });
}
