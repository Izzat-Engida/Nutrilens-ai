import React, { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react-native'
import { useSignIn } from '@clerk/expo'
import EmailCodeStep from '@/components/auth/EmailCodeStep'
import Logo from '@/components/ui/Logo'
import { clerkErrorMessage } from '@/auth/clerk'
import { elevation, fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Email and password, through Clerk. If Clerk asks to confirm a new device
 * (its "client trust" check), a code goes to the email and the same screen
 * asks for it.
 */
const SignIn = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const { signIn } = useSignIn()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [needsCode, setNeedsCode] = useState(false)

  const finish = async () => {
    const done = await signIn.finalize()
    if (done.error) throw done.error
    router.replace('/')
  }

  const handleSignIn = async () => {
    if (!EMAIL.test(email.trim())) {
      setErrorMessage('Enter an email like name@example.com.')
      return
    }
    if (!password) {
      setErrorMessage('Enter your password.')
      return
    }
    setBusy(true)
    setErrorMessage(null)
    try {
      const result = await signIn.password({ emailAddress: email.trim(), password })
      if (result.error) throw result.error
      if (signIn.status === 'complete') {
        await finish()
      } else if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
        const sent = await signIn.mfa.sendEmailCode()
        if (sent.error) throw sent.error
        setNeedsCode(true)
      } else {
        setErrorMessage("Couldn't finish signing in. Try again, or continue with Google.")
      }
    } catch (error) {
      setErrorMessage(clerkErrorMessage(error, "Couldn't sign you in. Check your connection and try again."))
    } finally {
      setBusy(false)
    }
  }

  if (needsCode) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <EmailCodeStep
            title="Confirm it's you"
            email={email.trim()}
            backLabel="Back to sign in"
            onBack={() => setNeedsCode(false)}
            onVerify={async (code) => {
              try {
                const result = await signIn.mfa.verifyEmailCode({ code })
                if (result.error) throw result.error
                await finish()
                return null
              } catch (error) {
                return clerkErrorMessage(error, "Couldn't check the code. Try again.")
              }
            }}
            onResend={async () => {
              const sent = await signIn.mfa.sendEmailCode()
              return sent.error ? clerkErrorMessage(sent.error, "Couldn't send a new code.") : null
            }}
          />
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.brandRow}>
            <Logo size={48} />
            <Text style={styles.brandText}>NutriLens</Text>
          </View>
          <View>
            <Text style={styles.title} accessibilityRole="header">
              Welcome back
            </Text>
            <Text style={styles.subtitle}>Sign in to continue your health journey</Text>
            <View style={{ marginTop: 30 }}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputWrapper}>
                <Mail size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  accessibilityLabel="Email"
                  placeholder="you@example.com"
                  onChangeText={setEmail}
                  value={email}
                  placeholderTextColor={colors.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  style={styles.input}
                />
              </View>

              <Text style={[styles.label, { marginTop: 20 }]}>Password</Text>
              <View style={styles.inputWrapper}>
                <Lock size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  accessibilityLabel="Password"
                  placeholder="*******"
                  onChangeText={setPassword}
                  value={password}
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  autoComplete="current-password"
                  returnKeyType="go"
                  onSubmitEditing={() => void handleSignIn()}
                  style={styles.input}
                />
                <TouchableOpacity accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} accessibilityRole="button" hitSlop={15} onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff size={18} color={colors.onSurfaceVariant} /> : <Eye size={18} color={colors.onSurfaceVariant} />}
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={{ alignSelf: 'flex-end', marginTop: 10 }} onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Forgot password?</Text>
              </TouchableOpacity>
            </View>
            {errorMessage && (
              <Text accessibilityLiveRegion="polite" style={styles.errorText}>
                {errorMessage}
              </Text>
            )}
            <TouchableOpacity activeOpacity={0.8} onPress={() => void handleSignIn()} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }}>
              <View style={styles.signInButton}>
                <Text style={styles.signInText}>{busy ? 'Signing in…' : 'Sign in'}</Text>
                <ArrowRight size={22} color={colors.onPrimary} style={{ marginLeft: 8 }} />
              </View>
            </TouchableOpacity>
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New to NutriLens? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/sign-up')}>
                <Text style={styles.footerLink}>Create account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default SignIn

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: 'transparent', padding: 16 },
    scroll: { flexGrow: 1, paddingTop: 48 },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 50 },
    brandText: { fontSize: 20, fontFamily: fonts.displayBold, color: colors.onSurface },
    title: { fontSize: 32, lineHeight: 40, fontFamily: fonts.displayBold, color: colors.onSurface },
    subtitle: { fontFamily: fonts.regular, fontSize: 18, color: colors.onSurfaceVariant },
    label: { fontSize: 12, fontFamily: fonts.semibold, color: colors.onSurfaceVariant, marginBottom: 8 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 30, paddingHorizontal: 16, height: 55 },
    icon: { marginRight: 10 },
    input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.onSurface },
    signInButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 50,
      marginTop: 20,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
      ...elevation.level3,
    },
    signInText: { color: colors.onPrimary, fontSize: 18, fontFamily: fonts.bold },
    errorText: { color: colors.error, fontFamily: fonts.regular, fontSize: 14, marginTop: 12, textAlign: 'center' },
    footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
    footerText: { fontFamily: fonts.regular, fontSize: 15, color: colors.onSurfaceVariant },
    footerLink: { fontSize: 15, color: colors.primary, fontFamily: fonts.bold },
  })
