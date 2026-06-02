/** 大牌餐廳排隊 — 整合公開 API + 本地 seed 資料 */

export type RestaurantQueue = {
  id: string;
  brand: string;
  name: string;
  branch: string;
  city: string;
  waitMinutes: number | null;
  status: "open" | "busy" | "closed" | "unknown";
  statusLabel: string;
  lat: number;
  lng: number;
  updatedAt: string;
  source: string;
};

const SEED: RestaurantQueue[] = [
  {
    id: "haidilao-kk",
    brand: "海底撈",
    name: "海底撈",
    branch: "KK Mall",
    city: "深圳",
    waitMinutes: 45,
    status: "busy",
    statusLabel: "繁忙",
    lat: 22.5412,
    lng: 114.1018,
    updatedAt: new Date().toISOString(),
    source: "seed",
  },
  {
    id: "taier-coco",
    brand: "太二酸菜魚",
    name: "太二酸菜魚",
    branch: "COCO Park",
    city: "深圳",
    waitMinutes: 25,
    status: "busy",
    statusLabel: "中等",
    lat: 22.5345,
    lng: 114.055,
    updatedAt: new Date().toISOString(),
    source: "seed",
  },
  {
    id: "xicha-yifang",
    brand: "喜茶",
    name: "喜茶",
    branch: "壹方城",
    city: "深圳",
    waitMinutes: 12,
    status: "open",
    statusLabel: "較快",
    lat: 22.552,
    lng: 113.887,
    updatedAt: new Date().toISOString(),
    source: "seed",
  },
  {
    id: "nayuki-happy",
    brand: "奈雪的茶",
    name: "奈雪的茶",
    branch: "歡樂海岸",
    city: "深圳",
    waitMinutes: 8,
    status: "open",
    statusLabel: "暢通",
    lat: 22.523,
    lng: 113.987,
    updatedAt: new Date().toISOString(),
    source: "seed",
  },
  {
    id: "探鱼-海岸城",
    brand: "探魚",
    name: "探魚",
    branch: "海岸城",
    city: "深圳",
    waitMinutes: 60,
    status: "busy",
    statusLabel: "繁忙",
    lat: 22.518,
    lng: 113.934,
    updatedAt: new Date().toISOString(),
    source: "seed",
  },
];

async function fetchGuluStyle(): Promise<RestaurantQueue[]> {
  try {
    const res = await fetch(
      "https://api.gulu.com.hk/api/v1/restaurants?city=shenzhen",
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        name: string;
        brand?: string;
        branch?: string;
        wait_time?: number;
        status?: string;
        lat?: number;
        lng?: number;
      }>;
    };
    if (!data.data?.length) return [];
    return data.data.map((r) => ({
      id: String(r.id),
      brand: r.brand ?? r.name,
      name: r.name,
      branch: r.branch ?? "",
      city: "深圳",
      waitMinutes: r.wait_time ?? null,
      status:
        (r.wait_time ?? 0) > 45
          ? "busy"
          : (r.wait_time ?? 0) > 0
            ? "open"
            : "unknown",
      statusLabel:
        (r.wait_time ?? 0) > 45
          ? "繁忙"
          : (r.wait_time ?? 0) > 15
            ? "中等"
            : "較快",
      lat: r.lat ?? 22.54,
      lng: r.lng ?? 114.05,
      updatedAt: new Date().toISOString(),
      source: "gulu",
    }));
  } catch {
    return [];
  }
}

export async function getRestaurantQueues(): Promise<RestaurantQueue[]> {
  const live = await fetchGuluStyle();
  if (live.length > 0) return live;
  return SEED;
}
