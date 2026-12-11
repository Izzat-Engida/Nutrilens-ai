import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, LogOut, Target, UserRound, type LucideIcon } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import { useGetProfileQuery } from '@/store/onboarding/profileApi';
import { useSignOut } from '@/hooks/useSignOut';
import { useGetDailyNutritionQuery } from '@/store/nutrition/nutritionApi';
import { toNumber } from '@/store/utils/nutritionEstimate';
import { userInitials } from '@/store/utils/dates';
import { formatWeight } from '@/store/utils/units';
import { useWeightUnit } from '@/hooks/useWeightUnit';
import Card from '@/components/ui/Card';
import ConfirmSheet from '@/components/ConfirmSheet';
import Reveal from '@/components/ui/Reveal';
import PressableScale from '@/components/ui/PressableScale';
import { GOALS, PageHeader, labelFor } from '@/components/profile/ProfileUi';
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';
import { useFloatingNavInset } from '@/components/FloatingTabBar';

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

/** One tappable row that opens a sub-page. */
const MenuRow = ({ icon: Icon, title, detail, onPress, divider }: { icon: LucideIcon; title: string; detail: string; onPress: () => void; divider?: boolean }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.menuRow, divider && styles.menuDivider]}
    >
      <View style={styles.menuIcon}>
        <Icon size={18} color={colors.onPrimaryContainer} />
      </View>
      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuDetail} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <ChevronRight size={20} color={colors.onSurfaceVariant} />
    </PressableScale>
  );
};

/** Profile hub: who you are and your targets at a glance; editing lives on sub-pages. */
export default function Profile() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const navInset = useFloatingNavInset();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const { data: profile } = useGetProfileQuery();
  const { data: nutrition } = useGetDailyNutritionQuery();
  const unit = useWeightUnit();

  const fullName = `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim();
  const goalLabel = labelFor(GOALS, profile?.goal);
  const target = profile?.target_weight_kg ? `target ${formatWeight(toNumber(profile.target_weight_kg), unit)}` : undefined;
  const goalsDetail = [goalLabel, target].filter(Boolean).join(', ') || 'Set your goal and activity';

  const signOutNow = useSignOut();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const signOut = () => setConfirmingSignOut(true);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]}>
        <Reveal index={0}>
          <PageHeader title="Profile" />
        </Reveal>

        <Reveal index={1}>
          <Card style={styles.hero}>
            <View style={styles.identity}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userInitials(user?.first_name, user?.last_name, user?.email)}</Text>
              </View>
              <View style={styles.identityText}>
                <Text style={styles.heroName} numberOfLines={1}>
                  {fullName || 'Your name'}
                </Text>
                <Text style={styles.heroEmail} numberOfLines={1}>
                  {user?.email}
                </Text>
              </View>
            </View>
            <View style={styles.stats}>
              <Stat value={nutrition?.calorie_goal ? `${Math.round(toNumber(nutrition.calorie_goal)).toLocaleString()}` : '–'} label="kcal / day" />
              <View style={styles.statDivider} />
              <Stat value={profile?.weight_kg ? formatWeight(toNumber(profile.weight_kg), unit, { withUnit: false }) : '–'} label={`${unit} now`} />
              <View style={styles.statDivider} />
              <Stat value={profile?.target_weight_kg ? formatWeight(toNumber(profile.target_weight_kg), unit, { withUnit: false }) : '–'} label={`${unit} target`} />
            </View>
          </Card>
        </Reveal>

        <Reveal index={2}>
          <Card style={styles.menu}>
            <MenuRow icon={UserRound} title="Your details" detail={user?.email || 'Name and email'} onPress={() => router.push('/pages/Profile/details')} />
            <MenuRow icon={Target} title="Body and goals" detail={goalsDetail} onPress={() => router.push('/pages/Profile/goals')} divider />
          </Card>
        </Reveal>

        <Reveal index={3}>
          <Card onPress={signOut} accessibilityLabel="Log out" style={styles.logoutCard}>
            <View style={styles.logoutRow}>
              <LogOut size={20} color={colors.error} />
              <Text style={styles.logoutText}>Log out</Text>
            </View>
          </Card>
        </Reveal>
      </ScrollView>
      <ConfirmSheet
        visible={confirmingSignOut}
        title="Log out?"
        message="You will need to sign in again to see your meals."
        confirmLabel="Log out"
        destructive
        onConfirm={() => {
          setConfirmingSignOut(false);
          signOutNow();
        }}
        onCancel={() => setConfirmingSignOut(false)}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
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
  menu: { paddingVertical: spacing.xs },
  menuRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 72 },
  menuDivider: { borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth },
  menuIcon: {
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  menuText: { flex: 1, minWidth: 0 },
  menuTitle: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22 },
  menuDetail: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  logoutCard: { paddingVertical: spacing.lg },
  logoutRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, justifyContent: 'center' },
  logoutText: { color: colors.error, fontFamily: fonts.semibold, fontSize: 16 },
});
