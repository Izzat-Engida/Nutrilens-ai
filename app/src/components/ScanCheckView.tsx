import React from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Minus, Plus, RefreshCcw, X } from "lucide-react-native";
import PressableScale from "@/components/ui/PressableScale";
import { mealTypes, type DetectedFood, type MealType } from "@/types/scan";
import { elevation, fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

type Totals = { calories: number; protein: number; carbs: number; fat: number };

type ScanCheckViewProps = {
  foods: DetectedFood[];
  imageUri?: string;
  mealType: MealType;
  totals: Totals;
  isSaving: boolean;
  onDiscard: () => void;
  onRetake: () => void;
  onIncrease: (id: string) => void;
  onDecrease: (id: string) => void;
  onRemove: (id: string) => void;
  onSwap: (id: string, name: string) => void;
  onSearch: (id: string) => void;
  onAddFood: () => void;
  onSelectMealType: (mealType: MealType) => void;
  onSave: () => void;
};

const PHOTO_HEIGHT = 220;

/** One detected food: tap the name to change it, steppers for the portion, quick swaps underneath. */
const FoodRow = ({
  food,
  first,
  onIncrease,
  onDecrease,
  onRemove,
  onSwap,
  onSearch,
}: {
  food: DetectedFood;
  first: boolean;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
  onSwap: (name: string) => void;
  onSearch: () => void;
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const unsure = food.confidence !== null && food.confidence < 0.4;

  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <View style={styles.rowMain}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${food.name}, ${food.calories} calories. Change food`}
          onPress={onSearch}
          hitSlop={6}
          style={styles.nameBlock}
        >
          <Text style={styles.name} numberOfLines={2}>
            {food.name}
          </Text>
          <Text style={[styles.kcal, unsure && styles.kcalWarn]}>{unsure ? `${food.calories} kcal · please check` : `${food.calories} kcal`}</Text>
        </Pressable>

        <View style={styles.stepper}>
          <PressableScale accessibilityRole="button" accessibilityLabel={`Less ${food.name}`} onPress={onDecrease} scaleTo={0.9} style={styles.stepButton}>
            <Minus size={18} color={colors.onSurface} />
          </PressableScale>
          <Text style={styles.grams} accessibilityLabel={`${food.grams} grams`}>
            {food.grams} g
          </Text>
          <PressableScale accessibilityRole="button" accessibilityLabel={`More ${food.name}`} onPress={onIncrease} scaleTo={0.9} style={styles.stepButton}>
            <Plus size={18} color={colors.onSurface} />
          </PressableScale>
        </View>
      </View>

      {food.isGenericEstimate && <Text style={styles.note}>Rough average: we don’t have data for this food yet.</Text>}

      <View style={styles.swapRow}>
        {food.alternatives.length > 0 && <Text style={styles.swapLabel}>Or is it</Text>}
        {food.alternatives.map((name) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={`Change to ${name}`}
            hitSlop={4}
            onPress={() => onSwap(name)}
            style={({ pressed }) => [styles.swapChip, pressed && styles.swapChipPressed]}
          >
            <Text style={styles.swapText}>{name}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${food.name}`} hitSlop={8} onPress={onRemove} style={styles.remove}>
          <Text style={styles.removeText}>Remove</Text>
        </Pressable>
      </View>
    </View>
  );
};

/**
 * Step 3 of a scan, and the only form: check the foods, pick the meal, save.
 * The total and the Save button stay pinned at the bottom.
 */
const ScanCheckView = ({
  foods,
  imageUri,
  mealType,
  totals,
  isSaving,
  onDiscard,
  onRetake,
  onIncrease,
  onDecrease,
  onRemove,
  onSwap,
  onSearch,
  onAddFood,
  onSelectMealType,
  onSave,
}: ScanCheckViewProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const mealLabel = mealTypes.find((type) => type.value === mealType)?.label.toLowerCase() ?? "meal";
  const canSave = foods.length > 0 && !isSaving;
  const barHeight = 96 + insets.bottom;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: barHeight + spacing.xl }} showsVerticalScrollIndicator={false}>
        <View style={[styles.photo, { height: PHOTO_HEIGHT + insets.top }]}>
          {imageUri ? <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        </View>

        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.title} accessibilityRole="header">
              Check your meal
            </Text>
            <Text style={styles.subtitle}>Tap a name to change it. Values are estimates.</Text>

            {foods.map((food, index) => (
              <FoodRow
                key={food.id}
                food={food}
                first={index === 0}
                onIncrease={() => onIncrease(food.id)}
                onDecrease={() => onDecrease(food.id)}
                onRemove={() => onRemove(food.id)}
                onSwap={(name) => onSwap(food.id, name)}
                onSearch={() => onSearch(food.id)}
              />
            ))}
            {foods.length === 0 && <Text style={styles.empty}>No foods left. Add what you ate, or retake the photo.</Text>}

            <PressableScale accessibilityRole="button" onPress={onAddFood} scaleTo={0.98} style={[styles.addRow, styles.rowDivider]}>
              <Plus size={18} color={colors.primary} />
              <Text style={styles.addText}>Add a food</Text>
            </PressableScale>
          </View>

          <View style={styles.mealBlock}>
            <Text style={styles.mealLabel}>Which meal?</Text>
            <View style={styles.mealRow} accessibilityRole="radiogroup" accessibilityLabel="Which meal">
              {mealTypes.map((type) => {
                const selected = type.value === mealType;
                return (
                  <Pressable
                    key={type.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => onSelectMealType(type.value)}
                    style={[styles.mealChip, selected && styles.mealChipSelected]}
                  >
                    <Text style={[styles.mealChipText, selected && styles.mealChipTextSelected]}>{type.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Stays reachable however far the list scrolls. */}
      <View style={[styles.topBar, { top: insets.top + spacing.md }]}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Discard scan" onPress={onDiscard} style={styles.roundButton}>
          <X size={20} color={colors.onCamera} />
        </PressableScale>
        <PressableScale accessibilityRole="button" accessibilityLabel="Retake photo" onPress={onRetake} style={styles.pillButton}>
          <RefreshCcw size={16} color={colors.onCamera} />
          <Text style={styles.pillText}>Retake</Text>
        </PressableScale>
      </View>

      <View style={[styles.saveBar, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.totals} accessible accessibilityLabel={`${totals.calories} calories. Protein ${totals.protein} grams, carbs ${totals.carbs} grams, fat ${totals.fat} grams`}>
          <Text style={styles.totalKcal}>{totals.calories} kcal</Text>
          <Text style={styles.totalMacros} numberOfLines={1}>
            P {totals.protein} g · C {totals.carbs} g · F {totals.fat} g
          </Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave, busy: isSaving }}
          disabled={!canSave}
          onPress={onSave}
          style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
        >
          {isSaving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.saveText}>Save to {mealLabel}</Text>}
        </PressableScale>
      </View>
    </View>
  );
};

