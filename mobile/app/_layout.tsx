import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

function AuthGate() {
  const { user, loading, guestMode } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const onLogin = segments[0] === "login";
    if (!user && !guestMode && !onLogin) {
      router.replace("/login");
    }
  }, [user, guestMode, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="webview"
        options={{ headerShown: true, title: "瀏覽" }}
      />
      <Stack.Screen name="exchange" options={{ headerShown: true, title: "匯率" }} />
      <Stack.Screen name="expenses" options={{ headerShown: true, title: "欠款記錄" }} />
      <Stack.Screen
        name="expense-create"
        options={{ headerShown: true, title: "建立分賬" }}
      />
      <Stack.Screen name="profile" options={{ headerShown: true, title: "個人資料" }} />
      <Stack.Screen name="achievements" options={{ headerShown: true, title: "成就中心" }} />
      <Stack.Screen
        name="trip-checklist"
        options={{ headerShown: true, title: "北上出發清單" }}
      />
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
