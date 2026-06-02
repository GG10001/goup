const AMAP_BASE = "https://restapi.amap.com/v3";

function restKey() {
  return process.env.AMAP_REST_KEY ?? process.env.AMAP_WEB_KEY ?? "";
}

export async function amapPlaceSearch(
  keywords: string,
  city = "深圳",
  types?: string,
) {
  const key = restKey();
  if (!key) return { pois: [] as AmapPoi[], error: "AMAP key not configured" };

  const params = new URLSearchParams({
    key,
    keywords,
    city,
    citylimit: "true",
    offset: "25",
    page: "1",
    extensions: "all",
  });
  if (types) params.set("types", types);

  const res = await fetch(`${AMAP_BASE}/place/text?${params}`);
  const data = (await res.json()) as {
    status: string;
    info: string;
    pois?: AmapPoi[];
  };
  if (data.status !== "1") {
    return { pois: [] as AmapPoi[], error: data.info };
  }
  return { pois: data.pois ?? [] };
}

export type AmapPoi = {
  id: string;
  name: string;
  type: string;
  address: string;
  location: string;
  tel?: string;
  photos?: { url: string }[];
};

export function parseLocation(loc: string) {
  const [lng, lat] = loc.split(",").map(Number);
  return { lat, lng };
}

export function staticMapUrl(
  lng: number,
  lat: number,
  zoom = 14,
  markers?: string,
) {
  const key = restKey();
  const size = "750*400";
  const markerPart = markers
    ? `&markers=${encodeURIComponent(markers)}`
    : `&markers=mid,0xC41E3A,${lng},${lat}`;
  return `https://restapi.amap.com/v3/staticmap?location=${lng},${lat}&zoom=${zoom}&size=${size}${markerPart}&key=${key}`;
}

export const SHENZHEN_MALL_KEYWORDS = [
  "万象城",
  "壹方城",
  "海岸城",
  "COCO Park",
  "益田假日广场",
  "京基百纳",
  "欢乐海岸",
  "卓悦中心",
  "KK Mall",
  "天虹商场",
];

export async function fetchShenzhenMalls() {
  const all: Array<{
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    tel?: string;
    photo?: string;
    type: string;
  }> = [];

  for (const kw of SHENZHEN_MALL_KEYWORDS) {
    const { pois } = await amapPlaceSearch(kw, "深圳", "060100|060101");
    for (const p of pois) {
      if (!p.location) continue;
      const { lat, lng } = parseLocation(p.location);
      if (Number.isNaN(lat)) continue;
      all.push({
        id: p.id,
        name: p.name,
        address: p.address || "深圳",
        lat,
        lng,
        tel: p.tel,
        photo: p.photos?.[0]?.url,
        type: p.type,
      });
    }
  }

  const seen = new Set<string>();
  return all.filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}
