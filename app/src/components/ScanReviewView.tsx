import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ArrowLeft, ChevronRight, Plus, RefreshCcw } from "lucide-react-native";
import MealPreview from "./MealPreview";
import DetectedFoodCard from "./DetectedFoodCard";
import { DetectedFood } from "../types/scan";
import { colors, fonts } from '@/theme'

type ScanReviewViewProps = {
  foods: DetectedFood[];
  imageUri?: string;
  missingFoodText: string;
  scanCount: number;
  onBack: () => void;
  onReset: () => void;
  onChangeMissingFood: (text: string) => void;
  onIncreasePortion: (id: string) => void;
  onDecreasePortion: (id: string) => void;
  onRemoveFood: (id: string) => void;
  onSwapFood: (id: string, name: string) => void;
  onSearchFood: (id: string) => void;
  onAddFood: () => void;
  onCalculate: () => void;
};

const ScanReviewView = ({
  foods,
  imageUri,
  missingFoodText,
  scanCount,
  onBack,
  onReset,
  onChangeMissingFood,
  onIncreasePortion,
  onDecreasePortion,
  onRemoveFood,
  onSwapFood,
  onSearchFood,
  onAddFood,
  onCalculate,
}: ScanReviewViewProps) => {
  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          accessibilityLabel="Discard scan and go back to camera"
          onPress={onBack}
          style={styles.iconButton}
        >
          <ArrowLeft size={22} color={colors.onSurface} />
        </TouchableOpacity>

        <View style={styles.titleBlockCentered}>
          <Text style={styles.screenTitle}>Check your meal</Text>
          <Text style={styles.screenSubtitle}>
            Fix the food name or portion if it looks off.
          </Text>
        </View>

        <View style={styles.iconButtonGhost} />
      </View>

      <MealPreview imageUri={imageUri} scanCount={scanCount} compact />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>What we found</Text>
        <Text style={styles.sectionHint}>Values are estimates</Text>
      </View>

      <View style={styles.foodList}>
        {foods.map((food) => (
          <DetectedFoodCard
            key={food.id}
            food={food}
            onDecrease={() => onDecreasePortion(food.id)}
            onIncrease={() => onIncreasePortion(food.id)}
            onRemove={() => onRemoveFood(food.id)}
            onSwap={(name) => onSwapFood(food.id, name)}
            onSearch={() => onSearchFood(food.id)}
          />
        ))}
        {foods.length === 0 && (
          <Text style={styles.emptyText}>
            No foods left. Add what you ate, or re-scan the plate.
          </Text>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onAddFood}
          style={styles.addFoodButton}
        >
          <Plus size={18} color={colors.primary} />
          <Text style={styles.addFoodText}>Add another food</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputBlock}>
        <Text style={styles.inputLabel}>Anything else on the plate?</Text>
        <Text style={styles.inputHint}>Saved as a note with this meal.</Text>
        <TextInput
          multiline
          placeholder="e.g. one Coke and two boiled eggs"
          placeholderTextColor={colors.placeholder}
          onChangeText={onChangeMissingFood}
          value={missingFoodText}
          style={styles.textArea}
        />
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity onPress={onReset} style={styles.secondaryButton}>
          <RefreshCcw size={18} color={colors.onSurface} />
          <Text style={styles.secondaryButtonText}>Re-scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={foods.length === 0}
          onPress={onCalculate}
          style={[
            styles.primaryButton,
            foods.length === 0 && styles.primaryButtonDisabled,
          ]}
        >
          <Text style={styles.primaryButtonText}>See totals</Text>
          <ChevronRight size={18} color={colors.onPrimary} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default ScanReviewView;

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
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.onSurface,
    fontSize: 20,
    fontFamily: fonts.bold,
  },
  sectionHint: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 13,
  },
  addFoodButton: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 12,
    borderStyle: "dashed",
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    height: 52,
    justifyContent: "center",
  },
  addFoodText: {
    color: colors.primary,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  emptyText: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 15,
    lineHeight: 21,
  },
  inputHint: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 13,
    marginBottom: 10,
    marginTop: -6,
  },
  foodList: {
    gap: 12,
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
  textArea: {
    backgroundColor: colors.surface,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.onSurface,
    fontFamily: fonts.regular, fontSize: 15,
    minHeight: 104,
    padding: 14,
    textAlignVertical: "top",
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.outlineVariant,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    height: 56,
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: colors.onSurface,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    height: 56,
    justifyContent: "center",
  },
  primaryButtonDisabled: {
    backgroundColor: colors.primaryDisabled,
  },
  primaryButtonText: {
    color: colors.onPrimary,
    fontSize: 15,
    fontFamily: fonts.bold,
  },
});
