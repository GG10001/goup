import { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiGet } from "@/lib/api";
import { colors } from "@/lib/theme";

export default function ExchangeScreen() {
  const [amount, setAmount] = useState("100");
  const [rate, setRate] = useState(1.08);
  const [converted, setConverted] = useState(108);
  const [date, setDate] = useState("");

  async function refresh(amt: number) {
    const data = await apiGet<{
      rate: number;
      converted: number;
      date: string;
    }>(`/api/exchange?amount=${amt}&from=CNY&to=HKD`);
    setRate(data.rate);
    setConverted(data.converted);
    setDate(data.date);
  }

  useEffect(() => {
    refresh(Number(amount) || 100);
  }, []);

  return (
    <View style={styles.fill}>
      <Text style={styles.label}>人民幣 CNY</Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
      />
      <Pressable
        style={styles.btn}
        onPress={() => refresh(Number(amount) || 0)}
      >
        <Text style={styles.btnText}>換算 → 港幣 HKD</Text>
      </Pressable>
      <View style={styles.result}>
        <Text style={styles.big}>HK$ {converted.toFixed(2)}</Text>
        <Text style={styles.sub}>
          匯率 1 CNY = {rate} HKD · {date}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, padding: 20, backgroundColor: colors.bg },
  label: { fontWeight: "600", marginBottom: 8 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: "700",
  },
  btn: {
    marginTop: 16,
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "700" },
  result: { marginTop: 32, alignItems: "center" },
  big: { fontSize: 36, fontWeight: "800", color: colors.primary },
  sub: { color: colors.muted, marginTop: 8 },
});
