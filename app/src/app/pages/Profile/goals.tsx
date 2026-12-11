import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Droplet, Ruler, Target } from 'lucide-react-native';
import { useGetProfileQuery, useUpdateProfileMutation, type ProfileData } from '@/store/onboarding/profileApi';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { fromKg, toKg, unitSystemFor, type WeightUnit } from '@/store/utils/units';
import { useWeightUnit } from '@/hooks/useWeightUnit';
import { autoWaterGoal, formatWater } from '@/store/utils/water';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import InlineMessage from '@/components/ui/InlineMessage';
import { useFlash } from '@/hooks/useFlash';
import { ACTIVITY, Choices, GOALS, PACES, PageHeader, Section } from '@/components/profile/ProfileUi';
import { spacing } from '@/theme';
import { useFloatingNavInset } from '@/components/FloatingTabBar';

const UNITS = [
  { label: 'Kilograms (kg)', value: 'kg' },
  { label: 'Pounds (lb)', value: 'lb' },
];

const WATER_GOALS = [1500, 2000, 2500, 3000, 3500, 4000];

const shownWeight = (kg: number | undefined, unit: WeightUnit) => (kg ? String(Math.round(fromKg(kg, unit) * 10) / 10) : '');

/** Profile › Body and goals: units, weight, target, goal, activity and pace. Saving updates daily targets. */
export default function ProfileGoals() {
  const navInset = useFloatingNavInset();
  const { data: profile } = useGetProfileQuery();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  // Edits override the saved profile; untouched fields show what's saved.
  const savedUnit = useWeightUnit();
  const [edits, setEdits] = useState<{ unit?: WeightUnit; weight?: string; target?: string; goal?: string; activity?: string; pace?: string; water?: string }>({});
  const edit = (key: Exclude<keyof typeof edits, 'unit'>) => (value: string) => setEdits((current) => ({ ...current, [key]: value }));
  const unit = edits.unit ?? savedUnit;
  // Switching units drops typed weights, so the fields re-show the saved values in the new unit.
  const changeUnit = (next: string) => setEdits(({ weight: _w, target: _t, ...current }) => ({ ...current, unit: next as WeightUnit }));
  const weight = edits.weight ?? shownWeight(toNumber(profile?.weight_kg), unit);
  const targetWeight = edits.target ?? shownWeight(toNumber(profile?.target_weight_kg), unit);
  const goal = edits.goal ?? profile?.goal ?? '';
  const activity = edits.activity ?? profile?.activity_level ?? '';
  const pace = edits.pace ?? profile?.pace ?? '';
  // 'auto' or a goal in ml, as text for the choice chips.
  const savedWater = profile?.water_goal_ml ? String(profile.water_goal_ml) : 'auto';
  const water = edits.water ?? savedWater;
  const autoGoal = autoWaterGoal(toNumber(profile?.weight_kg));
  const waterOptions = [
    { label: `Automatic (${formatWater(autoGoal)})`, value: 'auto' },
    ...WATER_GOALS.map((ml) => ({ label: formatWater(ml), value: String(ml) })),
  ];
  const [errors, setErrors] = useState<{ weight?: string; target?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, flashSaved] = useFlash();

  const save = async () => {
    setSaveError(null);
    const next: typeof errors = {};
    // Validate and save in kg whatever the display unit.
    const w = toKg(toNumber(weight), unit);
    const t = toKg(toNumber(targetWeight), unit);
    const range = unit === 'lb' ? 'between 45 and 880 lb' : 'between 20 and 400 kg';
    if (weight.trim() && (w < 20 || w > 400)) next.weight = `Enter a weight ${range}.`;
    if (targetWeight.trim() && (t < 20 || t > 400)) next.target = `Enter a target ${range}.`;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const changes: Partial<ProfileData> = {};
    // Compare in the shown precision so re-saving an untouched lb value doesn't nudge the stored kg.
    if (weight.trim() && weight !== shownWeight(toNumber(profile?.weight_kg), unit)) changes.weight_kg = w;
    if (targetWeight.trim() && targetWeight !== shownWeight(toNumber(profile?.target_weight_kg), unit)) changes.target_weight_kg = t;
    if (unitSystemFor(unit) !== (profile?.unit_system ?? 'metric')) changes.unit_system = unitSystemFor(unit);
    if (goal && goal !== profile?.goal) changes.goal = goal;
    if (activity && activity !== profile?.activity_level) changes.activity_level = activity;
    if (pace && pace !== profile?.pace) changes.pace = pace;
    if (water !== savedWater) changes.water_goal_ml = water === 'auto' ? null : Number(water);

    // Nothing changed: it's already saved, so say so on the button.
    if (Object.keys(changes).length === 0) {
      flashSaved();
      return;
    }
    try {
      await updateProfile(changes).unwrap();
      flashSaved();
    } catch {
      setSaveError("Couldn't save your goals. Check your connection and try again.");
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]} keyboardShouldPersistTaps="handled">
          <PageHeader title="Body and goals" fallback="/pages/Profile" />

          <Section icon={Ruler} title="Body">
            <Choices label="Weight unit" options={UNITS} value={unit} onChange={changeUnit} />
            <View style={styles.row}>
              <View style={styles.half}>
                <TextField label={`Weight (${unit})`} value={weight} onChangeText={edit('weight')} error={errors.weight} keyboardType="decimal-pad" />
              </View>
              <View style={styles.half}>
                <TextField label={`Target (${unit})`} value={targetWeight} onChangeText={edit('target')} error={errors.target} keyboardType="decimal-pad" />
              </View>
            </View>
          </Section>

          <Section icon={Target} title="Goals" hint="Changing these updates your daily calorie and macro targets.">
            <Choices label="Goal" options={GOALS} value={goal} onChange={edit('goal')} />
            <Choices label="Activity" options={ACTIVITY} value={activity} onChange={edit('activity')} />
            {goal !== 'maintain_weight' && <Choices label="Pace" options={PACES} value={pace} onChange={edit('pace')} />}
          </Section>

          <Section icon={Droplet} title="Water" hint="Automatic follows your weight: about 35 ml per kg.">
            <Choices label="Daily water goal" options={waterOptions} value={water} onChange={edit('water')} />
          </Section>

          <InlineMessage message={saveError} />
          <Button label="Save goals" loadingLabel="Saving…" loading={isLoading} done={saved} doneLabel="Saved" onPress={() => void save()} size="lg" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  fill: { flex: 1 },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
});
