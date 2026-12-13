import React from "react"
import { StyleSheet } from "react-native"
import { Tabs } from "expo-router"
import FloatingTabBar from "@/components/FloatingTabBar"
import { auroraScreenLayout } from "@/components/ui/AuroraScreen"

// Each tab gets its own opaque aurora backdrop (screenLayout), so screens never
// show through one another. The bar floats; screens pad their content with
// useFloatingNavInset() so the last card isn't hidden behind it.
const PageLayout = () => (
  <Tabs
    tabBar={(props) => <FloatingTabBar {...props} />}
    screenLayout={auroraScreenLayout}
    screenOptions={{ headerShown: false, sceneStyle: styles.scene }}
  >
    <Tabs.Screen name="Home" options={{ title: "Home" }} />
    <Tabs.Screen name="Meals" options={{ title: "Meals" }} />
    <Tabs.Screen name="Scan" options={{ title: "Scan", tabBarAccessibilityLabel: "Scan a meal" }} />
    {/* The route stays "Insights"; it is shown as Progress (analytics + tips). */}
    <Tabs.Screen name="Insights" options={{ title: "Progress" }} />
    <Tabs.Screen name="Profile" options={{ title: "Profile" }} />
  </Tabs>
)

export default PageLayout

const styles = StyleSheet.create({
  scene: { backgroundColor: "transparent" },
})
