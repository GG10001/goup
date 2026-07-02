import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";
import { nextStreak, todayKey } from "@/lib/login-streak";
import { parseLoginDays } from "@/lib/achievements";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authUser = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = todayKey();
  const existingDays = parseLoginDays(authUser.loginDays);
  const isFirstLoginToday = !existingDays.includes(today);
  const streak = nextStreak(authUser.lastLoginDay, authUser.loginStreak);

  const user = await prisma.user.update({
    where: { id: authUser.id },
    data: {
      lastLoginDay: today,
      loginStreak: streak,
      ...(isFirstLoginToday
        ? {
            loginDays: [today, ...existingDays].slice(0, 400),
            totalLoginDays: { increment: 1 },
          }
        : {}),
    },
  });

  return NextResponse.json({
    user: serializeUser(user),
    newDailyAchievement: isFirstLoginToday,
    dailyAchievement: isFirstLoginToday
      ? {
          id: "daily",
          emoji: "☀️",
          title: "每日簽到",
          description: `今日簽到成功！累計 ${user.totalLoginDays} 天`,
        }
      : null,
  });
}
