import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { signMobileToken } from "@/lib/mobile-session";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "請填寫電郵及密碼" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user?.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "電郵或密碼錯誤" }, { status: 401 });
    }

    const token = signMobileToken({ sub: user.id, email: user.email });

    return NextResponse.json({
      token,
      user: serializeUser(user),
    });
  } catch (e) {
    console.error("login", e);
    return NextResponse.json({ error: "登入失敗", detail: String(e) }, { status: 500 });
  }
}
