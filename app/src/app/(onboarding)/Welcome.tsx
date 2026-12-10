import React, { useEffect, useMemo, useState, type ReactNode } from 'react'
import { PanResponder, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import Animated, { Easing, FadeIn, FadeInRight, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import Logo from '@/components/ui/Logo'
import Button from '@/components/ui/Button'
import PressableScale from '@/components/ui/PressableScale'
import ScanDemo from '@/components/onboarding/ScanDemo'
import DishCloud from '@/components/onboarding/DishCloud'
import DayDemo from '@/components/onboarding/DayDemo'
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type Page = { key: string; eyebrow: string; title: string; body: string; demo: ReactNode }

const PAGES: Page[] = [
  {
    key: 'scan',
    eyebrow: 'Photo logging',
    title: 'Snap your plate.\nWe do the maths.',
    body: 'Take a photo of your meal and get calories and macros in seconds. Change anything that looks off.',
    demo: <ScanDemo />,
  },
  {
    key: 'ethiopian',
    eyebrow: 'Built for how you eat',
    title: 'Ethiopian food,\nfirst-class.',
    body: 'Injera, shiro, tibs, kitfo and more are part of the app from day one, not an afterthought.',
    demo: <DishCloud />,
  },
  {
    key: 'day',
    eyebrow: 'Your day at a glance',
    title: 'Know what’s left,\nwithout the stress.',
    body: 'Calories, macros and your weight trend in one calm view, with tips based on what you log.',
    demo: <DayDemo />,
  },
]

/** How long each page stays before advancing on its own. */
const PAGE_MS = 6000

/** Story-style progress: one segment per page, the current one fills over PAGE_MS. */
const StoryProgress = ({ index, auto }: { index: number; auto: boolean }) => {
  const styles = useThemedStyles(createStyles)
  const fill = useSharedValue(0)

  useEffect(() => {
    fill.set(0)
    fill.set(auto ? withTiming(1, { duration: PAGE_MS, easing: Easing.linear }) : 1)
  }, [index, auto, fill])

  const activeStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.get() }] }))

  return (
    <View style={styles.progress} accessibilityRole="progressbar" accessibilityLabel={`Page ${index + 1} of ${PAGES.length}`}>
      {PAGES.map((page, i) => (
        <View key={page.key} style={styles.segment}>
          {i < index && <View style={styles.segmentFill} />}
          {i === index && <Animated.View style={[styles.segmentFill, styles.segmentActive, activeStyle]} />}
        </View>
      ))}
    </View>
  )
}

/** First-run intro: three story pages, each with a live demo, then sign up or log in. */
const Welcome = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const last = index === PAGES.length - 1
  const page = PAGES[index]

  const go = (next: number) => setIndex(Math.max(0, Math.min(PAGES.length - 1, next)))

  // Auto-advance like stories, but never past the last page and not with reduce motion.
  useEffect(() => {
    if (reduceMotion || last) return
    const timer = setTimeout(() => setIndex((current) => Math.min(current + 1, PAGES.length - 1)), PAGE_MS)
    return () => clearTimeout(timer)
  }, [index, last, reduceMotion])

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_e, g) => {
          if (g.dx < -50) setIndex((current) => Math.min(current + 1, PAGES.length - 1))
          else if (g.dx > 50) setIndex((current) => Math.max(current - 1, 0))
        },
      }),
    [],
  )

  const enter = reduceMotion ? undefined : FadeInRight.duration(420).easing(Easing.bezier(0.22, 1, 0.36, 1))
  const exit = reduceMotion ? undefined : FadeOut.duration(160)

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(500)} style={styles.header}>
        <View style={styles.brand}>
          <Logo size={36} />
          <Text style={styles.brandText}>NutriLens</Text>
        </View>
        <PressableScale accessibilityRole="button" onPress={() => router.replace('/(auth)/sign-in')} style={styles.loginLink}>
          <Text style={styles.loginText}>Log in</Text>
        </PressableScale>
      </Animated.View>

      <StoryProgress index={index} auto={!reduceMotion && !last} />

      <View style={styles.body} {...swipe.panHandlers}>
        <Animated.View key={`demo-${page.key}`} entering={enter} exiting={exit} style={styles.demo}>
          {page.demo}
        </Animated.View>

        <Animated.View key={`text-${page.key}`} entering={reduceMotion ? undefined : FadeInRight.delay(80).duration(420)} exiting={exit} style={styles.copy}>
          <Text style={styles.eyebrow}>{page.eyebrow}</Text>
          <Text style={styles.title} accessibilityRole="header">
            {page.title}
          </Text>
          <Text style={styles.text}>{page.body}</Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <Button
          label={last ? 'Get started' : 'Next'}
          size="lg"
          trailingIcon={<ArrowRight size={20} color={colors.onPrimary} />}
          onPress={() => (last ? router.replace('/(auth)/sign-up') : go(index + 1))}
          accessibilityHint={last ? 'Create your account' : 'Show the next page'}
        />
        <PressableScale accessibilityRole="button" onPress={() => router.replace('/(auth)/sign-in')} style={styles.secondary}>
          <Text style={styles.secondaryText}>
            I already have an account
          </Text>
        </PressableScale>
      </View>
    </SafeAreaView>
  )
}

export default Welcome

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { backgroundColor: 'transparent', flex: 1 },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.sm,
    },
    brand: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
    brandText: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 20 },
    loginLink: {
      backgroundColor: colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radius.full,
      borderWidth: 1,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: spacing.lg,
    },
    loginText: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14 },
    progress: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
    segment: { backgroundColor: colors.outlineVariant, borderRadius: 2, flex: 1, height: 4, overflow: 'hidden' },
    segmentFill: { backgroundColor: colors.onSurface, bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
    segmentActive: { backgroundColor: colors.primary, transformOrigin: 'left' },
    body: { flex: 1, justifyContent: 'space-evenly', paddingHorizontal: spacing.xl },
    demo: { alignItems: 'center', justifyContent: 'center', minHeight: 290 },
    copy: { gap: spacing.sm },
    eyebrow: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 0.3 },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 32, letterSpacing: -0.5, lineHeight: 38 },
    text: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
    footer: { gap: spacing.xs, paddingBottom: spacing.lg, paddingHorizontal: spacing.xl },
    secondary: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
    secondaryText: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 15 },
  })
