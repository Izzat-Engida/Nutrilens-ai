import { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { useDispatch } from 'react-redux'
import { clerkSignOut } from '@/auth/clerk'
import { logout } from '@/store/auth/authSlice'
import { clearOnboarding } from '@/store/onboarding/onboardingSlice'

/**
 * Signs this device out of Clerk, clears the app's state and goes back to
 * the welcome screen. Never waits on, or fails because of, the network.
 */
export const useSignOut = () => {
  const dispatch = useDispatch()
  const router = useRouter()

  return useCallback(() => {
    void clerkSignOut()
    dispatch(clearOnboarding())
    dispatch(logout())
    router.replace('/(onboarding)/Welcome')
  }, [dispatch, router])
}
