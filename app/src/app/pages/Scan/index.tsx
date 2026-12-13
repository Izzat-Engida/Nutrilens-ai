import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import ScanCameraView from '@/components/ScanCameraView';
import ScanAnalyzingView from '@/components/ScanAnalyzingView';
import ScanCheckView from '@/components/ScanCheckView';
import ScanDescribeView from '@/components/ScanDescribeView';
import ScanHintSheet from '@/components/ScanHintSheet';
import ScanNotFoundView from '@/components/ScanNotFoundView';
import ConfirmSheet from '@/components/ConfirmSheet';
import FoodPicker from '@/components/FoodPicker';
import {
  useAnalyzeFoodMutation,
  useConfirmFoodAnalysisMutation,
  useLazyGetFoodAnalysisQuery,
  useReanalyzeFoodMutation,
  useScanBarcodeMutation,
} from '@/store/analysis/foodAnalysisApi';
import { useScanPhoto } from '@/hooks/useScanPhoto';
import { useCreateMealMutation } from '@/store/meals/mealsApi';
import type { FoodAnalysis, FoodAnalysisItem } from '@/store/types';
import { mealTypeForNow, type DetectedFood, type MealType, type ScanNotice, type ScanStep } from '@/types/scan';
import { GENERIC_FOOD, findFood, humanizeFoodLabel, nutritionForPortion } from '@/store/utils/foodNutrition';
import { useThemedStyles, type ThemeColors } from '@/theme';

const MAX_ALTERNATIVES = 2;
const PORTION_STEP_GRAMS = 25;
const MIN_PORTION_GRAMS = 10;

const BUSY_MESSAGE = 'Lots of scans right now. Try again in a minute.';

type AnalyzingMode = 'photo' | 'description' | 'retry' | 'barcode';

/** A food from the user's own pick (swap or add): nutrition from the app's food table. */
const buildFood = ({
  id,
  label,
  alternatives,
  addedByUser,
  grams,
}: {
  id: string;
  label: string;
  alternatives: string[];
  addedByUser: boolean;
  grams?: number;
}): DetectedFood => {
  const known = findFood(label);
  const per100g = known ?? GENERIC_FOOD;
  const portion = grams ?? known?.servingGrams ?? 150;
  return {
    id,
    name: known?.name ?? humanizeFoodLabel(label),
    grams: portion,
    confidence: null,
    per100g: { calories: per100g.calories, protein: per100g.protein, carbs: per100g.carbs, fat: per100g.fat },
    source: known ? 'table' : 'generic',
    addedByUser,
    alternatives,
    ...nutritionForPortion(per100g, portion),
  };
};

/** A food the scan found: its nutrition as the server worked it out, rescaled when the portion changes. */
const foodFromItem = (item: FoodAnalysisItem, id: string): DetectedFood => {
  const per = (value: number) => (item.grams > 0 ? (value * 100) / item.grams : 0);
  // Only offer swaps the food table knows, so their nutrition is known too.
  const alternatives = [...new Set(item.alternatives.map((name) => findFood(name)?.name).filter((name): name is string => Boolean(name)))]
    .filter((name) => name !== item.name)
    .slice(0, MAX_ALTERNATIVES);
  return {
    id,
    name: item.name,
    grams: item.grams,
    calories: item.nutrition.calories,
    protein: item.nutrition.protein,
    carbs: item.nutrition.carbohydrates,
    fat: item.nutrition.fat,
    confidence: item.confidence,
    per100g: {
      calories: per(item.nutrition.calories),
      protein: per(item.nutrition.protein),
      carbs: per(item.nutrition.carbohydrates),
      fat: per(item.nutrition.fat),
    },
    source: item.nutrition_source === 'food_table' ? 'table' : item.nutrition_source === 'barcode' ? 'label' : 'ai',
    addedByUser: false,
    alternatives,
  };
};

const withPortion = (food: DetectedFood, grams: number): DetectedFood => ({
  ...food,
  grams,
  ...nutritionForPortion(food.per100g, grams),
});

const round1 = (value: number) => Math.round(value * 10) / 10;

