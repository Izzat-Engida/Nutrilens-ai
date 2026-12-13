import React, { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { motion, useTheme } from "@/theme";

/** "rgba(r,g,b,a)" -> { color: "rgb(r,g,b)", opacity: a } for SVG stops. */
const splitRgba = (value: string) => {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) return { color: value, opacity: 1 };
  const [r, g, b, a = "1"] = match[1].split(",").map((part) => part.trim());
  return { color: `rgb(${r},${g},${b})`, opacity: Number(a) };
};

type GlowSpec = {
  /** Centre as a fraction of the screen. */
  x: number;
  y: number;
  /** Radius as a fraction of the screen width. */
  r: number;
  /** Drift distance in px and phase offset (0-1) so glows don't move in step. */
  drift: number;
  phase: number;
};

const GLOWS: readonly GlowSpec[] = [
  { x: 0, y: 0.46, r: 0.95, drift: 28, phase: 0 },
  { x: 1, y: 0.06, r: 0.95, drift: 22, phase: 0.35 },
  { x: 0.75, y: 1, r: 1.05, drift: 26, phase: 0.7 },
];

const Glow = ({ spec, color, cycle, intro }: { spec: GlowSpec; color: string; cycle: SharedValue<number>; intro: SharedValue<number> }) => {
  const { width, height } = useWindowDimensions();
  const size = width * spec.r * 2;
  const { color: stopColor, opacity } = splitRgba(color);
  const id = `glow-${spec.phase}`;

  const animatedStyle = useAnimatedStyle(() => {
    // Each glow traces a slow ellipse; `intro` slides it in from further out.
    const t = (cycle.get() + spec.phase) * Math.PI * 2;
    const settle = (1 - intro.get()) * 60;
    return {
      opacity: intro.get(),
      transform: [
        { translateX: Math.sin(t) * spec.drift + (spec.x < 0.5 ? -settle : settle) },
        { translateY: Math.cos(t) * spec.drift * 0.7 + (spec.y < 0.5 ? -settle : settle) },
        { scale: 1 + Math.sin(t + 1) * 0.05 },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", width: size, height: size, left: spec.x * width - size / 2, top: spec.y * height - size / 2 },
        animatedStyle,
      ]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={stopColor} stopOpacity={opacity} />
            <Stop offset="0.55" stopColor={stopColor} stopOpacity={opacity * 0.45} />
            <Stop offset="1" stopColor={stopColor} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
};

// The full fade-in plays once per app session; later screens just settle in.
let introPlayed = false;
// Enough cycles that the drift never visibly ends (sin/cos are periodic, so no wrap is needed).
const LONG_RUN = 1000;

/** Where every aurora is in its drift right now, so all screens agree. */
const phaseNow = () => (Date.now() % motion.auroraCycle) / motion.auroraCycle;

/**
 * A base gradient with three soft colour glows that fade in and then drift
 * very slowly. Rendered behind each screen (see AuroraScreen). Drift pauses
 * while `active` is false, and everything is static with "reduce motion" on.
 */
const AuroraBackground = ({ active = true }: { active?: boolean }) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const cycle = useSharedValue(phaseNow());
  const intro = useSharedValue(reduceMotion ? 1 : introPlayed ? 0.85 : 0);

  useEffect(() => {
    if (reduceMotion) {
      intro.set(1);
      return;
    }
    intro.set(withTiming(1, { duration: introPlayed ? 600 : 1400, easing: Easing.bezier(0.22, 1, 0.36, 1) }));
    introPlayed = true;
  }, [intro, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !active) {
      cancelAnimation(cycle);
      return;
    }
    const start = phaseNow();
    cycle.set(start);
    cycle.set(withTiming(start + LONG_RUN, { duration: LONG_RUN * motion.auroraCycle, easing: Easing.linear }));
    return () => cancelAnimation(cycle);
  }, [active, cycle, reduceMotion]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={colors.auroraBase} style={StyleSheet.absoluteFill} />
      {GLOWS.map((spec, index) => (
        <Glow key={spec.phase} spec={spec} color={colors.auroraGlows[index]} cycle={cycle} intro={intro} />
      ))}
    </View>
  );
};

export default AuroraBackground;
