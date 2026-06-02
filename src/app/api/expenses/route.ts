import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expenses = await prisma.expense.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { splits: true },
  });

  const totalCny = expenses.reduce((s, e) => s + e.amountCny, 0);
  const totalHkd = expenses.reduce((s, e) => s + e.amountHkd, 0);

  return NextResponse.json({ expenses, totalCny, totalHkd });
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
            create: parsed.data.splits,
          }
        : undefined,
    },
    include: { splits: true },
  });

  return NextResponse.json({ ok: true, expense });
}
