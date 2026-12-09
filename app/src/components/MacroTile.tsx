import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from '@/theme'

type MacroTileProps = {
  label: string;
  value: string;
};

const MacroTile = ({ label, value }: MacroTileProps) => {
  return (
    <View style={styles.macroTile}>
      <Text style={styles.macroValue}>{value}</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
};

export default MacroTile;

const styles = StyleSheet.create({
  macroTile: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 8,
    flex: 1,
    padding: 12,
  },
  macroValue: {
    color: colors.onPrimary,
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