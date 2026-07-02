import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiGetCached } from "@/lib/api-cached";
import { CACHE_TTL } from "@/lib/offline-cache";
import { coordsQuery, getCurrentCoords } from "@/lib/location";
import { OfflineBanner } from "@/components/OfflineBanner";
import { colors } from "@/lib/theme";

type Mall = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  photo?: string;
  distanceKm?: number;
};

export default function MallsScreen() {
  const router = useRouter();
  const [malls, setMalls] = useState<Mall[]>([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);

  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    (async () => {
      const coords = await getCurrentCoords();
      try {
        const { data, fromCache: cached } = await apiGetCached<{
          malls: Mall[];
          source: string;
        }>(
          `/api/malls${coordsQuery(coords?.lat, coords?.lng)}`,
          "cache:malls",
          CACHE_TTL.malls,
        );
        setMalls(data.malls);
        setSource(data.source);
        setFromCache(cached);
      } catch {
        setMalls([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>深圳熱門商場</Text>
        <OfflineBanner visible={fromCache} />
        <Text style={styles.hint}>
          高德 POI 真實數據{source ? ` · ${source}` : ""} · 點擊查看地圖
        </Text>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          malls.map((m) => (
            <Pressable
              key={m.id}
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: "/mall-map",
                  params: { lat: String(m.lat), lng: String(m.lng), name: m.name },
                })
              }
            >
              {m.photo ? (
                <Image source={{ uri: m.photo }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.photoPlaceholder]}>
                  <Text style={styles.photoEmoji}>🏬</Text>
                </View>
              )}
              <View style={styles.cardBody}>
                <Text style={styles.name}>{m.name}</Text>
                <Text style={styles.addr} numberOfLines={2}>
                  {m.address}
                </Text>
                {m.distanceKm != null ? (
                  <Text style={styles.dist}>約 {m.distanceKm.toFixed(1)} km</Text>
                ) : null}
              </View>
            </Pressable>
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
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    marginBottom: 12,
    overflow: "hidden",
    flexDirection: "row",
  },
  photo: { width: 100, height: 100 },
  photoPlaceholder: {
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  photoEmoji: { fontSize: 36 },
  cardBody: { flex: 1, padding: 12 },
  name: { fontWeight: "700", fontSize: 16 },
  addr: { color: colors.muted, fontSize: 13, marginTop: 4 },
  dist: { color: colors.primary, fontSize: 12, marginTop: 6, fontWeight: "600" },
});
