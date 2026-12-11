import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { useDeleteMealMutation, useGetMealQuery, useUpdateMealMutation } from '@/store/meals/mealsApi';
import { findFood, GENERIC_FOOD, nutritionForPortion } from '@/store/utils/foodNutrition';
import { minPortion, portionStep, toEditable, toPayloadItem, withQuantity, type EditableItem } from '@/store/utils/portions';
import { mealTypes, type MealType } from '@/types/scan';
import MealTypeSelector from '@/components/MealTypeSelector';
import FoodPicker from '@/components/FoodPicker';
import ConfirmSheet from '@/components/ConfirmSheet';
import InlineMessage from '@/components/ui/InlineMessage';
import { useFlash } from '@/hooks/useFlash';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import PressableScale from '@/components/ui/PressableScale';
import { PageHeader } from '@/components/profile/ProfileUi';
import { useFloatingNavInset } from '@/components/FloatingTabBar';
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

const whenLabel = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** One food in the meal: portion steppers and remove. */
const ItemRow = ({ item, first, onChange, onRemove }: { item: EditableItem; first: boolean; onChange: (q: number) => void; onRemove: () => void }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const step = portionStep(item.unit);
  const atMin = Number(item.quantity) <= minPortion(item.unit);
  return (
    <View style={[styles.item, !first && styles.divider]}>
      <View style={styles.itemTop}>
        <View style={styles.itemText}>
          <Text style={styles.itemName} numberOfLines={2}>
            {item.food_name}
          </Text>
          <Text style={styles.itemMeta}>
            {item.calories} kcal · P {item.protein} g · C {item.carbohydrates} g · F {item.fat} g
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.food_name}`} hitSlop={10} onPress={onRemove}>
          <Trash2 size={18} color={colors.onSurfaceVariant} />
        </Pressable>
      </View>
      <View style={styles.stepper}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Less ${item.food_name}`}
          accessibilityState={{ disabled: atMin }}
          disabled={atMin}
          onPress={() => onChange(Number(item.quantity) - step)}
          scaleTo={0.9}
          style={[styles.stepButton, atMin && styles.stepButtonDisabled]}
        >
          <Minus size={18} color={colors.onSurface} />
        </PressableScale>
        <Text style={styles.quantity}>
          {item.quantity} {item.unit}
        </Text>
        <PressableScale accessibilityRole="button" accessibilityLabel={`More ${item.food_name}`} onPress={() => onChange(Number(item.quantity) + step)} scaleTo={0.9} style={styles.stepButton}>
          <Plus size={18} color={colors.onSurface} />
        </PressableScale>
      </View>
    </View>
  );
};

