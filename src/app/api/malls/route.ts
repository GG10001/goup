import { NextResponse } from "next/server";
import { fetchShenzhenMalls } from "@/lib/amap";
import { haversineKm } from "@/lib/border-immigration";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

const FALLBACK_MALLS = [
  {
    id: "mixc-sz",
    name: "深圳萬象城",
    address: "羅湖區寶安南路1881號",
    lat: 22.5412,
    lng: 114.1018,
    type: "購物中心",
  },
  {
    id: "uniwalk",
    name: "壹方城",
    address: "寶安區新湖路99號",
    lat: 22.552,
    lng: 113.887,
    type: "購物中心",
  },
  {
    id: "coco-park",
    name: "COCO Park",
    address: "福田區福華三路",
    lat: 22.5345,
    lng: 114.055,
    type: "購物中心",
  },
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  let malls = await fetchShenzhenMalls();
  if (malls.length === 0) malls = FALLBACK_MALLS;

  if (lat && lng) {
    const userLat = Number(lat);
    const userLng = Number(lng);
    if (!Number.isNaN(userLat)) {
      malls = [...malls]
        .map((m) => ({
          ...m,
          distanceKm: haversineKm(userLat, userLng, m.lat, m.lng),
        }))
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }
  }

  return NextResponse.json({ malls, source: malls.length ? "amap" : "fallback" });
}
