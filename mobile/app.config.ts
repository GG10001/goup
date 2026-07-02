import type { ExpoConfig } from "expo/config";

/**
 * EAS 無法自動寫入 app.config.ts，需手動貼上。
 * 執行 `eas init` 後，終端機會顯示 UUID（即使出現 write 錯誤，專案通常已建立）。
 * 也可在 https://expo.dev 建立專案後，從 Project settings 複製 Project ID。
 */
const EAS_PROJECT_ID = "e121c8a3-ff11-4eb4-987a-cd7f17e56f8b"; // 例："a1b2c3d4-e5f6-7890-abcd-ef1234567890"

const config: ExpoConfig = {
  name: "Goup",
  slug: "goup",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "goup",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "hk.goup.app",
    buildNumber: "1",
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "用於推薦最近口岸、商場及發佈北上情報位置。",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: "hk.goup.app",
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: "#C41E3A",
      foregroundImage: "./assets/images/android-icon-foreground.png",
    },
    permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
  },
  plugins: [
    "expo-router",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "用於推薦最近口岸、商場及情報位置標記。",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "用於從相簿選擇個人頭像。",
        cameraPermission: "用於拍攝個人頭像。",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: { origin: false },
    /** 正式版建置時由 EAS / .env 注入，例如 https://xxx.vercel.app */
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "",
    ...(EAS_PROJECT_ID
      ? { eas: { projectId: EAS_PROJECT_ID } }
      : {}),
  },
};

export default config;
