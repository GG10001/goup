import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@crossborder.hk";
  const user =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.create({
      data: {
        email,
        name: "北上達人",
        googleId: "demo-seed-user",
      },
    }));

  const existing = await prisma.communityPost.count();
  if (existing === 0) {
    await prisma.communityPost.createMany({
      data: [
        {
          userId: user.id,
          tag: "山姆",
          content: "福田山姆烤雞今日下午已售罄，建議改買瑞士卷。",
          location: "福田區",
          lat: 22.534,
          lng: 114.055,
        },
        {
          userId: user.id,
          tag: "火鍋",
          content: "海岸城探魚今晚不用排隊，Walk-in 即可。",
          location: "南山區海岸城",
          lat: 22.518,
          lng: 113.934,
        },
      ],
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
