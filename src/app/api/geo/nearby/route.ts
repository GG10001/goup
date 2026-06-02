import { NextResponse } from "next/server";
import { getBorderQueues, haversineKm } from "@/lib/border-immigration";
import { getRestaurantQueues } from "@/lib/queues-service";
import { fetchShenzhenMalls } from "@/lib/amap";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const [border, restaurants, mallsRaw] = await Promise.all([
    getBorderQueues(),
    getRestaurantQueues(),
    fetchShenzhenMalls(),
  ]);

  const ports = border.ports
    .map((p) => ({
      ...p,
      distanceKm: haversineKm(lat, lng, p.lat, p.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const restaurantsNear = restaurants
    .map((r) => ({
      ...r,
      distanceKm: haversineKm(lat, lng, r.lat, r.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 5);

  const malls = (mallsRaw.length ? mallsRaw : [])
    .map((m) => ({
      ...m,
      distanceKm: haversineKm(lat, lng, m.lat, m.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  const inHongKong = lat > 22.15 && lat < 22.58 && lng > 113.8 && lng < 114.5;
  const inShenzhen = lat > 22.45 && lat < 22.85 && lng > 113.75 && lng < 114.4;

  return NextResponse.json({
    region: inHongKong ? "hong_kong" : inShenzhen ? "shenzhen" : "unknown",
    nearestPort: ports[0],
    recommendedPort: border.recommended,
    nearbyRestaurants: restaurantsNear,
    nearbyMalls: malls,
    tip: inHongKong
      ? `最近口岸：${ports[0]?.name}（約 ${ports[0]?.distanceKm.toFixed(1)} km）`
      : inShenzhen
        ? `附近商場：${malls[0]?.name ?? "—"}`
        : "開啟定位以獲取口岸與商場建議",
  });
}
