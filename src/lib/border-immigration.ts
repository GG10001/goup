import { readFile } from "fs/promises";
import path from "path";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const CPQ_VISITOR_URL =
  "https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeV.json";
const CPQ_RESIDENT_URL =
  "https://secure1.info.gov.hk/immd/mobileapps/2bb9ae17/data/CPQueueTimeR.json";

export type PortCode =
  | "HYW"
  | "HZM"
  | "LMC"
  | "LSC"
  | "LWS"
  | "MKT"
  | "SBC"
  | "STK";

export const PORTS: Record<
  PortCode,
  { name: string; nameEn: string; lat: number; lng: number }
> = {
  LWS: { name: "羅湖", nameEn: "Lo Wu", lat: 22.528, lng: 114.113 },
  LMC: { name: "落馬洲", nameEn: "Lok Ma Chau", lat: 22.515, lng: 114.061 },
  LSC: {
    name: "落馬洲支線（福田）",
    nameEn: "Futian / Lok Ma Chau Spur",
    lat: 22.515,
    lng: 114.061,
  },
  STK: { name: "深圳灣", nameEn: "Shenzhen Bay", lat: 22.494, lng: 113.94 },
  HYW: { name: "香園圍", nameEn: "Heung Yuen Wai", lat: 22.545, lng: 114.158 },
  HZM: {
    name: "港珠澳大橋",
    nameEn: "HZMB",
    lat: 22.316,
    lng: 113.936,
  },
  MKT: { name: "文錦渡", nameEn: "Man Kam To", lat: 22.548, lng: 114.127 },
  SBC: { name: "沙頭角", nameEn: "Sha Tau Kok", lat: 22.548, lng: 114.227 },
};

type QueueFile = Record<
  string,
  { arrQueue: number; depQueue: number }
>;

function levelFromCode(code: number): "green" | "yellow" | "red" | "closed" {
  if (code >= 99) return "closed";
  if (code === 4) return "closed";
  if (code <= 0) return "green";
  if (code === 1) return "yellow";
  return "red";
}

export function queueCodeLabel(code: number, audience: "visitor" | "resident") {
  if (code >= 99) return "非服務時段";
  if (code === 4) return "系統維護";
  const visitorMap: Record<number, string> = {
    0: "正常（一般 <30 分鐘）",
    1: "繁忙（一般 <45 分鐘）",
    2: "非常繁忙（一般 ≥45 分鐘）",
  };
  const residentMap: Record<number, string> = {
    0: "正常（一般 <15 分鐘）",
    1: "繁忙（一般 <30 分鐘）",
    2: "非常繁忙（一般 ≥30 分鐘）",
  };
  const map = audience === "visitor" ? visitorMap : residentMap;
  return map[code] ?? `狀態碼 ${code}`;
}

function levelLabel(level: string) {
  const map: Record<string, string> = {
    green: "暢通",
    yellow: "繁忙",
    red: "擁擠",
    closed: "非服務/維護",
  };
  return map[level] ?? level;
}

async function readQueueFile(name: string) {
  const filePath = path.join(process.cwd(), "data", "border", name);
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as QueueFile;
}

async function fetchLiveQueue(url: string) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as QueueFile;
  } catch {
    return null;
  }
}

async function loadQueueData() {
  const [liveV, liveR] = await Promise.all([
    fetchLiveQueue(CPQ_VISITOR_URL),
    fetchLiveQueue(CPQ_RESIDENT_URL),
  ]);
  if (liveV && liveR) {
    return { visitor: liveV, resident: liveR, source: "live" as const };
  }
  const [visitor, resident] = await Promise.all([
    readQueueFile("CPQueueTimeV.json"),
    readQueueFile("CPQueueTimeR.json"),
  ]);
  return { visitor, resident, source: "cache" as const };
}

type BorderReportWithUser = Prisma.BorderReportGetPayload<{
  include: { user: { select: { name: true } } };
}>;

export async function getBorderQueues() {
  const { visitor, resident, source } = await loadQueueData();

  const since = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const userReports = await prisma.borderReport
    .findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { user: { select: { name: true } } },
    })
    .catch((): BorderReportWithUser[] => []);

  const ports = (Object.keys(PORTS) as PortCode[]).map((code) => {
    const v = visitor[code] ?? { arrQueue: 0, depQueue: 0 };
    const r = resident[code] ?? { arrQueue: 0, depQueue: 0 };
    const maxQueue = Math.max(v.arrQueue, v.depQueue, r.arrQueue, r.depQueue);
    const level = levelFromCode(maxQueue);
    return {
      code,
      ...PORTS[code],
      visitor: {
        arrival: v.arrQueue,
        departure: v.depQueue,
        arrivalLevel: levelFromCode(v.arrQueue),
        departureLevel: levelFromCode(v.depQueue),
        arrivalLabel: queueCodeLabel(v.arrQueue, "visitor"),
        departureLabel: queueCodeLabel(v.depQueue, "visitor"),
      },
      resident: {
        arrival: r.arrQueue,
        departure: r.depQueue,
        arrivalLevel: levelFromCode(r.arrQueue),
        departureLevel: levelFromCode(r.depQueue),
        arrivalLabel: queueCodeLabel(r.arrQueue, "resident"),
        departureLabel: queueCodeLabel(r.depQueue, "resident"),
      },
      level,
      levelLabel: levelLabel(level),
      userReports: (() => {
        const seen = new Set<string>();
        const list: BorderReportWithUser[] = [];
        for (const rep of userReports) {
          if (rep.portCode !== code || seen.has(rep.userId)) continue;
          seen.add(rep.userId);
          list.push(rep);
          if (list.length >= 5) break;
        }
        return list.map((rep) => ({
          level: rep.level,
          note: rep.note,
          author: rep.user.name ?? "用戶",
          minutesAgo: Math.max(
            0,
            Math.floor((Date.now() - rep.createdAt.getTime()) / 60000),
          ),
        }));
      })(),
      updatedAt: new Date().toISOString(),
      source:
        source === "live"
          ? "香港入境事務處 CPQueueTime（即時）"
          : "香港入境事務處 CPQueueTime（離線備份）",
    };
  });

  const open = ports.filter((p) => p.level !== "closed");
  const recommended =
    open.length > 0
      ? [...open].sort((a, b) => {
          const score = (p: typeof a) => {
            const lv = { green: 0, yellow: 1, red: 2, closed: 9 }[p.level];
            return lv;
          };
          return score(a) - score(b);
        })[0]
      : ports[0];

  return {
    ports,
    recommended: {
      code: recommended.code,
      name: recommended.name,
      reason: `目前${recommended.levelLabel}，建議經此口岸北上`,
    },
    refreshHint: "官方數據約每 15 分鐘更新",
    dataSource: source,
  };
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
