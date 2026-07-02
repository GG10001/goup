import AsyncStorage from "@react-native-async-storage/async-storage";

export type DailyAchievement = {
  id: string;
  emoji: string;
  title: string;
  description: string;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export async function shouldShowDailyAchievement() {
  const key = `cbl_daily_shown_${todayKey()}`;
  const shown = await AsyncStorage.getItem(key);
  return shown !== "1";
}

export async function markDailyAchievementShown() {
  await AsyncStorage.setItem(`cbl_daily_shown_${todayKey()}`, "1");
}
