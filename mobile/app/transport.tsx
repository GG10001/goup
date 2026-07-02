import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ListRow } from "@/components/ListRow";
import { apiGetCached } from "@/lib/api-cached";
import { CACHE_TTL } from "@/lib/offline-cache";
import { STATIC_TRANSPORT } from "@/lib/static-fallback";
import { alertError } from "@/lib/feedback";
import { openInAppBrowser, openSystemBrowser } from "@/lib/open-browser";
import { colors } from "@/lib/theme";

type Link = { id: string; name: string; desc: string; url: string };
type Wallet = { id: string; title: string; body: string; url: string };
type Esim = { name: string; url: string };

export default function TransportScreen() {
  const router = useRouter();
  const [links, setLinks] = useState<Link[]>([]);
  const [wallet, setWallet] = useState<Wallet[]>([]);
  const [esim, setEsim] = useState<Esim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetCached<{
      links: Link[];
      walletTips: Wallet[];
      esimLinks: Esim[];
    }>("/api/transport", "cache:transport", CACHE_TTL.transport)
      .then((d) => {
        setLinks(d.data.links);
        setWallet(d.data.walletTips);
        setEsim(d.data.esimLinks);
      })
      .catch(() => {
        setLinks(STATIC_TRANSPORT.links);
        setWallet(STATIC_TRANSPORT.walletTips);
        setEsim(STATIC_TRANSPORT.esimLinks);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>載入交通資料…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>交通與支付工具</Text>
        <Text style={styles.hint}>點擊在 App 內開啟；若空白請用「系統瀏覽器」</Text>

        <Text style={styles.section}>跨境交通購票</Text>
        {links.map((l) => (
          <ListRow
            key={l.id}
            title={l.name}
            subtitle={l.desc}
            onPress={() => openInAppBrowser(router, l.url, l.name)}
          />
        ))}

        <Text style={styles.section}>交通卡 / Apple Wallet</Text>
        {wallet.map((w) => (
          <ListRow
            key={w.id}
            title={w.title}
            subtitle={w.body}
            onPress={() => openInAppBrowser(router, w.url, w.title)}
          />
        ))}

        <Text style={styles.section}>eSIM / 數據卡</Text>
        {esim.map((e) => (
          <ListRow
            key={e.name}
            title={e.name}
            onPress={() => openInAppBrowser(router, e.url, e.name)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  loadingText: { marginTop: 12, color: colors.muted },
  scroll: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: "800" },
  hint: { color: colors.muted, marginTop: 4, marginBottom: 12 },
  section: { fontWeight: "700", fontSize: 16, marginTop: 16, marginBottom: 8 },
});
