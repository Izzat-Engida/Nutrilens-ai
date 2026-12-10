import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Minus, Plus } from 'lucide-react-native';
import { useCreateWeightEntryMutation, useGetWeightProgressQuery } from '@/store/tracking/trackingApi';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { fromKg, toKg } from '@/store/utils/units';
import { useWeightUnit } from '@/hooks/useWeightUnit';
import Button from '@/components/ui/Button';
import PressableScale from '@/components/ui/PressableScale';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

type LogWeightSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Called after a successful save with the saved weight in kg. */
  onSaved?: (kg: number) => void;
};

const STEP = 0.1;
const round1 = (value: number) => Math.round(value * 10) / 10;

/** Bottom sheet to record today's weight, starting from the last weigh-in. Typed in the user's unit, saved in kg. */
const LogWeightSheet = ({ visible, onClose, onSaved }: LogWeightSheetProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const unit = useWeightUnit();
  const { data: progress } = useGetWeightProgressQuery();
  const [createEntry, { isLoading }] = useCreateWeightEntryMutation();
  const lastKg = toNumber(progress?.current_weight);
  // null = untouched, so the field shows the last weigh-in.
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shown = text ?? (lastKg ? round1(fromKg(lastKg, unit)).toFixed(1) : '');
  const value = toNumber(shown);
  const min = unit === 'lb' ? 45 : 20;
  const max = unit === 'lb' ? 880 : 400;

  const close = () => {
    setText(null);
    setError(null);
    onClose();
  };

  const nudge = (delta: number) => {
    setError(null);
    setText(round1(Math.min(max, Math.max(min, (value || 0) + delta))).toFixed(1));
  };

  const save = async () => {
    if (!value || value < min || value > max) {
      setError(`Enter a weight between ${min} and ${max} ${unit}.`);
      return;
    }
    const kg = toKg(value, unit);
    try {
      await createEntry({ weight_kg: kg }).unwrap();
      onSaved?.(kg);
      close();
    } catch {
      setError("Couldn't save your weight. Check your connection and try again.");
    }
  };

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={close}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            Log weight
          </Text>
          <Text style={styles.subtitle}>{lastKg ? `Last weigh-in ${round1(fromKg(lastKg, unit)).toFixed(1)} ${unit}` : 'Your first weigh-in'}</Text>

          <View style={styles.row}>
            <PressableScale accessibilityRole="button" accessibilityLabel={`Less, by ${STEP} ${unit}`} onPress={() => nudge(-STEP)} scaleTo={0.9} style={styles.stepButton}>
              <Minus size={22} color={colors.onSurface} />
            </PressableScale>
            <View style={styles.valueBox}>
              <TextInput
                accessibilityLabel={`Weight in ${unit === 'kg' ? 'kilograms' : 'pounds'}`}
                value={shown}
                onChangeText={(next) => {
                  setError(null);
                  setText(next.replace(',', '.'));
                }}
                keyboardType="decimal-pad"
                selectTextOnFocus
                style={styles.input}
                maxLength={5}
              />
              <Text style={styles.unit}>{unit}</Text>
            </View>
            <PressableScale accessibilityRole="button" accessibilityLabel={`More, by ${STEP} ${unit}`} onPress={() => nudge(STEP)} scaleTo={0.9} style={styles.stepButton}>
              <Plus size={22} color={colors.onSurface} />
            </PressableScale>
          </View>

          {error && (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {error}
            </Text>
          )}

          <Button label="Save weight" loadingLabel="Saving…" loading={isLoading} onPress={() => void save()} size="lg" />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default LogWeightSheet;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      gap: spacing.sm,
      paddingHorizontal: spacing.xxl,
      paddingTop: spacing.md,
    },
    handle: { alignSelf: 'center', backgroundColor: colors.outline, borderRadius: 2, height: 4, marginBottom: spacing.sm, width: 40 },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
    row: { alignItems: 'center', flexDirection: 'row', gap: spacing.lg, justifyContent: 'center', marginVertical: spacing.xl },
    stepButton: {
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 28,
      height: 56,
      justifyContent: 'center',
      width: 56,
    },
    valueBox: { alignItems: 'baseline', flexDirection: 'row', gap: spacing.xs, justifyContent: 'center', minWidth: 140 },
    input: {
      color: colors.onSurface,
      fontFamily: fonts.displayBold,
      fontSize: 44,
      fontVariant: ['tabular-nums'],
      minWidth: 100,
      padding: 0,
      textAlign: 'center',
    },
    unit: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 18 },
    error: { color: colors.error, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm, textAlign: 'center' },
  });
