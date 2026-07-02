import Constants from "expo-constants";
import { Platform } from "react-native";

/** Next.js API port — must match `npm run dev` (default 3000). */
const API_PORT = process.env.EXPO_PUBLIC_API_PORT ?? "3000";

/**
 * Same machine that serves the JS bundle (Expo Metro).
 * Physical device on Wi‑Fi must use this IP, not localhost.
 */
function metroHostIp(): string | null {
  const go = Constants.expoGoConfig as { debuggerHost?: string } | null | undefined;
  if (go?.debuggerHost) {
    return go.debuggerHost.split(":")[0] ?? null;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const withoutProto = hostUri.replace(/^https?:\/\//, "");
    return withoutProto.split(":")[0] ?? null;
  }

  const legacy = (Constants as { manifest?: { debuggerHost?: string } }).manifest
    ?.debuggerHost;
  if (legacy) {
    return legacy.split(":")[0] ?? null;
  }

  return null;
}

let cached: string | null = null;

export function getApiUrl(): string {
  if (cached) return cached;

  const forceEnv = process.env.EXPO_PUBLIC_API_FORCE === "1";
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;
  const extraUrl = extra?.apiUrl?.trim();

  // 正式版 App Store：必須設定 EXPO_PUBLIC_API_URL 或 extra.apiUrl
  if (!__DEV__) {
    const prod = envUrl || extraUrl;
    if (prod) {
      cached = prod.replace(/\/$/, "");
      return cached;
    }
    console.warn("[API] Production build missing EXPO_PUBLIC_API_URL");
    cached = "https://REPLACE_WITH_YOUR_VERCEL_URL.vercel.app";
    return cached;
  }

  if (forceEnv && envUrl) {
    cached = envUrl.replace(/\/$/, "");
    return cached;
  }

  if (__DEV__) {
    // Android emulator → host machine
    if (Platform.OS === "android" && !Constants.isDevice) {
      cached = `http://10.0.2.2:${API_PORT}`;
      logApiUrl(cached, "android-emulator");
      return cached;
    }

    // iOS Simulator → localhost on Mac
    if (Platform.OS === "ios" && !Constants.isDevice) {
      cached = `http://localhost:${API_PORT}`;
      logApiUrl(cached, "ios-simulator");
      return cached;
    }

    // Physical device: same IP as Expo QR / Metro (tracks Wi‑Fi changes)
    const ip = metroHostIp();
    if (ip && ip !== "localhost" && ip !== "127.0.0.1") {
      cached = `http://${ip}:${API_PORT}`;
      logApiUrl(cached, "metro-host");
      return cached;
    }
  }

  cached = (extraUrl || `http://localhost:${API_PORT}`).replace(/\/$/, "");
  logApiUrl(cached, "fallback");
  return cached;
}

function logApiUrl(url: string, source: string) {
  if (__DEV__) {
    console.log(`[API] ${url} (${source})`);
  }
}

export function resetApiUrlCache() {
  cached = null;
}