/** The first message of a validation error body (`{ items: ["…"] }`), if there is one. */
const fieldMessage = (error: unknown) => {
  const data = (error as { data?: Record<string, unknown> } | undefined)?.data;
  const first = data && Object.values(data).find(Array.isArray);
  return Array.isArray(first) && typeof first[0] === 'string' ? first[0] : null;
};

const ScanScreen = () => {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const focused = useIsFocused();
  const [step, setStep] = useState<ScanStep>('camera');
  const [analyzingMode, setAnalyzingMode] = useState<AnalyzingMode>('photo');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [photoUri, setPhotoUri] = useState<string>();
  const [describeText, setDescribeText] = useState('');
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [foods, setFoods] = useState<DetectedFood[]>([]);
  const [foundCount, setFoundCount] = useState(0);
  const [mealType, setMealType] = useState<MealType>(mealTypeForNow());
  const [picker, setPicker] = useState<{ mode: 'swap'; id: string } | { mode: 'add' } | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [notice, setNotice] = useState<ScanNotice | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Bumped on cancel/reset so a late result for an abandoned request is ignored.
  const runRef = useRef(0);
  // Where Cancel (or a busy / failed request) goes back to.
  const returnStepRef = useRef<ScanStep>('camera');
  const [analyzeFood] = useAnalyzeFoodMutation();
  const [reanalyzeFood] = useReanalyzeFoodMutation();
  const [scanBarcode] = useScanBarcodeMutation();
  const [confirmFoodAnalysis] = useConfirmFoodAnalysisMutation();
  const [createMeal, { isLoading: isSaving }] = useCreateMealMutation();
  const [loadAnalysis] = useLazyGetFoodAnalysisQuery();
  // `?analysisId=` from Past scans: reopen that scan to finish it.
  const { analysisId } = useLocalSearchParams<{ analysisId?: string }>();

  const hasImage = analysis?.has_image ?? Boolean(photoUri);
  // A reopened scan's photo comes from the server; a new one is the local file.
  const remotePhoto = useScanPhoto(photoUri ? undefined : analysis?.id, analysis?.has_image);
  const shownPhoto = photoUri ?? remotePhoto;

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


  const resetScan = () => {
    runRef.current += 1;
    setNotice(null);
    setStep('camera');
    setPhotoUri(undefined);
    setDescribeText('');
    setAnalysis(null);
    setFoods([]);
    setFoundCount(0);
    setHintOpen(false);
    setMealType(mealTypeForNow());
  };

  const closeScanner = () => {
    resetScan();
    setFlashEnabled(false);
    if (router.canGoBack()) router.back();
    else router.navigate('/pages/Home');
  };

  const discardScan = () => setConfirmingDiscard(true);

  /** What came back: the foods to check, nothing found, or busy / broken (back where we were, with a retry). */
  const showResult = (result: FoodAnalysis, retry: () => void) => {
    setAnalysis(result);
    if (result.status !== 'failed' && result.items.length > 0) {
      setFoods(result.items.map((item, index) => foodFromItem(item, `${result.id}-${index}`)));
      setFoundCount(result.items.length);
      setStep('check');
      return;
    }
    if (result.failure_reason === 'busy' || result.failure_reason === 'error') {
      setStep(returnStepRef.current);
      setNotice({
        message: result.failure_reason === 'busy' ? BUSY_MESSAGE : "Couldn't analyze this meal. Try again, or add the foods yourself.",
        actionLabel: 'Try again',
        onAction: retry,
      });
      return;
    }
    setStep('notFound');
  };

  const run = (request: () => Promise<FoodAnalysis>, mode: AnalyzingMode, returnTo: ScanStep, retry: () => void) => {
    const token = ++runRef.current;
    returnStepRef.current = returnTo;
    setAnalyzingMode(mode);
    setHintOpen(false);
    setNotice(null);
    setStep('analyzing');
    void request()
      .then((result) => {
        if (token === runRef.current) showResult(result, retry);
      })
      .catch((error: unknown) => {
        if (token !== runRef.current) return;
        setStep(returnTo);
        const busy = (error as { status?: unknown } | undefined)?.status === 429;
        setNotice({
          message: busy
            ? BUSY_MESSAGE
            : mode === 'photo'
              ? "Couldn't read that photo. Check your connection and try again."
              : "Couldn't reach NutriLens. Check your connection and try again.",
          actionLabel: 'Try again',
          onAction: retry,
        });
      });
  };

  useEffect(() => {
    const id = Number(analysisId);
    if (!analysisId || !Number.isFinite(id)) return;
    const token = ++runRef.current;
    returnStepRef.current = 'camera';
    void loadAnalysis(id)
      .unwrap()
      .then((result) => {
        if (token !== runRef.current) return;
        setPhotoUri(undefined);
        showResult(result, () => router.setParams({ analysisId: String(id) }));
      })
      .catch(() => {
        if (token === runRef.current) setNotice({ message: "Couldn't open that scan. Check your connection and try again." });
      })
      .finally(() => router.setParams({ analysisId: undefined }));
    // showResult and router are stable enough here; only a new id should reopen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisId]);

  const analyzePhoto = (uri: string) => {
    setPhotoUri(uri);
    setAnalysis(null);
    run(() => analyzeFood({ uri }).unwrap(), 'photo', 'camera', () => analyzePhoto(uri));
  };

  const analyzeDescription = (description: string) => {
    setPhotoUri(undefined);
    setAnalysis(null);
    setDescribeText(description);
    run(() => analyzeFood({ description }).unwrap(), 'description', 'describe', () => analyzeDescription(description));
  };

  const lookUpBarcode = (barcode: string) => {
    setPhotoUri(undefined);
    setAnalysis(null);
    run(() => scanBarcode(barcode).unwrap(), 'barcode', 'camera', () => lookUpBarcode(barcode));
  };

  /** The same scan again with the user's hint, from the check or not-found screen. */
  const analyzeAgain = (id: number, hint: string, from: ScanStep) => {
    run(() => reanalyzeFood({ id, description: hint }).unwrap(), 'retry', from, () => analyzeAgain(id, hint, from));
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) analyzePhoto(uri);
  };

  /** Back to where the meal was given: the camera, or the description to edit. */
  const startOver = () => {
    if (hasImage || analysis?.barcode) {
      resetScan();
      return;
    }
    const text = analysis?.description ?? describeText;
    resetScan();
    setDescribeText(text);
    setStep('describe');
  };

  const addManually = () => {
    setFoods([]);
    setFoundCount(0);
    setStep('check');
    setPicker({ mode: 'add' });
  };

  const changePortion = (id: string, delta: number) =>
    setFoods((items) =>
      items.map((food) => (food.id === id ? withPortion(food, Math.max(MIN_PORTION_GRAMS, food.grams + delta)) : food)),
    );

  const swapFood = (id: string, name: string) =>
    setFoods((items) =>
      items.map((food) => {
        if (food.id !== id) return food;
        const alternatives = [food.name, ...food.alternatives.filter((alt) => alt !== name)]
          .filter((alt) => findFood(alt))
          .slice(0, MAX_ALTERNATIVES);
        return buildFood({ id, label: name, alternatives, addedByUser: food.addedByUser });
      }),
    );

  const addFood = (name: string) =>
    setFoods((items) => [...items, buildFood({ id: `added-${Date.now()}`, label: name, alternatives: [], addedByUser: true })]);

  const handlePick = (name: string) => {
    if (picker?.mode === 'swap') swapFood(picker.id, name);
    if (picker?.mode === 'add') addFood(name);
    setPicker(null);
  };

  const saveMeal = async () => {
    if (!analysis || foods.length === 0 || isSaving) return;
    let saved: FoodAnalysis;
    setNotice(null);
    try {
      saved = await confirmFoodAnalysis({
        id: analysis.id,
        items: foods.map((food) => ({ name: food.name, grams: food.grams })),
      }).unwrap();
    } catch (error) {
      setNotice({ message: fieldMessage(error) ?? "Couldn't save this meal. Your changes are kept, so try again." });
      return;
    }
    try {
      // The server's nutrition for each food, so the log matches the scan.
      await createMeal({
        meal_type: mealType,
        notes: '',
        items: saved.items.map((item) => ({
          food_name: item.name,
          quantity: item.grams,
          unit: 'g',
          calories: item.nutrition.calories,
          protein: item.nutrition.protein,
          carbohydrates: item.nutrition.carbohydrates,
          fat: item.nutrition.fat,
        })),
      }).unwrap();
      // Show the meal where it now lives, instead of a "saved" popup.
      resetScan();
      setFlashEnabled(false);
      router.replace('/pages/Meals');
    } catch {
      setNotice({ message: "Couldn't save this meal. Your changes are kept, so try again." });
    }
  };

  const onCamera = step === 'camera' || (step === 'analyzing' && analyzingMode === 'photo');

  return (
    <View style={[styles.container, onCamera && styles.cameraContainer]}>
      <StatusBar style={onCamera ? 'light' : 'auto'} />

      {step === 'camera' && (
        <ScanCameraView
          active={focused}
          flashEnabled={flashEnabled}
          onToggleFlash={() => setFlashEnabled((value) => !value)}
          onClose={closeScanner}
          onCapturePhoto={analyzePhoto}
          onPickFromGallery={() => void pickFromGallery()}
          onDescribe={() => {
            setNotice(null);
            setStep('describe');
          }}
          onHistory={() => router.push('/pages/Scan/history')}
          onBarcode={lookUpBarcode}
          notice={notice}
        />
      )}

      {step === 'describe' && (
        <ScanDescribeView
          initialText={describeText}
          onBack={() => {
            setNotice(null);
            setStep('camera');
          }}
          onSubmit={analyzeDescription}
          notice={notice}
        />
      )}

      {step === 'analyzing' && (
        <ScanAnalyzingView
          imageUri={analyzingMode === 'description' || !hasImage ? undefined : shownPhoto}
          mode={analyzingMode}
          onCancel={() => {
            runRef.current += 1;
            setStep(returnStepRef.current);
          }}
        />
      )}

      {step === 'check' && (
        <ScanCheckView
          foods={foods}
          imageUri={shownPhoto}
          hasImage={hasImage}
          foundCount={foundCount}
          mealType={mealType}
          totals={totals}
          isSaving={isSaving}
          onDiscard={discardScan}
          onRetake={startOver}
          onHint={() => setHintOpen(true)}
          onIncrease={(id) => changePortion(id, PORTION_STEP_GRAMS)}
          onDecrease={(id) => changePortion(id, -PORTION_STEP_GRAMS)}
          onRemove={(id) => setFoods((items) => items.filter((food) => food.id !== id))}
          onSwap={swapFood}
          onSearch={(id) => setPicker({ mode: 'swap', id })}
          onAddFood={() => setPicker({ mode: 'add' })}
          onSelectMealType={setMealType}
          onSave={() => void saveMeal()}
          notice={notice}
        />
      )}

      {step === 'notFound' && analysis && (
        <ScanNotFoundView
          imageUri={shownPhoto}
          hasImage={hasImage}
          barcode={Boolean(analysis.barcode)}
          onDiscard={discardScan}
          onRetake={startOver}
          onRetry={(hint) => analyzeAgain(analysis.id, hint, 'notFound')}
          onAddManually={addManually}
          notice={notice}
        />
      )}

      <ScanHintSheet
        visible={hintOpen}
        initialText={analysis?.description ?? ''}
        hasImage={hasImage}
        onClose={() => setHintOpen(false)}
        onSubmit={(hint) => {
          if (analysis) analyzeAgain(analysis.id, hint, 'check');
        }}
      />
      <FoodPicker
        visible={picker !== null}
        title={picker?.mode === 'add' ? 'Add a food' : 'What is it?'}
        onClose={() => setPicker(null)}
        onPick={handlePick}
      />
      <ConfirmSheet
        visible={confirmingDiscard}
        title="Discard this scan?"
        message="The foods and portions you checked will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep checking"
        destructive
        onConfirm={() => {
          setConfirmingDiscard(false);
          closeScanner();
        }}
        onCancel={() => setConfirmingDiscard(false)}
      />
    </View>
  );
};

export default ScanScreen;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  cameraContainer: { backgroundColor: colors.camera },
});
