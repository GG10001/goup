import { NextResponse } from "next/server";
import { INSURANCE_TIPS, MEDICAL_GLOSSARY } from "@/lib/data/medical-glossary";

export async function GET() {
  return NextResponse.json({
    glossary: MEDICAL_GLOSSARY,
    insuranceTips: INSURANCE_TIPS,
  });
}
