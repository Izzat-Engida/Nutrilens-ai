import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { motion } from "@/theme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  /** How far it shrinks while held. */
  scaleTo?: number;
};

/**
 * A Pressable that dips slightly while held and springs back on release, so
 * every tap gets immediate physical feedback. Interruptible: a quick tap
 * reverses mid-way instead of finishing the dip first.
 */
const PressableScale = ({ style, scaleTo = motion.pressScale, onPressIn, onPressOut, disabled, ...rest }: PressableScaleProps) => {
  const scale = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!reduceMotion) scale.set(withTiming(scaleTo, { duration: 90 }));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, { damping: 15, stiffness: 260, mass: 0.6 }));
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    />
  );
};

export default PressableScale;
