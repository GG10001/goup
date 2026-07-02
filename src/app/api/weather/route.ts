import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const DEFAULT = { lat: 22.3193, lng: 114.1694, city: "香港" };

export async function GET(req: Request) {
  const key =
    process.env.OPENWEATHER_API_KEY ??
    process.env.WEATHER_API_KEY ??
    "70341a34ba262c295521fe55dd2c9295";

  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat") ?? DEFAULT.lat);
  const lng = Number(searchParams.get("lng") ?? DEFAULT.lng);

  try {
    const url =
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}` +
      `&appid=${key}&units=metric&lang=zh_tw`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Weather unavailable", temp: null, description: "—" },
        { status: 200 },
      );
    }
    const data = (await res.json()) as {
      main?: { temp?: number };
      weather?: { description?: string; icon?: string }[];
      name?: string;
    };
    return NextResponse.json({
      temp: data.main?.temp ?? null,
      description: data.weather?.[0]?.description ?? "—",
      icon: data.weather?.[0]?.icon ?? null,
      city: data.name ?? DEFAULT.city,
    });
  } catch {
    return NextResponse.json({
      temp: null,
      description: "無法取得天氣",
      city: DEFAULT.city,
    });
  }
}
