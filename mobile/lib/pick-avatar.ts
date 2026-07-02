import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

async function compress(uri: string) {
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: 320 } }],
    {
      compress: 0.75,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );
  if (!manipulated.base64) throw new Error("相片處理失敗");
  return manipulated.base64;
}

async function pickFromLibrary() {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error("請在設定中允許存取相簿");

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (picked.canceled || !picked.assets[0]) return null;
  return compress(picked.assets[0].uri);
}

async function pickFromCamera() {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error("請在設定中允許使用相機");

  const picked = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (picked.canceled || !picked.assets[0]) return null;
  return compress(picked.assets[0].uri);
}

export function pickAndCompressAvatar(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    Alert.alert("更換頭像", "選擇相片來源", [
      { text: "取消", style: "cancel", onPress: () => resolve(null) },
      {
        text: "相簿",
        onPress: () => {
          pickFromLibrary().then(resolve).catch(reject);
        },
      },
      {
        text: "拍照",
        onPress: () => {
          pickFromCamera().then(resolve).catch(reject);
        },
      },
    ]);
  });
}
