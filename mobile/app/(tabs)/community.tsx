import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getCurrentCoords } from "@/lib/location";
import { colors } from "@/lib/theme";

type Post = {
  id: string;
  author: string;
  tag: string;
  content: string;
  location: string;
  minutesAgo: number;
};

const TAGS = ["山姆", "火鍋", "商場", "口岸", "其他"];

export default function CommunityScreen() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tag, setTag] = useState(TAGS[0]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const data = await apiGet<{ posts: Post[] }>("/api/community");
    setPosts(data.posts);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  async function submit() {
    if (!user) {
      Alert.alert("請先登入");
      return;
    }
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      const coords = await getCurrentCoords();
      if (!coords) {
        Alert.alert("需要定位", "請允許定位以自動標記發佈位置");
        return;
      }
      await apiPost("/api/community", {
        tag,
        content: content.trim(),
        lat: coords.lat,
        lng: coords.lng,
      });
      setContent("");
      await load();
      Alert.alert("已發佈", "位置已根據 GPS 自動填寫");
    } catch (e) {
      Alert.alert("發佈失敗", e instanceof Error ? e.message : "請檢查網絡與登入");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>北上情報局</Text>
        <Text style={styles.hint}>發佈時自動使用 GPS 位置，無需手動輸入</Text>

        <View style={styles.compose}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {TAGS.map((t) => (
              <Pressable
                key={t}
                style={[styles.chip, tag === t && styles.chipActive]}
                onPress={() => setTag(t)}
              >
                <Text style={[styles.chipText, tag === t && styles.chipTextActive]}>
                  {t}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <TextInput
            style={styles.input}
            placeholder="分享即時情報，例如：今日山姆哪款售罄…"
            value={content}
            onChangeText={setContent}
            multiline
          />
          <Pressable
            style={[styles.submit, submitting && styles.disabled]}
            onPress={submit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>發佈（GPS 定位）</Text>
            )}
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          posts.map((p) => (
            <View key={p.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.author}>{p.author}</Text>
                <Text style={styles.tag}>#{p.tag}</Text>
              </View>
              <Text style={styles.content}>{p.content}</Text>
              <Text style={styles.meta}>
                📍 {p.location} · {p.minutesAgo} 分鐘前
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "800" },
  hint: { color: colors.muted, marginBottom: 16, marginTop: 4 },
  compose: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.bg,
    marginRight: 8,
    marginBottom: 10,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 13 },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    textAlignVertical: "top",
  },
  submit: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
  submitText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.7 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  author: { fontWeight: "700" },
  tag: { color: colors.primary, fontWeight: "600" },
  content: { marginTop: 8, lineHeight: 22 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 10 },
});
