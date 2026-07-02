import { apiGet } from "@/lib/api";
import { readCache, writeCache } from "@/lib/offline-cache";

export type CachedResult<T> = {
  data: T;
  fromCache: boolean;
  stale?: boolean;
};

/**
 * 先打 API；失敗則讀本機快取（離線優先「讀」）。
 * 寫入類操作仍必須上線，見 APP_STORE_RELEASE.md。
 */
export async function apiGetCached<T>(
  path: string,
  cacheKey: string,
  ttlMs: number,
): Promise<CachedResult<T>> {
  try {
    const data = await apiGet<T>(path);
    await writeCache(cacheKey, data);
    return { data, fromCache: false };
  } catch (networkErr) {
    const cached = await readCache<T>(cacheKey, ttlMs);
    if (cached != null) {
      return { data: cached, fromCache: true, stale: true };
    }
    throw networkErr;
  }
}
