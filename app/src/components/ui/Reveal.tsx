import React, { type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, FadeInDown, useReducedMotion } from "react-native-reanimated";
import { motion } from "@/theme";

type RevealProps = {
  children: ReactNode;
  /** Position in the stagger: each step waits `motion.stagger` ms longer. */
  index?: number;
  style?: StyleProp<ViewStyle>;
};

const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Fades and lifts its content into place when it first mounts. Wrap the
 * cards of a screen with increasing `index` for a top-to-bottom cascade.
 * Uses Reanimated's built-in FadeInDown (rises from slightly below) so it
 * behaves the same on Android, iOS and web. With "reduce motion" on, content
 * simply appears.
 */
const Reveal = ({ children, index = 0, style }: RevealProps) => {
  const reduceMotion = useReducedMotion();
  const entering = reduceMotion
    ? undefined
    : FadeInDown.duration(motion.enterDuration).delay(index * motion.stagger).easing(easeOut);
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
};

export default Reveal;
