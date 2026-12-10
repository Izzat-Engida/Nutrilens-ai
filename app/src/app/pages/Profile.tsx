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
import { ChevronLeft, LogOut, Ruler, Target, UserRound, type LucideIcon } from 'lucide-react-native';
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi';
import { userInitials } from '@/store/utils/dates';
import TextField from '@/components/ui/TextField';
import Card from '@/components/ui/Card';
import Reveal from '@/components/ui/Reveal';
import PressableScale from '@/components/ui/PressableScale';
import Button from '@/components/ui/Button';
import Snackbar from '@/components/Snackbar';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';
import { useFloatingNavInset } from '@/components/FloatingTabBar';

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

const Choices = ({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (v: string) => void }) => {
  const styles = useThemedStyles(createStyles)
  return (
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
};

/** A titled card grouping related settings. */
const Section = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Icon size={18} color={colors.onPrimaryContainer} />
        </View>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </Card>
  );
};

const Stat = ({ value, label }: { value: string; label: string }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

export default function Profile() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { data: nutrition } = useGetDailyNutritionQuery();
  const navInset = useFloatingNavInset();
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
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]} keyboardShouldPersistTaps="handled">
          <Reveal index={0} style={styles.topBar}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => (router.canGoBack() ? router.back() : router.navigate('/pages/Home'))}
              style={styles.back}
            >
              <ChevronLeft size={24} color={colors.onSurface} />
            </PressableScale>
            <Text style={styles.title} accessibilityRole="header">
              Profile
            </Text>
          </Reveal>

          <Reveal index={1}>
            <Card style={styles.hero}>
              <View style={styles.identity}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{userInitials(user?.first_name, user?.last_name, user?.email)}</Text>
                </View>
                <View style={styles.identityText}>
                  <Text style={styles.heroName} numberOfLines={1}>
                    {name || 'Your name'}
                  </Text>
                  <Text style={styles.heroEmail} numberOfLines={1}>
                    {email}
                  </Text>
                </View>
              </View>
              <View style={styles.stats}>
                <Stat value={nutrition?.calorie_goal ? `${Math.round(toNumber(nutrition.calorie_goal)).toLocaleString()}` : '–'} label="kcal / day" />
                <View style={styles.statDivider} />
                <Stat value={profile?.weight_kg ? `${toNumber(profile.weight_kg).toFixed(1)}` : '–'} label="kg now" />
                <View style={styles.statDivider} />
                <Stat value={profile?.target_weight_kg ? `${toNumber(profile.target_weight_kg).toFixed(1)}` : '–'} label="kg target" />
              </View>
            </Card>
          </Reveal>

          <Reveal index={2}>
            <Section icon={UserRound} title="Your details">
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
            </Section>
          </Reveal>

          <Reveal index={3}>
            <Section icon={Ruler} title="Body">
              <View style={styles.row}>
                <View style={styles.half}>
                  <TextField label="Weight (kg)" value={weight} onChangeText={setWeight} error={errors.weight} keyboardType="decimal-pad" />
                </View>
                <View style={styles.half}>
                  <TextField label="Target (kg)" value={targetWeight} onChangeText={setTargetWeight} error={errors.target} keyboardType="decimal-pad" />
                </View>
              </View>
            </Section>
          </Reveal>

          <Reveal index={4}>
            <Section icon={Target} title="Goals">
              <Text style={styles.sectionHint}>Changing these updates your daily calorie and macro targets.</Text>
              <Choices label="Goal" options={GOALS} value={goal} onChange={setGoal} />
              <Choices label="Activity" options={ACTIVITY} value={activity} onChange={setActivity} />
              {goal !== 'maintain_weight' && <Choices label="Pace" options={PACES} value={pace} onChange={setPace} />}
            </Section>
          </Reveal>

          <Reveal index={5}>
            <Button label="Save changes" loadingLabel="Saving…" loading={saving} onPress={() => void save()} size="lg" />
          </Reveal>

          <Reveal index={6}>
            <Card onPress={signOut} accessibilityLabel="Log out" style={styles.logoutCard}>
              <View style={styles.logoutRow}>
                <LogOut size={20} color={colors.error} />
                <Text style={styles.logoutText}>Log out</Text>
              </View>
            </Card>
          </Reveal>
        </ScrollView>
        <Snackbar message={snack?.message ?? null} tone={snack?.tone} onDismiss={dismissSnack} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  fill: { flex: 1 },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  topBar: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xs },
  back: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
  hero: { gap: spacing.xl },
  identity: { alignItems: 'center', flexDirection: 'row', gap: spacing.lg },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  avatarText: { color: colors.onPrimary, fontFamily: fonts.displayBold, fontSize: 22 },
  identityText: { flex: 1, minWidth: 0 },
  heroName: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 28 },
  heroEmail: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: 2 },
  stats: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: radius.lg,
    flexDirection: 'row',
    paddingVertical: spacing.md,
  },
  stat: { alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: spacing.xs },
  statValue: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 20, fontVariant: ['tabular-nums'], lineHeight: 26 },
  statLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, marginTop: 2 },
  statDivider: { backgroundColor: colors.outlineVariant, marginVertical: spacing.xs, width: 1 },
  section: { gap: spacing.xs },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  sectionTitle: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 18, lineHeight: 24 },
  sectionHint: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  choiceBlock: { marginTop: spacing.lg },
  fieldLabel: { color: colors.onSurface, fontFamily: fonts.semibold, fontSize: 14, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    backgroundColor: colors.surfaceVariant,
    borderColor: colors.surfaceVariant,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  chipSelected: { backgroundColor: colors.primaryContainer, borderColor: colors.primary },
  chipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
  chipTextSelected: { color: colors.onPrimaryContainer, fontFamily: fonts.semibold },
  logoutCard: { paddingVertical: spacing.lg },
  logoutRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, justifyContent: 'center' },
  logoutText: { color: colors.error, fontFamily: fonts.semibold, fontSize: 16 },
});
