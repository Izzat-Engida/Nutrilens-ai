import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useSignIn } from '@clerk/expo';
import EmailCodeStep from '@/components/auth/EmailCodeStep';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import { clerkErrorMessage } from '@/auth/clerk';
import { fonts, spacing, useThemedStyles, type ThemeColors } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Reset a forgotten password through Clerk: the email gets a 6-digit code;
 * the code and a new password together set it and sign the person in.
 */
export default function ForgotPassword() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { signIn } = useSignIn();
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [codeSent, setCodeSent] = useState(false);

  const sendCode = async (): Promise<string | null> => {
    const created = await signIn.create({ identifier: email.trim() });
    if (created.error) return clerkErrorMessage(created.error, "Couldn't send the code. Try again.");
    const sent = await signIn.resetPasswordEmailCode.sendCode();
    return sent.error ? clerkErrorMessage(sent.error, "Couldn't send the code. Try again.") : null;
  };

  const submit = async () => {
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter an email like name@example.com.');
      return;
    }
    setBusy(true);
    setError(null);
    const problem = await sendCode();
    setBusy(false);
    if (problem) setError(problem);
    else setCodeSent(true);
  };

  const reset = async (code: string): Promise<string | null> => {
    if (newPassword.length < 8) return 'Use at least 8 characters for your new password.';
    try {
      const verified = await signIn.resetPasswordEmailCode.verifyCode({ code });
      if (verified.error) throw verified.error;
      const saved = await signIn.resetPasswordEmailCode.submitPassword({ password: newPassword, signOutOfOtherSessions: true });
      if (saved.error) throw saved.error;
      if (signIn.status !== 'complete') return "Your password is changed. Sign in with it.";
      const done = await signIn.finalize();
      if (done.error) throw done.error;
      router.replace('/');
      return null;
    } catch (err) {
      return clerkErrorMessage(err, "Couldn't reset your password. Try again.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {codeSent ? (
            <EmailCodeStep
              title="Choose a new password"
              email={email.trim()}
              submitLabel="Save new password"
              backLabel="Use a different email"
              onBack={() => setCodeSent(false)}
              onVerify={reset}
              onResend={sendCode}
            >
              <TextField
                label="New password"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="At least 8 characters"
                secureTextEntry
                autoComplete="new-password"
              />
            </EmailCodeStep>
          ) : (
            <>
              <Text style={styles.title}>Reset your password</Text>
              <Text style={styles.subtitle}>Enter the email you signed up with and we&apos;ll send you a 6-digit code.</Text>
              <TextField
                label="Email"
                value={email}
                onChangeText={setEmail}
                error={error}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="send"
                onSubmitEditing={() => void submit()}
              />
              <Button label="Send code" loading={busy} loadingLabel="Sending…" onPress={() => void submit()} size="lg" style={styles.button} />
              <Button label="Back to sign in" variant="text" onPress={() => router.back()} style={styles.secondary} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent' },
    fill: { flex: 1 },
    content: { padding: spacing.xxl, paddingTop: 64 },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, marginTop: spacing.sm },
    button: { marginTop: spacing.xxl },
    secondary: { marginTop: spacing.sm },
  });
