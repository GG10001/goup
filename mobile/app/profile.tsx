import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { ChipPicker } from "@/components/ChipPicker";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { FadeInView } from "@/components/FadeInView";
import { SuccessFlash } from "@/components/SuccessFlash";
import { UiButton } from "@/components/UiButton";
import { apiPatch, apiPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { alertError, alertSuccess } from "@/lib/feedback";
import { filterAmountInput } from "@/lib/expense-presets";
import { pickAndCompressAvatar } from "@/lib/pick-avatar";
import { colors } from "@/lib/theme";

const GENDERS = ["男", "女", "其他", "不願透露"];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, setUserLocal, refreshUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const editSlide = useRef(new Animated.Value(0)).current;

  const displayImage = avatarUri ?? user?.image ?? null;

  useEffect(() => {
    if (!user || editing) return;
    setAvatarUri(user.image ?? null);
  }, [user?.id, user?.image, editing]);

  function beginEdit() {
    if (!user) return;
    setName(user.name ?? "");
    setGender(user.gender ?? "");
    setAge(user.age ? String(user.age) : "");
    setAvatarUri(user.image ?? null);
    setEditing(true);
  }

  useEffect(() => {
    if (!showSuccess) return;
    const t = setTimeout(() => setShowSuccess(false), 1500);
    return () => clearTimeout(t);
  }, [showSuccess]);

  useEffect(() => {
    Animated.spring(editSlide, {
      toValue: editing ? 1 : 0,
      useNativeDriver: true,
      speed: 14,
      bounciness: 3,
    }).start();
  }, [editing, editSlide]);

  async function onRefresh() {
    if (editing) return;
    setRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  }

  async function uploadAvatar() {
    if (!user) return;
    setUploadingAvatar(true);
    try {
      const base64 = await pickAndCompressAvatar();
      if (!base64) return;

      const preview = `data:image/jpeg;base64,${base64}`;
      setAvatarUri(preview);

      const res = await apiPost<{ user: typeof user }>(
        "/api/auth/mobile/profile/avatar",
        { imageBase64: base64 },
      );
      setUserLocal(res.user);
      setAvatarUri(res.user.image ?? preview);
      setShowSuccess(true);
      alertSuccess("相片已更新");
    } catch (e) {
      alertError("上傳失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function save() {
    if (!user) return;
    if (!name.trim()) {
      alertError("請填寫名稱");
      return;
    }
    setSaving(true);
    try {
      const res = await apiPatch<{ user: typeof user }>("/api/auth/mobile/profile", {
        name: name.trim(),
        gender: (gender || null) as "男" | "女" | "其他" | "不願透露" | null,
        age: age ? Number(age) : null,
      });
      setUserLocal(res.user);
      setEditing(false);
      setShowSuccess(true);
      alertSuccess("已儲存個人資料");
    } catch (e) {
      alertError("儲存失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.fill}>
        <View style={styles.center}>
          <Text style={styles.needLogin}>請先登入以編輯個人資料</Text>
          <UiButton title="前往登入" onPress={() => router.push("/login")} />
        </View>
      </SafeAreaView>
    );
  }

  const formTranslate = editSlide.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <SafeAreaView style={styles.fill}>
      <SuccessFlash visible={showSuccess} message="已儲存 ✓" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          style={styles.hero}
        >
          <FadeInView>
            <AnimatedPressable
              style={styles.avatarWrap}
              onPress={editing ? uploadAvatar : undefined}
              disabled={!editing || uploadingAvatar}
            >
              {displayImage ? (
                <Image source={{ uri: displayImage }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarEmoji}>👤</Text>
                </View>
              )}
              {editing ? (
                <View style={styles.cameraBadge}>
                  {uploadingAvatar ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.cameraText}>📷</Text>
                  )}
                </View>
              ) : null}
            </AnimatedPressable>
            <Text style={styles.heroName}>
              {editing ? name || "輸入名稱" : user.name ?? "北上用戶"}
            </Text>
            <Text style={styles.email}>{user.email}</Text>
            <View style={styles.streakPill}>
              <Text style={styles.streakText}>
                🔥 {user.loginStreak ?? 0} 天連續 · 簽到 {user.totalLoginDays ?? 0} 天
              </Text>
            </View>
          </FadeInView>
        </LinearGradient>

        {!editing ? (
          <FadeInView delay={80}>
            <View style={styles.readCard}>
              <Row label="名稱" value={user.name ?? "—"} />
              <Row label="性別" value={user.gender ?? "—"} />
              <Row label="年齡" value={user.age ? `${user.age} 歲` : "—"} />
            </View>
            <UiButton
              title="🏅 成就中心"
              variant="outline"
              onPress={() => router.push("/achievements")}
              style={{ marginBottom: 10 }}
            />
            <UiButton title="✏️ 修改個人資料" onPress={beginEdit} />
          </FadeInView>
        ) : (
          <Animated.View
            style={{ opacity: editSlide, transform: [{ translateY: formTranslate }] }}
          >
            <Text style={styles.editHint}>點擊頭像可從相簿上傳 · 按儲存才會寫入</Text>

            <Text style={styles.fieldLabel}>名稱</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="你的名字"
            />

            <ChipPicker
              label="性別"
              options={GENDERS}
              value={gender || GENDERS[3]}
              onChange={setGender}
            />

            <Text style={styles.fieldLabel}>年齡</Text>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={(t) => setAge(filterAmountInput(t).replace(/\./g, ""))}
              keyboardType="number-pad"
              inputMode="numeric"
              placeholder="例如 28"
            />

            <View style={styles.editActions}>
              <UiButton
                title="取消"
                variant="outline"
                onPress={() => {
                  setEditing(false);
                  setName(user.name ?? "");
                  setGender(user.gender ?? "");
                  setAge(user.age ? String(user.age) : "");
                  setAvatarUri(user.image ?? null);
                }}
                style={{ flex: 1 }}
              />
              <UiButton
                title="儲存"
                onPress={save}
                loading={saving}
                style={{ flex: 1 }}
              />
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  needLogin: { textAlign: "center", color: colors.muted },
  hero: {
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.9)",
  },
  avatarPlaceholder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
  },
  avatarEmoji: { fontSize: 44 },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryDark,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  cameraText: { fontSize: 16 },
  heroName: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 14,
  },
  email: { color: "rgba(255,255,255,0.85)", marginTop: 4, fontSize: 13 },
  streakPill: {
    marginTop: 12,
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  streakText: { color: "#FFD54F", fontWeight: "700", fontSize: 13 },
  readCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLabel: { color: colors.muted },
  rowValue: { fontWeight: "700" },
  editHint: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 14,
    textAlign: "center",
  },
  fieldLabel: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: 6,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 16,
  },
  editActions: { flexDirection: "row", gap: 10, marginTop: 8 },
});
