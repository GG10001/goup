import { useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { FadeInView } from "@/components/FadeInView";
import { PEAK_TIPS, TRIP_ITEMS } from "@/lib/trip-checklist-data";
import { colors } from "@/lib/theme";

const STORAGE_KEY = "cbl_trip_checklist";

export default function TripChecklistScreen() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (!raw) return;
      try {
        setChecked(JSON.parse(raw) as Record<string, boolean>);
      } catch {
        /* ignore */
      }
    });
  }, []);

  async function persist(next: Record<string, boolean>) {
    setChecked(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function toggle(id: string) {
    void persist({ ...checked, [id]: !checked[id] });
  }

  function reset() {
    void persist({});
  }

  const done = TRIP_ITEMS.filter((i) => checked[i.id]).length;

  async function onRefresh() {
    setRefreshing(true);
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setChecked(JSON.parse(raw) as Record<string, boolean>);
      } catch {
        setChecked({});
      }
    }
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.title}>北上出發清單</Text>
        <Text style={styles.sub}>
          出發前逐項確認，進度存於本機 · {done}/{TRIP_ITEMS.length}
        </Text>

        <View style={styles.progress}>
          <View
            style={[styles.progressFill, { width: `${(done / TRIP_ITEMS.length) * 100}%` }]}
          />
        </View>

        {TRIP_ITEMS.map((item, i) => (
          <FadeInView key={item.id} delay={i * 35}>
            <AnimatedPressable
              style={[styles.row, checked[item.id] && styles.rowDone]}
              onPress={() => toggle(item.id)}
            >
              <Text style={styles.emoji}>{item.emoji}</Text>
              <Text style={[styles.label, checked[item.id] && styles.labelDone]}>
                {item.label}
              </Text>
              <Text style={styles.check}>{checked[item.id] ? "✓" : "○"}</Text>
            </AnimatedPressable>
          </FadeInView>
        ))}

        <Pressable style={styles.resetBtn} onPress={reset}>
          <Text style={styles.resetText}>重置清單</Text>
        </Pressable>

        <Text style={styles.tipsTitle}>🕐 過關繁忙小貼士</Text>
        {PEAK_TIPS.map((t) => (
          <Text key={t} style={styles.tip}>
            · {t}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "800" },
  sub: { color: colors.muted, marginTop: 6, marginBottom: 16 },
  progress: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    marginBottom: 16,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: colors.green },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowDone: { backgroundColor: "#E8F5EE", borderColor: colors.green },
  emoji: { fontSize: 22, marginRight: 12 },
  label: { flex: 1, fontWeight: "600" },
  labelDone: { color: colors.green, textDecorationLine: "line-through" },
  check: { fontSize: 18, color: colors.primary, fontWeight: "800" },
  resetBtn: { alignSelf: "center", marginTop: 12, marginBottom: 24 },
  resetText: { color: colors.muted, fontWeight: "600" },
  tipsTitle: { fontWeight: "800", fontSize: 16, marginBottom: 8 },
  tip: { color: colors.text, lineHeight: 22, marginBottom: 4 },
});
