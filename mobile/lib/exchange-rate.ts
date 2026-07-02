import { apiGet } from "@/lib/api";

export type ExchangeQuote = {
  rate: number;
  date: string;
  source: string;
};

let cache: { quote: ExchangeQuote; at: number } | null = null;
const TTL_MS = 60 * 60 * 1000;

export async function fetchCnyToHkdRate(amount = 1): Promise<ExchangeQuote> {
  if (cache && Date.now() - cache.at < TTL_MS) {
    return cache.quote;
  }

  const data = await apiGet<{
    rate: number;
    date: string;
    source: string;
  }>(`/api/exchange?amount=${amount}&from=CNY&to=HKD`);

  const quote: ExchangeQuote = {
    rate: data.rate,
    date: data.date,
    source: data.source,
  };
  cache = { quote, at: Date.now() };
  return quote;
}

export function cnyToHkd(cny: number, rate: number) {
  return Math.round(cny * rate * 100) / 100;
}

export function splitEqual(cny: number, people: string[], rate: number) {
  const count = Math.max(people.length, 1);
  const perCny = Math.round((cny / count) * 100) / 100;
  const perHkd = cnyToHkd(perCny, rate);
  return people.map((personName) => ({
    personName,
    shareCny: perCny,
    shareHkd: perHkd,
  }));
}

export function clearExchangeCache() {
  cache = null;
}
