import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { ArrowLeft } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import InlineMessage from '@/components/ui/InlineMessage';
import PressableScale from '@/components/ui/PressableScale';
import { StatusChip, scanStatus, scanTitle } from '@/components/ScanSummary';
import { useGetFoodAnalysisQuery } from '@/store/analysis/foodAnalysisApi';
import { useCreateMealMutation } from '@/store/meals/mealsApi';
import { useScanPhoto } from '@/hooks/useScanPhoto';
import { daysAgo, formatClock, isoDate } from '@/store/utils/dates';
import { mealTypeForNow } from '@/types/scan';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

const PHOTO_HEIGHT = 200;

const whenLabel = (iso: string) => {
  const day = isoDate(new Date(iso));
  const date =
    day === isoDate()
      ? 'Today'
      : day === daysAgo(1)
        ? 'Yesterday'
        : new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${date}, ${formatClock(iso)}`;
};

/**
 * One past scan: the photo, the note, the foods and total. A saved meal can
 * be logged again in one tap; an unsaved one reopens on the scan screen to
 * finish it, and one with no food found reopens to try again with a note.
 */
export default function ScanDetail() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scanId = Number(id);
  const { data: scan, isLoading, isError } = useGetFoodAnalysisQuery(scanId, { skip: !Number.isFinite(scanId) });
  const photo = useScanPhoto(scan?.id, scan?.has_image);
  const [createMeal, { isLoading: logging }] = useCreateMealMutation();
  const [message, setMessage] = useState<string | null>(null);

  const reopen = () => router.navigate({ pathname: '/pages/Scan', params: { analysisId: String(scanId) } });

  const logAgain = async () => {
    if (!scan) return;
    setMessage(null);
    try {
      await createMeal({
        meal_type: mealTypeForNow(),
        notes: '',
        items: scan.items.map((item) => ({
          food_name: item.name,
          quantity: item.grams,
          unit: 'g',
          calories: item.nutrition.calories,
          protein: item.nutrition.protein,
          carbohydrates: item.nutrition.carbohydrates,
          fat: item.nutrition.fat,
        })),
      }).unwrap();
      // Show the meal where it now lives, instead of a "logged" popup.
      router.navigate('/pages/Meals');
    } catch {
      setMessage("Couldn't log this meal. Check your connection and try again.");
    }
  };

  const status = scan ? scanStatus(scan) : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        {scan?.has_image ? (
          <View style={[styles.photo, { height: PHOTO_HEIGHT + insets.top }]}>
            {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="The meal photo" /> : null}
          </View>
        ) : (
          <View style={{ height: insets.top + 72 }} />
        )}

        {isLoading && <ActivityIndicator color={colors.primary} style={styles.loading} />}
        {(isError || (!isLoading && !scan)) && (
          <Text style={styles.empty}>This scan couldn&apos;t be found.</Text>
        )}

        {scan && (
          <View style={[styles.card, scan.has_image && styles.cardOverPhoto]}>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                {whenLabel(scan.created_at)}
              </Text>
              <StatusChip scan={scan} />
            </View>
            {scan.description ? <Text style={styles.note}>Your note: “{scan.description}”</Text> : null}

            {scan.items.length === 0 ? (
              <Text style={styles.noFood}>{scanTitle(scan)}. Try again with a note about what you ate.</Text>
            ) : (
              scan.items.map((item, index) => (
                <View key={`${item.name}-${index}`} style={styles.item}>
                  <View style={styles.itemText}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <View style={styles.itemMetaRow}>
                      <Text style={styles.itemMeta}>{Math.round(item.grams)} g</Text>
                      {item.nutrition_source === 'ai' && (
                        <View style={styles.aiBadge}>
                          <Text style={styles.aiBadgeText}>AI estimate</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={styles.itemKcal}>{Math.round(item.nutrition.calories)} kcal</Text>
                </View>
              ))
            )}

            {scan.nutrition && (
              <View style={styles.totals}>
                <Text style={styles.totalKcal}>{Math.round(scan.nutrition.calories)} kcal</Text>
                <Text style={styles.totalMacros}>
                  P {scan.nutrition.protein} g · C {scan.nutrition.carbohydrates} g · F {scan.nutrition.fat} g
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <View style={[styles.topBar, { top: insets.top + spacing.md }]}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Back to past scans"
          onPress={() => router.back()}
          style={[styles.roundButton, !scan?.has_image && styles.onAurora]}
        >
          <ArrowLeft size={20} color={scan?.has_image ? colors.onCamera : colors.onSurface} />
        </PressableScale>
      </View>

      {scan && status && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.lg }]}>
          <InlineMessage message={message} />
          {status === 'saved' && (
            <Button label="Log this meal again" loadingLabel="Logging…" loading={logging} size="lg" onPress={() => void logAgain()} />
          )}
          {status === 'unsaved' && <Button label="Check and save" size="lg" onPress={reopen} />}
          {status === 'retry' && <Button label="Try again with a note" size="lg" onPress={reopen} />}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1 },
    photo: { backgroundColor: colors.inverseSurface, overflow: 'hidden' },
    loading: { marginTop: spacing.xxl },
    empty: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, padding: spacing.xl },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.cardBorder,
      borderRadius: radius.xl,
      borderWidth: 1,
      gap: spacing.xs,
      marginHorizontal: spacing.lg,
      padding: spacing.xl,
    },
    cardOverPhoto: { marginTop: -spacing.xxl },
    header: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between' },
    title: { color: colors.onSurface, flex: 1, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    note: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
    noFood: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, paddingVertical: spacing.md },
    item: {
      alignItems: 'center',
      borderTopColor: colors.outlineVariant,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    itemText: { flex: 1, minWidth: 0 },
    itemName: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
    itemMetaRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
    itemMeta: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
    itemKcal: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] },
    aiBadge: { backgroundColor: colors.aiContainer, borderRadius: 10, justifyContent: 'center', minHeight: 20, paddingHorizontal: spacing.sm },
    aiBadgeText: { color: colors.onAiContainer, fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
    totals: {
      alignItems: 'baseline',
      borderTopColor: colors.outlineVariant,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      justifyContent: 'space-between',
      paddingTop: spacing.md,
    },
    totalKcal: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 22, fontVariant: ['tabular-nums'] },
    totalMacros: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, fontVariant: ['tabular-nums'] },
    topBar: { left: spacing.lg, position: 'absolute' },
    roundButton: {
      alignItems: 'center',
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: 'center',
      width: 44,
    },
    onAurora: { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
    footer: { bottom: 0, gap: spacing.md, left: 0, paddingHorizontal: spacing.lg, position: 'absolute', right: 0 },
  });
