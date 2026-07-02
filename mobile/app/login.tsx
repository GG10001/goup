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
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { alertError } from "@/lib/feedback";
import { colors } from "@/lib/theme";

type Mode = "login" | "register";

export default function LoginScreen() {
  const { user, signInWithEmail, registerWithEmail, continueAsGuest } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.replace("/(tabs)");
  }, [user, router]);

  async function onEmailSubmit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === "login") {
        await signInWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(email.trim(), password, name.trim() || undefined);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失敗");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LinearGradient colors={["#FFF5F5", "#F7F5F2", "#FFFFFF"]} style={styles.fill}>
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Image
              source={require("@/assets/images/icon.png")}
              style={styles.heroImg}
            />
            <Text style={styles.title}>Goup</Text>
            <Text style={styles.sub}>港深跨境生活 · 一站式</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabs}>
              <Pressable
                style={[styles.tab, mode === "login" && styles.tabActive]}
                onPress={() => setMode("login")}
              >
                <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>
                  登入
                </Text>
              </Pressable>
              <Pressable
                style={[styles.tab, mode === "register" && styles.tabActive]}
                onPress={() => setMode("register")}
              >
                <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>
                  註冊
                </Text>
              </Pressable>
            </View>

            {mode === "register" ? (
              <TextInput
                style={styles.input}
                placeholder="暱稱（選填）"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            ) : null}

            <TextInput
              style={styles.input}
              placeholder="電郵"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              style={styles.input}
              placeholder="密碼（至少 6 位）"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Pressable
              style={[styles.primaryBtn, busy && styles.disabled]}
              onPress={onEmailSubmit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {mode === "login" ? "登入" : "註冊帳號"}
                </Text>
              )}
            </Pressable>

            <Pressable
              style={styles.guestBtn}
              onPress={async () => {
                await continueAsGuest();
                router.replace("/(tabs)");
              }}
            >
              <Text style={styles.guestText}>先逛逛（免登入）</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 48 },
  hero: { alignItems: "center", marginBottom: 20 },
  heroImg: { width: 100, height: 100, borderRadius: 50, marginBottom: 12 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  tabs: { flexDirection: "row", marginBottom: 16, gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.bg,
    alignItems: "center",
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontWeight: "600", color: colors.text },
  tabTextActive: { color: "#fff" },
  input: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  guestBtn: { marginTop: 12, paddingVertical: 10, alignItems: "center" },
  guestText: { color: colors.muted, fontWeight: "600" },
  disabled: { opacity: 0.7 },
  error: { color: colors.red, marginTop: 12, textAlign: "center", fontSize: 13 },
});
