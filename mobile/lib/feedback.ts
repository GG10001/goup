import { Alert } from "react-native";

export function alertSuccess(title: string, message?: string) {
  Alert.alert(title, message ?? undefined, [{ text: "好的", style: "default" }]);
}

export function alertError(title: string, message?: string) {
  Alert.alert(title, message ?? "請稍後再試", [{ text: "知道了", style: "cancel" }]);
}

export function alertNeedLogin(onLogin?: () => void) {
  Alert.alert("需要登入", "此功能需登入後使用", [
    { text: "取消", style: "cancel" },
    ...(onLogin ? [{ text: "去登入", onPress: onLogin }] : []),
  ]);
}

export function confirmLogout(onConfirm: () => void | Promise<void>) {
  Alert.alert("確認登出？", "登出後將無法記帳、發佈情報或提交口岸回報，直至重新登入。", [
    { text: "取消", style: "cancel" },
    {
      text: "登出",
      style: "destructive",
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}

export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void | Promise<void>,
) {
  Alert.alert(title, message, [
    { text: "取消", style: "cancel" },
    { text: confirmLabel, onPress: () => void onConfirm() },
  ]);
}
