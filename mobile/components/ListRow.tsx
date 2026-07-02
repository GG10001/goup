import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/lib/theme";

type Props = {
  title: string;
  subtitle?: string;
  onPress: () => void | Promise<void>;
  right?: string;
};

export function ListRow({ title, subtitle, onPress, right = "›" }: Props) {
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      onPress={() => void onPress()}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.row, pressed && styles.pressed]}
    >
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.chevron}>{right}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  pressed: { backgroundColor: "#FFF8F8" },
  body: { flex: 1 },
  title: { fontSize: 16, fontWeight: "600" },
  sub: { color: colors.muted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  chevron: { color: colors.muted, fontSize: 20, marginLeft: 8 },
});
