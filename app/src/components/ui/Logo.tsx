import React from "react";
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

type LogoProps = {
  size?: number;
  /** "app" is the full rounded app icon; "mark" is the lens and leaf alone, in `color`. */
  variant?: "app" | "mark";
  color?: string;
};

const CREAM = "#FFF4EC";

/**
 * The NutriLens logo: a camera lens ring (with a glint) around a leaf, food
 * seen through a lens. Same artwork as assets/brand/nutrilens-logo.svg.
 */
const Logo = ({ size = 40, variant = "app", color = CREAM }: LogoProps) => {
  const ink = variant === "app" ? CREAM : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="NutriLens" accessibilityRole="image">
      {variant === "app" && (
        <>
          <Defs>
            <LinearGradient id="nl-bg" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#E8875A" />
              <Stop offset="1" stopColor="#A9461F" />
            </LinearGradient>
            <RadialGradient id="nl-glow" cx="0.15" cy="0.9" r="0.7">
              <Stop offset="0" stopColor="#2F8F84" stopOpacity={0.32} />
              <Stop offset="1" stopColor="#2F8F84" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={1024} height={1024} rx={232} fill="url(#nl-bg)" />
          <Rect width={1024} height={1024} rx={232} fill="url(#nl-glow)" />
        </>
      )}
      <Path d="M 709 315 A 280 280 0 1 0 792 512" fill="none" stroke={ink} strokeWidth={76} strokeLinecap="round" />
      <Circle cx={770} cy={378} r={40} fill={ink} />
      <Path d="M 404 620 L 366 658" stroke={ink} strokeWidth={30} strokeLinecap="round" />
      <Path d="M 396 628 C 380 480 474 370 656 358 C 668 542 560 644 396 628 Z" fill={ink} />
      {variant === "app" && (
        <Path d="M 452 574 C 500 520 548 470 600 418" fill="none" stroke="#C25A2E" strokeWidth={14} strokeLinecap="round" />
      )}
    </Svg>
  );
};

export default Logo;
