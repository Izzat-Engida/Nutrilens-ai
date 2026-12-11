import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

// The camera first; past scans and a single scan open on top of it, so Back returns to the camera.
export const unstable_settings = { initialRouteName: 'index' }

export default function ScanLayout() {
  return (
    <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="history" />
      <Stack.Screen name="[id]" />
    </Stack>
  )
}
