import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "@/lib/theme";

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { paddingTop: 4, height: 60 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "首頁", tabBarIcon: () => <TabIcon emoji="🏠" /> }}
      />
      <Tabs.Screen
        name="border"
        options={{ title: "口岸", tabBarIcon: () => <TabIcon emoji="🛂" /> }}
      />
      <Tabs.Screen
        name="malls"
        options={{ title: "商場", tabBarIcon: () => <TabIcon emoji="🏬" /> }}
      />
      <Tabs.Screen
        name="queues"
        options={{ title: "排隊", tabBarIcon: () => <TabIcon emoji="🍜" /> }}
      />
      <Tabs.Screen
        name="community"
        options={{ title: "情報", tabBarIcon: () => <TabIcon emoji="📢" /> }}
      />
      <Tabs.Screen
        name="buddies"
        options={{ title: "搭子", tabBarIcon: () => <TabIcon emoji="👥" /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "更多", tabBarIcon: () => <TabIcon emoji="⋯" /> }}
      />
    </Tabs>
  );
}
