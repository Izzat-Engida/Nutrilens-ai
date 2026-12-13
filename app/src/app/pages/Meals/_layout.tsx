import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

// Opening a meal from Home still puts the Meals list underneath, so Back lands there.
export const unstable_settings = { initialRouteName: 'index' }

export default function MealsLayout() {
    return (
        <>
        <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="log" />
            <Stack.Screen name="[id]" />

        </Stack>
         </>
    );
}