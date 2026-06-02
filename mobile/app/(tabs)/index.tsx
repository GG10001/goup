import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { coordsQuery, getCurrentCoords } from "@/lib/location";
import { colors } from "@/lib/theme";

const FEATURES = [
  { emoji: "🛂", label: "口岸人流", route: "/(tabs)/border", img: "https://images.unsplash.com/photo-1544620305-c9924753faba?w=200&q=80" },
  { emoji: "🏬", label: "商場地圖", route: "/(tabs)/malls", img: "https://images.unsplash.com/photo-1441986300917-64676bd600d8?w=200&q=80" },
  { emoji: "🍜", label: "餐廳排隊", route: "/(tabs)/queues", img: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=200&q=80" },
  { emoji: "👥", label: "飯搭子", route: "/(tabs)/buddies", img: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=200&q=80" },
  { emoji: "💱", label: "匯率", route: "/exchange", img: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=200&q=80" },
  { emoji: "📒", label: "記帳", route: "/expenses", img: "https://images.unsplash.com/photo-1554224311-beee415c201f?w=200&q=80" },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [tip, setTip] = useState<string>("正在取得定位建議…");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const coords = await getCurrentCoords();
      try {
        const data = await apiGet<{ tip: string }>(
          `/api/geo/nearby${coordsQuery(coords?.lat, coords?.lng)}`,
        );
        setTip(data.tip);
      } catch {
        setTip("連接 API 後可顯示最近口岸與商場建議");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          style={styles.banner}
        >
          <Image
            source={{
              uri: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&q=80",
            }}
            style={styles.bannerImg}
          />
          <Text style={styles.bannerHi}>
            你好，{user?.name?.split(" ")[0] ?? "北上朋友"}
          </Text>
          <Text style={styles.bannerSub}>Cross-border Life · 港深一站式</Text>
          {!user ? (
            <Pressable style={styles.loginChip} onPress={() => router.push("/login")}>
              <Text style={styles.loginChipText}>登入解鎖回報 / 記帳 / 搭子</Text>
            </Pressable>
          ) : null}
        </LinearGradient>

        <View style={styles.tipCard}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.tipText}>📍 {tip}</Text>
          )}
        </View>

        <Text style={styles.section}>快捷功能</Text>
        <View style={styles.grid}>
          {FEATURES.map((f) => (
            <Pressable
              key={f.route}
              style={styles.gridItem}
              onPress={() => router.push(f.route as never)}
            >
              <Image source={{ uri: f.img }} style={styles.gridImg} />
              <Text style={styles.gridEmoji}>{f.emoji}</Text>
              <Text style={styles.gridLabel}>{f.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={styles.cta}
          onPress={() => router.push("/(tabs)/community")}
        >
          <Text style={styles.ctaText}>📢 查看最新北上情報</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  banner: { borderRadius: 20, padding: 24, marginBottom: 16, overflow: "hidden" },
  bannerImg: {
    position: "absolute",
    right: -20,
    top: -10,
    width: 120,
    height: 120,
    borderRadius: 60,
    opacity: 0.35,
  },
  bannerHi: { color: "#fff", fontSize: 22, fontWeight: "800" },
  bannerSub: { color: "rgba(255,255,255,0.85)", marginTop: 6 },
  loginChip: {
    marginTop: 12,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  loginChipText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  tipCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    minHeight: 56,
    justifyContent: "center",
  },
  tipText: { color: colors.text, lineHeight: 22 },
  section: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: {
    width: "30%",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
    overflow: "hidden",
  },
  gridImg: {
    position: "absolute",
    width: "100%",
    height: "100%",
    opacity: 0.12,
  },
  gridEmoji: { fontSize: 28 },
  gridLabel: { marginTop: 6, fontSize: 12, fontWeight: "600" },
  cta: {
    marginTop: 24,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ctaText: { textAlign: "center", fontWeight: "600" },
});
