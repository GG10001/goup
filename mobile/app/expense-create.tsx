import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChipPicker } from "@/components/ChipPicker";
import { UiButton } from "@/components/UiButton";
import { apiPatch, apiPost } from "@/lib/api";
import {
  clearExpenseDraft,
  loadExpenseDraft,
  saveExpenseDraft,
} from "@/lib/drafts";
import { useAuth } from "@/lib/auth";
import {
  EXPENSE_ITEMS,
  filterAmountInput,
} from "@/lib/expense-presets";
import {
  cnyToHkd,
  fetchCnyToHkdRate,
  splitEqual,
  type ExchangeQuote,
} from "@/lib/exchange-rate";
import { alertError, alertNeedLogin, alertSuccess } from "@/lib/feedback";
import {
  loadLocalFavorites,
  mergeFavoriteLists,
  saveLocalFavorites,
} from "@/lib/user-storage";
import { colors } from "@/lib/theme";

function parseDraftPeople(draft: Awaited<ReturnType<typeof loadExpenseDraft>>) {
  if (!draft) return [];
  if (draft.people?.length) return draft.people;
  if (draft.companions) {
    return draft.companions
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export default function ExpenseCreateScreen() {
  const router = useRouter();
  const { user, setUserLocal } = useAuth();
  const [itemPreset, setItemPreset] = useState<string>(EXPENSE_ITEMS[0]);
  const [customTitle, setCustomTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [nameInput, setNameInput] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [quote, setQuote] = useState<ExchangeQuote | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savingFav, setSavingFav] = useState(false);

  const title = itemPreset === "自訂" ? customTitle.trim() : itemPreset;

  useEffect(() => {
    fetchCnyToHkdRate()
      .then(setQuote)
      .catch(() => setQuote({ rate: 1.08, date: "—", source: "fallback" }));
    loadExpenseDraft().then((d) => {
      if (!d) return;
      setAmount(d.amount);
      setPeople(parseDraftPeople(d));
      if (d.title) {
        if ((EXPENSE_ITEMS as readonly string[]).includes(d.title)) {
          setItemPreset(d.title);
        } else {
          setItemPreset("自訂");
          setCustomTitle(d.title);
        }
      }
    });
  }, []);

  useEffect(() => {
    (async () => {
      const local = await loadLocalFavorites();
      const merged = mergeFavoriteLists(user?.favoriteFriends, local);
      setFavorites(merged);
    })();
  }, [user?.favoriteFriends]);

  useEffect(() => {
    saveExpenseDraft({ title, amount, people }).catch(() => {});
  }, [title, amount, people]);

  async function persistFavorites(next: string[]) {
    if (!user) {
      alertNeedLogin(() => router.push("/login"));
      return;
    }
    setSavingFav(true);
    await saveLocalFavorites(next);
    setFavorites(next);
    try {
      const res = await apiPatch<{ user: NonNullable<typeof user> }>(
        "/api/auth/mobile/profile",
        { favoriteFriends: next },
      );
      setUserLocal(res.user);
      alertSuccess("已儲存我的最愛");
    } catch (e) {
      alertSuccess("已存於本機", "連接 API 後會自動同步到帳號");
      console.warn("favorites sync", e);
    } finally {
      setSavingFav(false);
    }
  }

  function addPerson(name?: string) {
    const trimmed = (name ?? nameInput).trim();
    if (!trimmed) return;
    if (trimmed === "我") {
      alertError("「我」已自動計入，請加其他人");
      return;
    }
    if (people.includes(trimmed)) {
      alertError("此人已在本次分拆中");
      return;
    }
    setPeople((prev) => [...prev, trimmed]);
    setNameInput("");
  }

  function removePerson(name: string) {
    setPeople((prev) => prev.filter((p) => p !== name));
  }

  async function addToFavorites(name?: string) {
    if (!user) return alertNeedLogin(() => router.push("/login"));
    const trimmed = (name ?? nameInput).trim();
    if (!trimmed) {
      alertError("請先輸入姓名");
      return;
    }
    if (trimmed === "我") {
      alertError("無法將「我」加入最愛");
      return;
    }
    if (favorites.includes(trimmed)) {
      alertError("已在我的最愛中");
      return;
    }
    await persistFavorites([...favorites, trimmed]);
    if (!name) setNameInput("");
  }

  async function removeFavorite(name: string) {
    await persistFavorites(favorites.filter((f) => f !== name));
  }

  const preview = useMemo(() => {
    const cny = Number(amount);
    if (!cny || !quote) return null;
    const allPeople = ["我", ...people];
    return {
      people: allPeople,
      totalHkd: cnyToHkd(cny, quote.rate),
      splits: splitEqual(cny, allPeople, quote.rate),
    };
  }, [amount, people, quote]);

  async function submit() {
    if (!user) return alertNeedLogin(() => router.push("/login"));
    const cny = Number(amount);
    if (!title || !cny || cny <= 0) {
      alertError("請選擇項目並填寫金額");
      return;
    }
    if (!quote) {
      alertError("匯率載入中", "請稍候再試");
      return;
    }

    const allPeople = ["我", ...people];
    setSubmitting(true);
    try {
      await apiPost("/api/expenses", {
        title,
        amountCny: cny,
        rate: quote.rate,
        splits: splitEqual(cny, allPeople, quote.rate),
      });
      await clearExpenseDraft();
      alertSuccess("已記帳", `已分拆給 ${allPeople.length} 人`);
      router.replace("/expenses");
    } catch (e) {
      alertError("記帳失敗", e instanceof Error ? e.message : undefined);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.fill}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>建立分賬</Text>

        <ChipPicker
          label="消費項目"
          options={[...EXPENSE_ITEMS]}
          value={itemPreset}
          onChange={setItemPreset}
        />
        {itemPreset === "自訂" ? (
          <TextInput
            style={styles.input}
            placeholder="輸入自訂項目名稱"
            value={customTitle}
            onChangeText={setCustomTitle}
          />
        ) : null}

        <Text style={styles.subLabel}>人民幣金額</Text>
        <TextInput
          style={styles.input}
          placeholder="僅限數字"
          keyboardType="decimal-pad"
          inputMode="decimal"
          value={amount}
          onChangeText={(t) => setAmount(filterAmountInput(t))}
        />

        <Text style={styles.subLabel}>我的最愛友人（點 + 加入分拆，× 剔除最愛）</Text>
        {favorites.length === 0 ? (
          <Text style={styles.hint}>輸入姓名後按「⭐ 加入我的最愛」</Text>
        ) : (
          <View style={styles.chipRow}>
            {favorites.map((f) => (
              <View key={f} style={styles.favChip}>
                <Pressable onPress={() => addPerson(f)} style={styles.favTap}>
                  <Text style={styles.favChipText}>+ {f}</Text>
                </Pressable>
                <Pressable onPress={() => removeFavorite(f)} hitSlop={10}>
                  <Text style={styles.chipRemove}>×</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
        {savingFav ? (
          <ActivityIndicator color={colors.primary} style={{ marginBottom: 8 }} />
        ) : null}

        <Text style={styles.subLabel}>本次分拆（「我」已自動計入）</Text>
        <View style={styles.chipRow}>
          <View style={styles.chipMe}>
            <Text style={styles.chipMeText}>我</Text>
          </View>
          {people.map((p) => (
            <View key={p} style={styles.chip}>
              <Text style={styles.chipText}>{p}</Text>
              <Pressable onPress={() => removePerson(p)} hitSlop={8}>
                <Text style={styles.chipRemove}>×</Text>
              </Pressable>
              {!favorites.includes(p) ? (
                <Pressable onPress={() => addToFavorites(p)} hitSlop={8}>
                  <Text style={styles.starSmall}>⭐</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            placeholder="輸入友人姓名"
            value={nameInput}
            onChangeText={setNameInput}
            onSubmitEditing={() => addPerson()}
          />
          <Pressable style={styles.addBtn} onPress={() => addPerson()}>
            <Text style={styles.addBtnText}>加入</Text>
          </Pressable>
        </View>
        <Pressable
          style={[styles.favAddBtn, !nameInput.trim() && styles.favAddDisabled]}
          onPress={() => addToFavorites()}
        >
          <Text style={styles.favAddText}>⭐ 加入我的最愛</Text>
        </Pressable>

        {quote ? (
          <Text style={styles.rateLine}>
            匯率 1 CNY = {quote.rate} HKD · {quote.date}
          </Text>
        ) : null}

        {preview ? (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>分拆預覽（{preview.people.length} 人）</Text>
            {preview.splits.map((s) => (
              <Text key={s.personName} style={styles.previewLine}>
                {s.personName}：¥{s.shareCny} / HK${s.shareHkd}
              </Text>
            ))}
          </View>
        ) : null}

        <UiButton title="記一筆並分拆" onPress={submit} loading={submitting} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: "800", marginBottom: 16 },
  subLabel: { fontSize: 13, color: colors.muted, marginBottom: 8, fontWeight: "600" },
  hint: { fontSize: 12, color: colors.muted, marginBottom: 10 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chipMe: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipMeText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  favChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF8E8",
    borderRadius: 20,
    paddingRight: 8,
    borderWidth: 1,
    borderColor: "#F0D9A8",
    gap: 4,
  },
  favTap: { paddingLeft: 12, paddingVertical: 6 },
  favChipText: { fontSize: 13, fontWeight: "600" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  chipRemove: { fontSize: 16, color: colors.muted, fontWeight: "700" },
  starSmall: { fontSize: 12 },
  addRow: { flexDirection: "row", gap: 8, marginBottom: 8 },
  addInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontWeight: "700" },
  favAddBtn: {
    alignSelf: "flex-start",
    marginBottom: 12,
    backgroundColor: "#FFF8E8",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#F0D9A8",
  },
  favAddDisabled: { opacity: 0.45 },
  favAddText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  rateLine: { fontSize: 12, color: colors.muted, marginBottom: 10 },
  preview: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  previewTitle: { fontWeight: "700" },
  previewLine: { fontSize: 13, color: colors.muted, marginTop: 4 },
});
