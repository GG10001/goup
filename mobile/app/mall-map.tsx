import { useLocalSearchParams } from "expo-router";

import { useEffect, useState } from "react";

import {

  ActivityIndicator,

  Image,

  Linking,

  Platform,

  Pressable,

  ScrollView,

  StyleSheet,

  Text,

  View,

} from "react-native";

import { WebView } from "react-native-webview";

import { MallMapView } from "@/components/mall-map-view";

import { apiGet } from "@/lib/api";

import { colors } from "@/lib/theme";



export default function MallMapScreen() {

  const { lat, lng, name } = useLocalSearchParams<{

    lat: string;

    lng: string;

    name?: string;

  }>();

  const latitude = Number(lat);

  const longitude = Number(lng);

  const [staticUrl, setStaticUrl] = useState<string | null>(null);

  const label = name ?? "商場";



  useEffect(() => {

    if (Number.isNaN(latitude)) return;

    apiGet<{ url: string }>(

      `/api/malls/static-map?lat=${latitude}&lng=${longitude}&name=${encodeURIComponent(label)}`,

    )

      .then((d) => setStaticUrl(d.url))

      .catch(() => setStaticUrl(null));

  }, [latitude, longitude, label]);



  if (Number.isNaN(latitude)) {

    return (

      <View style={styles.center}>

        <Text>無效座標</Text>

      </View>

    );

  }



  const amapNavUrl = `https://uri.amap.com/marker?position=${longitude},${latitude}&name=${encodeURIComponent(label)}&src=crossborderlife&coordinate=gaode&callnative=1`;



  return (

    <ScrollView style={styles.fill}>

      <MallMapView

        latitude={latitude}

        longitude={longitude}

        label={label}

        staticUrl={staticUrl}

      />



      <View style={styles.section}>

        <Text style={styles.sectionTitle}>高德地圖（深圳精準）</Text>

        {Platform.OS === "web" ? (

          <Pressable style={styles.navBtn} onPress={() => Linking.openURL(amapNavUrl)}>

            <Text style={styles.navBtnText}>在瀏覽器開啟高德地圖</Text>

          </Pressable>

        ) : (

          <>

            <WebView

              style={styles.webMap}

              source={{ uri: amapNavUrl }}

              startInLoadingState

              renderLoading={() => (

                <ActivityIndicator color={colors.primary} style={styles.loader} />

              )}

            />

            <Pressable style={styles.navBtn} onPress={() => Linking.openURL(amapNavUrl)}>

              <Text style={styles.navBtnText}>在高德 App 中開啟導航</Text>

            </Pressable>

          </>

        )}

      </View>



      {staticUrl && Platform.OS !== "web" ? (

        <View style={styles.section}>

          <Text style={styles.sectionTitle}>高德靜態圖</Text>

          <Image source={{ uri: staticUrl }} style={styles.staticMap} />

        </View>

      ) : null}



      <Text style={styles.caption}>

        {label} · {latitude.toFixed(4)}, {longitude.toFixed(4)}

      </Text>

    </ScrollView>

  );

}



const styles = StyleSheet.create({

  fill: { flex: 1, backgroundColor: colors.bg },

  webMap: { height: 280, width: "100%", backgroundColor: colors.bg },

  loader: { flex: 1, justifyContent: "center" },

  staticMap: { height: 180, width: "100%", borderRadius: 12 },

  section: { padding: 12 },

  sectionTitle: { fontWeight: "700", marginBottom: 8 },

  navBtn: {

    marginTop: 8,

    backgroundColor: colors.primary,

    borderRadius: 10,

    padding: 12,

    alignItems: "center",

  },

  navBtnText: { color: "#fff", fontWeight: "700" },

  caption: { padding: 12, fontSize: 12, color: colors.muted, textAlign: "center" },

  center: { flex: 1, alignItems: "center", justifyContent: "center" },

});

