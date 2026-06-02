import { NextResponse } from "next/server";
import { getBorderQueues, haversineKm } from "@/lib/border-immigration";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  const data = await getBorderQueues();

  if (lat && lng) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    if (!Number.isNaN(userLat)) {
      const withDist = data.ports.map((p) => ({
        ...p,
        distanceKm: haversineKm(userLat, userLng, p.lat, p.lng),
      }));
      withDist.sort((a, b) => a.distanceKm - b.distanceKm);
      return NextResponse.json({
        ...data,
        ports: withDist,
        nearest: withDist[0],
      });
    }
  }

  return NextResponse.json(data);
}
