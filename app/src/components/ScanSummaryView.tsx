import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ArrowLeft, Check, Flame } from "lucide-react-native";
import MealPreview from "./MealPreview";
import MacroTile from "./MacroTile";
import MealTypeSelector from "./MealTypeSelector";
import { MealType } from "../types/scan";
import { colors, fonts } from '@/theme'

type Totals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type ScanSummaryViewProps = {
  totals: Totals;
  imageUri?: string;
  scanCount: number;
  mealType: MealType;
  missingFoodText: string;
  isSaving: boolean;
  hasGenericEstimate: boolean;
  onBack: () => void;
  onSelectMealType: (mealType: MealType) => void;
  onSave: () => void;
};

const ScanSummaryView = ({
  totals,
  imageUri,
  scanCount,
  mealType,
  missingFoodText,
  isSaving,
  hasGenericEstimate,
  onBack,
  onSelectMealType,
  onSave,
}: ScanSummaryViewProps) => {
  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          accessibilityLabel="Back to meal review"
          onPress={onBack}
          style={styles.iconButton}
        >
          <ArrowLeft size={22} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.titleBlockCentered}>
          <Text style={styles.screenTitle}>Meal totals</Text>
          <Text style={styles.screenSubtitle}>
            Pick the meal and save it to today's log.
          </Text>
        </View>

        <View style={styles.iconButtonGhost} />
      </View>

      <MealPreview imageUri={imageUri} scanCount={scanCount} compact />

      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryIcon}>
            <Flame size={24} color={colors.onPrimary} />
          </View>
          <View>
            <Text style={styles.summaryEyebrow}>Estimated calories</Text>
            <Text style={styles.caloriesTotal}>≈ {totals.calories} kcal</Text>
          </View>
        </View>

        <View style={styles.macroGrid}>
          <MacroTile label="Protein" value={`${totals.protein}g`} />
          <MacroTile label="Carbs" value={`${totals.carbs}g`} />
          <MacroTile label="Fat" value={`${totals.fat}g`} />
        </View>
        {hasGenericEstimate && (
          <Text style={styles.estimateNote}>
            Includes a rough average for a food we don't have data on yet.
          </Text>
        )}
      </View>

      <View style={styles.inputBlock}>
        <Text style={styles.inputLabel}>Which meal is this?</Text>
        <MealTypeSelector mealType={mealType} onSelect={onSelectMealType} />
      </View>

      {missingFoodText.trim().length > 0 && (
        <View style={styles.noteCard}>
          <Text style={styles.noteLabel}>Your note</Text>
          <Text style={styles.noteText}>{missingFoodText}</Text>
        </View>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: isSaving, busy: isSaving }}
        disabled={isSaving}
        onPress={onSave}
        style={[styles.saveButton, isSaving && styles.saveButtonBusy]}
      >
        {isSaving ? <ActivityIndicator color={colors.onPrimary} /> : <Check size={20} color={colors.onPrimary} />}
        <Text style={styles.saveButtonText}>{isSaving ? "Saving…" : "Save meal"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default ScanSummaryView;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  topBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 18,
    paddingTop: 12,
  },
  titleBlockCentered: {
    alignItems: "center",
    flex: 1,
    paddingHorizontal: 12,
  },
  screenTitle: {
    color: colors.onSurface,
    fontSize: 24,
    fontFamily: fonts.bold,
  },
  screenSubtitle: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    textAlign: "center",
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.outlineVariant,
    borderRadius: 25,
    borderWidth: 1,
    height: 50,
    justifyContent: "center",
    width: 50,
  },
  iconButtonGhost: {
    height: 50,
    width: 50,
  },
  summaryCard: {
    backgroundColor: colors.inverseSurface,
    borderRadius: 8,
    padding: 18,
  },
  summaryHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
  },
  summaryIcon: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 26,
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  summaryEyebrow: {
    color: colors.inverseOnSurfaceVariant,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  caloriesTotal: {
    color: colors.onPrimary,
    fontSize: 34,
    fontFamily: fonts.bold,
    marginTop: 2,
  },
  estimateNote: {
    color: colors.warningOnDark,
    fontFamily: fonts.regular, fontSize: 13,
    lineHeight: 18,
    marginTop: 14,
  },
  macroGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  inputBlock: {
    marginTop: 22,
  },
  inputLabel: {
    color: colors.onSurface,
    fontSize: 16,
    fontFamily: fonts.bold,
    marginBottom: 10,
  },
  noteCard: {
    backgroundColor: colors.surface,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 20,
    padding: 14,
  },
  noteLabel: {
    color: colors.onSurfaceVariant,
    fontSize: 12,
    fontFamily: fonts.bold,
    marginBottom: 4,
  },
  noteText: {
    color: colors.onSurface,
    fontFamily: fonts.regular, fontSize: 15,
    lineHeight: 21,
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flexDirection: "row",
    gap: 8,
    height: 58,
    justifyContent: "center",
    marginTop: 24,
  },
  saveButtonBusy: {
    opacity: 0.8,
  },
  saveButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
});
