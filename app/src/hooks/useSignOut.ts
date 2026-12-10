import { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { useDispatch, useStore } from 'react-redux'
import type { RootState } from '@/store'
import { logout } from '@/store/auth/authSlice'
import { useRevokeSessionMutation } from '@/store/auth/authApi'
import { clearOnboarding } from '@/store/onboarding/onboardingSlice'

/**
 * Signs this device out: asks the server to revoke the refresh token (so a
 * copy of it can't be used later), then clears the session and goes to sign-in.
 * The revoke isn't awaited: signing out never waits on, or fails because of,
 * the network.
 */
export const useSignOut = () => {
  const dispatch = useDispatch()
  const store = useStore<RootState>()
  const router = useRouter()
  const [revokeSession] = useRevokeSessionMutation()

  return useCallback(() => {
    const refresh = store.getState().auth.refreshToken
    if (refresh) void revokeSession({ refresh }).catch(() => undefined)
    dispatch(clearOnboarding())
    dispatch(logout())
    router.replace('/(auth)/sign-in')
  }, [dispatch, revokeSession, router, store])
}
