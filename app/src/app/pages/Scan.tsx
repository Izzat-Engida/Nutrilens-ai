import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import ScanCameraView from '@/components/ScanCameraView';
import ScanAnalyzingView from '@/components/ScanAnalyzingView';
import ScanCheckView from '@/components/ScanCheckView';
import Snackbar from '@/components/Snackbar';
import FoodPicker from '@/components/FoodPicker';
import { useAnalyzeFoodMutation, useConfirmFoodAnalysisMutation } from '@/store/analysis/foodAnalysisApi';
import { useCreateMealMutation } from '@/store/meals/mealsApi';
import type { FoodAnalysis } from '@/store/types';
import { mealTypeForNow, mealTypes, type DetectedFood, type MealType, type ScanStep } from '@/types/scan';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { GENERIC_FOOD, findFood, humanizeFoodLabel, nutritionForPortion } from '@/store/utils/foodNutrition';
import { useThemedStyles, type ThemeColors } from '@/theme'

const SNACKBAR_OFFSET = 24;
const MAX_ALTERNATIVES = 3;
const MIN_ALTERNATIVE_CONFIDENCE = 0.03;
const PORTION_STEP_GRAMS = 25;
const MIN_PORTION_GRAMS = 10;

type FoodSeed = {
  id: string;
  label: string;
  confidence: number | null;
  alternatives: string[];
  grams?: number;
};

const buildFood = ({ id, label, confidence, alternatives, grams }: FoodSeed): DetectedFood => {
  const known = findFood(label);
  const per100g = known ?? GENERIC_FOOD;
  const portion = grams ?? known?.servingGrams ?? 150;
  return {
    id,
    name: known?.name ?? humanizeFoodLabel(label),
    grams: portion,
    confidence,
    per100g: { calories: per100g.calories, protein: per100g.protein, carbs: per100g.carbs, fat: per100g.fat },
    isGenericEstimate: !known,
    alternatives,
    ...nutritionForPortion(per100g, portion),
  };
};

const withPortion = (food: DetectedFood, grams: number): DetectedFood => ({
  ...food,
  grams,
  ...nutritionForPortion(food.per100g, grams),
});

const round1 = (value: number) => Math.round(value * 10) / 10;

