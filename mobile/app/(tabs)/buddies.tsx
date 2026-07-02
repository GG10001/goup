import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChipPicker } from "@/components/ChipPicker";
import { UiButton } from "@/components/UiButton";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getCurrentCoords } from "@/lib/location";
import {
  HK_DEPARTURES,
  SZ_DESTINATIONS,
  SEAT_OPTIONS,
  departTimeOptions,
} from "@/lib/carpool-options";
import {
  alertError,
  alertNeedLogin,
  alertSuccess,
} from "@/lib/feedback";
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
  const router = useRouter();
  const { user } = useAuth();
  const [tab, setTab] = useState<"meal" | "carpool">("meal");
  const [meals, setMeals] = useState<BuddyPost[]>([]);
  const [carpools, setCarpools] = useState<Carpool[]>([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [fromPlace, setFromPlace] = useState(HK_DEPARTURES[0]);
  const [toPlace, setToPlace] = useState(SZ_DESTINATIONS[0]);
  const [departIso, setDepartIso] = useState(departTimeOptions()[0]?.iso ?? "");
  const [seats, setSeats] = useState("3");
  const [carpoolNote, setCarpoolNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingMeal, setSubmittingMeal] = useState(false);
  const [submittingCarpool, setSubmittingCarpool] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const departOptions = departTimeOptions();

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

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  async function createMeal() {
    if (!user) return alertNeedLogin(() => router.push("/login"));
    const coords = await getCurrentCoords();
    setSubmittingMeal(true);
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
      alertSuccess("已發佈", "飯搭子帖子已上線");
    } catch (e) {
      alertError("發佈失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setSubmittingMeal(false);
    }
  }

  async function createCarpool() {
    if (!user) return alertNeedLogin(() => router.push("/login"));
    if (!fromPlace || !toPlace || !departIso) {
      alertError("請選擇出發地、目的地與出發時間");
      return;
    }
    const coords = await getCurrentCoords();
    setSubmittingCarpool(true);
    try {
      await apiPost("/api/buddies", {
        type: "carpool",
        title: `${fromPlace} → ${toPlace}`,
        description: carpoolNote.trim() || "拼車",
        fromPlace,
        toPlace,
        departAt: departIso,
        seatsTotal: Number(seats) || 3,
        lat: coords?.lat,
        lng: coords?.lng,
      });
      setCarpoolNote("");
      await load();
      alertSuccess("已發佈", "拼車帖子已上線");
    } catch (e) {
      alertError("發佈失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setSubmittingCarpool(false);
    }
  }

  async function join(id: string) {
    if (!user) return alertNeedLogin(() => router.push("/login"));
    setJoiningId(id);
    try {
      await apiPost(`/api/buddies/${id}/join`, {});
      alertSuccess("已申請加入", "發起人會看到你的申請");
      await load();
    } catch (e) {
      alertError("無法加入", e instanceof Error ? e.message : undefined);
    } finally {
      setJoiningId(null);
    }
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.title}>飯搭子 · 拼車</Text>

        <View style={styles.tabs}>
          <UiButton
            title="飯搭子"
            variant={tab === "meal" ? "primary" : "outline"}
            onPress={() => setTab("meal")}
            style={styles.tabBtn}
          />
          <UiButton
            title="拼車"
            variant={tab === "carpool" ? "primary" : "outline"}
            onPress={() => setTab("carpool")}
            style={styles.tabBtn}
          />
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
              <UiButton title="發佈飯搭子" onPress={createMeal} loading={submittingMeal} />
            </>
          ) : (
            <>
              <ChipPicker
                label="出發地（香港）"
                options={HK_DEPARTURES}
                value={fromPlace}
                onChange={setFromPlace}
              />
              <ChipPicker
                label="目的地（深圳）"
                options={SZ_DESTINATIONS}
                value={toPlace}
                onChange={setToPlace}
              />
              <ChipPicker
                label="出發時間"
                options={departOptions.map((o) => o.label)}
                value={
                  departOptions.find((o) => o.iso === departIso)?.label ??
                  departOptions[0]?.label ??
                  ""
                }
                onChange={(label) => {
                  const hit = departOptions.find((o) => o.label === label);
                  if (hit) setDepartIso(hit.iso);
                }}
              />
              <ChipPicker
                label="座位數（含司機）"
                options={SEAT_OPTIONS}
                value={seats}
                onChange={setSeats}
              />
              <Text style={styles.noteLabel}>備註（可選）</Text>
              <TextInput
                style={styles.input}
                placeholder="如：可帶行李、分攤過路費"
                value={carpoolNote}
                onChangeText={setCarpoolNote}
                multiline
              />
              <UiButton title="發佈拼車" onPress={createCarpool} loading={submittingCarpool} />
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
                {p.author} · {p.peopleNow}/{p.peopleMax} 人
              </Text>
              <UiButton
                title="加入"
                variant="outline"
                onPress={() => join(p.id)}
                loading={joiningId === p.id}
                style={styles.joinBtn}
              />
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
  tabBtn: { flex: 1 },
  compose: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  noteLabel: { fontSize: 13, color: colors.muted, marginBottom: 6, fontWeight: "600" },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: "700", fontSize: 16 },
  desc: { marginTop: 6, lineHeight: 20 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 8 },
  joinBtn: { marginTop: 10, alignSelf: "flex-start" },
});
