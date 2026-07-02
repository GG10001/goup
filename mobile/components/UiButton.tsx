import { useRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors } from "@/lib/theme";

type Variant = "primary" | "secondary" | "outline" | "danger" | "ghost";

type Props = {
  title: string;
  onPress: () => void | Promise<void>;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function UiButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  icon,
  style,
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const busy = loading || disabled;

  function bounce(to: number) {
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 26,
      bounciness: to === 1 ? 5 : 0,
    }).start();
  }

  return (
    <Pressable
      onPress={() => {
        if (!busy) void onPress();
      }}
      onPressIn={() => !busy && bounce(0.97)}
      onPressOut={() => !busy && bounce(1)}
      disabled={busy}
    >
      <Animated.View
        style={[
          styles.base,
          styles[variant],
          busy && styles.disabled,
          style,
          { transform: [{ scale }] },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={variant === "outline" ? colors.primary : "#fff"} />
        ) : (
          <>
            {icon}
            <Text style={[styles.text, styles[`${variant}Text` as keyof typeof styles]]}>
              {title}
            </Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minHeight: 48,
  },
  disabled: { opacity: 0.55 },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.primaryDark },
  outline: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  danger: { backgroundColor: colors.red },
  ghost: { backgroundColor: colors.bg },
  text: { fontWeight: "700", fontSize: 16 },
  primaryText: { color: "#fff" },
  secondaryText: { color: "#fff" },
  outlineText: { color: colors.primary },
  dangerText: { color: "#fff" },
  ghostText: { color: colors.muted },
});
