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

type BuddyPost = {
  id: string;
  type: string;
  title: string;
  description: string;
  venue?: string;
  location?: string;
  peopleMax: number;
  peopleNow: number;
  author: string;
};

type Carpool = {
  id: string;
  fromPlace: string;
  toPlace: string;
  departAt: string;
  seatsLeft: number;
  seatsTotal: number;
  author: string;
};

export default function BuddiesScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"meal" | "carpool">("meal");
  const [meals, setMeals] = useState<BuddyPost[]>([]);
  const [carpools, setCarpools] = useState<Carpool[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [m, c] = await Promise.all([
      apiGet<{ posts: BuddyPost[] }>("/api/buddies?type=meal"),
      apiGet<{ carpools: Carpool[] }>("/api/buddies/carpool"),
    ]);
    setMeals(m.posts);
    setCarpools(c.carpools);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  async function createMeal() {
    if (!user) return Alert.alert("請先登入");
    const coords = await getCurrentCoords();
    try {
      await apiPost("/api/buddies", {
        type: "meal",
        title: title || "找飯搭子",
        description: desc,
        peopleMax: 4,
        lat: coords?.lat,
        lng: coords?.lng,
        location: coords ? "GPS 附近" : undefined,
      });
      setTitle("");
      setDesc("");
      await load();
      Alert.alert("已發佈");
    } catch (e) {
      Alert.alert("失敗", e instanceof Error ? e.message : "");
    }
  }

  async function createCarpool() {
    if (!user) return Alert.alert("請先登入");
    const coords = await getCurrentCoords();
    try {
      await apiPost("/api/buddies", {
        type: "carpool",
        title: "拼車",
        description: desc || "北上拼車",
        fromPlace: "香港",
        toPlace: "深圳",
        seatsTotal: 3,
        lat: coords?.lat,
        lng: coords?.lng,
      });
      setDesc("");
      await load();
      Alert.alert("已發佈拼車");
    } catch (e) {
      Alert.alert("失敗", e instanceof Error ? e.message : "");
    }
  }

  async function join(id: string) {
    if (!user) return Alert.alert("請先登入");
    try {
      await apiPost(`/api/buddies/${id}/join`, {});
      Alert.alert("已申請加入");
      await load();
    } catch (e) {
      Alert.alert("無法加入", e instanceof Error ? e.message : "");
    }
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>飯搭子 · 拼車</Text>

        <View style={styles.tabs}>
          {(["meal", "carpool"] as const).map((t) => (
            <Pressable
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === "meal" ? "飯搭子" : "拼車"}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.compose}>
          {tab === "meal" ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="標題，如：今晚探魚 3 缺 1"
                value={title}
                onChangeText={setTitle}
              />
              <TextInput
                style={styles.input}
                placeholder="說明與集合地點"
                value={desc}
                onChangeText={setDesc}
              />
              <Pressable style={styles.btn} onPress={createMeal}>
                <Text style={styles.btnText}>發佈飯搭子</Text>
              </Pressable>
            </>
          ) : (
            <>
              <TextInput
                style={styles.input}
                placeholder="路線說明、出發時間等"
                value={desc}
                onChangeText={setDesc}
              />
              <Pressable style={styles.btn} onPress={createCarpool}>
                <Text style={styles.btnText}>發佈拼車</Text>
              </Pressable>
            </>
          )}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : tab === "meal" ? (
          meals.map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={styles.cardTitle}>{p.title}</Text>
              <Text style={styles.desc}>{p.description}</Text>
              <Text style={styles.meta}>
                {p.author} · {p.peopleNow}/{p.peopleMax} 人 · {p.location ?? ""}
              </Text>
              <Pressable style={styles.joinBtn} onPress={() => join(p.id)}>
                <Text style={styles.joinText}>加入</Text>
              </Pressable>
            </View>
          ))
        ) : (
          carpools.map((c) => (
            <View key={c.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {c.fromPlace} → {c.toPlace}
              </Text>
              <Text style={styles.desc}>
                {new Date(c.departAt).toLocaleString("zh-HK")} · 剩 {c.seatsLeft}/
                {c.seatsTotal} 位
              </Text>
              <Text style={styles.meta}>{c.author}</Text>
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
  title: { fontSize: 24, fontWeight: "800", marginBottom: 12 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 16 },
  tab: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontWeight: "600" },
  tabTextActive: { color: "#fff" },
  compose: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: "700", fontSize: 16 },
  desc: { marginTop: 6, color: colors.text, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 8 },
  joinBtn: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: colors.bg,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  joinText: { color: colors.primary, fontWeight: "700" },
});
