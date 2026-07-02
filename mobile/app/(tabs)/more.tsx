import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ListRow } from "@/components/ListRow";
import { UiButton } from "@/components/UiButton";
import { apiGetCached } from "@/lib/api-cached";
import { apiGet } from "@/lib/api";
import { CACHE_TTL } from "@/lib/offline-cache";
import { STATIC_PAY_GUIDES } from "@/lib/static-fallback";
import { useAuth } from "@/lib/auth";
import {
  alertError,
  alertNeedLogin,
  alertSuccess,
  confirmLogout,
} from "@/lib/feedback";
import { openInAppBrowser, openSystemBrowser } from "@/lib/open-browser";
import { colors } from "@/lib/theme";

type PayGuide = {
  id: string;
  title: string;
  tips: string;
  fee: string;
};

const LINKS = [
  { label: "匯率換算", route: "/exchange" as const, sub: "Frankfurter 即時匯率" },
  { label: "欠款記錄", route: "/expenses" as const, sub: "查看待收 · 建立分賬" },
  { label: "北上出發清單", route: "/trip-checklist" as const, sub: "過關前確認事項" },
  { label: "成就中心", route: "/achievements" as const, sub: "每日簽到與里程碑" },
  { label: "交通 · 八達通 · eSIM", route: "/transport" as const, sub: "購票與 Wallet 教學" },
];

export default function MoreScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [guides, setGuides] = useState<PayGuide[]>([]);
  const [loadingGuides, setLoadingGuides] = useState(true);
  const [glossaryLoading, setGlossaryLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    apiGetCached<{ guides: PayGuide[] }>(
      "/api/pay-guides",
      "cache:pay-guides",
      CACHE_TTL.guides,
    )
      .then(({ data }) => setGuides(data.guides))
      .catch(() => setGuides(STATIC_PAY_GUIDES))
      .finally(() => setLoadingGuides(false));
  }, []);

  async function loadGlossary() {
    setGlossaryLoading(true);
    try {
      const d = await apiGet<{ glossary: { hk: string; cn: string }[] }>(
        "/api/medical/glossary",
      );
      const text = d.glossary.map((g: { hk: string; cn: string }) => `${g.hk} → ${g.cn}`).join("\n");
      alertSuccess("醫療術語對照", text.slice(0, 800) + (text.length > 800 ? "…" : ""));
    } catch (e) {
      alertError("載入失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setGlossaryLoading(false);
    }
  }

  function handleLogout() {
    confirmLogout(async () => {
      setLoggingOut(true);
      try {
        await signOut();
        alertSuccess("已登出", "期待你下次北上！");
        router.replace("/login");
      } finally {
        setLoggingOut(false);
      }
    });
  }

  async function onRefresh() {
    setRefreshing(true);
    try {
      const { data } = await apiGetCached<{ guides: PayGuide[] }>(
        "/api/pay-guides",
        "cache:pay-guides",
        CACHE_TTL.guides,
      );
      setGuides(data.guides);
    } catch {
      setGuides(STATIC_PAY_GUIDES);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.title}>更多工具</Text>
        <View style={styles.profile}>
          <Text style={styles.profileName}>
            {user?.name ?? (user ? "已登入用戶" : "訪客")}
          </Text>
          <Text style={styles.user}>
            {user ? user.email : "訪客模式 · 記帳 / 情報 / 回報需登入"}
          </Text>
          {user?.loginStreak ? (
            <Text style={styles.streak}>🔥 連續上線 {user.loginStreak} 天</Text>
          ) : null}
        </View>

        {user ? (
          <UiButton
            title="個人資料"
            variant="outline"
            onPress={() => router.push("/profile")}
            style={{ marginBottom: 12 }}
          />
        ) : null}

        {!user ? (
          <UiButton
            title="登入 / 註冊"
            onPress={() => router.push("/login")}
            style={{ marginBottom: 16 }}
          />
        ) : null}

        <Text style={styles.section}>常用功能</Text>
        {LINKS.map((l) => (
          <ListRow
            key={l.route}
            title={l.label}
            subtitle={l.sub}
            onPress={() => router.push(l.route)}
          />
        ))}

        <Text style={styles.section}>支付指南（API 資料）</Text>
        {loadingGuides ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          guides.map((g) => (
            <View key={g.id} style={styles.guideCard}>
              <Text style={styles.guideTitle}>{g.title}</Text>
              <Text style={styles.guideTips}>{g.tips}</Text>
              <Text style={styles.guideFee}>手續費：{g.fee}</Text>
            </View>
          ))
        )}

        <Text style={styles.section}>外部連結（App 內瀏覽）</Text>
        <ListRow
          title="微信支付說明"
          subtitle="Web 版用內嵌頁面，手機用 WebView"
          onPress={() => openInAppBrowser(router, "https://pay.weixin.qq.com/", "微信支付")}
        />
        <ListRow
          title="支付寶香港"
          subtitle="若內頁無法顯示可改用系統瀏覽器"
          onPress={() =>
            openInAppBrowser(router, "https://www.alipay.hk/", "AlipayHK")
          }
        />
        <UiButton
          title="用系統瀏覽器開啟支付寶"
          variant="outline"
          onPress={() => openSystemBrowser("https://www.alipay.hk/")}
          style={{ marginBottom: 8 }}
        />

        <Text style={styles.section}>醫療用語</Text>
        <UiButton
          title="繁簡醫療術語對照"
          variant="secondary"
          loading={glossaryLoading}
          onPress={loadGlossary}
        />

        {user ? (
          <UiButton
            title="登出"
            variant="danger"
            loading={loggingOut}
            onPress={handleLogout}
            style={{ marginTop: 28 }}
          />
        ) : (
          <UiButton
            title="前往登入"
            variant="outline"
            onPress={() => router.push("/login")}
            style={{ marginTop: 28 }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 48 },
  title: { fontSize: 24, fontWeight: "800" },
  profile: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginVertical: 12,
  },
  profileName: { fontSize: 18, fontWeight: "700" },
  user: { color: colors.muted, marginTop: 4, fontSize: 13 },
  streak: { color: colors.primary, marginTop: 8, fontWeight: "700", fontSize: 13 },
  section: { fontWeight: "700", marginTop: 20, marginBottom: 8, fontSize: 15 },
  guideCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  guideTitle: { fontWeight: "700", fontSize: 16 },
  guideTips: { color: colors.text, marginTop: 6, lineHeight: 20 },
  guideFee: { color: colors.muted, fontSize: 12, marginTop: 8 },
});
