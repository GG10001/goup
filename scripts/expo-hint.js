#!/usr/bin/env node
/**
 * 若在專案根目錄執行 expo，提示正確指令。
 */
const fs = require("fs");
const path = require("path");

const mobileDir = path.join(__dirname, "..", "mobile");
const hasMobileExpo = fs.existsSync(path.join(mobileDir, "node_modules", "expo"));

if (!hasMobileExpo) {
  console.error("\n❌ 請先在 mobile 目錄安裝依賴：\n");
  console.error("   cd mobile && npm install\n");
  process.exit(1);
}

console.log(`
⚠️  Expo 應用位於 mobile/ 子目錄，請改用：

   npm run mobile          # 啟動 Expo（推薦，在專案根目錄執行）
   cd mobile && npx expo start

   另開終端啟動 API：
   npm run dev

`);
process.exit(1);
