import { Stack, useLocalSearchParams } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/lib/theme";

export default function WebViewScreen() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const uri = decodeURIComponent(url ?? "about:blank");
  const pageTitle = title ? decodeURIComponent(title) : "瀏覽";

  return (
    <View style={styles.fill}>
      <Stack.Screen options={{ title: pageTitle, headerShown: true }} />
      <View style={styles.toolbar}>
        <Pressable style={styles.toolBtn} onPress={() => Linking.openURL(uri)}>
          <Text style={styles.toolText}>在系統瀏覽器開啟 ↗</Text>
        </Pressable>
      </View>
      {/* Web 平台：iframe 取代 react-native-webview */}
      <iframe
        src={uri}
        title={pageTitle}
        style={{
          flex: 1,
          width: "100%",
          height: "100%",
          border: "none",
          minHeight: 480,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  toolbar: {
    padding: 8,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  toolBtn: { alignSelf: "flex-end", padding: 8 },
  toolText: { color: colors.primary, fontWeight: "600", fontSize: 13 },
});
