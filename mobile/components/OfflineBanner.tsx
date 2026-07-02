import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/lib/theme";

type Props = {
  visible: boolean;
  message?: string;
};

export function OfflineBanner({
  visible,
  message = "目前顯示離線快取資料，連網後下拉刷新",
}: Props) {
  if (!visible) return null;
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>📴 {message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#FFF8E1",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#FFE082",
  },
  text: { color: "#6D4C00", fontSize: 13, lineHeight: 18 },
});
