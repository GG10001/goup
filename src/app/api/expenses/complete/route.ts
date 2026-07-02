import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

const schema = z.object({
  days: z.number().int().min(7).max(30).optional(),
});

function periodStart(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export async function POST(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  const days = parsed.success ? (parsed.data.days ?? 7) : 7;
  const since = periodStart(days);

  const unpaid = await prisma.expenseSplit.findMany({
    where: {
      paid: false,
      personName: { not: "我" },
      expense: { userId: user.id, createdAt: { gte: since } },
    },
    select: { personName: true, shareCny: true, shareHkd: true },
  });

  if (unpaid.length > 0) {
    const byPerson = new Map<string, { cny: number; hkd: number }>();
    for (const s of unpaid) {
      const cur = byPerson.get(s.personName) ?? { cny: 0, hkd: 0 };
      cur.cny += s.shareCny;
      cur.hkd += s.shareHkd;
      byPerson.set(s.personName, cur);
    }
    const pending = [...byPerson.entries()].map(([name, v]) => ({
      name,
      shareCny: Math.round(v.cny * 100) / 100,
      shareHkd: Math.round(v.hkd * 100) / 100,
    }));

    return NextResponse.json(
      {
        error: "Incomplete",
        message: "尚有未收款項目，請先標記所有已付款的人",
        pending,
      },
      { status: 400 },
    );
  }

  const deleted = await prisma.expense.deleteMany({
    where: { userId: user.id, createdAt: { gte: since } },
  });

  return NextResponse.json({ ok: true, deleted: deleted.count, periodDays: days });
}
