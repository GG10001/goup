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

## 本地開發

### 1. API

```bash
cd /Users/wong/Projects/cross-border-life
cp .env.example .env.local
# 編輯 .env.local：DATABASE_URL、AMAP_REST_KEY、Google OAuth
npm install
npm run db:push
npm run db:seed
npm run dev
```

### 2. Expo（真機請把 API 改為電腦區網 IP）

```bash
cd mobile
npm install
# mobile/.env：EXPO_PUBLIC_API_URL=http://192.168.x.x:3000
npx expo start
```

## 高德地圖

- **切勿**在 React Native 內嵌 Web JS API（會出現 `USERKEY_PLAT_NOMATCH`）。
- 服務端使用 `AMAP_REST_KEY` 調用 REST API；手機端用 `react-native-maps` + 靜態圖 API。

## Vercel

僅部署 `api`（整個 Next 專案）。在 Vercel 環境變數設定 `DATABASE_URL`、`AMAP_REST_KEY`、`GOOGLE_CLIENT_*`、`MOBILE_JWT_SECRET`。

手機 `EXPO_PUBLIC_API_URL` 指向 `https://your-app.vercel.app`。
