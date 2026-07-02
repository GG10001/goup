import { NextResponse } from "next/server";
import { getRestaurantQueues } from "@/lib/queues-service";
import { haversineKm } from "@/lib/border-immigration";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  let items = await getRestaurantQueues();

  if (lat && lng) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    if (!Number.isNaN(userLat)) {
      items = [...items]
        .map((r) => ({
          ...r,
          distanceKm: haversineKm(userLat, userLng, r.lat, r.lng),
        }))
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }
  }

  const liveCount = items.filter((r) => r.source !== "seed").length;
  const primarySource =
    liveCount > 0 ? items.find((r) => r.source !== "seed")?.source ?? "live" : "seed";

  return NextResponse.json({
    restaurants: items,
    updatedAt: new Date().toISOString(),
    meta: {
      primarySource,
      liveCount,
      total: items.length,
      label:
        liveCount > 0
          ? `真實 API（${primarySource}）· ${liveCount} 間`
          : "參考數據（API 暫不可用時顯示）",
    },
  });
}
