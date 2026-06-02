import { NextResponse } from "next/server";
import { ESIM_LINKS, TRANSPORT_LINKS, WALLET_TIPS } from "@/lib/data/transport";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    links: TRANSPORT_LINKS,
    walletTips: WALLET_TIPS,
    esimLinks: ESIM_LINKS,
  });
}
