import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";
import { buildAchievements } from "@/lib/achievements";
import { serializeUser } from "@/lib/user-profile";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [expenseCount, postCount, reportCount, buddyCount] = await Promise.all([
    prisma.expense.count({ where: { userId: user.id } }),
    prisma.communityPost.count({ where: { userId: user.id } }),
    prisma.borderReport.count({ where: { userId: user.id } }),
    prisma.buddyPost.count({ where: { userId: user.id } }),
  ]);

  const badges = buildAchievements({
    loginStreak: user.loginStreak,
    totalLoginDays: user.totalLoginDays,
    expenseCount,
    postCount,
    reportCount,
    buddyCount,
  });

  const earned = badges.filter((b) => b.earned).length;

  return NextResponse.json({
    user: serializeUser(user),
    badges,
    earned,
    total: badges.length,
  });
}
