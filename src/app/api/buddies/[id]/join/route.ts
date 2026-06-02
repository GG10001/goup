import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromAuthHeader } from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getUserFromAuthHeader(req.headers.get("authorization"));
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const post = await prisma.buddyPost.findUnique({
    where: { id },
    include: { _count: { select: { joins: true } } },
  });

  if (!post || post.status !== "open") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const current = post.peopleNow + post._count.joins;
  if (current >= post.peopleMax) {
    return NextResponse.json({ error: "Full" }, { status: 409 });
  }

  await prisma.buddyJoin.upsert({
    where: { postId_userId: { postId: id, userId: user.id } },
    create: { postId: id, userId: user.id },
    update: {},
  });

  return NextResponse.json({ ok: true });
}
