import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check } from "lucide-react-native";
import { MealType, mealTypes } from "../types/scan";
import { fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

type MealTypeSelectorProps = {
  mealType: MealType;
  onSelect: (mealType: MealType) => void;
};

const MealTypeSelector = ({
  mealType,
  onSelect,
}: MealTypeSelectorProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.mealTypeGrid}>
      {mealTypes.map((type) => {
        const selected = mealType === type.value;

        return (
          <Pressable
            key={type.value}
            onPress={() => onSelect(type.value)}
            style={[
              styles.mealTypeButton,
              selected && styles.mealTypeButtonSelected,
            ]}
          >
            <Text
              style={[
                styles.mealTypeText,
                selected && styles.mealTypeTextSelected,
              ]}
            >
              {type.label}
            </Text>
            {selected && <Check size={16} color={colors.primary} />}
          </Pressable>
        );
      })}
    </View>
  );
};

export default MealTypeSelector;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  mealTypeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  mealTypeButton: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  mealTypeButtonSelected: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  mealTypeText: {
    color: colors.onSurfaceVariant,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  mealTypeTextSelected: {
    color: colors.primary,
  },
});