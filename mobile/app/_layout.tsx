import { Stack } from "expo-router";
import { AuthProvider, useAuth } from "@/lib/auth";

function AuthGate() {
  const { loading } = useAuth();

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="webview"
        options={{ headerShown: true, title: "瀏覽" }}
      />
      <Stack.Screen name="exchange" options={{ headerShown: true, title: "匯率" }} />
      <Stack.Screen name="expenses" options={{ headerShown: true, title: "記帳" }} />
      <Stack.Screen name="transport" options={{ headerShown: true, title: "交通" }} />
      <Stack.Screen name="mall-map" options={{ headerShown: true, title: "商場地圖" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