export default ScanCheckView;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1 },
    photo: { backgroundColor: colors.inverseSurface, overflow: "hidden" },
    body: { gap: spacing.lg, marginTop: -spacing.xxl, paddingHorizontal: spacing.lg },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      paddingBottom: spacing.xs,
    },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm, marginTop: spacing.xs },
    row: { gap: spacing.sm, paddingVertical: spacing.md },
    rowDivider: { borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth },
    rowMain: { alignItems: "center", flexDirection: "row", gap: spacing.md },
    nameBlock: { flex: 1, minWidth: 0 },
    name: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
    kcal: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ["tabular-nums"], lineHeight: 18 },
    kcalWarn: { color: colors.warning },
    stepper: { alignItems: "center", backgroundColor: colors.surfaceVariant, borderRadius: 22, flexDirection: "row", gap: spacing.xs, padding: 2 },
    stepButton: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 20, height: 40, justifyContent: "center", width: 40 },
    grams: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, fontVariant: ["tabular-nums"], minWidth: 56, textAlign: "center" },
    note: { color: colors.onWarningContainer, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
    swapRow: { alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    swapLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13 },
    swapChip: {
      backgroundColor: colors.surface,
      borderColor: colors.outline,
      borderRadius: 16,
      borderWidth: 1,
      height: 32,
      justifyContent: "center",
      paddingHorizontal: spacing.md,
    },
    swapChipPressed: { backgroundColor: colors.surfaceVariant },
    swapText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 13 },
    remove: { height: 32, justifyContent: "center", marginLeft: "auto" },
    removeText: { color: colors.error, fontFamily: fonts.medium, fontSize: 13 },
    empty: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, paddingVertical: spacing.lg },
    addRow: { alignItems: "center", flexDirection: "row", gap: spacing.sm, minHeight: 52 },
    addText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 15 },
    mealBlock: { gap: spacing.sm, paddingHorizontal: spacing.xs },
    mealLabel: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14 },
    mealRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    mealChip: {
      backgroundColor: colors.surfaceVariant,
      borderColor: colors.surfaceVariant,
      borderRadius: 22,
      borderWidth: 1,
      justifyContent: "center",
      minHeight: 44,
      paddingHorizontal: spacing.lg,
    },
    mealChipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
    mealChipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
    mealChipTextSelected: { color: colors.onPrimaryContainer, fontFamily: fonts.semibold },
    topBar: { flexDirection: "row", justifyContent: "space-between", left: spacing.lg, position: "absolute", right: spacing.lg },
    roundButton: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    pillButton: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      flexDirection: "row",
      gap: spacing.sm,
      height: 44,
      paddingHorizontal: spacing.lg,
    },
    pillText: { color: colors.onCamera, fontFamily: fonts.medium, fontSize: 15 },
    saveBar: {
      alignItems: "center",
      backgroundColor: colors.navBar,
      borderTopColor: colors.navBorder,
      borderTopWidth: 1,
      bottom: 0,
      flexDirection: "row",
      gap: spacing.lg,
      left: 0,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      position: "absolute",
      right: 0,
      ...elevation.level2,
    },
    totals: { flex: 1, minWidth: 0 },
    totalKcal: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 24, fontVariant: ["tabular-nums"], lineHeight: 30 },
    totalMacros: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ["tabular-nums"], lineHeight: 18 },
    saveButton: {
      alignItems: "center",
      backgroundColor: colors.primary,
      borderRadius: 26,
      height: 52,
      justifyContent: "center",
      minWidth: 140,
      paddingHorizontal: spacing.xxl,
    },
    saveButtonDisabled: { backgroundColor: colors.primaryDisabled },
    saveText: { color: colors.onPrimary, fontFamily: fonts.semibold, fontSize: 16 },
  });
