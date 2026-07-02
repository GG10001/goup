import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";
export const dynamic = "force-dynamic";

async function reverseLocationName(lat: number, lng: number) {
  const key = process.env.AMAP_REST_KEY ?? process.env.AMAP_WEB_KEY;
  if (!key) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  try {
    const res = await fetch(
      `https://restapi.amap.com/v3/geocode/regeo?key=${key}&location=${lng},${lat}`,
    );
    const data = (await res.json()) as {
      regeocode?: { formatted_address?: string };
    };
    return data.regeocode?.formatted_address ?? "深圳附近";
  } catch {
    return "深圳附近";
  }
}

export async function GET() {
  const posts = await prisma.communityPost.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      author: p.user.name ?? p.user.email.split("@")[0],
      tag: p.tag,
      content: p.content,
      location: p.location ?? "深圳",
      minutesAgo: Math.floor((Date.now() - p.createdAt.getTime()) / 60000),
      lat: p.lat,
      lng: p.lng,
    })),
  });
}

const postSchema = z.object({
  tag: z.string(),
  content: z.string().min(1).max(500),
  lat: z.number().optional(),
  lng: z.number().optional(),
  location: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = postSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  let location = parsed.data.location?.trim() || null;
  let lat = parsed.data.lat;
  let lng = parsed.data.lng;

  if (lat != null && lng != null && !location) {
    location = await reverseLocationName(lat, lng);
  } else if (!location) {
    location = "深圳";
  }

  const post = await prisma.communityPost.create({
    data: {
      userId: user.id,
      tag: parsed.data.tag,
      content: parsed.data.content,
      lat: lat ?? null,
      lng: lng ?? null,
      location,
    },
  });

  return NextResponse.json({ ok: true, post });
}
