import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Minus, Pencil, Plus, Search, Trash2, Utensils } from "lucide-react-native";
import { DetectedFood } from "../types/scan";
import { colors, radius, fonts } from '@/theme'

type DetectedFoodCardProps = {
  food: DetectedFood;
  onDecrease: () => void;
  onIncrease: () => void;
  onRemove: () => void;
  onSwap: (name: string) => void;
  onSearch: () => void;
};

const matchLabel = (confidence: number | null) => {
  if (confidence === null) return { text: "Your pick", tone: "neutral" as const };
  if (confidence >= 0.7) return { text: "Likely match", tone: "good" as const };
  if (confidence >= 0.4) return { text: "Possible match", tone: "neutral" as const };
  return { text: "Unsure, please check", tone: "warn" as const };
};

const DetectedFoodCard = ({ food, onDecrease, onIncrease, onRemove, onSwap, onSearch }: DetectedFoodCardProps) => {
  const match = matchLabel(food.confidence);

  return (
    <View style={styles.foodCard}>
      <View style={styles.headerRow}>
        <View style={styles.foodIcon}>
          <Utensils size={22} color={colors.primary} />
        </View>

        <Pressable
          accessibilityHint="Opens the food list to change it"
          accessibilityLabel={`${food.name}, change food`}
          accessibilityRole="button"
          onPress={onSearch}
          style={styles.foodContent}
        >
          <View style={styles.nameRow}>
            <Text style={styles.foodName} numberOfLines={2}>
              {food.name}
            </Text>
            <Pencil size={14} color={colors.onSurfaceVariant} />
          </View>
          <Text
            style={[
              styles.match,
              match.tone === "good" && styles.matchGood,
              match.tone === "warn" && styles.matchWarn,
            ]}
          >
            {match.text}
          </Text>
        </Pressable>

        <Pressable
          accessibilityLabel={`Remove ${food.name}`}
          accessibilityRole="button"
          onPress={onRemove}
          style={styles.deleteButton}
        >
          <Trash2 size={20} color={colors.error} />
        </Pressable>
      </View>

      <View style={styles.portionRow}>
        <Pressable
          accessibilityLabel={`Decrease ${food.name} portion`}
          accessibilityRole="button"
          onPress={onDecrease}
          style={styles.stepperButton}
        >
          <Minus size={18} color={colors.onSurface} />
        </Pressable>

        <Text style={styles.gramsText} accessibilityLabel={`${food.grams} grams`}>
          {food.grams} g
        </Text>

        <Pressable
          accessibilityLabel={`Increase ${food.name} portion`}
          accessibilityRole="button"
          onPress={onIncrease}
          style={styles.stepperButton}
        >
          <Plus size={18} color={colors.onSurface} />
        </Pressable>

        <View style={styles.nutritionBlock}>
          <Text style={styles.calories}>≈ {food.calories} kcal</Text>
          <Text style={styles.macros}>
            {food.protein} g protein · {food.carbs} g carbs · {food.fat} g fat
          </Text>
        </View>
      </View>

      {food.isGenericEstimate && (
        <Text style={styles.estimateNote}>
          We don't have nutrition data for this food yet, so this is a rough average. Pick a closer match below if you can.
        </Text>
      )}

      <View style={styles.alternatives}>
          <Text style={styles.alternativesLabel}>
            {food.alternatives.length > 0 ? "Not right? It might be" : "Not right?"}
          </Text>
          <View style={styles.chipRow}>
            {food.alternatives.map((name) => (
              <Pressable
                key={name}
                accessibilityLabel={`Change to ${name}`}
                accessibilityRole="button"
                hitSlop={4}
                onPress={() => onSwap(name)}
                style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
              >
                <Text style={styles.chipText}>{name}</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              hitSlop={4}
              onPress={onSearch}
              style={({ pressed }) => [styles.chip, styles.chipSearch, pressed && styles.chipPressed]}
            >
              <Search size={14} color={colors.primary} />
              <Text style={[styles.chipText, styles.chipSearchText]}>Search all foods</Text>
            </Pressable>
          </View>
        </View>
    </View>
  );
};

export default DetectedFoodCard;

const styles = StyleSheet.create({
  foodCard: {
    backgroundColor: colors.surface,
    borderColor: colors.outlineVariant,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  headerRow: {
    alignItems: "center",
    flexDirection: "row",
  },
  foodIcon: {
    alignItems: "center",
    backgroundColor: colors.primaryContainer,
    borderRadius: radius.lg,
    height: 48,
    justifyContent: "center",
    marginRight: 12,
    width: 48,
  },
  foodContent: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  foodName: {
    color: colors.onSurface,
    flexShrink: 1,
    fontSize: 17,
    fontFamily: fonts.bold,
  },
  match: {
    color: colors.onSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.semibold,
    marginTop: 2,
  },
  matchGood: {
    color: colors.success,
  },
  matchWarn: {
    color: colors.warning,
  },
  deleteButton: {
    alignItems: "center",
    height: 48,
    justifyContent: "center",
    marginRight: -8,
    width: 48,
  },
  portionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: 12,
  },
  stepperButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  gramsText: {
    color: colors.onSurface,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.bold,
    minWidth: 64,
    textAlign: "center",
  },
  nutritionBlock: {
    alignItems: "flex-end",
    flex: 1,
    minWidth: 0,
  },
  calories: {
    color: colors.onSurface,
    fontSize: 16,
    fontVariant: ["tabular-nums"],
    fontFamily: fonts.bold,
  },
  macros: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 12,
    marginTop: 2,
    textAlign: "right",
  },
  estimateNote: {
    color: colors.warning,
    fontFamily: fonts.regular, fontSize: 13,
    lineHeight: 18,
    marginTop: 12,
  },
  alternatives: {
    borderTopColor: colors.surfaceVariant,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  alternativesLabel: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 13,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderColor: colors.outline,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 14,
  },
  chipPressed: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  chipSearch: {
    alignItems: "center",
    borderColor: colors.primary,
    flexDirection: "row",
    gap: 6,
  },
  chipSearchText: {
    color: colors.primary,
  },
  chipText: {
    color: colors.onSurface,
    fontSize: 14,
    fontFamily: fonts.semibold,
  },
});
