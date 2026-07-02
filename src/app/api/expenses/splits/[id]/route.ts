import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  paid: z.boolean(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const split = await prisma.expenseSplit.findFirst({
    where: { id, expense: { userId: user.id } },
  });
  if (!split) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (split.personName === "我") {
    return NextResponse.json(
      { error: "Cannot modify", message: "「我」無需標記收款" },
      { status: 400 },
    );
  }

  const updated = await prisma.expenseSplit.update({
    where: { id },
    data: { paid: parsed.data.paid },
  });

  return NextResponse.json({ ok: true, split: updated });
}
