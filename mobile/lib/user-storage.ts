import AsyncStorage from "@react-native-async-storage/async-storage";

const FAV_KEY = "cbl_local_favorites";

export async function loadLocalFavorites(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(FAV_KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr)
      ? arr.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export async function saveLocalFavorites(list: string[]) {
  await AsyncStorage.setItem(FAV_KEY, JSON.stringify(list));
}

export function mergeFavoriteLists(
  server: string[] | undefined,
  local: string[],
): string[] {
  const set = new Set<string>();
  for (const n of [...(server ?? []), ...local]) {
    const t = n.trim();
    if (t && t !== "我") set.add(t);
  }
  return [...set];
}
