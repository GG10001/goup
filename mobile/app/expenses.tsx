import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { apiGet, apiPost } from "@/lib/api";
import { colors } from "@/lib/theme";

type Split = { personName: string; shareCny: number; shareHkd: number };
type Expense = {
  id: string;
  title: string;
  amountCny: number;
  amountHkd: number;
  splits: Split[];
};

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalCny, setTotalCny] = useState(0);
  const [totalHkd, setTotalHkd] = useState(0);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [companions, setCompanions] = useState("阿明,阿芳");

  const load = useCallback(async () => {
    const data = await apiGet<{
      expenses: Expense[];
      totalCny: number;
      totalHkd: number;
    }>("/api/expenses");
    setExpenses(data.expenses);
    setTotalCny(data.totalCny);
    setTotalHkd(data.totalHkd);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function add() {
    const cny = Number(amount);
    if (!title || !cny) return;
    const rate = 1.08;
    const names = companions
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const all = ["我", ...names];
    const perCny = Math.round((cny / all.length) * 100) / 100;
    const perHkd = Math.round(perCny * rate * 100) / 100;
    const splits: Split[] = all.map((personName) => ({
      personName,
      shareCny: perCny,
      shareHkd: perHkd,
    }));

    try {
      await apiPost("/api/expenses", {
        title,
        amountCny: cny,
        rate,
        tripLabel: "深圳之行",
        splits,
      });
      setTitle("");
      setAmount("");
      await load();
    } catch (e) {
      Alert.alert("記帳失敗", e instanceof Error ? e.message : "請登入");
    }
  }

  return (
    <ScrollView style={styles.fill} contentContainerStyle={styles.scroll}>
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>本次北上總計</Text>
        <Text style={styles.summaryBig}>¥ {totalCny.toFixed(2)}</Text>
        <Text style={styles.summarySub}>≈ HK$ {totalHkd.toFixed(2)}</Text>
      </View>

      <Text style={styles.section}>新增消費（同行人自動分拆）</Text>
      <TextInput
        style={styles.input}
        placeholder="項目，如：海底撥"
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        style={styles.input}
        placeholder="人民幣金額"
        keyboardType="decimal-pad"
        value={amount}
        onChangeText={setAmount}
      />
      <TextInput
        style={styles.input}
        placeholder="同行人（逗號分隔）"
        value={companions}
        onChangeText={setCompanions}
      />
      <Pressable style={styles.btn} onPress={add}>
        <Text style={styles.btnText}>記一筆並分拆</Text>
      </Pressable>

      {expenses.map((e) => (
        <View key={e.id} style={styles.card}>
          <Text style={styles.cardTitle}>{e.title}</Text>
          <Text>
            ¥{e.amountCny} · HK${e.amountHkd.toFixed(2)}
          </Text>
          {e.splits.length > 0 ? (
            <View style={styles.splits}>
              {e.splits.map((s) => (
                <Text key={s.personName} style={styles.splitLine}>
                  {s.personName}：¥{s.shareCny} / HK${s.shareHkd}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  summaryLabel: { color: "rgba(255,255,255,0.8)" },
  summaryBig: { color: "#fff", fontSize: 32, fontWeight: "800", marginTop: 4 },
  summarySub: { color: "rgba(255,255,255,0.9)", marginTop: 4 },
  section: { fontWeight: "700", marginBottom: 8 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginBottom: 24,
  },
  btnText: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: "700", marginBottom: 4 },
  splits: { marginTop: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 },
  splitLine: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
