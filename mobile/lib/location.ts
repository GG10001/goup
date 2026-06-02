import * as Location from "expo-location";

export async function getCurrentCoords() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") return null;
  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
  };
}

export function coordsQuery(lat?: number | null, lng?: number | null) {
  if (lat == null || lng == null) return "";
  return `?lat=${lat}&lng=${lng}`;
}
