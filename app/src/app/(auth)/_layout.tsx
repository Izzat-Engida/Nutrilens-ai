import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

const AuthLayout = () => {
  
     return(<>
  <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
    <Stack.Screen name="forgot-password" />
    <Stack.Screen name="reset-password" />
    <Stack.Screen name="sign-in" />
    <Stack.Screen name="sign-up" />
  </Stack>
  </>)

}

export default AuthLayout