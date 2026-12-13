import React, { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type ProgressRingProps = {
  size: number;
  stroke: number;
  /** 0-1. Values above 1 are drawn as a full ring. */
  progress: number;
  color: string;
  trackColor: string;
  delay?: number;
  children?: ReactNode;
};

/**
 * A ring that fills clockwise from 12 o'clock and animates to its value when
 * it mounts or the value changes. Content (e.g. a percentage) sits centred.
 */
const ProgressRing = ({ size, stroke, progress, color, trackColor, delay = 0, children }: ProgressRingProps) => {
  const reduceMotion = useReducedMotion();
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(progress, 1));
  const value = useSharedValue(reduceMotion ? target : 0);

  useEffect(() => {
    value.set(reduceMotion ? target : withDelay(delay, withTiming(target, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [target, delay, reduceMotion, value]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - value.get()) }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.rotate}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${length} ${length}`}
          animatedProps={animatedProps}
        />
      </Svg>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
};

export default ProgressRing;

const styles = StyleSheet.create({
  rotate: { transform: [{ rotate: "-90deg" }] },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
});
