import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

const schema = z.object({
  portCode: z.string(),
  level: z.enum(["green", "yellow", "red"]),
  note: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getUserFromAuthHeader(req.headers.get("authorization"));
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "請先登入後再提交回報" },
        { status: 401 },
      );
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const existing = await prisma.borderReport.findFirst({
      where: { userId: user.id, portCode: parsed.data.portCode },
      orderBy: { createdAt: "desc" },
    });

    const report = existing
      ? await prisma.borderReport.update({
          where: { id: existing.id },
          data: {
            level: parsed.data.level,
            note: parsed.data.note,
            lat: parsed.data.lat,
            lng: parsed.data.lng,
            createdAt: new Date(),
          },
        })
      : await prisma.borderReport.create({
          data: {
            userId: user.id,
            portCode: parsed.data.portCode,
            level: parsed.data.level,
            note: parsed.data.note,
            lat: parsed.data.lat,
            lng: parsed.data.lng,
          },
        });

    return NextResponse.json({ ok: true, report, updated: Boolean(existing) });
  } catch (e) {
    console.error("border report", e);
    return NextResponse.json(
      {
        error: "Database error",
        message: "回報寫入失敗，請確認 DATABASE_URL 與 prisma db push 已完成",
        detail: String(e),
      },
      { status: 500 },
    );
  }
}
