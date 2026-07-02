import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

const schema = z.object({
  imageBase64: z.string().min(100).max(900_000),
});

export async function POST(req: Request) {
  try {
    const user = await getUserFromAuthHeader(req.headers.get("authorization"));
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid body", message: "相片太大或格式不正確，請換一張較小的圖" },
        { status: 400 },
      );
    }

    const dataUrl = `data:image/jpeg;base64,${parsed.data.imageBase64}`;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { image: dataUrl },
    });

    return NextResponse.json({ ok: true, user: serializeUser(updated) });
  } catch (e) {
    console.error("avatar upload", e);
    return NextResponse.json(
      { error: "Server error", message: "相片上傳失敗" },
      { status: 500 },
    );
  }
}
