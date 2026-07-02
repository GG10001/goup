import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiUrl } from "@/lib/api-url";

const TOKEN_KEY = "cbl_auth_token";

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string | null) {
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

async function headers() {
  const token = await getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseError(res: Response) {
  const text = await res.text();
  try {
    const json = JSON.parse(text) as {
      error?: string;
      detail?: string;
      message?: string;
    };
    if (json.error === "Unauthorized") {
      return json.message ?? "請先登入後再操作（設定 → 登入）";
    }
    return json.message ?? json.error ?? json.detail ?? text;
  } catch {
    return text || `HTTP ${res.status}`;
  }
}

function apiErrorMessage(err: unknown): string {
  if (err instanceof TypeError) {
    const base = getApiUrl();
    return (
      `無法連接 API（${base}）\n\n` +
      "請確認：\n" +
      "1. 專案根目錄已執行 npm run dev\n" +
      "2. 手機與 Mac 同一 Wi‑Fi\n" +
      "3. 手機瀏覽器能打開 " +
      base +
      "/api/health"
    );
  }
  return err instanceof Error ? err.message : "網絡錯誤";
}

export async function apiGet<T>(path: string): Promise<T> {
  const base = getApiUrl();
  try {
    const res = await fetch(`${base}${path}`, { headers: await headers() });
    if (!res.ok) {
      throw new Error(await parseError(res));
    }
    return res.json() as Promise<T>;
  } catch (e) {
    throw new Error(apiErrorMessage(e));
  }
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const base = getApiUrl();
  try {
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(await parseError(res));
    }
    return res.json() as Promise<T>;
  } catch (e) {
    throw new Error(apiErrorMessage(e));
  }
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const base = getApiUrl();
  try {
    const res = await fetch(`${base}${path}`, {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(await parseError(res));
    }
    return res.json() as Promise<T>;
  } catch (e) {
    throw new Error(apiErrorMessage(e));
  }
}
