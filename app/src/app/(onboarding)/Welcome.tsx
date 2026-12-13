import React, { useEffect, useMemo, useState } from 'react'
import { PanResponder, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useIsFocused, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useVideoPlayer, VideoView } from 'expo-video'
import { ArrowRight } from 'lucide-react-native'
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import Button from '@/components/ui/Button'
import GoogleButton from '@/components/GoogleButton'
import { useGoogleSignIn } from '@/auth/useGoogleSignIn'
import PressableScale from '@/components/ui/PressableScale'
import { fonts, spacing } from '@/theme'

const VIDEO = require('../../../assets/onboarding/welcome-bg.mp4')
const POSTER = require('../../../assets/onboarding/welcome-poster.jpg')

/** Text over the video is always light, whatever the phone's theme. */
const ON_VIDEO = '#FFFFFF'
const ON_VIDEO_MUTED = 'rgba(255,255,255,0.82)'

type Page = { key: string; title: string; body: string }

const PAGES: Page[] = [
  {
    key: 'scan',
    title: 'Snap your plate.\nWe do the maths.',
    body: 'Take a photo of your meal and get calories and macros in seconds. Change anything that looks off.',
  },
  {
    key: 'ways',
    title: 'Photo, words\nor barcode.',
    body: 'Snap the plate, type what you ate, or scan a package. Whichever is quickest right now.',
  },
  {
    key: 'day',
    title: 'Know what’s left,\nwithout the stress.',
    body: 'Calories, macros and your weight trend in one calm view, with tips based on what you log.',
  },
]

/** After the story pages: the sign-in page (just the video and the buttons). */
const FINAL = PAGES.length

/** How long each page stays before advancing on its own. */
const PAGE_MS = 6000

