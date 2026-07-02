import { Stack, useLocalSearchParams } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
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
          <Text style={styles.toolText}>用 Safari / Chrome 開啟 ↗</Text>
        </Pressable>
      </View>
      <WebView
        source={{ uri }}
        style={styles.web}
        startInLoadingState
        allowsBackForwardNavigationGestures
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
  web: { flex: 1 },
});
