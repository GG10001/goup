import { useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

export default function WebViewScreen() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();

  return (
    <View style={styles.fill}>
      <WebView source={{ uri: decodeURIComponent(url ?? "") }} style={styles.fill} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
