import React from "react"
import { Tabs } from "expo-router"
import { Home, ScanLine, Sparkles, User, Utensils, type LucideIcon } from "lucide-react-native"
import { StyleSheet, View, type ColorValue } from "react-native"
import { colors, fonts, radius } from '@/theme'

// Material 3 navigation bar: the active destination gets a tonal pill behind
// its icon. Scan, the app's main action, is always filled so it stands out.
const NavIcon = ({ Icon, color, focused }: { Icon: LucideIcon; color: ColorValue; focused: boolean }) => (
  <View style={[styles.indicator, focused && styles.indicatorActive]}>
    <Icon size={22} color={focused ? colors.onPrimaryContainer : color} />
  </View>
)

const ScanIcon = () => (
  <View style={styles.scanIcon}>
    <ScanLine size={22} color={colors.onPrimary} />
  </View>
)

const PageLayout = () => {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.onSurface,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: styles.bar,
        tabBarItemStyle: styles.item,
        tabBarLabelStyle: styles.label,
      }}
    >
      <Tabs.Screen
        name="Home"
        options={{ title: "Home", tabBarIcon: ({ color, focused }) => <NavIcon Icon={Home} color={color} focused={focused} /> }}
      />
      <Tabs.Screen
        name="Meals"
        options={{ title: "Meals", tabBarIcon: ({ color, focused }) => <NavIcon Icon={Utensils} color={color} focused={focused} /> }}
      />
      <Tabs.Screen
        name="Scan"
        options={{ title: "Scan", tabBarAccessibilityLabel: "Scan a meal", tabBarIcon: () => <ScanIcon /> }}
      />
      <Tabs.Screen
        name="Insights"
        options={{ title: "Insights", tabBarIcon: ({ color, focused }) => <NavIcon Icon={Sparkles} color={color} focused={focused} /> }}
      />
      <Tabs.Screen
        name="Profile"
        options={{ title: "Profile", tabBarIcon: ({ color, focused }) => <NavIcon Icon={User} color={color} focused={focused} /> }}
      />
    </Tabs>
  )
}

export default PageLayout

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.outlineVariant,
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 0,
    minHeight: 72,
    paddingTop: 8,
  },
  item: {
    minHeight: 56,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    marginTop: 2,
  },
  indicator: {
    alignItems: "center",
    borderRadius: radius.full,
    height: 32,
    justifyContent: "center",
    width: 56,
  },
  indicatorActive: {
    backgroundColor: colors.primaryContainer,
  },
  scanIcon: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    height: 32,
    justifyContent: "center",
    width: 56,
  },
})