/** Story-style progress: one segment per page, the current one fills over PAGE_MS. */
const StoryProgress = ({ index, auto }: { index: number; auto: boolean }) => {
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

/**
 * First-run intro: a muted, looping food video fills the screen; three story
 * pages of copy change over it, then a last page with nothing on it but
 * "Continue with Google" and "Use email instead". With reduce motion on, the
 * video stays on its first frame and pages don't auto-advance.
 */
const Welcome = () => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [videoReady, setVideoReady] = useState(false)
  const onFinal = index === FINAL
  const page = PAGES[Math.min(index, PAGES.length - 1)]
  const google = useGoogleSignIn()

  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = true
    p.muted = true
  })

  // Play only while this screen is visible, and never with reduce motion.
  useEffect(() => {
    if (focused && !reduceMotion) player.play()
    else player.pause()
  }, [focused, reduceMotion, player])

  // Auto-advance like stories, ending on the sign-in page; not with reduce motion.
  useEffect(() => {
    if (reduceMotion || onFinal) return
    const timer = setTimeout(() => setIndex((current) => Math.min(current + 1, FINAL)), PAGE_MS)
    return () => clearTimeout(timer)
  }, [index, onFinal, reduceMotion])

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderRelease: (_e, g) => {
          if (g.dx < -50) setIndex((current) => Math.min(current + 1, FINAL))
          else if (g.dx > 50) setIndex((current) => Math.max(current - 1, 0))
        },
      }),
    [],
  )

  const enter = reduceMotion ? undefined : FadeInDown.duration(420).easing(Easing.bezier(0.22, 1, 0.36, 1))
  const exit = reduceMotion ? undefined : FadeOut.duration(160)

  return (
    <View style={styles.container} {...swipe.panHandlers}>
      <StatusBar style="light" />

      {/* Poster first so there's never a black flash; the video fades in over it once its first frame is drawn. */}
      <Image source={POSTER} style={StyleSheet.absoluteFill} contentFit="cover" />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: videoReady ? 1 : 0 }]}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          surfaceType="textureView"
          onFirstFrameRender={() => setVideoReady(true)}
          accessible={false}
        />
      </Animated.View>

      {/* Scrims keep the header and copy readable over any frame of the video. */}
      <LinearGradient pointerEvents="none" colors={['rgba(18,12,9,0.6)', 'rgba(18,12,9,0)']} style={[styles.scrimTop, { height: insets.top + 140 }]} />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(18,12,9,0)', 'rgba(18,12,9,0.78)', 'rgba(18,12,9,0.94)']}
        locations={[0, 0.45, 1]}
        style={styles.scrimBottom}
      />

      {!onFinal && (
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(500)}
          exiting={exit}
          style={[styles.top, { paddingTop: insets.top + spacing.sm }]}
        >
          <StoryProgress index={index} auto={!reduceMotion} />
          <View style={styles.header}>
            <Text style={styles.brandText}>NutriLens</Text>
            <PressableScale accessibilityRole="button" onPress={() => setIndex(FINAL)} style={styles.loginLink}>
              <Text style={styles.loginText}>Log in</Text>
            </PressableScale>
          </View>
        </Animated.View>
      )}

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
        {!onFinal && (
          <Animated.View key={page.key} entering={enter} exiting={exit} style={styles.copy}>
            <Text style={styles.title} accessibilityRole="header">
              {page.title}
            </Text>
            <Text style={styles.text}>{page.body}</Text>
          </Animated.View>
        )}

        {onFinal ? (
          <Animated.View key="final" entering={enter} style={styles.actions}>
            {google.error ? (
              <Text style={styles.errorText} accessibilityLiveRegion="polite">
                {google.error}
              </Text>
            ) : null}
            <GoogleButton onPress={google.signInWithGoogle} busy={google.busy} />
            <PressableScale accessibilityRole="button" onPress={() => router.push('/(auth)/sign-in')} style={styles.secondary}>
              <Text style={styles.secondaryText}>Use email instead</Text>
            </PressableScale>
          </Animated.View>
        ) : (
          <View style={styles.actions}>
            <Button
              label="Next"
              size="lg"
              trailingIcon={<ArrowRight size={20} color={ON_VIDEO} />}
              onPress={() => setIndex(index + 1)}
              accessibilityHint="Show the next page"
            />
            <PressableScale accessibilityRole="button" onPress={() => setIndex(FINAL)} style={styles.secondary}>
              <Text style={styles.secondaryText}>I already have an account</Text>
            </PressableScale>
          </View>
        )}
      </View>
    </View>
  )
}

export default Welcome

const styles = StyleSheet.create({
  container: { backgroundColor: '#120C09', flex: 1 },
  scrimTop: { left: 0, position: 'absolute', right: 0, top: 0 },
  scrimBottom: { bottom: 0, height: '62%', left: 0, position: 'absolute', right: 0 },
  top: { gap: spacing.md, paddingHorizontal: spacing.xl },
  progress: { flexDirection: 'row', gap: 6 },
  segment: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2, flex: 1, height: 3, overflow: 'hidden' },
  segmentFill: { backgroundColor: ON_VIDEO, bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  segmentActive: { transformOrigin: 'left' },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  brandText: { color: ON_VIDEO, fontFamily: fonts.display, fontSize: 20 },
  loginLink: { justifyContent: 'center', minHeight: 44, paddingLeft: spacing.lg },
  loginText: { color: ON_VIDEO, fontFamily: fonts.medium, fontSize: 15 },
  bottom: { bottom: 0, gap: spacing.xxxl, left: 0, paddingHorizontal: spacing.xxl, position: 'absolute', right: 0 },
  copy: { gap: spacing.md },
  title: { color: ON_VIDEO, fontFamily: fonts.display, fontSize: 36, lineHeight: 42 },
  text: { color: ON_VIDEO_MUTED, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  actions: { gap: spacing.xs },
  secondary: { alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  secondaryText: { color: ON_VIDEO_MUTED, fontFamily: fonts.medium, fontSize: 15 },
  errorText: { color: ON_VIDEO, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm, textAlign: 'center' },
})