const ScanScreen = () => {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const focused = useIsFocused();
  const [step, setStep] = useState<ScanStep>('camera');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [photoUri, setPhotoUri] = useState<string>();
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [foods, setFoods] = useState<DetectedFood[]>([]);
  const [mealType, setMealType] = useState<MealType>(mealTypeForNow());
  const [picker, setPicker] = useState<{ mode: 'swap'; id: string } | { mode: 'add' } | null>(null);
  const [snack, setSnack] = useState<{ message: string; tone: 'default' | 'error'; showView?: boolean } | null>(null);
  // Bumped on cancel/reset so a late analysis result for an abandoned photo is ignored.
  const runRef = useRef(0);
  const [analyzeFood] = useAnalyzeFoodMutation();
  const [confirmFoodAnalysis] = useConfirmFoodAnalysisMutation();
  const [createMeal, { isLoading: isSaving }] = useCreateMealMutation();

  const totals = useMemo(() => {
    const sum = foods.reduce(
      (acc, food) => ({
        calories: acc.calories + food.calories,
        protein: acc.protein + food.protein,
        carbs: acc.carbs + food.carbs,
        fat: acc.fat + food.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    return { calories: Math.round(sum.calories), protein: round1(sum.protein), carbs: round1(sum.carbs), fat: round1(sum.fat) };
  }, [foods]);

  const dismissSnack = useCallback(() => setSnack(null), []);

  const resetScan = () => {
    runRef.current += 1;
    setStep('camera');
    setPhotoUri(undefined);
    setAnalysis(null);
    setFoods([]);
    setMealType(mealTypeForNow());
  };

  const closeScanner = () => {
    resetScan();
    setFlashEnabled(false);
    if (router.canGoBack()) router.back();
    else router.navigate('/pages/Home');
  };

  const discardScan = () =>
    Alert.alert('Discard this scan?', 'The foods and portions you checked will be lost.', [
      { text: 'Keep checking', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: closeScanner },
    ]);

  const startAnalysis = (uri: string) => {
    const run = ++runRef.current;
    setPhotoUri(uri);
    setStep('analyzing');
    setSnack(null);
    void analyzeFood(uri)
      .unwrap()
      .then((result) => {
        if (run !== runRef.current) return;
        const predictions = (result.predictions?.length
          ? result.predictions
          : [{ label: result.detected_food || 'Unknown food', confidence: toNumber(result.confidence) }]
        )
          .map((prediction) => ({ label: prediction.label, confidence: toNumber(prediction.confidence) }))
          .sort((a, b) => b.confidence - a.confidence);

        const [top, ...rest] = predictions;
        const alternatives = rest
          .filter((prediction) => prediction.confidence >= MIN_ALTERNATIVE_CONFIDENCE)
          .slice(0, MAX_ALTERNATIVES)
          .map((prediction) => findFood(prediction.label)?.name ?? humanizeFoodLabel(prediction.label));

        setAnalysis(result);
        setFoods([buildFood({ id: `${result.id}-0`, label: top.label, confidence: top.confidence, alternatives })]);
        setStep('check');
      })
      .catch(() => {
        if (run !== runRef.current) return;
        resetScan();
        setSnack({ message: "Couldn't read that photo. Check your connection and try again in good light.", tone: 'error' });
      });
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) startAnalysis(uri);
  };

  const changePortion = (id: string, delta: number) =>
    setFoods((items) =>
      items.map((food) => (food.id === id ? withPortion(food, Math.max(MIN_PORTION_GRAMS, food.grams + delta)) : food)),
    );

  const swapFood = (id: string, name: string) =>
    setFoods((items) =>
      items.map((food) => {
        if (food.id !== id) return food;
        const alternatives = [food.name, ...food.alternatives.filter((alt) => alt !== name)].slice(0, MAX_ALTERNATIVES);
        return buildFood({ id, label: name, confidence: null, alternatives });
      }),
    );

  const addFood = (name: string) =>
    setFoods((items) => [...items, buildFood({ id: `added-${Date.now()}`, label: name, confidence: null, alternatives: [] })]);

  const handlePick = (name: string) => {
    if (picker?.mode === 'swap') swapFood(picker.id, name);
    if (picker?.mode === 'add') addFood(name);
    setPicker(null);
  };

  const saveMeal = async () => {
    if (!analysis || foods.length === 0 || isSaving) return;
    try {
      await confirmFoodAnalysis({ id: analysis.id, detected_food: foods[0].name, estimated_portion_grams: foods[0].grams }).unwrap();
      await createMeal({
        meal_type: mealType,
        notes: '',
        items: foods.map((food) => ({
          food_name: food.name,
          quantity: food.grams,
          unit: 'g',
          calories: food.calories,
          protein: food.protein,
          carbohydrates: food.carbs,
          fat: food.fat,
        })),
      }).unwrap();
      const label = mealTypes.find((type) => type.value === mealType)?.label ?? 'Meal';
      const savedCalories = totals.calories;
      resetScan();
      setSnack({ message: `${label} saved · ${savedCalories} kcal`, tone: 'default', showView: true });
    } catch {
      setSnack({ message: "Couldn't save this meal. Your changes are kept, so try again.", tone: 'error' });
    }
  };

  const onCamera = step !== 'check';

  return (
    <View style={[styles.container, onCamera && styles.cameraContainer]}>
      <StatusBar style={onCamera ? 'light' : 'auto'} />

      {step === 'camera' && (
        <ScanCameraView
          active={focused}
          flashEnabled={flashEnabled}
          onToggleFlash={() => setFlashEnabled((value) => !value)}
          onClose={closeScanner}
          onCapturePhoto={startAnalysis}
          onPickFromGallery={() => void pickFromGallery()}
          onTypeIt={() => {
            closeScanner();
            router.push('/pages/Meals/log');
          }}
        />
      )}

      {step === 'analyzing' && <ScanAnalyzingView imageUri={photoUri} onCancel={resetScan} />}

      {step === 'check' && (
        <ScanCheckView
          foods={foods}
          imageUri={photoUri}
          mealType={mealType}
          totals={totals}
          isSaving={isSaving}
          onDiscard={discardScan}
          onRetake={resetScan}
          onIncrease={(id) => changePortion(id, PORTION_STEP_GRAMS)}
          onDecrease={(id) => changePortion(id, -PORTION_STEP_GRAMS)}
          onRemove={(id) => setFoods((items) => items.filter((food) => food.id !== id))}
          onSwap={swapFood}
          onSearch={(id) => setPicker({ mode: 'swap', id })}
          onAddFood={() => setPicker({ mode: 'add' })}
          onSelectMealType={setMealType}
          onSave={() => void saveMeal()}
        />
      )}

      <FoodPicker
        visible={picker !== null}
        title={picker?.mode === 'add' ? 'Add a food' : 'What is it?'}
        onClose={() => setPicker(null)}
        onPick={handlePick}
      />
      <Snackbar
        message={snack?.message ?? null}
        tone={snack?.tone}
        actionLabel={snack?.showView ? 'View' : undefined}
        onAction={snack?.showView ? () => router.push('/pages/Meals') : undefined}
        onDismiss={dismissSnack}
        bottomOffset={step === 'check' ? SNACKBAR_OFFSET + 96 : SNACKBAR_OFFSET + 120}
      />
    </View>
  );
};

export default ScanScreen;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  cameraContainer: { backgroundColor: colors.camera },
});
