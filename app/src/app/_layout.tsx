import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context";
import {store} from '../store'
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import React, { useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import * as SplashScreen from 'expo-splash-screen';
import { finishAuthRestoration, setCredentials } from '../store/auth/authSlice';
import { restoreAuthSession } from '../store/auth/authStorage';
import type { RootState } from '../store';
import { useTheme } from '@/theme'
import { useFonts } from 'expo-font';
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold } from '@expo-google-fonts/outfit';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Fade the splash out instead of cutting, so it hands off softly to the first screen (fade is iOS only).
SplashScreen.setOptions({ duration: 400, fade: true });

function AppBootstrap() {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { accessToken, isRestoring } = useSelector((state: RootState) => state.auth);
  // If fonts fail to load, carry on with the system font rather than blocking.
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold,
    Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold,
  });
  const fontsReady = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (!isRestoring && fontsReady) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [isRestoring, fontsReady]);

  useEffect(() => {
    if (!isRestoring && !accessToken && pathname.startsWith('/pages')) {
      router.replace('/(auth)/sign-in');
    }
  }, [accessToken, isRestoring, pathname, router]);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const session = await restoreAuthSession();
        if (active && session) {
          dispatch(setCredentials(session));
        }
      } catch (error) {
        console.warn('Unable to restore authentication session', error);
      } finally {
        if (active) {
          dispatch(finishAuthRestoration());
        }
      }
    };

    void restore();
    return () => {
      active = false;
    };
  }, [dispatch]);

  if (isRestoring || !fontsReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: styles.transparent }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}

/**
 * Solid base colour behind the app. Each navigator draws the aurora per
 * screen (AuroraScreen); the navigation theme's background is transparent so
 * navigators don't paint their own grey over it.
 */
function ThemedRoot({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: 'transparent', card: colors.surface, primary: colors.primary, text: colors.onSurface, border: colors.outlineVariant },
  };
  return (
    <ThemeProvider value={navTheme}>
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {children}
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
    <SafeAreaProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedRoot>
        <AppBootstrap />
      </ThemedRoot>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
    </SafeAreaProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { flex: 1 },
  transparent: { backgroundColor: 'transparent' },
});
