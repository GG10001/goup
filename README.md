# 北上跨境生活 · Cross-border Life

React Native **Expo** 客戶端（iOS / Android）+ Next.js **API only**（部署 Vercel），無 Web App 前端。

## 功能

- 深圳商場地圖（高德 POI + `react-native-maps`）
- 匯率換算（Frankfurter 實時匯率）
- 大牌餐廳排隊（公開 API + 備用真實 seed）
- 口岸人流（香港入境處 CPQueueTime JSON + 用戶回報 → Neon）
- 北上情報（GPS 自動定位發佈）
- 飯搭子 / 拼車
- 記帳與同行人分拆
- Google 登入、App 內 WebView（eSIM / 購票不跳外部瀏覽器）

## 本地開發（重要）

專案分兩部分：**根目錄 = API**，**`mobile/` = Expo App**。

❌ **不要在根目錄執行** `npx expo start`（會報 `expo is not installed`）。

### 終端 1 — API（必須先開）

```bash
cd /Users/wong/Projects/cross-border-life
npm run dev
```

### 終端 2 — Expo App

```bash
cd /Users/wong/Projects/cross-border-life
npm run mobile
# 等同：cd mobile && npx expo start
```

- **iOS 模擬器**：在 Expo 終端按 `i`
- **Android 模擬器**：按 `a`
- **真機**：用 Expo Go 掃 QR；API 會自動用與 QR 相同的 Mac IP（`EXPO_PUBLIC_API_PORT=3000`）

也可在登入頁選 **「訪客繼續」** 先瀏覽，記帳/發佈情報需登入。

### 若仍無法連 API

1. 確認 `npm run dev` 已在跑（http://localhost:3000/api/health 應回 `{"ok":true}`)
2. 真機與 Mac 須同一 Wi‑Fi
3. 防火牆允許 3000 端口


## App Store 初版

完整上架步驟見 **[APP_STORE_RELEASE.md](../APP_STORE_RELEASE.md)**（離線策略、Vercel、EAS、Apple 審核）。


- **切勿**在 React Native 內嵌 Web JS API（會出現 `USERKEY_PLAT_NOMATCH`）。
- 服務端使用 `AMAP_REST_KEY` 調用 REST API；手機端用 `react-native-maps` + 靜態圖 API。

## Vercel

僅部署 `api`（整個 Next 專案）。在 Vercel 環境變數設定 `DATABASE_URL`、`AMAP_REST_KEY`、`GOOGLE_CLIENT_*`、`MOBILE_JWT_SECRET`。

手機 `EXPO_PUBLIC_API_URL` 指向 `https://your-app.vercel.app`。
