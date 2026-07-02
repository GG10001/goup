import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { UiButton } from "@/components/UiButton";
import { apiGet, apiPatch, apiPost, getToken } from "@/lib/api";
import { getApiUrl } from "@/lib/api-url";
import { apiGetCached } from "@/lib/api-cached";
import { CACHE_TTL } from "@/lib/offline-cache";
import { OfflineBanner } from "@/components/OfflineBanner";
import { useAuth } from "@/lib/auth";
import {
  allSettled,
  collectUnpaidPeople,
  groupExpensesByDay,
  type ExpenseItem,
} from "@/lib/expense-utils";
import {
  alertError,
  alertNeedLogin,
  alertSuccess,
  confirmAction,
} from "@/lib/feedback";
import { colors } from "@/lib/theme";

type PeriodDays = 7 | 30;

type ExpenseStats = {
  expenseCount: number;
  unpaidSplitCount: number;
  pendingCny: number;
  pendingHkd: number;
  totalCny: number;
  totalHkd: number;
};

export default function ExpensesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [periodDays, setPeriodDays] = useState<PeriodDays>(7);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [stats, setStats] = useState<ExpenseStats>({
    expenseCount: 0,
    unpaidSplitCount: 0,
    pendingCny: 0,
    pendingHkd: 0,
    totalCny: 0,
    totalHkd: 0,
  });
  const [loadingList, setLoadingList] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [showDebts, setShowDebts] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [fromCache, setFromCache] = useState(false);

  const dayGroups = useMemo(() => groupExpensesByDay(expenses), [expenses]);
  const unpaidPeople = useMemo(() => collectUnpaidPeople(expenses), [expenses]);
  const settled = useMemo(() => allSettled(expenses), [expenses]);

  const load = useCallback(async () => {
    if (!user) return;
    const path = `/api/expenses?days=${periodDays}`;
    const { data, fromCache: cached } = await apiGetCached<{
      expenses: ExpenseItem[];
      stats: ExpenseStats;
    }>(path, `cache:expenses:${user.id}:${periodDays}`, CACHE_TTL.expenses);
    setExpenses(data.expenses);
    setStats(data.stats);
    setFromCache(cached);
    if (!showDebts) {
      const expand = new Set<string>();
      for (const g of groupExpensesByDay(data.expenses)) {
        if (g.unpaidCount > 0 || g.label === "今天") expand.add(g.key);
      }
      setExpandedDays(expand);
    }
  }, [user, periodDays, showDebts]);

  useEffect(() => {
    if (user) {
      setLoadingList(true);
      load()
        .catch(() => {})
        .finally(() => setLoadingList(false));
    } else {
      setLoadingList(false);
    }
  }, [user, load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  function toggleDay(key: string) {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function confirmMarkPerson(name: string) {
    confirmAction(
      "確認已收款？",
      `確定「${name}」已付款？\n將標記最近 ${periodDays} 天內所有待收項目為已付。`,
      "確認扣賬",
      () => markPersonPaid(name),
    );
  }

  async function markPersonPaid(name: string) {
    if (!user) return;
    setMarkingId(name);
    try {
      await apiPost("/api/expenses/mark-paid", { personName: name, days: periodDays });
      await load();
    } catch (e) {
      alertError("標記失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setMarkingId(null);
    }
  }

  function confirmToggleSplit(split: ExpenseItem["splits"][number]) {
    if (split.paid) {
      confirmAction(
        "取消已付標記？",
        `確定將「${split.personName}」改回未付款？`,
        "確認",
        () => toggleSplitPaid(split),
      );
      return;
    }
    confirmAction(
      "確認已收款？",
      `確定「${split.personName}」已付 ¥${split.shareCny}？`,
      "確認扣賬",
      () => toggleSplitPaid(split),
    );
  }

  async function toggleSplitPaid(split: ExpenseItem["splits"][number]) {
    if (!user || split.personName === "我") return;
    setMarkingId(split.id);
    try {
      await apiPatch(`/api/expenses/splits/${split.id}`, { paid: !split.paid });
      await load();
    } catch (e) {
      alertError("更新失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setMarkingId(null);
    }
  }

  async function completePeriod() {
    if (!user) return;
    if (expenses.length === 0) return alertError("此時段沒有記帳記錄");
    if (!settled) {
      const list = unpaidPeople
        .map((p) => `${p.name}：¥${p.totalCny}`)
        .join("\n");
      return alertError("尚有未收款", `請先標記以下人已付款：\n\n${list}`);
    }
    confirmAction(
      "完成清帳？",
      `最近 ${periodDays} 天所有人已標記付款，將清空該時段記錄。`,
      "完成清零",
      async () => {
        setCompleting(true);
        try {
          const base = getApiUrl();
          const token = await getToken();
          const res = await fetch(`${base}/api/expenses/complete`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ days: periodDays }),
          });
          if (!res.ok) {
            const json = (await res.json()) as { message?: string; pending?: { name: string }[] };
            if (json.pending?.length) {
              alertError("尚有未收款", json.pending.map((p) => p.name).join("、"));
              return;
            }
            throw new Error(json.message ?? "清帳失敗");
          }
          setShowDebts(false);
          await load();
          alertSuccess("已清零", `最近 ${periodDays} 天記帳已結清`);
        } catch (e) {
          alertError("清帳失敗", e instanceof Error ? e.message : undefined);
        } finally {
          setCompleting(false);
        }
      },
    );
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <UiButton
          title="＋ 建立分賬"
          onPress={() =>
            user ? router.push("/expense-create") : alertNeedLogin(() => router.push("/login"))
          }
          style={{ marginBottom: 12 }}
        />

        <View style={styles.periodTabs}>
          {([7, 30] as const).map((d) => (
            <Pressable
              key={d}
              style={[styles.periodTab, periodDays === d && styles.periodTabActive]}
              onPress={() => {
                setPeriodDays(d);
                setShowDebts(false);
              }}
            >
              <Text
                style={[
                  styles.periodTabText,
                  periodDays === d && styles.periodTabTextActive,
                ]}
              >
                最近 {d} 天
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={styles.summary}
          onPress={() => {
            if (stats.unpaidSplitCount > 0 || stats.expenseCount > 0) {
              setShowDebts((v) => !v);
            }
          }}
        >
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryLabel}>待收欠款 · 最近 {periodDays} 天</Text>
            {stats.unpaidSplitCount > 0 ? (
              <View style={styles.incompleteBadge}>
                <Text style={styles.incompleteText}>未完成</Text>
              </View>
            ) : stats.expenseCount > 0 ? (
              <View style={styles.completeBadge}>
                <Text style={styles.completeText}>可清帳</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.summaryBig}>
            {stats.unpaidSplitCount > 0
              ? `${stats.unpaidSplitCount} 筆欠款`
              : stats.expenseCount > 0
                ? "已全部結清"
                : "暫無記錄"}
          </Text>
          {stats.unpaidSplitCount > 0 ? (
            <Text style={styles.summarySub}>
              待收回 ¥{stats.pendingCny.toFixed(2)} · HK${stats.pendingHkd.toFixed(2)}
            </Text>
          ) : null}
          {(stats.unpaidSplitCount > 0 || stats.expenseCount > 0) && (
            <Text style={styles.tapHint}>
              {showDebts ? "▾ 收起欠款詳情" : "▸ 點擊查看欠款詳情"}
            </Text>
          )}
        </Pressable>

        <OfflineBanner visible={fromCache} message="離線顯示快取，下拉可刷新" />

        {showDebts && expenses.length > 0 ? (
          <>
            <View style={styles.settleBox}>
              <Text style={styles.settleTitle}>收款進度</Text>
              {unpaidPeople.length === 0 ? (
                <Text style={styles.settleDone}>✓ 此時段所有人都已標記付款</Text>
              ) : (
                unpaidPeople.map((p) => (
                  <Pressable
                    key={p.name}
                    style={styles.unpaidRow}
                    onPress={() => confirmMarkPerson(p.name)}
                    disabled={markingId !== null}
                  >
                    <View>
                      <Text style={styles.unpaidName}>{p.name}</Text>
                      <Text style={styles.unpaidAmt}>
                        ¥{p.totalCny} · HK${p.totalHkd}
                      </Text>
                    </View>
                    <Text style={styles.markPaidBtn}>標記已付</Text>
                  </Pressable>
                ))
              )}
              <UiButton
                title={`清帳清零（最近 ${periodDays} 天）`}
                onPress={completePeriod}
                loading={completing}
                disabled={!settled}
                variant={settled ? "primary" : "outline"}
              />
            </View>

            <Text style={styles.section}>欠款記錄 · 按日</Text>
            {loadingList ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              dayGroups.map((day) => {
                const open = expandedDays.has(day.key);
                return (
                  <View key={day.key} style={styles.dayBlock}>
                    <Pressable style={styles.dayHeader} onPress={() => toggleDay(day.key)}>
                      <View>
                        <Text style={styles.dayLabel}>{day.label}</Text>
                        <Text style={styles.dayMeta}>
                          {day.expenses.length} 筆
                          {day.unpaidCount > 0 ? ` · ${day.unpaidCount} 筆待收` : " · 已結清"}
                        </Text>
                      </View>
                      <Text style={styles.dayChevron}>{open ? "▾" : "▸"}</Text>
                    </Pressable>
                    {open
                      ? day.expenses.map((e) => (
                          <View key={e.id} style={styles.card}>
                            <Text style={styles.cardTitle}>{e.title}</Text>
                            <Text style={styles.cardAmt}>
                              ¥{e.amountCny} · HK${e.amountHkd.toFixed(2)}
                            </Text>
                            {e.splits.map((s) => {
                              const isMe = s.personName === "我";
                              return (
                                <Pressable
                                  key={s.id}
                                  style={[styles.splitRow, s.paid && !isMe && styles.splitPaid]}
                                  onPress={() => !isMe && confirmToggleSplit(s)}
                                  disabled={isMe || markingId !== null}
                                >
                                  <Text
                                    style={[
                                      styles.splitLine,
                                      s.paid && !isMe && styles.splitLinePaid,
                                    ]}
                                  >
                                    {s.personName}：¥{s.shareCny}
                                    {isMe ? "（墊付）" : s.paid ? " ✓" : " · 點擊標記"}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        ))
                      : null}
                  </View>
                );
              })
            )}
          </>
        ) : null}

        {!user ? (
          <View style={styles.guestBox}>
            <Text style={styles.guestText}>登入後可記帳與追蹤欠款</Text>
            <UiButton title="登入" onPress={() => router.push("/login")} />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  periodTabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
  periodTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  periodTabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  periodTabText: { fontWeight: "600" },
  periodTabTextActive: { color: "#fff" },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { color: "rgba(255,255,255,0.8)", fontSize: 13 },
  incompleteBadge: { backgroundColor: "#FFD54F", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  incompleteText: { color: "#5D4037", fontSize: 11, fontWeight: "800" },
  completeBadge: { backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  completeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  summaryBig: { color: "#fff", fontSize: 28, fontWeight: "800", marginTop: 6 },
  summarySub: { color: "#FFD54F", marginTop: 6, fontWeight: "600" },
  tapHint: { color: "rgba(255,255,255,0.8)", marginTop: 10, fontSize: 12 },
  settleBox: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settleTitle: { fontWeight: "800", fontSize: 16, marginBottom: 10 },
  settleDone: { color: colors.green, fontWeight: "600", marginBottom: 10 },
  unpaidRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  unpaidName: { fontWeight: "700" },
  unpaidAmt: { fontSize: 13, color: colors.muted, marginTop: 2 },
  markPaidBtn: { color: colors.primary, fontWeight: "700" },
  section: { fontWeight: "800", marginBottom: 10, fontSize: 16 },
  dayBlock: {
    backgroundColor: colors.card,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  dayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
    alignItems: "center",
  },
  dayLabel: { fontWeight: "800" },
  dayMeta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  dayChevron: { color: colors.muted, fontSize: 16 },
  card: { backgroundColor: colors.bg, margin: 10, marginTop: 0, borderRadius: 10, padding: 12 },
  cardTitle: { fontWeight: "700" },
  cardAmt: { marginTop: 4, fontWeight: "600" },
  splitRow: { marginTop: 6, paddingVertical: 4, borderRadius: 6 },
  splitPaid: { backgroundColor: "#E8F5EE" },
  splitLine: { fontSize: 13, color: colors.muted },
  splitLinePaid: { color: colors.green, textDecorationLine: "line-through" },
  guestBox: { backgroundColor: colors.card, borderRadius: 12, padding: 16, marginTop: 16 },
  guestText: { color: colors.muted, marginBottom: 10 },
});
