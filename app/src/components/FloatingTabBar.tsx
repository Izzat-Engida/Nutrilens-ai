import React, { useEffect, useState } from "react";
import { Keyboard, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import { ChartColumn, Home, ScanLine, Utensils, type LucideIcon } from "lucide-react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import PressableScale from "@/components/ui/PressableScale";
import { elevation, fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

const ICONS: Record<string, LucideIcon> = { Home, Meals: Utensils, Insights: ChartColumn };
const SCAN = "Scan";
/** Routes that exist but aren't shown in the bar (Profile opens from the Home header). */
const HIDDEN = new Set([SCAN, "Profile"]);
const BAR_HEIGHT = 64;
const BOTTOM_GAP = 12;

/** Space a tab screen should leave at the bottom so content clears the floating bar. */
export const useFloatingNavInset = () => {
  const insets = useSafeAreaInsets();
  return insets.bottom + BOTTOM_GAP + BAR_HEIGHT + spacing.xxl;
};

/**
 * Floating navigation: a pill holding the destinations, with Scan, the main
 * action, as its own round button beside it. The active pill slides between
 * tabs. Hidden on the Scan screen (the camera needs the whole view) and
 * while the keyboard is open.
 */
const FloatingTabBar = ({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [slotWidth, setSlotWidth] = useState(0);

  const tabs = state.routes.filter((route) => !HIDDEN.has(route.name));
  const scanRoute = state.routes.find((route) => route.name === SCAN);
  const focusedName = state.routes[state.index]?.name;
  const activeSlot = tabs.findIndex((route) => route.name === focusedName);
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    const target = Math.max(activeSlot, 0) * slotWidth;
    indicatorX.set(reduceMotion ? target : withSpring(target, { damping: 20, stiffness: 220, mass: 0.8 }));
  }, [activeSlot, slotWidth, indicatorX, reduceMotion]);

  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: indicatorX.get() }] }));

  if (keyboardOpen || focusedName === SCAN) return null;

  const press = (routeKey: string, focused: boolean) => {
    const event = emitter.emit({ type: "tabPress", target: routeKey, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigateToTab(routeKey);
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + BOTTOM_GAP }]}>
      <View
        accessibilityRole="tablist"
        style={styles.bar}
        onLayout={(event: LayoutChangeEvent) => setSlotWidth((event.nativeEvent.layout.width - spacing.sm * 2) / tabs.length)}
      >
        {slotWidth > 0 && activeSlot >= 0 && <Animated.View style={[styles.indicator, { width: slotWidth }, indicatorStyle]} />}
        {tabs.map((route) => {
          const focused = route.name === focusedName;
          const { options } = descriptors[route.key];
          const label = typeof options.title === "string" ? options.title : route.name;
          const Icon = ICONS[route.name] ?? Home;
          return (
            <PressableScale
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={() => press(route.key, focused)}
              style={styles.item}
            >
              <Icon size={22} color={focused ? colors.onNavActive : colors.onSurfaceVariant} strokeWidth={focused ? 2.2 : 1.8} />
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {label}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {scanRoute && (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Scan a meal"
          onPress={() => press(scanRoute.key, false)}
          style={styles.scan}
          scaleTo={0.92}
        >
          <ScanLine size={26} color={colors.onPrimary} />
        </PressableScale>
      )}
    </View>
  );
};

export default FloatingTabBar;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.md,
      left: spacing.lg,
      position: "absolute",
      right: spacing.lg,
    },
    bar: {
      backgroundColor: colors.navBar,
      borderColor: colors.navBorder,
      borderRadius: BAR_HEIGHT / 2,
      borderWidth: 1,
      flex: 1,
      flexDirection: "row",
      height: BAR_HEIGHT,
      paddingHorizontal: spacing.sm,
      ...elevation.level2,
    },
    indicator: {
      backgroundColor: colors.navActive,
      borderRadius: 26,
      height: 52,
      left: spacing.sm,
      position: "absolute",
      top: (BAR_HEIGHT - 2 - 52) / 2,
    },
    item: {
      alignItems: "center",
      flex: 1,
      gap: 2,
      justifyContent: "center",
    },
    label: {
      color: colors.onSurfaceVariant,
      fontFamily: fonts.medium,
      fontSize: 12,
      lineHeight: 16,
    },
    labelActive: {
      color: colors.onNavActive,
      fontFamily: fonts.semibold,
    },
    scan: {
      alignItems: "center",
      backgroundColor: colors.primary,
      borderRadius: BAR_HEIGHT / 2,
      height: BAR_HEIGHT,
      justifyContent: "center",
      width: BAR_HEIGHT,
      ...elevation.level2,
    },
  });
