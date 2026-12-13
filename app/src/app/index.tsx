import { useRouter } from 'expo-router'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState } from '@/store'
import { useLazyGetProfileQuery } from '@/store/onboarding/profileApi'
import { useLazyGetAccountQuery } from '@/store/auth/authApi'
import { setUser } from '@/store/auth/authSlice'
import { useSignOut } from '@/hooks/useSignOut'
import { describeApiError, errorStatus } from '@/store/utils/errors'
import Button from '@/components/ui/Button'
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme'

const Index = () => {
  const { colors } = useTheme()
  const styles = useThemedStyles(createStyles)
  const router = useRouter()
  const dispatch = useDispatch()
  const { signedIn, isRestoring } = useSelector((state: RootState) => state.auth)
  const [getAccount] = useLazyGetAccountQuery()
  const [getProfile] = useLazyGetProfileQuery()
  const checked = useRef<boolean | undefined>(undefined)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  // Sets state only when the response arrives, so the effect below can call it directly.
  const fetchProfile = useCallback(() => {
    let active = true
    // The account first: after a Clerk sign-in this links or creates it on the server.
    void getAccount()
      .unwrap()
      .then(({ user }) => {
        if (active) dispatch(setUser(user))
        return getProfile().unwrap()
      })
      .then(() => {
        if (active) router.replace('/pages/Home')
      })
      .catch((error: unknown) => {
        if (!active) return
        const status = errorStatus(error)
        if (status === 404) {
          router.replace('/(onboarding)/Goals')
        } else if (status === 401) {
          router.replace('/(onboarding)/Welcome')
        } else {
          setErrorMessage(describeApiError(error, "We couldn't load your profile."))
        }
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [dispatch, getAccount, getProfile, router])

  useEffect(() => {
    if (isRestoring || checked.current === signedIn) return
    checked.current = signedIn

    if (!signedIn) {
      router.replace('/(onboarding)/Welcome')
      return
    }
    return fetchProfile()
  }, [signedIn, fetchProfile, isRestoring, router])

  const retry = () => {
    setChecking(true)
    setErrorMessage(null)
    fetchProfile()
  }

  const signOut = useSignOut()

  if (errorMessage) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Couldn&apos;t open NutriLens</Text>
        <Text style={styles.message}>{errorMessage}</Text>
        <Button label="Try again" loading={checking} loadingLabel="Trying…" onPress={retry} style={styles.button} />
        <Button label="Sign out" variant="text" onPress={signOut} style={styles.secondary} />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  )
}

export default Index

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  title: {
    color: colors.onSurface,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
  },
  message: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: spacing.xxl,
  },
  secondary: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
  },
})
