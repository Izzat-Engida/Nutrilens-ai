import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { fonts, useThemedStyles, type ThemeColors } from '@/theme'

type MacroTileProps = {
  label: string;
  value: string;
};

const MacroTile = ({ label, value }: MacroTileProps) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.macroTile}>
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
};

export default MacroTile;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  macroTile: {
    backgroundColor: "rgba(127,127,127,0.14)",
    borderRadius: 8,
    flex: 1,
    padding: 12,
  },
  macroValue: {
    color: colors.inverseOnSurface,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  macroLabel: {
    color: colors.inverseOnSurfaceVariant,
    fontSize: 12,
    fontFamily: fonts.bold,
    marginTop: 3,
  },
});