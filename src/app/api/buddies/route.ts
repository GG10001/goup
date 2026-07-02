import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");

  const posts = await prisma.buddyPost.findMany({
    where: {
      status: "open",
      ...(type ? { type } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { joins: true } },
    },
  });

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      type: p.type,
      title: p.title,
      description: p.description,
      venue: p.venue,
      location: p.location,
      peopleMax: p.peopleMax,
      peopleNow: p.peopleNow + p._count.joins,
      author: p.user.name ?? p.user.email.split("@")[0],
      createdAt: p.createdAt,
    })),
  });
}

const createSchema = z.object({
  type: z.enum(["meal", "carpool"]),
  title: z.string().min(1),
  description: z.string(),
  venue: z.string().optional(),
  peopleMax: z.number().int().min(2).max(20).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  location: z.string().optional(),
  fromPlace: z.string().optional(),
  toPlace: z.string().optional(),
  departAt: z.string().optional(),
  seatsTotal: z.number().optional(),
});

export async function POST(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (parsed.data.type === "carpool") {
    const fromPlace = parsed.data.fromPlace?.trim();
    const toPlace = parsed.data.toPlace?.trim();
    if (!fromPlace || !toPlace) {
      return NextResponse.json(
        { error: "Invalid body", message: "請填寫出發地與目的地" },
        { status: 400 },
      );
    }
    const seatsTotal = parsed.data.seatsTotal ?? 3;
    const carpool = await prisma.carpoolPost.create({
      data: {
        userId: user.id,
        fromPlace,
        toPlace,
        departAt: parsed.data.departAt
          ? new Date(parsed.data.departAt)
          : new Date(Date.now() + 3600000),
        seatsTotal,
        seatsLeft: Math.max(0, seatsTotal - 1),
        note: parsed.data.description,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
      },
    });
    return NextResponse.json({ ok: true, carpool });
  }

  const post = await prisma.buddyPost.create({
    data: {
      userId: user.id,
      type: "meal",
      title: parsed.data.title,
      description: parsed.data.description,
      venue: parsed.data.venue,
      peopleMax: parsed.data.peopleMax ?? 4,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      location: parsed.data.location,
    },
  });

  return NextResponse.json({ ok: true, post });
}
