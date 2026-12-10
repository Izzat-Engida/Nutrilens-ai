import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

const OnboardingLayout = () => {
  return(<>
  <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
    <Stack.Screen name="Welcome" />
    <Stack.Screen name="Goals"/>
  </Stack>
  </>)
}

export default OnboardingLayout