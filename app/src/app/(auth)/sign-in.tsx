import { View, Text,StyleSheet,TextInput,TouchableOpacity, KeyboardAvoidingView,Platform ,ScrollView} from 'react-native'
import React,{useState} from 'react'
import { Sparkles,Lock,Eye,EyeOff,Mail,ArrowRight } from "lucide-react-native";
import {useRouter} from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context";
import { useLoginMutation } from '@/store/auth/authApi';
import { useDispatch } from 'react-redux';
import { setCredentials } from '@/store/auth/authSlice';
import { clearOnboarding } from '@/store/onboarding/onboardingSlice';
import { useLazyGetProfileQuery } from '@/store/onboarding/profileApi';
import { describeApiError, errorStatus } from '@/store/utils/errors';
import { colors, elevation, fonts } from '@/theme'
const SignIN = () => {
  const router=useRouter()
  const [email,setEmail]=useState("")
  const [password,setPassword]=useState("")
  const [showPassword, setShowPassword] = useState(false);

  const [login, { isLoading: isLoggingIn }]=useLoginMutation();
  const [getProfile, { isLoading: isCheckingProfile }] = useLazyGetProfileQuery();
  const dispatch=useDispatch();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const handleSignin=async ()=>{

    try{
      setErrorMessage(null)
      const res=await login({
        email,
        password
      }).unwrap();
      
      dispatch(
        setCredentials({
          accessToken:res.tokens.access,
          refreshToken:res.tokens.refresh,
          user:res.user,
        })
      )

      try {
        await getProfile().unwrap();
        router.replace('/pages/Home')
      } catch (profileError) {
        const status = typeof profileError === 'object' && profileError !== null && 'status' in profileError
          ? profileError.status
          : undefined;

        if (status === 404) {
          dispatch(clearOnboarding());
          router.replace('/(onboarding)/Goals')
        } else {
          setErrorMessage(describeApiError(profileError, "You're signed in, but we couldn't load your profile. Try again."))
        }
      }
    }catch(error){
      const status = errorStatus(error)
      setErrorMessage(
        status === 400 || status === 401
          ? "That email and password don't match. Check them, or reset your password."
          : describeApiError(error, "Couldn't sign you in. Try again.")
      )
    }

  }
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
       style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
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
        <View >
        <Text style={{ fontSize: 32, lineHeight: 40, fontFamily: fonts.bold, color: colors.onSurface }}>Welcome back</Text>
        <Text style={{fontFamily: fonts.regular, fontSize:18,color:colors.onSurfaceVariant}}>Sign in to continue your health journey</Text>
         <View style={{ marginTop: 30 }}>
          <Text style={styles.label}>Email</Text>
          <View style={styles.inputWrapper}>
            <Mail size={18} color={colors.onSurfaceVariant} style={styles.icon} />
          <TextInput
            placeholder="you@example.com"
            onChangeText={setEmail}
            value={email}
            placeholderTextColor={colors.placeholder}
            keyboardType='email-address'
            autoCapitalize='none'
            autoComplete='email'
            style={styles.input}
          />
          </View>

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
            <TouchableOpacity style={{ alignSelf: "flex-end", marginTop: 10 }} onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>Forgot password?</Text>
          </TouchableOpacity>
          </View>
      {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
      <TouchableOpacity activeOpacity={0.8} onPress={handleSignin} disabled={isLoggingIn || isCheckingProfile} accessibilityRole="button" accessibilityState={{ busy: isLoggingIn || isCheckingProfile }}>
        <View style={styles.signInButton}>
          <Text style={styles.signInText}>{isLoggingIn || isCheckingProfile ? 'Signing in…' : 'Sign in'}</Text>
          <ArrowRight size={22} color={colors.onPrimary} style={{ marginLeft: 8 }} />
        </View>
</TouchableOpacity>
<View>
   <View style={styles.footerRow}>
        <Text style={styles.footerText}>New to NutriLens? </Text>
        <TouchableOpacity onPress={()=>{
          router.push('/(auth)/sign-up')
        }}>
          <Text style={styles.footerLink}>Create account</Text>
        </TouchableOpacity>
      </View>
</View>
    </View>
    </ScrollView>
     </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default SignIN

const styles=StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 16,
  
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 50,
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
  input:{
    flex:1,
    fontFamily: fonts.regular, fontSize:16,
    color:colors.onSurface,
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
  signInText: {
  color: colors.onPrimary,
  fontSize: 18,
  fontFamily: fonts.bold,
},
  errorText: {
    color: colors.error,
    fontFamily: fonts.regular, fontSize: 14,
    marginTop: 12,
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
