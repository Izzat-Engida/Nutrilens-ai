import { View, Text,  StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native'
import React, { useState } from 'react'
import { Sparkles, Lock, Eye, EyeOff, Mail, ArrowRight, User, Check } from "lucide-react-native";
import { useRouter } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context";
import { useDispatch } from 'react-redux';
import { useLoginMutation, useSignupMutation } from '@/store/auth/authApi';
import { setCredentials } from '@/store/auth/authSlice';
import { clearOnboarding } from '@/store/onboarding/onboardingSlice';
import { describeApiError } from '@/store/utils/errors';
import { ActivityIndicator } from 'react-native';
import { colors, elevation, fonts } from '@/theme'

const Signup = () => {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)



  const [signup]=useSignupMutation();
  const [login] = useLoginMutation();
  const dispatch = useDispatch();
  const validate = () => {
    if (!fullName.trim()) return 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter an email like name@example.com.'
    if (password.length < 8) return 'Use at least 8 characters for your password.'
    if (password !== confirmPassword) return "The two passwords don't match."
    return null
  }

  const handleSignup = async () => {
    const problem = validate()
    setErrorMessage(problem)
    if (problem || submitting) return
    setSubmitting(true)
    try{
      await signup({
        full_name:fullName.trim(),
        email:email.trim(),
        password,
      }).unwrap();

      const loginResponse = await login({ email: email.trim(), password }).unwrap();
      dispatch(setCredentials({
        accessToken: loginResponse.tokens.access,
        refreshToken: loginResponse.tokens.refresh,
        user: loginResponse.user,
      }));
      // New accounts have no profile yet: set goals before the dashboard.
      dispatch(clearOnboarding());
      router.replace('/(onboarding)/Goals');
    }catch(error){
      setErrorMessage(describeApiError(error, "Couldn't create your account. Check your details and try again."));
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandRow}>
            <View style={styles.logoCircle}>
              <Sparkles size={20} color={colors.onPrimary} />
            </View>
            <Text style={styles.brandText}>NutriLens</Text>
          </View>

          <View>
            <Text style={{ fontSize: 32, lineHeight: 40, fontFamily: fonts.bold, color: colors.onSurface }}>Create account</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 18, color: colors.onSurfaceVariant }}>Start your health journey today</Text>

            <View style={{ marginTop: 30 }}>
              {/* Full Name */}
              <Text style={styles.label}>Full name</Text>
              <View style={styles.inputWrapper}>
                <User size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  placeholder="John Doe"
                  onChangeText={setFullName}
                  value={fullName}
                  placeholderTextColor={colors.placeholder}
                  style={styles.input}
                />
              </View>

              {/* Email */}
              <Text style={[styles.label, { marginTop: 20 }]}>Email</Text>
              <View style={styles.inputWrapper}>
                <Mail size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  placeholder="test@example.com"
                  onChangeText={setEmail}
                  value={email}
                  placeholderTextColor={colors.placeholder}
                  keyboardType='email-address'
                  autoCapitalize='none'
                  style={styles.input}
                />
              </View>

              {/* Password */}
              <Text style={[styles.label, { marginTop: 20 }]}>Password</Text>
              <View style={styles.inputWrapper}>
                <Lock size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  placeholder="*******"
                  onChangeText={setPassword}
                  value={password}
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  style={styles.input}
                />
                <TouchableOpacity accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} accessibilityRole="button" hitSlop={15} onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? (
                    <EyeOff size={18} color={colors.onSurfaceVariant} />
                  ) : (
                    <Eye size={18} color={colors.onSurfaceVariant} />
                  )}
                </TouchableOpacity>
              </View>

              {/* Confirm Password */}
              <Text style={[styles.label, { marginTop: 20 }]}>Confirm password</Text>
              <View style={styles.inputWrapper}>
                <Lock size={18} color={colors.onSurfaceVariant} style={styles.icon} />
                <TextInput
                  placeholder="*******"
                  onChangeText={setConfirmPassword}
                  value={confirmPassword}
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showConfirmPassword}
                  style={styles.input}
                />
                <TouchableOpacity accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'} accessibilityRole="button" hitSlop={15} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  {showConfirmPassword ? (
                    <EyeOff size={18} color={colors.onSurfaceVariant} />
                  ) : (
                    <Eye size={18} color={colors.onSurfaceVariant} />
                  )}
                </TouchableOpacity>
              </View>

              {/* Terms checkbox */}
              <TouchableOpacity
                style={styles.termsRow}
                activeOpacity={0.7}
                onPress={() => setAgreed(!agreed)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
              >
                <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                  {agreed && <Check size={14} color={colors.onPrimary} />}
                </View>
                <Text style={styles.termsText}>
                  I agree to the{" "}
                  <Text style={styles.termsLink}>Terms of Service</Text>
                  {" "}and{" "}
                  <Text style={styles.termsLink}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>
            </View>

            {errorMessage && <Text accessibilityLiveRegion="polite" style={styles.errorText}>{errorMessage}</Text>}
            {/* Sign up button */}
            <TouchableOpacity activeOpacity={0.8} onPress={handleSignup} disabled={!agreed || submitting} accessibilityRole="button" accessibilityState={{ disabled: !agreed || submitting, busy: submitting }}>
              <View style={[styles.signInButton, (!agreed || submitting) && styles.signInButtonDisabled]}>
                {submitting && <ActivityIndicator color={colors.onPrimary} style={{ marginRight: 8 }} />}
                <Text style={styles.signInText}>{submitting ? 'Creating account…' : 'Create account'}</Text>
                <ArrowRight size={22} color={colors.onPrimary} style={{ marginLeft: 8 }} />
              </View>
            </TouchableOpacity>

            <View>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => {
                  router.push('/(auth)/sign-in')
                }}>
                  <Text style={styles.footerLink}>Sign in</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default Signup

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 16,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 30,
    marginTop: 10,
  },
  logoCircle: {
    width: 50,
    height: 50,
    borderRadius: 50,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  brandText: {
    fontSize: 20,
    fontFamily: fonts.bold,
    color: colors.onSurface,
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.onSurfaceVariant,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: 30,
    paddingHorizontal: 16,
    height: 55,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: fonts.regular, fontSize: 16,
    color: colors.onSurface,
  },
  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 18,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.outline,
    marginRight: 10,
    marginTop: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  termsText: {
    fontFamily: fonts.regular, fontSize: 14,
    color: colors.onSurfaceVariant,
    flex: 1,
    lineHeight: 20,
  },
  termsLink: {
    color: colors.primary,
    fontFamily: fonts.semibold,
  },
  signInButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 50,
    marginTop: 20,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    ...elevation.level3,
  },
  signInButtonDisabled: {
    backgroundColor: colors.primaryContainer,
    ...elevation.level1,
  },
  signInText: {
    color: colors.onPrimary,
    fontSize: 18,
    fontFamily: fonts.bold,
  },
  errorText: {
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 16,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  footerText: {
    fontFamily: fonts.regular, fontSize: 15,
    color: colors.onSurfaceVariant,
  },
  footerLink: {
    fontSize: 15,
    color: colors.primary,
    fontFamily: fonts.bold,
  },
})
