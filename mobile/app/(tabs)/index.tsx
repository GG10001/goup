import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { FadeInView } from "@/components/FadeInView";
import { SafeAreaView } from "react-native-safe-area-context";
import { OfflineBanner } from "@/components/OfflineBanner";
import { LinearGradient } from "expo-linear-gradient";
import { apiGet } from "@/lib/api";
import { apiGetCached } from "@/lib/api-cached";
import { CACHE_TTL } from "@/lib/offline-cache";
import { useAuth } from "@/lib/auth";
import { coordsQuery, getCurrentCoords } from "@/lib/location";
import { fetchCnyToHkdRate, type ExchangeQuote } from "@/lib/exchange-rate";
import { colors } from "@/lib/theme";

const FEATURES = [
  { emoji: "🛂", label: "口岸人流", desc: "官方排隊 + 用戶回報", route: "/(tabs)/border", color: "#E8F5EE" },
  { emoji: "✅", label: "出發清單", desc: "過關前逐項確認", route: "/trip-checklist", color: "#F0FFF4" },
  { emoji: "🏬", label: "商場地圖", desc: "深圳商場導航", route: "/(tabs)/malls", color: "#EEF0FF" },
  { emoji: "🍜", label: "餐廳排隊", desc: "熱門餐廳等候", route: "/(tabs)/queues", color: "#FFF4E8" },
  { emoji: "👥", label: "飯搭子", desc: "約飯 · 拼車", route: "/(tabs)/buddies", color: "#FCE8EE" },
  { emoji: "💱", label: "匯率", desc: "CNY ↔ HKD", route: "/exchange", color: "#E8F8F5" },
  { emoji: "📒", label: "記帳", desc: "分賬 · 欠款", route: "/expenses", color: "#F5F0E8" },
  { emoji: "🏅", label: "成就", desc: "簽到 · 里程碑", route: "/achievements", color: "#FFF0F5" },
];

