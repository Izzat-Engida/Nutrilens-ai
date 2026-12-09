import React, { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logout, setUser } from '@/store/auth/authSlice';
import { useGetProfileQuery, useUpdateProfileMutation, type ProfileData } from '@/store/onboarding/profileApi';
import { useUpdateAccountMutation } from '@/store/auth/authApi';
import { clearOnboarding } from '@/store/onboarding/onboardingSlice';
import { toNumber } from '@/store/utils/nutritionEstimate';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import Snackbar from '@/components/Snackbar';
import { colors, fonts, radius, spacing } from '@/theme';

type Option = { label: string; value: string };

const GOALS: Option[] = [
  { label: 'Lose weight', value: 'lose_weight' },
  { label: 'Maintain', value: 'maintain_weight' },
  { label: 'Gain weight', value: 'gain_weight' },
  { label: 'Build muscle', value: 'build_muscle' },
];
const ACTIVITY: Option[] = [
  { label: 'Sedentary', value: 'sedentary' },
  { label: 'Lightly active', value: 'lightly_active' },
  { label: 'Active', value: 'active' },
  { label: 'Very active', value: 'very_active' },
];
const PACES: Option[] = [
  { label: 'Easy', value: 'Easy' },
  { label: 'Steady', value: 'Steady' },
  { label: 'Fast', value: 'Fast' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Choices = ({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (v: string) => void }) => (
  <View style={styles.choiceBlock}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.chipRow} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            hitSlop={4}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

export default function Profile() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { data: profile } = useGetProfileQuery();
  const [updateProfile, { isLoading: savingProfile }] = useUpdateProfileMutation();
  const [updateAccount, { isLoading: savingAccount }] = useUpdateAccountMutation();

  const [name, setName] = useState(`${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim());
  const [email, setEmail] = useState(user?.email ?? '');
  const [weight, setWeight] = useState('');
  const [targetWeight, setTargetWeight] = useState('');
  const [goal, setGoal] = useState('');
  const [activity, setActivity] = useState('');
  const [pace, setPace] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; weight?: string; target?: string }>({});
  const [snack, setSnack] = useState<{ message: string; tone: 'default' | 'error' } | null>(null);
  const dismissSnack = useCallback(() => setSnack(null), []);

  // Fill the form once the saved profile arrives.
  useEffect(() => {
    if (!profile) return;
    setWeight((current) => current || String(profile.weight_kg ?? ''));
    setTargetWeight((current) => current || String(profile.target_weight_kg ?? ''));
    setGoal((current) => current || profile.goal);
    setActivity((current) => current || profile.activity_level);
    setPace((current) => current || profile.pace);
  }, [profile]);

  const saving = savingProfile || savingAccount;

  const validate = () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter your name.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter an email like name@example.com.';
    const w = toNumber(weight);
    if (weight.trim() && (w < 20 || w > 400)) next.weight = 'Enter a weight between 20 and 400 kg.';
    const t = toNumber(targetWeight);
    if (targetWeight.trim() && (t < 20 || t > 400)) next.target = 'Enter a target between 20 and 400 kg.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    try {
      const response = await updateAccount({ full_name: name.trim(), email: email.trim() }).unwrap();
      const parts = response.user.full_name.trim().split(/\s+/);
      dispatch(setUser({ id: response.user.id, first_name: parts[0] ?? '', last_name: parts.slice(1).join(' '), email: response.user.email }));

      const changes: Partial<ProfileData> = {};
      if (weight.trim() && toNumber(weight) !== profile?.weight_kg) changes.weight_kg = toNumber(weight);
      if (targetWeight.trim() && toNumber(targetWeight) !== profile?.target_weight_kg) changes.target_weight_kg = toNumber(targetWeight);
      if (goal && goal !== profile?.goal) changes.goal = goal;
      if (activity && activity !== profile?.activity_level) changes.activity_level = activity;
      if (pace && pace !== profile?.pace) changes.pace = pace;
      if (Object.keys(changes).length > 0) await updateProfile(changes).unwrap();

      setSnack({ message: 'Profile saved. Your daily targets are updated.', tone: 'default' });
    } catch {
      setSnack({ message: "Couldn't save your profile. Check your connection and try again.", tone: 'error' });
    }
  };

  const signOut = () =>
    Alert.alert('Log out?', 'You will need to sign in again to see your meals.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          dispatch(clearOnboarding());
          dispatch(logout());
          router.replace('/(auth)/sign-in');
        },
      },
    ]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>Your details and goals. Changing your goals updates your daily targets.</Text>

          <Text style={styles.sectionTitle}>Your details</Text>
          <TextField label="Full name" value={name} onChangeText={setName} error={errors.name} autoComplete="name" />
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <Text style={styles.sectionTitle}>Body</Text>
          <View style={styles.row}>
            <View style={styles.half}>
              <TextField label="Weight (kg)" value={weight} onChangeText={setWeight} error={errors.weight} keyboardType="decimal-pad" />
            </View>
            <View style={styles.half}>
              <TextField label="Target (kg)" value={targetWeight} onChangeText={setTargetWeight} error={errors.target} keyboardType="decimal-pad" />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Goals</Text>
          <Choices label="Goal" options={GOALS} value={goal} onChange={setGoal} />
          <Choices label="Activity" options={ACTIVITY} value={activity} onChange={setActivity} />
          {goal !== 'maintain_weight' && <Choices label="Pace" options={PACES} value={pace} onChange={setPace} />}

          <Button label="Save changes" loadingLabel="Saving…" loading={saving} onPress={() => void save()} size="lg" style={styles.save} />
          <Button label="Log out" variant="danger" onPress={signOut} style={styles.logout} />
        </ScrollView>
        <Snackbar message={snack?.message ?? null} tone={snack?.tone} onDismiss={dismissSnack} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  content: { padding: spacing.xxl, paddingBottom: spacing.xxxl },
  title: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 28, lineHeight: 36 },
  subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, marginTop: spacing.xs },
  sectionTitle: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 18, lineHeight: 26, marginTop: spacing.xxxl },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  choiceBlock: { marginTop: spacing.lg },
  fieldLabel: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.outline,
    borderRadius: radius.sm,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 14,
  },
  chipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
  chipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
  chipTextSelected: { color: colors.onPrimaryContainer, fontFamily: fonts.semibold },
  save: { marginTop: spacing.xxxl },
  logout: { marginTop: spacing.md },
});
