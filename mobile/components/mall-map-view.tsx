import MapView, { Marker } from "react-native-maps";
import { StyleSheet } from "react-native";

type Props = {
  latitude: number;
  longitude: number;
  label: string;
  staticUrl?: string | null;
};

export function MallMapView({ latitude, longitude, label }: Props) {
  return (
    <MapView
      style={styles.map}
      initialRegion={{
        latitude,
        longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }}
    >
      <Marker coordinate={{ latitude, longitude }} title={label} />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { height: 260, width: "100%" },
});