function formatClock(d: Date) {
  return d.toLocaleString("zh-HK", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [tip, setTip] = useState("正在取得定位建議…");
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<ExchangeQuote | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [clock, setClock] = useState(formatClock(new Date()));
  const [weather, setWeather] = useState<{
    temp: number | null;
    description: string;
    city: string;
  } | null>(null);

  const load = useCallback(async () => {
    const coords = await getCurrentCoords();
    const [geo, wx, rate] = await Promise.all([
      apiGetCached<{ tip: string }>(
        `/api/geo/nearby${coordsQuery(coords?.lat, coords?.lng)}`,
        "cache:geo",
        CACHE_TTL.geo,
      ).catch(() => ({ data: { tip: "連接 API 後可顯示建議" }, fromCache: false })),
      apiGet<{ temp: number | null; description: string; city: string }>(
        `/api/weather${coordsQuery(coords?.lat, coords?.lng)}`,
      ).catch(() => ({ temp: null, description: "—", city: "香港" })),
      fetchCnyToHkdRate().catch(() => null),
    ]);
    setTip(geo.data.tip);
    setFromCache(geo.fromCache);
    setWeather(wx);
    if (rate) setQuote(rate);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
    const timer = setInterval(() => setClock(formatClock(new Date())), 30000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (user?.id) refreshUser().catch(() => {});
  }, [user?.id, refreshUser]);

  async function onRefresh() {
    setRefreshing(true);
    setClock(formatClock(new Date()));
    try {
      await Promise.all([
        load(),
        user ? refreshUser().catch(() => {}) : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  const greeting = user?.name?.split(" ")[0] ?? "北上朋友";

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDark, "#7A1025"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.clock}>{clock}</Text>
          {weather ? (
            <Text style={styles.weather}>
              {weather.city} · {weather.description}
              {weather.temp != null ? ` · ${Math.round(weather.temp)}°C` : ""}
            </Text>
          ) : null}

          <View style={styles.heroTop}>
            <View style={styles.heroText}>
              <Text style={styles.heroHi}>你好，{greeting}</Text>
              <Text style={styles.heroSub}>Goup · 港深一站式</Text>
            </View>
            {user ? (
              <Pressable
                style={styles.streakBadge}
                onPress={() => router.push("/achievements")}
              >
                <Text style={styles.streakEmoji}>🏅</Text>
                <Text style={styles.streakText}>{user.loginStreak ?? 0} 天</Text>
              </Pressable>
            ) : null}
          </View>

          {user ? (
            <Pressable onPress={() => router.push("/achievements")}>
              <Text style={styles.streakLine}>
                連續 {user.loginStreak ?? 0} 天 · 累計簽到 {user.totalLoginDays ?? 0} 天
                {(user.loginStreak ?? 0) >= 7 ? " · 北上達人！" : ""}
              </Text>
            </Pressable>
          ) : null}

          {!user ? (
            <Pressable style={styles.loginChip} onPress={() => router.push("/login")}>
              <Text style={styles.loginChipText}>登入解鎖回報、記帳、成就</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.profileLink} onPress={() => router.push("/profile")}>
              <Text style={styles.profileLinkText}>個人資料 →</Text>
            </Pressable>
          )}

          {quote ? (
            <Pressable style={styles.ratePill} onPress={() => router.push("/exchange")}>
              <Text style={styles.ratePillLabel}>今日匯率</Text>
              <Text style={styles.ratePillValue}>1 CNY = {quote.rate} HKD</Text>
            </Pressable>
          ) : null}
        </LinearGradient>

        <OfflineBanner visible={fromCache} />

        <AnimatedPressable
          style={styles.tipCard}
          onPress={() => router.push("/(tabs)/border")}
        >
          <Text style={styles.tipLabel}>📍 附近建議</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />
          ) : (
            <Text style={styles.tipText}>{tip}</Text>
          )}
          <Text style={styles.tipAction}>查看口岸詳情 →</Text>
        </AnimatedPressable>

        <Text style={styles.section}>快捷功能</Text>
        <View style={styles.grid}>
          {FEATURES.map((f, i) => (
            <FadeInView key={f.route} delay={i * 40} style={styles.gridItemWrap}>
              <AnimatedPressable
                style={[styles.gridItem, { backgroundColor: f.color }]}
                onPress={() => router.push(f.route as never)}
              >
                <Text style={styles.gridEmoji}>{f.emoji}</Text>
                <Text style={styles.gridLabel}>{f.label}</Text>
                <Text style={styles.gridDesc}>{f.desc}</Text>
              </AnimatedPressable>
            </FadeInView>
          ))}
        </View>

        <AnimatedPressable
          style={styles.communityCta}
          onPress={() => router.push("/(tabs)/community")}
        >
          <View>
            <Text style={styles.communityTitle}>📢 北上情報局</Text>
            <Text style={styles.communitySub}>山姆、火鍋、商場、口岸即時分享</Text>
          </View>
          <Text style={styles.communityArrow}>›</Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  hero: { borderRadius: 24, padding: 22, marginBottom: 16 },
  clock: { color: "rgba(255,255,255,0.9)", fontSize: 13, fontWeight: "600" },
  weather: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 4 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  heroText: { flex: 1 },
  heroHi: { color: "#fff", fontSize: 26, fontWeight: "800" },
  heroSub: { color: "rgba(255,255,255,0.85)", marginTop: 6, fontSize: 14 },
  streakBadge: {
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  streakEmoji: { fontSize: 18 },
  streakText: { color: "#fff", fontWeight: "800", fontSize: 12, marginTop: 2 },
  streakLine: { color: "#FFD54F", marginTop: 10, fontSize: 13, fontWeight: "600" },
  loginChip: {
    marginTop: 14,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  loginChipText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  profileLink: { marginTop: 14, alignSelf: "flex-start" },
  profileLinkText: { color: "rgba(255,255,255,0.9)", fontWeight: "600", fontSize: 13 },
  ratePill: {
    marginTop: 14,
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ratePillLabel: { color: "rgba(255,255,255,0.7)", fontSize: 11 },
  ratePillValue: { color: "#fff", fontWeight: "700", fontSize: 15, marginTop: 2 },
  tipCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tipLabel: { fontSize: 12, fontWeight: "700", color: colors.muted },
  tipText: { color: colors.text, lineHeight: 22, marginTop: 6, fontSize: 15 },
  tipAction: { marginTop: 10, color: colors.primary, fontWeight: "600", fontSize: 13 },
  section: { fontSize: 17, fontWeight: "800", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridItemWrap: { width: "48%" },
  gridItem: { borderRadius: 16, padding: 16, minHeight: 108 },
  gridEmoji: { fontSize: 30 },
  gridLabel: { marginTop: 8, fontSize: 15, fontWeight: "800" },
  gridDesc: { marginTop: 4, fontSize: 12, color: colors.muted },
  communityCta: {
    marginTop: 20,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  communityTitle: { fontSize: 16, fontWeight: "800" },
  communitySub: { marginTop: 4, fontSize: 13, color: colors.muted },
  communityArrow: { fontSize: 28, color: colors.primary, marginLeft: "auto" },
});
