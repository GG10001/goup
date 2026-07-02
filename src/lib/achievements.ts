export type AchievementBadge = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  earned: boolean;
  progress?: string;
};

export function buildAchievements(input: {
  loginStreak: number;
  totalLoginDays: number;
  expenseCount: number;
  postCount: number;
  reportCount: number;
  buddyCount: number;
}) {
  const badges: AchievementBadge[] = [
    {
      id: "daily",
      emoji: "☀️",
      title: "每日簽到",
      description: "每天打開 App 即解鎖當日成就",
      earned: input.totalLoginDays > 0,
      progress: `${input.totalLoginDays} 天`,
    },
    {
      id: "streak_3",
      emoji: "🔥",
      title: "連續 3 天",
      description: "連續 3 天登入使用",
      earned: input.loginStreak >= 3,
      progress: `${input.loginStreak} 天`,
    },
    {
      id: "streak_7",
      emoji: "🏅",
      title: "連續 7 天",
      description: "一週堅持北上規劃",
      earned: input.loginStreak >= 7,
      progress: `${input.loginStreak} 天`,
    },
    {
      id: "streak_30",
      emoji: "👑",
      title: "連續 30 天",
      description: "月度跨境達人",
      earned: input.loginStreak >= 30,
      progress: `${input.loginStreak} 天`,
    },
    {
      id: "first_expense",
      emoji: "📒",
      title: "首筆分賬",
      description: "完成第一筆北上記帳",
      earned: input.expenseCount > 0,
    },
    {
      id: "intel",
      emoji: "📢",
      title: "情報達人",
      description: "發佈過北上情報",
      earned: input.postCount > 0,
    },
    {
      id: "border_hero",
      emoji: "🛂",
      title: "口岸回報者",
      description: "提交過口岸即時回報",
      earned: input.reportCount > 0,
    },
    {
      id: "buddy",
      emoji: "👥",
      title: "社交北上",
      description: "發佈過飯搭子或拼車",
      earned: input.buddyCount > 0,
    },
  ];
  return badges;
}

export function parseLoginDays(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((d): d is string => typeof d === "string");
}
