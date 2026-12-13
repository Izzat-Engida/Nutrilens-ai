import { useCallback, useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { useRouter } from 'expo-router'
import * as AuthSession from 'expo-auth-session'
import * as WebBrowser from 'expo-web-browser'
import { useSSO } from '@clerk/expo'
import { clerkErrorMessage } from './clerk'

// Lets the browser hand the Google result back to the app (web, and some Android flows).
WebBrowser.maybeCompleteAuthSession()

/**
 * "Continue with Google" through Clerk: opens Google in the system browser,
 * then activates the Clerk session and goes to the start screen, which loads
 * (or creates) the NutriLens account. New and returning users take the same
 * path. Cancelling is not an error.
 */
export const useGoogleSignIn = () => {
  const router = useRouter()
  const { startSSOFlow } = useSSO()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Android opens the browser faster when it's warmed up first.
  useEffect(() => {
    if (Platform.OS !== 'android') return
    void WebBrowser.warmUpAsync()
    return () => {
      void WebBrowser.coolDownAsync()
    }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const { createdSessionId, setActive, authSessionResult } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: AuthSession.makeRedirectUri({ path: 'sso-callback' }),
      })
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId })
        router.replace('/')
      } else if (authSessionResult && authSessionResult.type !== 'success') {
        // Closed the browser: nothing to say.
      } else {
        setError("Google sign-in didn't finish. Try again, or use email instead.")
      }
    } catch (e) {
      setError(clerkErrorMessage(e, "Couldn't reach Google. Check your connection and try again."))
    } finally {
      setBusy(false)
    }
  }, [router, startSSOFlow])

  return { signInWithGoogle, busy, error }
}
