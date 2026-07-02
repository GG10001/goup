import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FadeInView } from "@/components/FadeInView";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

type Badge = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  earned: boolean;
  progress?: string;
};

export default function AchievementsScreen() {
  const { user } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [earned, setEarned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await apiGet<{
      badges: Badge[];
      earned: number;
      total: number;
    }>("/api/achievements");
    setBadges(data.badges);
    setEarned(data.earned);
  }, []);

  useEffect(() => {
    if (user) load().finally(() => setLoading(false));
    else setLoading(false);
  }, [user, load]);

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
        <Text style={styles.title}>成就中心</Text>
        <View style={styles.summary}>
          <Text style={styles.summaryBig}>
            {user?.loginStreak ?? 0} 天連續
          </Text>
          <Text style={styles.summarySub}>
            累計簽到 {user?.totalLoginDays ?? 0} 天 · 已解鎖 {earned}/{badges.length}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          badges.map((b, i) => (
            <FadeInView key={b.id} delay={i * 50}>
            <View
              style={[styles.badge, !b.earned && styles.badgeLocked]}
            >
              <Text style={styles.badgeEmoji}>{b.emoji}</Text>
              <View style={styles.badgeBody}>
                <Text style={styles.badgeTitle}>
                  {b.title}
                  {b.earned ? " ✓" : ""}
                </Text>
                <Text style={styles.badgeDesc}>{b.description}</Text>
                {b.progress ? (
                  <Text style={styles.badgeProgress}>{b.progress}</Text>
                ) : null}
              </View>
            </View>
            </FadeInView>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "800", marginBottom: 12 },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },
  summaryBig: { color: "#fff", fontSize: 28, fontWeight: "800" },
  summarySub: { color: "rgba(255,255,255,0.85)", marginTop: 6, fontSize: 13 },
  badge: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  badgeLocked: { opacity: 0.55 },
  badgeEmoji: { fontSize: 32 },
  badgeBody: { flex: 1 },
  badgeTitle: { fontWeight: "800", fontSize: 16 },
  badgeDesc: { color: colors.muted, marginTop: 4, fontSize: 13, lineHeight: 18 },
  badgeProgress: { color: colors.primary, marginTop: 6, fontWeight: "600", fontSize: 12 },
});
