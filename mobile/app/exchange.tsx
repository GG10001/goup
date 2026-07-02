import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { UiButton } from "@/components/UiButton";
import { alertError } from "@/lib/feedback";
import { fetchCnyToHkdRate, cnyToHkd } from "@/lib/exchange-rate";
import { colors } from "@/lib/theme";

export default function ExchangeScreen() {
  const [amount, setAmount] = useState("100");
  const [rate, setRate] = useState<number | null>(null);
  const [converted, setConverted] = useState<number | null>(null);
  const [date, setDate] = useState("");
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async (amt: number) => {
    setLoading(true);
    try {
      const q = await fetchCnyToHkdRate(amt);
      setRate(q.rate);
      setConverted(cnyToHkd(amt, q.rate));
      setDate(q.date);
      setSource(q.source);
    } catch (e) {
      alertError("匯率載入失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh(Number(amount) || 100);
  }, [refresh]);

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>匯率換算</Text>
        <Text style={styles.hint}>Frankfurter 即時匯率 · 記帳頁會自動使用同一匯率</Text>

        <Text style={styles.label}>人民幣 CNY</Text>
        <TextInput
          style={styles.input}
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />

        <UiButton
          title={loading ? "換算中…" : "換算 → 港幣 HKD"}
          onPress={() => refresh(Number(amount) || 0)}
          loading={loading}
        />

        <View style={styles.result}>
          {converted != null && rate != null ? (
            <>
              <Text style={styles.big}>HK$ {converted.toFixed(2)}</Text>
              <Text style={styles.sub}>
                匯率 1 CNY = {rate} HKD
              </Text>
              <Text style={styles.sub}>更新日期 {date}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {source === "frankfurter.app" ? "✓ 真實 API 數據" : "備用匯率"}
                </Text>
              </View>
            </>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: "800" },
  hint: { color: colors.muted, marginTop: 4, marginBottom: 20, lineHeight: 20 },
  label: { fontWeight: "600", marginBottom: 8 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: "700",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  result: { marginTop: 32, alignItems: "center" },
  big: { fontSize: 36, fontWeight: "800", color: colors.primary },
  sub: { color: colors.muted, marginTop: 8 },
  badge: {
    marginTop: 16,
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: { color: colors.green, fontWeight: "600", fontSize: 13 },
});
