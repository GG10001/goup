import { Alert, Linking, Platform } from "react-native";

/** Expo Router push — use loose typing so typed routes stay compatible. */
type RouterLike = {
  push: (href: never) => void;
};

/** App 內開頁：原生 WebView；Web 版用 iframe 頁面。 */
export function openInAppBrowser(
  router: RouterLike,
  url: string,
  title?: string,
) {
  if (!url?.startsWith("http")) {
    Alert.alert("連結無效", url || "缺少網址");
    return;
  }
  router.push({
    pathname: "/webview",
    params: {
      url: encodeURIComponent(url),
      title: title ?? "瀏覽",
    },
  } as never);
}

/** 系統瀏覽器（備用，部分網站 iframe 會被擋）。 */
export function openSystemBrowser(url: string) {
  Linking.canOpenURL(url)
    .then((ok) => {
      if (!ok) throw new Error("unsupported");
      return Linking.openURL(url);
    })
    .catch(() => {
      Alert.alert(
        "無法開啟連結",
        Platform.OS === "web"
          ? "請允許彈出視窗，或複製連結到瀏覽器開啟。"
          : "請檢查網址是否正確。",
      );
    });
}
