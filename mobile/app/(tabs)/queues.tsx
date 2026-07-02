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
import { apiGetCached } from "@/lib/api-cached";
import { CACHE_TTL } from "@/lib/offline-cache";
import { alertError } from "@/lib/feedback";
import { coordsQuery, getCurrentCoords } from "@/lib/location";
import { OfflineBanner } from "@/components/OfflineBanner";
import { colors } from "@/lib/theme";

type Restaurant = {
  id: string;
  brand: string;
  branch: string;
  waitMinutes: number | null;
  statusLabel: string;
  distanceKm?: number;
  source: string;
};

export default function QueuesScreen() {
  const [items, setItems] = useState<Restaurant[]>([]);
  const [metaLabel, setMetaLabel] = useState("");
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const coords = await getCurrentCoords();
    const { data, fromCache: cached } = await apiGetCached<{
      restaurants: Restaurant[];
      meta?: { label: string };
    }>(
      `/api/queues${coordsQuery(coords?.lat, coords?.lng)}`,
      "cache:queues",
      CACHE_TTL.queues,
    );
    setItems(data.restaurants);
    setMetaLabel(data.meta?.label ?? "");
    setFromCache(cached);
  }

  useEffect(() => {
    load()
      .catch((e) => alertError("載入失敗", e instanceof Error ? e.message : undefined))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await load();
              } finally {
                setRefreshing(false);
              }
            }}
          />
        }
        contentContainerStyle={styles.scroll}
      >
        <Text style={styles.title}>大牌餐廳排隊</Text>
        <OfflineBanner visible={fromCache} />
        {metaLabel ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{metaLabel}</Text>
          </View>
        ) : (
          <Text style={styles.hint}>按距離排序 · 下拉可刷新</Text>
        )}

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <Text style={styles.empty}>暫無餐廳數據</Text>
        ) : (
          items.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.brand}>{r.brand}</Text>
                <Text
                  style={[
                    styles.status,
                    r.waitMinutes != null && r.waitMinutes > 40
                      ? styles.busy
                      : styles.ok,
                  ]}
                >
                  {r.statusLabel}
                </Text>
              </View>
              <Text style={styles.branch}>{r.branch}</Text>
              <Text style={styles.wait}>
                {r.waitMinutes != null
                  ? `預計等候約 ${r.waitMinutes} 分鐘`
                  : "等候時間未知"}
              </Text>
              {r.distanceKm != null ? (
                <Text style={styles.dist}>約 {r.distanceKm.toFixed(1)} km</Text>
              ) : null}
              <Text style={styles.sourceTag}>
                {r.source === "seed" ? "參考數據" : `即時 · ${r.source}`}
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
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 12,
  },
  badgeText: { color: colors.green, fontSize: 12, fontWeight: "600" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  brand: { fontSize: 17, fontWeight: "700", flex: 1 },
  status: { fontWeight: "700", fontSize: 13 },
  ok: { color: colors.green },
  busy: { color: colors.red },
  branch: { color: colors.muted, marginTop: 4 },
  wait: { marginTop: 8, fontWeight: "600" },
  dist: { color: colors.primary, fontSize: 12, marginTop: 6 },
  sourceTag: { fontSize: 11, color: colors.muted, marginTop: 8 },
});
