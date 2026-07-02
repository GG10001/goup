import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signMobileToken } from "@/lib/mobile-session";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "請填寫有效電郵及至少 6 位密碼" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing) {
      return NextResponse.json({ error: "此電郵已註冊，請直接登入" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name ?? parsed.data.email.split("@")[0],
        passwordHash: hashPassword(parsed.data.password),
      },
    });

    const token = signMobileToken({ sub: user.id, email: user.email });

    return NextResponse.json({
      token,
      user: serializeUser(user),
    });
  } catch (e) {
    console.error("register", e);
    return NextResponse.json({ error: "註冊失敗", detail: String(e) }, { status: 500 });
  }
}
