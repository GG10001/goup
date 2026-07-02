import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

const schema = z.object({
  personName: z.string().min(1),
  days: z.number().int().min(7).max(30).optional(),
});

export async function POST(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (parsed.data.personName === "我") {
    return NextResponse.json(
      { error: "Cannot modify", message: "「我」無需標記收款" },
      { status: 400 },
    );
  }

  const days = parsed.data.days ?? 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const result = await prisma.expenseSplit.updateMany({
    where: {
      personName: parsed.data.personName,
      paid: false,
      expense: { userId: user.id, createdAt: { gte: since } },
    },
    data: { paid: true },
  });

  return NextResponse.json({ ok: true, updated: result.count });
}
