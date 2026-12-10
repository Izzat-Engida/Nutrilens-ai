import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { useConfirmPasswordResetMutation } from '@/store/auth/authApi';
import { describeApiError } from '@/store/utils/errors';
import TextField from '@/components/ui/TextField';
import Button from '@/components/ui/Button';
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

/**
 * Where the password reset email links to: /reset-password?token=…
 * Sets a new password with the token; the server signs every device out.
 */
export default function ResetPassword() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [confirmReset, { isLoading }] = useConfirmPasswordResetMutation();

  const toSignIn = () => router.replace('/(auth)/sign-in');
  const newLink = () => router.replace('/(auth)/forgot-password');

  const submit = async () => {
    if (password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    if (password !== confirmation) {
      setError("The two passwords don't match.");
      return;
    }
    setError(null);
    try {
      await confirmReset({ token: token ?? '', password, password_confirmation: confirmation }).unwrap();
      setDone(true);
    } catch (err) {
      const message = describeApiError(err, "Couldn't update your password. Try again.");
      // A used or expired link can't be fixed by retyping: say so, offer a new link.
      if (err && typeof err === 'object' && 'data' in err && (err.data as Record<string, unknown>)?.token) {
        setLinkError(message);
      } else {
        setError(message);
      }
    }
  };

  const eye = (
    <TouchableOpacity
      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
      accessibilityRole="button"
      hitSlop={15}
      onPress={() => setShowPassword(!showPassword)}
    >
      {showPassword ? (
        <EyeOff size={18} color={colors.onSurfaceVariant} />
      ) : (
        <Eye size={18} color={colors.onSurfaceVariant} />
      )}
    </TouchableOpacity>
  );

  let body: React.ReactNode;
  if (done) {
    body = (
      <>
        <Text style={styles.title}>Password updated</Text>
        <Text style={styles.subtitle}>Sign in with your new password. Other devices have been signed out.</Text>
        <Button label="Sign in" onPress={toSignIn} size="lg" style={styles.button} />
      </>
    );
  } else if (!token || linkError) {
    body = (
      <>
        <Text style={styles.title}>This link doesn&apos;t work</Text>
        <Text style={styles.subtitle}>
          {linkError ?? 'The reset link is incomplete. Open it again from the email, or ask for a new one.'}
        </Text>
        <Button label="Send a new link" onPress={newLink} size="lg" style={styles.button} />
        <Button label="Back to sign in" variant="text" onPress={toSignIn} style={styles.secondary} />
      </>
    );
  } else {
    body = (
      <>
        <Text style={styles.title}>Choose a new password</Text>
        <Text style={styles.subtitle}>Use at least 8 characters.</Text>
        <TextField
          label="New password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          trailing={eye}
          returnKeyType="next"
        />
        <TextField
          label="Confirm new password"
          value={confirmation}
          onChangeText={setConfirmation}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          error={error}
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
        />
        <Button label="Update password" loading={isLoading} loadingLabel="Updating…" onPress={() => void submit()} size="lg" style={styles.button} />
        <Button label="Back to sign in" variant="text" onPress={toSignIn} style={styles.secondary} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  fill: { flex: 1 },
  content: { padding: spacing.xxl, paddingTop: 64, gap: spacing.md },
  title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 36 },
  subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  button: { marginTop: spacing.lg },
  secondary: { marginTop: spacing.xs },
});
