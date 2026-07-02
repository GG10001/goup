import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { UiButton } from "@/components/UiButton";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getCurrentCoords } from "@/lib/location";
import {
  alertError,
  alertNeedLogin,
  alertSuccess,
} from "@/lib/feedback";
import { saveCommunityDraft, loadCommunityDraft, clearCommunityDraft } from "@/lib/drafts";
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
  const router = useRouter();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tag, setTag] = useState(TAGS[0]);
  const [content, setContent] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await apiGet<{ posts: Post[] }>("/api/community");
    setPosts(data.posts);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
    loadCommunityDraft().then((d) => {
      if (d) {
        setTag(d.tag);
        setContent(d.content);
        if (d.location) setLocation(d.location);
      }
    });
  }, [load]);

  useEffect(() => {
    saveCommunityDraft(tag, content, location).catch(() => {});
  }, [tag, content, location]);

  async function submit() {
    if (!user) {
      alertNeedLogin(() => router.push("/login"));
      return;
    }
    if (!content.trim()) {
      alertError("請輸入內容");
      return;
    }

    setSubmitting(true);
    try {
      const coords = await getCurrentCoords();
      const body: {
        tag: string;
        content: string;
        lat?: number;
        lng?: number;
        location?: string;
      } = {
        tag,
        content: content.trim(),
      };

      if (coords) {
        body.lat = coords.lat;
        body.lng = coords.lng;
      }
      if (location.trim()) {
        body.location = location.trim();
      } else if (!coords) {
        body.location = "深圳";
      }

      await apiPost("/api/community", body);
      setContent("");
      setLocation("");
      await clearCommunityDraft();
      await load();
      alertSuccess(
        "已發佈",
        coords ? "位置已根據 GPS 自動填寫" : "已使用手動地點發佈",
      );
    } catch (e) {
      alertError("發佈失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setSubmitting(false);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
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
        <Text style={styles.title}>北上情報局</Text>
        <Text style={styles.hint}>
          分享即時情報；有 GPS 會自動標記，否則可手動填地點
        </Text>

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
          <TextInput
            style={styles.locationInput}
            placeholder="地點（選填），如：福田山姆、壹方城"
            value={location}
            onChangeText={setLocation}
          />
          <UiButton
            title="發佈情報"
            onPress={submit}
            loading={submitting}
            disabled={!content.trim()}
          />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : posts.length === 0 ? (
          <Text style={styles.empty}>暫無情報，成為第一個分享的人吧</Text>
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
  hint: { color: colors.muted, marginBottom: 16, marginTop: 4, lineHeight: 20 },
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
    marginBottom: 8,
  },
  locationInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  empty: { textAlign: "center", color: colors.muted, marginTop: 24 },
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
