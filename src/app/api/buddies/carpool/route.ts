import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await prisma.carpoolPost.findMany({
    where: { status: "open" },
    orderBy: { departAt: "asc" },
    take: 40,
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json({
    carpools: items.map((c) => ({
      id: c.id,
      fromPlace: c.fromPlace,
      toPlace: c.toPlace,
      departAt: c.departAt,
      seatsTotal: c.seatsTotal,
      seatsLeft: c.seatsLeft,
      note: c.note,
      author: c.user.name ?? c.user.email.split("@")[0],
    })),
  });
}
