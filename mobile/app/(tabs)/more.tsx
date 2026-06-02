import { useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

const LINKS = [
  { label: "匯率換算", route: "/exchange" },
  { label: "北上記帳（可分拆）", route: "/expenses" },
  { label: "交通 · 八達通 · eSIM", route: "/transport" },
];

export default function MoreScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  function openUrl(url: string, title: string) {
    router.push({
      pathname: "/webview",
      params: { url: encodeURIComponent(url), title },
    });
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>更多工具</Text>
        <Text style={styles.user}>
          {user ? user.email : "訪客模式 · 部分功能需登入"}
        </Text>

        {!user ? (
          <Pressable style={styles.loginRow} onPress={() => router.push("/login")}>
            <Text style={styles.loginRowText}>使用 Google 登入</Text>
          </Pressable>
        ) : null}

        {LINKS.map((l) => (
          <Pressable
            key={l.route}
            style={styles.row}
            onPress={() => router.push(l.route as never)}
          >
            <Text style={styles.rowText}>{l.label}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}

        <Text style={styles.section}>支付指南</Text>
        <Pressable
          style={styles.row}
          onPress={() => openUrl("https://pay.weixin.qq.com/", "微信支付")}
        >
          <Text style={styles.rowText}>WeChat Pay 說明（App 內開啟）</Text>
        </Pressable>

        <Text style={styles.section}>醫療用語</Text>
        <Pressable
          style={styles.row}
          onPress={async () => {
            const { apiGet } = await import("@/lib/api");
            const d = await apiGet<{ glossary: { hk: string; cn: string }[] }>(
              "/api/medical/glossary",
            );
            const text = d.glossary.map((g) => `${g.hk} → ${g.cn}`).join("\n");
            Alert.alert("醫療術語", text);
          }}
        >
          <Text style={styles.rowText}>繁簡醫療術語對照</Text>
        </Pressable>

        <Pressable style={styles.logout} onPress={() => (user ? signOut() : router.push("/login"))}>
          <Text style={styles.logoutText}>{user ? "登出" : "登入"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "800" },
  user: { color: colors.muted, marginVertical: 12 },
  loginRow: {
    backgroundColor: "#4285F4",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    alignItems: "center",
  },
  loginRowText: { color: "#fff", fontWeight: "700" },
  section: { fontWeight: "700", marginTop: 20, marginBottom: 8 },
  row: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowText: { fontSize: 16 },
  chevron: { color: colors.muted, fontSize: 20 },
  logout: { marginTop: 32, padding: 16, alignItems: "center" },
  logoutText: { color: colors.red, fontWeight: "600" },
});
