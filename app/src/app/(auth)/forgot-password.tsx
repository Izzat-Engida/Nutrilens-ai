import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useRequestPasswordResetMutation } from '@/store/auth/authApi';
import { describeApiError } from '@/store/utils/errors';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import { fonts, spacing, useThemedStyles, type ThemeColors } from '@/theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [requestReset, { isLoading }] = useRequestPasswordResetMutation();

  const submit = async () => {
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError('Enter an email like name@example.com.');
      return;
    }
    setError(null);
    try {
      await requestReset({ email: value }).unwrap();
      setSentTo(value);
    } catch (err) {
      setError(describeApiError(err, "Couldn't send the reset link. Try again."));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Reset your password</Text>
          {sentTo ? (
            <>
              <Text style={styles.subtitle}>
                If there&apos;s an account for {sentTo}, a reset link is on its way. Check your inbox and spam folder.
              </Text>
              <Button label="Back to sign in" onPress={() => router.back()} size="lg" style={styles.button} />
              <Button label="Use a different email" variant="text" onPress={() => setSentTo(null)} style={styles.secondary} />
            </>
          ) : (
            <>
              <Text style={styles.subtitle}>Enter the email you signed up with and we&apos;ll send you a reset link.</Text>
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
              <Button label="Send reset link" loading={isLoading} loadingLabel="Sending…" onPress={() => void submit()} size="lg" style={styles.button} />
              <Button label="Back to sign in" variant="text" onPress={() => router.back()} style={styles.secondary} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  fill: { flex: 1 },
  content: { padding: spacing.xxl, paddingTop: 64 },
  title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
  subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, marginTop: spacing.sm },
  button: { marginTop: spacing.xxl },
  secondary: { marginTop: spacing.sm },
});
