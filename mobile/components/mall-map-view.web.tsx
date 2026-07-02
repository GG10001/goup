import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { colors } from "@/lib/theme";

type Props = {
  latitude: number;
  longitude: number;
  label: string;
  staticUrl?: string | null;
};

export function MallMapView({ latitude, longitude, label, staticUrl }: Props) {
  if (staticUrl) {
    return <Image source={{ uri: staticUrl }} style={styles.map} accessibilityLabel={label} />;
  }

  return (
    <View style={styles.placeholder}>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.placeholderText}>Web 版使用高德靜態圖 · {label}</Text>
      <Text style={styles.coords}>
        {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { height: 260, width: "100%", borderRadius: 12 },
  placeholder: {
    height: 260,
    width: "100%",
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    padding: 16,
  },
  placeholderText: { marginTop: 12, color: colors.muted, textAlign: "center" },
  coords: { marginTop: 6, fontSize: 12, color: colors.muted },
});