/** Meals › one meal: change its type, portions and foods, or delete it. */
export default function MealDetail() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const navInset = useFloatingNavInset();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const mealId = Number(id);
  const { data: meal, isLoading, isError } = useGetMealQuery(mealId, { skip: !Number.isFinite(mealId) });
  const [updateMeal, { isLoading: saving }] = useUpdateMealMutation();
  const [deleteMeal, { isLoading: deleting }] = useDeleteMealMutation();

  // null = untouched: show the saved meal. Edits start from a copy of it.
  const [draft, setDraft] = useState<{ mealType: MealType; items: EditableItem[] } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [justSaved, flashSaved] = useFlash();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const saved = useMemo(
    () => (meal ? { mealType: meal.meal_type as MealType, items: meal.items.map((item, index) => toEditable(item, `${item.id ?? index}`)) } : null),
    [meal],
  );
  const current = draft ?? saved;
  const changed = draft !== null;

  const editDraft = (update: (base: NonNullable<typeof current>) => NonNullable<typeof current>) => {
    if (current) setDraft(update(current));
  };

  const totals = (current?.items ?? []).reduce(
    (sum, item) => ({
      calories: sum.calories + Number(item.calories),
      protein: sum.protein + Number(item.protein),
      carbs: sum.carbs + Number(item.carbohydrates),
      fat: sum.fat + Number(item.fat),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  const addFood = (name: string) => {
    const known = findFood(name);
    const grams = known?.servingGrams ?? 150;
    const values = nutritionForPortion(known ?? GENERIC_FOOD, grams);
    const item = toEditable(
      { food_name: known?.name ?? name, quantity: grams, unit: 'g', calories: values.calories, protein: values.protein, carbohydrates: values.carbs, fat: values.fat },
      `added-${Date.now()}`,
    );
    editDraft((base) => ({ ...base, items: [...base.items, item] }));
    setPickerOpen(false);
  };

  const save = async () => {
    if (!meal || !current || current.items.length === 0) return;
    setMessage(null);
    try {
      await updateMeal({
        id: meal.id,
        meal_type: current.mealType,
        consumed_at: meal.consumed_at,
        notes: meal.notes,
        items: current.items.map(toPayloadItem),
      }).unwrap();
      setDraft(null);
      flashSaved();
    } catch {
      setMessage("Couldn't save your changes. Check your connection and try again.");
    }
  };

  const remove = () => {
    setMessage(null);
    void deleteMeal(mealId)
      .unwrap()
      .then(() => {
        setConfirmingDelete(false);
        router.back();
      })
      .catch(() => {
        setConfirmingDelete(false);
        setMessage("Couldn't delete this meal. Try again.");
      });
  };

  const label = mealTypes.find((type) => type.value === current?.mealType)?.label ?? 'Meal';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]}>
        <PageHeader title={meal ? label : 'Meal'} fallback="/pages/Meals" />

        {isLoading && <ActivityIndicator color={colors.primary} style={styles.loading} />}
        {(isError || (!isLoading && !meal)) && <Text style={styles.empty}>This meal couldn&apos;t be found. It may have been deleted.</Text>}

        {meal && current && (
          <>
            <Text style={styles.when}>{whenLabel(meal.consumed_at)}</Text>

            <Card style={styles.totals}>
              <Text style={styles.totalKcal}>{Math.round(totals.calories).toLocaleString()} kcal</Text>
              <Text style={styles.totalMacros}>
                Protein {Math.round(totals.protein)} g · Carbs {Math.round(totals.carbs)} g · Fat {Math.round(totals.fat)} g
              </Text>
            </Card>

            <Text style={styles.label}>Meal type</Text>
            <MealTypeSelector mealType={current.mealType} onSelect={(mealType) => editDraft((base) => ({ ...base, mealType }))} />

            <Text style={styles.label}>Foods</Text>
            <Card style={styles.itemsCard}>
              {current.items.map((item, index) => (
                <ItemRow
                  key={item.key}
                  item={item}
                  first={index === 0}
                  onChange={(quantity) => editDraft((base) => ({ ...base, items: base.items.map((it) => (it.key === item.key ? withQuantity(it, quantity) : it)) }))}
                  onRemove={() => editDraft((base) => ({ ...base, items: base.items.filter((it) => it.key !== item.key) }))}
                />
              ))}
              {current.items.length === 0 && <Text style={styles.empty}>No foods left. Add one, or delete the meal.</Text>}
              <PressableScale accessibilityRole="button" onPress={() => setPickerOpen(true)} scaleTo={0.98} style={[styles.addRow, current.items.length > 0 && styles.divider]}>
                <Plus size={18} color={colors.primary} />
                <Text style={styles.addText}>Add a food</Text>
              </PressableScale>
            </Card>

            <View style={styles.actions}>
              <InlineMessage message={message} />
              <Button
                label="Save changes"
                loadingLabel="Saving…"
                loading={saving}
                done={justSaved}
                doneLabel="Saved"
                disabled={!changed || current.items.length === 0}
                onPress={() => void save()}
                size="lg"
              />
              {changed && <Button label="Discard changes" variant="text" onPress={() => setDraft(null)} />}
              <Button label="Delete meal" variant="danger" onPress={() => setConfirmingDelete(true)} />
            </View>
          </>
        )}
      </ScrollView>
      <FoodPicker visible={pickerOpen} title="Add a food" onClose={() => setPickerOpen(false)} onPick={addFood} />
      <ConfirmSheet
        visible={confirmingDelete}
        title="Delete this meal?"
        message="It will be removed from your log and your totals."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmingDelete(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { backgroundColor: 'transparent', flex: 1 },
    content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
    loading: { marginTop: spacing.xxxl },
    when: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 14, marginTop: -spacing.xs, paddingHorizontal: spacing.xs },
    totals: { gap: 2 },
    totalKcal: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, fontVariant: ['tabular-nums'], lineHeight: 34 },
    totalMacros: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, fontVariant: ['tabular-nums'] },
    label: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, marginTop: spacing.sm, paddingHorizontal: spacing.xs },
    itemsCard: { paddingBottom: spacing.xs, paddingTop: spacing.xs },
    item: { gap: spacing.md, paddingVertical: spacing.md },
    divider: { borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth },
    itemTop: { alignItems: 'flex-start', flexDirection: 'row', gap: spacing.md },
    itemText: { flex: 1, minWidth: 0 },
    itemName: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
    itemMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ['tabular-nums'], lineHeight: 18 },
    stepper: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.surfaceVariant, borderRadius: 22, flexDirection: 'row', gap: spacing.xs, padding: 2 },
    stepButton: { alignItems: 'center', backgroundColor: colors.surface, borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
    stepButtonDisabled: { opacity: 0.4 },
    quantity: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, fontVariant: ['tabular-nums'], minWidth: 88, textAlign: 'center' },
    addRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, minHeight: 52 },
    addText: { color: colors.primary, fontFamily: fonts.semibold, fontSize: 15 },
    empty: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, paddingVertical: spacing.md },
    actions: { gap: spacing.xs, marginTop: spacing.md },
  });
