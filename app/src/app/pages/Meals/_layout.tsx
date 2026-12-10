import { Stack } from 'expo-router'
import { auroraScreenLayout } from '@/components/ui/AuroraScreen'

export default function MealsLayout() {
    return (
        <>
        <Stack screenLayout={auroraScreenLayout} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="log" />

        </Stack>
         </>
    );
}