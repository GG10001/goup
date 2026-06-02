import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

const TTL_SEC = 30 * 24 * 60 * 60;

function secret() {
  const s = process.env.MOBILE_JWT_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("MOBILE_JWT_SECRET or NEXTAUTH_SECRET required");
  return s;
}

function b64url(buf: Buffer) {
  return buf.toString("base64url");
}

function fromB64url(s: string) {
  return Buffer.from(s, "base64url");
}

export type MobileTokenPayload = {
  sub: string;
  email: string;
  exp: number;
};

export function signMobileToken(payload: Omit<MobileTokenPayload, "exp">) {
  const exp = Math.floor(Date.now() / 1000) + TTL_SEC;
  const body = JSON.stringify({ ...payload, exp });
  const sig = createHmac("sha256", secret()).update(body).digest();
  return `${b64url(Buffer.from(body))}.${b64url(sig)}`;
}

export function verifyMobileToken(token: string): MobileTokenPayload | null {
  const [bodyPart, sigPart] = token.split(".");
  if (!bodyPart || !sigPart) return null;
  const body = fromB64url(bodyPart).toString("utf8");
  const expected = createHmac("sha256", secret()).update(body).digest();
  const actual = fromB64url(sigPart);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
    return null;
  const payload = JSON.parse(body) as MobileTokenPayload;
  if (payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

export async function getUserFromAuthHeader(
  authHeader: string | null,
) {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  const payload = verifyMobileToken(token);
  if (!payload) return null;
  return prisma.user.findUnique({ where: { id: payload.sub } });
}

export async function findOrCreateGoogleUser(input: {
  email: string;
  name?: string | null;
  image?: string | null;
  googleId: string;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ googleId: input.googleId }, { email: input.email }],
    },
  });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        googleId: input.googleId,
        name: input.name ?? existing.name,
        image: input.image ?? existing.image,
      },
    });
  }
  return prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      image: input.image,
      googleId: input.googleId,
    },
  });
}
