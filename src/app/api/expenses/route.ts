import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

function periodStart(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function expenseStats(expenses: Awaited<ReturnType<typeof fetchExpenses>>) {
  let unpaidSplitCount = 0;
  let pendingCny = 0;
  let pendingHkd = 0;
  let totalCny = 0;
  let totalHkd = 0;

  for (const e of expenses) {
    totalCny += e.amountCny;
    totalHkd += e.amountHkd;
    for (const s of e.splits) {
      if (s.personName === "我" || s.paid) continue;
      unpaidSplitCount++;
      pendingCny += s.shareCny;
      pendingHkd += s.shareHkd;
    }
  }

  return {
    expenseCount: expenses.length,
    unpaidSplitCount,
    pendingCny: Math.round(pendingCny * 100) / 100,
    pendingHkd: Math.round(pendingHkd * 100) / 100,
    totalCny: Math.round(totalCny * 100) / 100,
    totalHkd: Math.round(totalHkd * 100) / 100,
  };
}

async function fetchExpenses(userId: string, days: number) {
  return prisma.expense.findMany({
    where: {
      userId,
      createdAt: { gte: periodStart(days) },
    },
    orderBy: { createdAt: "desc" },
    include: { splits: true },
  });
}

export async function GET(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const days = Math.min(30, Math.max(7, Number(searchParams.get("days") ?? 7) || 7));

  const expenses = await fetchExpenses(user.id, days);

  return NextResponse.json({
    periodDays: days,
    stats: expenseStats(expenses),
    expenses: expenses.map((e) => ({
      id: e.id,
      title: e.title,
      amountCny: e.amountCny,
      amountHkd: e.amountHkd,
      rate: e.rate,
      createdAt: e.createdAt.toISOString(),
      splits: e.splits,
    })),
  });
}

const splitSchema = z.object({
  personName: z.string(),
  shareCny: z.number(),
  shareHkd: z.number(),
});

const createSchema = z.object({
  title: z.string(),
  amountCny: z.number().positive(),
  rate: z.number().positive(),
  category: z.string().optional(),
  tripLabel: z.string().optional(),
  paidBy: z.string().optional(),
  splits: z.array(splitSchema).optional(),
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

  const amountHkd =
    Math.round(parsed.data.amountCny * parsed.data.rate * 100) / 100;

  const expense = await prisma.expense.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      amountCny: parsed.data.amountCny,
      amountHkd,
      rate: parsed.data.rate,
      category: parsed.data.category,
      tripLabel: parsed.data.tripLabel,
      paidBy: parsed.data.paidBy,
      splits: parsed.data.splits?.length
        ? {
            create: parsed.data.splits.map((s) => ({
              ...s,
              paid: s.personName === "我",
            })),
          }
        : undefined,
    },
    include: { splits: true },
  });

  return NextResponse.json({
    ok: true,
    expense: {
      ...expense,
      createdAt: expense.createdAt.toISOString(),
    },
  });
}
