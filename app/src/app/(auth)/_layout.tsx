import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

/** Email and password through Clerk (sign-up confirms the email with a code). Google starts on the welcome screen. */
const AuthLayout = () => (
  <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
    <Stack.Screen name="sign-in" />
    <Stack.Screen name="sign-up" />
    <Stack.Screen name="forgot-password" />
  </Stack>
)

export default AuthLayout
