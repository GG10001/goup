/** App 內建備用內容 — API 與快取都不可用時仍可瀏覽（只讀） */

export const STATIC_PAY_GUIDES = [
  {
    id: "wechat-hk",
    title: "WeChat Pay HK",
    tips: "綁定香港銀行卡，部分內地商戶支援；留意單筆限額。",
    fee: "視商戶而定",
  },
  {
    id: "alipay-hk",
    title: "AlipayHK",
    tips: "可於部分內地掃碼；開啟跨境支付前確認額度。",
    fee: "以 AlipayHK 公告為準",
  },
  {
    id: "hk-credit",
    title: "香港信用卡（內地）",
    tips: "大型商場普遍可用；小商戶建議備用電子錢包。",
    fee: "常見 1–2% 跨境手續費",
  },
];

export const STATIC_TRANSPORT = {
  links: [
    { id: "etb", name: "永東巴士", desc: "香港 ↔ 深圳灣", url: "https://www.eastbus.com.hk/" },
    { id: "mtr", name: "高鐵 / 港鐵", desc: "西九龍 ↔ 深圳", url: "https://www.highspeed.mtr.com.hk/" },
  ],
  walletTips: [
    {
      id: "octopus",
      title: "八達通銀聯卡",
      body: "可加入 Apple Wallet，內地部分商戶拍卡。",
      url: "https://www.octopus.com.hk/",
    },
  ],
  esimLinks: [
    { name: "數據卡攻略（離線參考）", url: "https://www.google.com/search?q=china+esim+hk" },
  ],
};
