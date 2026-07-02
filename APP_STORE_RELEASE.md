# App Store 發佈指南 · Goup v1.0.0

Goup 是港深跨境生活 App（口岸、商場、記帳、情報、搭子）。

---

## 一、發佈前必做（後端）

### 1. 部署 API 到 Vercel

```bash
# 在專案根目錄
npm run build
vercel --prod
```

Vercel 環境變數需設定：

| 變數 | 說明 |
|------|------|
| `DATABASE_URL` | Neon PostgreSQL 連線字串 |
| `MOBILE_JWT_SECRET` | 隨機長字串（登入 token） |
| `AMAP_REST_KEY` | 高德地圖（商場／定位） |
| `OPENWEATHER_API_KEY` | 天氣（選填） |

```bash
npm run db:push   # 同步資料庫表結構
```

> **v1.0 暫不提供 Google 登入**，僅需電郵註冊／登入與訪客模式。Google OAuth 相關環境變數可略過。

確認可用：手機 Safari 打開 `https://你的域名.vercel.app/api/health`

### 2. 設定正式版 API 網址

編輯 `mobile/eas.json` 的 `production.env`：

```json
"EXPO_PUBLIC_API_URL": "https://你的域名.vercel.app",
"EXPO_PUBLIC_API_FORCE": "1"
```

---

## 二、Apple 開發者帳號

1. 註冊 [Apple Developer Program](https://developer.apple.com/programs/)（USD $99/年）
2. 登入 [App Store Connect](https://appstoreconnect.apple.com/)
3. **我的 App → ＋** 新建 App：
   - **名稱**：Goup（App Store 顯示名，可與圖示下名稱相同）
   - **Bundle ID**：`hk.goup.app`（須先在 [Certificates, Identifiers](https://developer.apple.com/account/resources/identifiers/list) 建立 App ID）
   - **SKU**：例如 `goup-ios-001`
   - **主要語言**：繁體中文

### 必備素材

- **App 圖示** 1024×1024 PNG（無透明、無圓角）— 已放在 `mobile/assets/images/icon.png`
- **iPhone 截圖** 至少 6.7" 一組（1290×2796 或 Xcode 模擬器匯出）
- **簡介、關鍵字、宣傳文字**
- **私隱政策 URL**（公開網頁，說明收集電郵、位置、帳號資料）
- **支援 URL**（可填 GitHub / 聯絡 email 頁）

### 私隱問卷（App Store Connect）

- 收集：電郵地址、位置（使用 App 時）、用戶內容（情報、記帳）
- 用途：帳號、功能、分析（如有）
- 是否追蹤：一般選「否」（除非接第三方廣告）

---

## 三、Google 登入（暫停，v1 可略過）

v1.0 已隱藏 Google 登入按鈕。若日後要恢復，需設定 Google Cloud OAuth、後端 `GOOGLE_CLIENT_*`，並在 `eas.json` 加入 `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`。

---

## 四、用 EAS 建置並上傳 App Store

```bash
cd mobile
npm install -g eas-cli
eas login
eas init                    # 連結 Expo 帳號
```

> **若出現 `Cannot automatically write to dynamic config at: app.config.ts`**  
> 這是正常現象（TypeScript 動態設定檔 EAS 無法自動改寫）。`eas init` 仍會在 expo.dev 建立專案，終端機會印出 **Project ID（UUID）**。  
> 請把該 UUID 貼到 `mobile/app.config.ts` 頂部的 `EAS_PROJECT_ID = "..."`，再執行 `eas build`。

編輯 `mobile/eas.json` → `submit.production.ios`：

```json
"appleId": "你的@appleid.com",
"ascAppId": "App Store Connect 裡 App 的 Apple ID（數字）",
"appleTeamId": "10 位 Team ID"
```

### 建置 IPA

```bash
cd mobile
eas build --platform ios --profile production
```

首次會問 Apple 憑證，選 **Let EAS handle credentials** 即可。

> **若出現 `autoIncrement option is not supported when using app.config.js/ts`**  
> 請確認 `eas.json` 的 `cli.appVersionSource` 為 `"remote"`（不是 `"local"`）。  
> 首次建置若需指定起始 build number，可執行：`eas build:version:set`

### 提交審核

```bash
eas submit --platform ios --profile production
```

或建置完成後，在 [expo.dev](https://expo.dev) 下載 `.ipa`，用 **Transporter** App 上傳。

### App Store Connect 內

1. 選建置版本 → 填寫「此版本新功能」
2. **App 審查資訊** 備註範例：

   > 測試帳號：test@example.com / 密碼：Test123456  
   > 訪客可瀏覽口岸、商場、匯率；登入後可記帳、發佈情報。  
   > 定位僅用於附近口岸建議，可拒絕。

3. 提交審核 → 一般 1–3 個工作天

---

## 五、版本號規則

| 檔案 | 欄位 | 初版 |
|------|------|------|
| `mobile/app.config.ts` | `version` | `1.0.0` |
| `mobile/app.config.ts` | `ios.buildNumber` | `1` |
| `eas.json` production | `autoIncrement: true` + `appVersionSource: remote` | EAS 伺服器自動 +1 build number |

每次重新上架：改 `version`（如 1.0.1）或依賴 EAS 自動遞增 build number。

---

## 六、本 App 設定摘要（Goup）

| 項目 | 值 |
|------|-----|
| 顯示名稱 | Goup |
| Bundle ID | `hk.goup.app` |
| Expo slug | `goup` |
| URL Scheme | `goup://` |

---

## 七、審核常見拒絕與對策

| 原因 | 對策 |
|------|------|
| 登入才能用核心功能 | 訪客可瀏覽口岸／商場／匯率；審核備註提供測試帳號 |
| 缺少私隱政策 | 上架前準備公開 URL |
| 後端連不上 | 確認 Vercel 已部署、`EXPO_PUBLIC_API_URL` 正確 |
| 定位說明不清 | Info.plist 已有用途說明（app.config.ts） |
| 加密出口 | 已設 `ITSAppUsesNonExemptEncryption: false` |

---

## 快速指令總覽

```bash
# 1. 後端
vercel --prod && npm run db:push

# 2. 改 eas.json 的 API URL 與 Apple 提交資訊

# 3. iOS 正式建置 + 提交
cd mobile
eas build -p ios --profile production
eas submit -p ios --profile production
```

祝 Goup 上架順利。
