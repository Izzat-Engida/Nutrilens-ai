import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

/** Profile hub plus its sub-pages (details, body and goals). */
export default function ProfileLayout() {
  return (
    <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="details" />
      <Stack.Screen name="goals" />
    </Stack>
  )
}
