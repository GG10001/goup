export const HK_DEPARTURES = [
  "旺角",
  "尖沙咀",
  "銅鑼灣",
  "荃灣",
  "沙田",
  "元朗",
  "屯門",
  "香港機場",
  "深圳灣口岸（港方）",
];

export const SZ_DESTINATIONS = [
  "福田",
  "羅湖",
  "南山",
  "寶安",
  "龍華",
  "光明",
  "壹方城",
  "海岸城",
  "深圳灣口岸（深方）",
];

export const SEAT_OPTIONS = ["2", "3", "4", "5", "6", "7", "8"];

export function departTimeOptions() {
  const now = new Date();
  const opts: { label: string; iso: string }[] = [];

  for (const h of [1, 2, 3, 4, 6]) {
    const d = new Date(now.getTime() + h * 3600000);
    opts.push({
      label: `${h} 小時後（${d.toLocaleTimeString("zh-HK", { hour: "2-digit", minute: "2-digit" })}）`,
      iso: d.toISOString(),
    });
  }

  const slots = [
    { h: 18, m: 0, tag: "今晚" },
    { h: 20, m: 0, tag: "今晚" },
    { h: 9, m: 0, tag: "明早", nextDay: true },
    { h: 12, m: 0, tag: "明早", nextDay: true },
  ];

  for (const s of slots) {
    const d = new Date(now);
    if (s.nextDay) d.setDate(d.getDate() + 1);
    d.setHours(s.h, s.m, 0, 0);
    if (d.getTime() > now.getTime()) {
      opts.push({
        label: `${s.tag} ${String(s.h).padStart(2, "0")}:${String(s.m).padStart(2, "0")}`,
        iso: d.toISOString(),
      });
    }
  }

  return opts;
}
