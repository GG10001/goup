import { NextResponse } from "next/server";
import { staticMapUrl } from "@/lib/amap";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  const zoom = Number(searchParams.get("zoom") ?? 15);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const url = staticMapUrl(
    lng,
    lat,
    zoom,
    `mid,0xC41E3A,${lng},${lat}`,
  );

  return NextResponse.json({ url });
}
