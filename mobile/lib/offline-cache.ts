import AsyncStorage from "@react-native-async-storage/async-storage";

type Entry<T> = { data: T; at: number };

export async function readCache<T>(key: string, maxAgeMs: number): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry<T>;
    if (Date.now() - entry.at > maxAgeMs) return null;
    return entry.data;
  } catch {
    return null;
  }
}

export async function writeCache<T>(key: string, data: T) {
  const entry: Entry<T> = { data, at: Date.now() };
  await AsyncStorage.setItem(key, JSON.stringify(entry));
}

export const CACHE_TTL = {
  /** 口岸 / 排隊 — 官方約 15 分鐘更新 */
  border: 20 * 60 * 1000,
  queues: 20 * 60 * 1000,
  malls: 24 * 60 * 60 * 1000,
  exchange: 60 * 60 * 1000,
  geo: 30 * 60 * 1000,
  /** 個人記帳 — 離線可回看較久 */
  expenses: 7 * 24 * 60 * 60 * 1000,
  guides: 7 * 24 * 60 * 60 * 1000,
  transport: 7 * 24 * 60 * 60 * 1000,
} as const;
