import React, { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useIsFocused } from "expo-router";
import AuroraBackground from "@/components/ui/AuroraBackground";
import { useTheme } from "@/theme";

/**
 * Opaque screen backdrop: base colour plus the aurora. Used as each
 * navigator's `screenLayout`, so screens never show through one another
 * during transitions. The aurora only drifts while the screen is focused.
 */
const AuroraScreen = ({ children }: { children: ReactNode }) => {
  const { colors } = useTheme();
  const focused = useIsFocused();
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <AuroraBackground active={focused} />
      {children}
    </View>
  );
};

/** Pass as a navigator's `screenLayout` prop. */
export const auroraScreenLayout = ({ children }: { children: ReactNode }) => <AuroraScreen>{children}</AuroraScreen>;

export default AuroraScreen;

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
