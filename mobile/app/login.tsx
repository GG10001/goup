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
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&q=80",
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80",
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&q=80",
];

export default function LoginScreen() {
  const { user, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.replace("/(tabs)");
  }, [user, router]);

  async function onGoogle() {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : "登入失敗");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LinearGradient colors={["#FFF5F5", "#F7F5F2", "#FFFFFF"]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.hero}>
            <Image source={{ uri: HERO_IMAGES[0] }} style={styles.heroImg} />
            <Text style={styles.title}>北上跨境生活</Text>
            <Text style={styles.sub}>Cross-border Life · 港深一站式</Text>
            <Text style={styles.tagline}>
              深圳商場 · 匯率 · 口岸人流 · 餐廳排隊 · 飯搭子
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>歡迎回來</Text>
            <Text style={styles.cardDesc}>
              登入後可發佈情報、記帳分拆、參與飯搭子與拼車，以及提交口岸即時回報。
            </Text>

            <Pressable
              style={styles.guestBtn}
              onPress={() => router.replace("/(tabs)")}
            >
              <Text style={styles.guestText}>先逛逛（免登入瀏覽）</Text>
            </Pressable>

            <View style={styles.features}>
              {["🛂 口岸", "🏬 商場", "🍜 排隊", "👥 搭子"].map((f) => (
                <Text key={f} style={styles.featureChip}>
                  {f}
                </Text>
              ))}
            </View>
          </View>

          <Pressable
            style={[styles.googleBtn, busy && styles.disabled]}
            onPress={onGoogle}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Image
                  source={{
                    uri: "https://www.google.com/favicon.ico",
                  }}
                  style={styles.googleLogo}
                />
                <Text style={styles.googleText}>使用 Google 登入</Text>
              </>
            )}
          </Pressable>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.gallery}
          >
            {HERO_IMAGES.map((uri) => (
              <Image key={uri} source={{ uri }} style={styles.galleryImg} />
            ))}
          </ScrollView>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 48 },
  hero: { alignItems: "center", marginBottom: 20 },
  heroImg: { width: 120, height: 120, borderRadius: 60, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text },
  sub: { fontSize: 13, color: colors.primary, fontWeight: "600", marginTop: 4 },
  tagline: {
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardTitle: { fontSize: 20, fontWeight: "700" },
  cardDesc: { color: colors.muted, marginTop: 8, lineHeight: 22 },
  guestBtn: {
    marginTop: 20,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  guestText: { color: colors.primary, fontWeight: "700", fontSize: 16 },
  features: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 20,
    justifyContent: "center",
  },
  featureChip: {
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 13,
  },
  googleBtn: {
    marginTop: 16,
    backgroundColor: "#4285F4",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: "#4285F4",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  disabled: { opacity: 0.7 },
  googleLogo: { width: 22, height: 22, borderRadius: 11 },
  googleText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  error: { color: colors.red, marginTop: 12, fontSize: 13, textAlign: "center" },
  gallery: { marginTop: 24 },
  galleryImg: {
    width: 200,
    height: 120,
    borderRadius: 14,
    marginRight: 12,
  },
});
