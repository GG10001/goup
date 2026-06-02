import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const amount = Number(searchParams.get("amount") ?? 100);
  const from = searchParams.get("from") ?? "CNY";
  const to = searchParams.get("to") ?? "HKD";

  try {
    const res = await fetch(
      `https://api.frankfurter.app/latest?from=${from}&to=${to}`,
      { next: { revalidate: 3600 } },
    );
    const data = (await res.json()) as {
      rates: Record<string, number>;
      date: string;
    };
    const rate = data.rates[to] ?? 1.08;
    const converted = Math.round(amount * rate * 100) / 100;

    return NextResponse.json({
      from,
      to,
      amount,
      rate,
      converted,
      date: data.date,
      source: "frankfurter.app",
    });
  } catch {
    const rate = from === "CNY" ? 1.08 : 0.93;
    return NextResponse.json({
      from,
      to,
      amount,
      rate,
      converted: Math.round(amount * rate * 100) / 100,
      date: new Date().toISOString().slice(0, 10),
      source: "fallback",
    });
  }
}
