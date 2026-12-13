import { Redirect } from 'expo-router'

/**
 * Where Google sign-in returns to (the redirect URL given to Clerk). The
 * browser session normally hands the result straight back, but if the link
 * opens the app instead, go on to the start screen, which finishes up.
 */
const SsoCallback = () => <Redirect href="/" />

export default SsoCallback
