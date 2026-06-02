import { NextResponse } from "next/server";
import { z } from "zod";
import {
  findOrCreateGoogleUser,
  signMobileToken,
} from "@/lib/mobile-session";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  idToken: z.string().optional(),
  email: z.string().email(),
  name: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  googleId: z.string(),
});

async function verifyGoogleIdToken(idToken: string) {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
  );
  if (!res.ok) return null;
  return res.json() as Promise<{
    sub: string;
    email: string;
    name?: string;
    picture?: string;
  }>;
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    let email = parsed.data.email;
    let googleId = parsed.data.googleId;
    let name = parsed.data.name;
    let image = parsed.data.image;

    if (parsed.data.idToken) {
      const verified = await verifyGoogleIdToken(parsed.data.idToken);
      if (!verified) {
        return NextResponse.json({ error: "Invalid Google token" }, { status: 401 });
      }
      email = verified.email;
      googleId = verified.sub;
      name = verified.name ?? name;
      image = verified.picture ?? image;
    }

    const user = await findOrCreateGoogleUser({
      email,
      googleId,
      name,
      image,
    });

    const token = signMobileToken({ sub: user.id, email: user.email });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
      },
    });
  } catch (e) {
    console.error("google auth", e);
    return NextResponse.json(
      { error: "Auth failed", detail: String(e) },
      { status: 500 },
    );
  }
}
