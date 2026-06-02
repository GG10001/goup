import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { apiGet } from "@/lib/api";
import { colors } from "@/lib/theme";

type Link = { id: string; name: string; desc: string; url: string };
type Wallet = { id: string; title: string; body: string; url: string };
type Esim = { name: string; url: string };

export default function TransportScreen() {
  const router = useRouter();
  const [links, setLinks] = useState<Link[]>([]);
  const [wallet, setWallet] = useState<Wallet[]>([]);
  const [esim, setEsim] = useState<Esim[]>([]);

  useEffect(() => {
    apiGet<{
      links: Link[];
      walletTips: Wallet[];
      esimLinks: Esim[];
    }>("/api/transport").then((d) => {
      setLinks(d.links);
      setWallet(d.walletTips);
      setEsim(d.esimLinks);
    });
  }, []);

  function openInApp(url: string) {
    router.push({
      pathname: "/webview",
      params: { url: encodeURIComponent(url) },
    });
  }

  return (
    <ScrollView style={styles.fill} contentContainerStyle={styles.scroll}>
      <Text style={styles.section}>跨境交通購票</Text>
      {links.map((l) => (
        <Pressable key={l.id} style={styles.card} onPress={() => openInApp(l.url)}>
          <Text style={styles.name}>{l.name}</Text>
          <Text style={styles.desc}>{l.desc}</Text>
        </Pressable>
      ))}

      <Text style={styles.section}>交通卡 / Wallet</Text>
      {wallet.map((w) => (
        <Pressable key={w.id} style={styles.card} onPress={() => openInApp(w.url)}>
          <Text style={styles.name}>{w.title}</Text>
          <Text style={styles.desc}>{w.body}</Text>
        </Pressable>
      ))}

      <Text style={styles.section}>eSIM（App 內開啟，不跳外部瀏覽器）</Text>
      {esim.map((e) => (
        <Pressable
          key={e.name}
          style={styles.card}
          onPress={() => openInApp(e.url)}
        >
          <Text style={styles.name}>{e.name}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  section: { fontWeight: "700", fontSize: 16, marginTop: 12, marginBottom: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  name: { fontWeight: "700" },
  desc: { color: colors.muted, marginTop: 4, fontSize: 13 },
});
