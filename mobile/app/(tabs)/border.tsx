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
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiGetCached } from "@/lib/api-cached";
import { apiPost } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CACHE_TTL } from "@/lib/offline-cache";
import { coordsQuery, getCurrentCoords } from "@/lib/location";
import { OfflineBanner } from "@/components/OfflineBanner";
import {
  alertError,
  alertNeedLogin,
  alertSuccess,
  confirmAction,
} from "@/lib/feedback";
import { colors } from "@/lib/theme";

type QueueSide = {
  arrivalLabel: string;
  departureLabel: string;
};

type UserReport = {
  level: string;
  note?: string | null;
  author: string;
  minutesAgo: number;
};

type Port = {
  code: string;
  name: string;
  nameEn: string;
  level: string;
  levelLabel: string;
  distanceKm?: number;
  visitor: QueueSide;
  resident: QueueSide;
  userReports?: UserReport[];
};

const LEVEL_COLOR: Record<string, string> = {
  green: colors.green,
  yellow: colors.yellow,
  red: colors.red,
  closed: colors.muted,
};

const REPORT_LEVEL: Record<string, string> = {
  green: "暢通",
  yellow: "繁忙",
  red: "擁擠",
};

export default function BorderScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [ports, setPorts] = useState<Port[]>([]);
  const [recommended, setRecommended] = useState<{ name: string; reason: string } | null>(
    null,
  );
  const [dataSource, setDataSource] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reporting, setReporting] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    const c = coords ?? (await getCurrentCoords());
    if (c) setCoords(c);
    const { data, fromCache: cached } = await apiGetCached<{
      ports: Port[];
      recommended: { name: string; reason: string };
      dataSource?: string;
    }>(`/api/border/queues${coordsQuery(c?.lat, c?.lng)}`, "cache:border", CACHE_TTL.border);
    setPorts(data.ports);
    setRecommended(data.recommended);
    setDataSource(data.dataSource ?? "official");
    setFromCache(cached);
  }, [coords]);

  useEffect(() => {
    load()
      .catch(() =>
        alertError(
          "載入失敗",
          "請確認專案根目錄已執行 npm run dev，且手機能打開 API /api/health",
        ),
      )
      .finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
      alertSuccess("已更新", "口岸數據已刷新");
    } catch (e) {
      alertError("刷新失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setRefreshing(false);
    }
  }

  function report(portCode: string, level: "green" | "yellow" | "red", label: string) {
    if (!user) {
      alertNeedLogin(() => router.push("/login"));
      return;
    }
    confirmAction(
      "提交即時回報？",
      `確認此口岸目前為「${label}」？`,
      "提交",
      async () => {
        setReporting(`${portCode}-${level}`);
        const c = coords ?? (await getCurrentCoords());
        try {
          await apiPost("/api/border/report", {
            portCode,
            level,
            lat: c?.lat,
            lng: c?.lng,
          });
          alertSuccess("已提交", "你的回報會覆蓋此前在同一口岸的記錄");
          await load();
        } catch (e) {
          alertError("提交失敗", e instanceof Error ? e.message : undefined);
        } finally {
          setReporting(null);
        }
      },
    );
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scroll}
      >
        <Text style={styles.title}>口岸即時人流</Text>
        <Text style={styles.hint}>
          入境處 CPQueueTime 真實 API
          {dataSource === "live" ? " · 即時連線 ✓" : ""}
        </Text>

        <OfflineBanner visible={fromCache} />

        {recommended ? (
          <View style={styles.rec}>
            <Text style={styles.recTitle}>✨ 建議：{recommended.name}</Text>
            <Text style={styles.recSub}>{recommended.reason}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          ports.map((p) => (
            <View key={p.code} style={styles.card}>
              <View style={styles.row}>
                <View>
                  <Text style={styles.portName}>{p.name}</Text>
                  <Text style={styles.portEn}>{p.nameEn}</Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: LEVEL_COLOR[p.level] ?? colors.muted },
                  ]}
                >
                  <Text style={styles.badgeText}>{p.levelLabel}</Text>
                </View>
              </View>

              {p.distanceKm != null ? (
                <Text style={styles.dist}>📍 距你約 {p.distanceKm.toFixed(1)} km</Text>
              ) : null}

              <View style={styles.queueBlock}>
                <Text style={styles.queueTitle}>訪港旅客</Text>
                <Text style={styles.queueLine}>入境：{p.visitor.arrivalLabel}</Text>
                <Text style={styles.queueLine}>出境：{p.visitor.departureLabel}</Text>
              </View>
              <View style={styles.queueBlock}>
                <Text style={styles.queueTitle}>香港居民</Text>
                <Text style={styles.queueLine}>入境：{p.resident.arrivalLabel}</Text>
                <Text style={styles.queueLine}>出境：{p.resident.departureLabel}</Text>
              </View>

              {p.level === "closed" ? (
                <Text style={styles.closedNote}>
                  ℹ️ 狀態碼 99 = 非服務時段
                </Text>
              ) : null}

              {p.userReports && p.userReports.length > 0 ? (
                <View style={styles.reports}>
                  <Text style={styles.reportsTitle}>用戶即時回報</Text>
                  {p.userReports.map((r, i) => (
                    <Text key={i} style={styles.reportLine}>
                      {r.author} · {REPORT_LEVEL[r.level] ?? r.level} · {r.minutesAgo}
                      分鐘前
                    </Text>
                  ))}
                </View>
              ) : null}

              <Text style={styles.reportHint}>現場情況與官方不同？</Text>
              <View style={styles.reportRow}>
                {(
                  [
                    ["green", "暢通"],
                    ["yellow", "繁忙"],
                    ["red", "擁擠"],
                  ] as const
                ).map(([lv, label]) => {
                  const busy = reporting === `${p.code}-${lv}`;
                  return (
                    <Pressable
                      key={lv}
                      style={[styles.reportBtn, busy && styles.reportBtnBusy]}
                      onPress={() => report(p.code, lv, label)}
                      disabled={!!reporting}
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <Text style={styles.reportBtnText}>{label}</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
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
  hint: { color: colors.muted, marginTop: 4, marginBottom: 16 },
  rec: {
    backgroundColor: "#FFF0F2",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  recTitle: { fontWeight: "700" },
  recSub: { color: colors.muted, marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  portName: { fontSize: 17, fontWeight: "700" },
  portEn: { color: colors.muted, fontSize: 12, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  dist: { color: colors.primary, marginTop: 8, fontSize: 13, fontWeight: "600" },
  queueBlock: {
    marginTop: 10,
    backgroundColor: colors.bg,
    borderRadius: 10,
    padding: 10,
  },
  queueTitle: { fontWeight: "700", fontSize: 13, marginBottom: 4 },
  queueLine: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  closedNote: { marginTop: 8, fontSize: 12, color: colors.muted, fontStyle: "italic" },
  reports: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  reportsTitle: { fontWeight: "700", fontSize: 13, marginBottom: 4 },
  reportLine: { fontSize: 12, color: colors.text, lineHeight: 18 },
  reportHint: { fontSize: 12, color: colors.muted, marginTop: 12 },
  reportRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  reportBtn: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    minHeight: 40,
    justifyContent: "center",
  },
  reportBtnBusy: { opacity: 0.6 },
  reportBtnText: { fontSize: 12, fontWeight: "600" },
});
