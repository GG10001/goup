import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(1).max(40).optional(),
  gender: z.enum(["男", "女", "其他", "不願透露"]).optional().nullable(),
  age: z.number().int().min(1).max(120).optional().nullable(),
  image: z.string().max(900_000).optional().nullable(),
  favoriteFriends: z.array(z.string().min(1).max(20)).max(20).optional(),
});

export async function PATCH(req: Request) {
  try {
    const user = await getUserFromAuthHeader(req.headers.get("authorization"));
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid body",
          message: "資料格式不正確，請檢查名稱與年齡",
          detail: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const data: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.gender !== undefined) data.gender = parsed.data.gender;
    if (parsed.data.age !== undefined) data.age = parsed.data.age;
    if (parsed.data.image !== undefined) data.image = parsed.data.image || null;
    if (parsed.data.favoriteFriends !== undefined) {
      data.favoriteFriends = parsed.data.favoriteFriends;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
    });

    return NextResponse.json({ ok: true, user: serializeUser(updated) });
  } catch (e) {
    console.error("profile PATCH", e);
    return NextResponse.json(
      {
        error: "Server error",
        message: "儲存失敗，請確認 API 已啟動且資料庫已更新（npx prisma db push）",
        detail: String(e),
      },
      { status: 500 },
    );
  }
}
