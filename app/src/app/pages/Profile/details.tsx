import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserRound } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setUser } from '@/store/auth/authSlice';
import { useUpdateAccountMutation } from '@/store/auth/authApi';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import Snackbar from '@/components/Snackbar';
import { PageHeader, Section } from '@/components/profile/ProfileUi';
import { spacing } from '@/theme';
import { useFloatingNavInset } from '@/components/FloatingTabBar';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Profile › Your details: name and email. */
export default function ProfileDetails() {
  const navInset = useFloatingNavInset();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [updateAccount, { isLoading }] = useUpdateAccountMutation();

  const [name, setName] = useState(`${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim());
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [snack, setSnack] = useState<{ message: string; tone: 'default' | 'error' } | null>(null);
  const dismissSnack = useCallback(() => setSnack(null), []);

  const save = async () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter your name.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter an email like name@example.com.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const response = await updateAccount({ full_name: name.trim(), email: email.trim() }).unwrap();
      const parts = response.user.full_name.trim().split(/\s+/);
      dispatch(setUser({ id: response.user.id, first_name: parts[0] ?? '', last_name: parts.slice(1).join(' '), email: response.user.email }));
      setSnack({ message: 'Details saved.', tone: 'default' });
    } catch {
      setSnack({ message: "Couldn't save your details. Check your connection and try again.", tone: 'error' });
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: navInset }]} keyboardShouldPersistTaps="handled">
          <PageHeader title="Your details" fallback="/pages/Profile" />
          <Section icon={UserRound} title="Account">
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
          <Button label="Save details" loadingLabel="Saving…" loading={isLoading} onPress={() => void save()} size="lg" />
        </ScrollView>
        <Snackbar message={snack?.message ?? null} tone={snack?.tone} onDismiss={dismissSnack} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  fill: { flex: 1 },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
});
