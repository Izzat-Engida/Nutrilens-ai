import { getClerkInstance } from '@clerk/expo'

export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? ''

/**
 * The signed-in user's Clerk session token, for API calls. Clerk caches it
 * and renews it before it expires (tokens live about a minute), so ask for it
 * per request instead of storing it. Null when signed out.
 */
export const getApiToken = async (): Promise<string | null> => {
  try {
    return (await getClerkInstance().session?.getToken()) ?? null
  } catch {
    return null
  }
}

/** Signs out of Clerk on this device. Never throws: signing out must always work. */
export const clerkSignOut = async () => {
  try {
    await getClerkInstance().signOut()
  } catch {
    // Already signed out, or offline: the local session is cleared anyway.
  }
}

type MaybeClerkError = { code?: string; longMessage?: string; message?: string; errors?: { code?: string; longMessage?: string; message?: string }[] }

/** The first Clerk error code (`form_identifier_not_found`, `form_code_incorrect`, …). */
export const clerkErrorCode = (error: unknown): string | undefined => {
  const e = error as MaybeClerkError | null
  return e?.errors?.[0]?.code ?? e?.code
}

/** A sentence to show the user for a Clerk error. */
export const clerkErrorMessage = (error: unknown, fallback: string): string => {
  const code = clerkErrorCode(error)
  if (code === 'form_code_incorrect') return "That code isn't right. Check the email and try again."
  if (code === 'verification_expired') return 'That code has expired. Send a new one.'
  if (code === 'form_identifier_not_found' || code === 'form_password_incorrect')
    return "That email and password don't match. Check them, or reset your password."
  if (code === 'form_identifier_exists') return 'An account with this email already exists. Sign in instead.'
  if (code === 'form_password_pwned') return 'This password has shown up in a data breach. Choose a different one.'
  if (code === 'form_password_length_too_short') return 'Use at least 8 characters for your password.'
  if (code === 'form_password_validation_failed') return 'Choose a stronger password.'
  if (code === 'form_param_format_invalid') return 'Enter a valid email address.'
  if (code === 'too_many_requests') return 'Too many tries. Wait a minute and try again.'
  const e = error as MaybeClerkError | null
  return e?.errors?.[0]?.longMessage ?? e?.longMessage ?? fallback
}
