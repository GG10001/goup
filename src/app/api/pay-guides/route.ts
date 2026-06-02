import { NextResponse } from "next/server";
import { PAY_GUIDES } from "@/lib/data/pay-guides";

export async function GET() {
  return NextResponse.json({ guides: PAY_GUIDES });
}
