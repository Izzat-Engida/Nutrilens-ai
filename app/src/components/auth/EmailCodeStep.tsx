import React, { useState, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Button from '@/components/ui/Button'
import InlineMessage from '@/components/ui/InlineMessage'
import TextField from '@/components/ui/TextField'
import { fonts, spacing, useThemedStyles, type ThemeColors } from '@/theme'

type Props = {
  title: string
  email: string
  /** Checks the code; returns an error message, or null when it worked. */
  onVerify: (code: string) => Promise<string | null>
  /** Sends a new code; returns an error message, or null. */
  onResend: () => Promise<string | null>
  onBack: () => void
  backLabel: string
  submitLabel?: string
  /** Extra fields under the code (the new password, when resetting it). */
  children?: ReactNode
}

/** "Enter the 6-digit code we sent to …", with resend and back. */
const EmailCodeStep = ({ title, email, onVerify, onResend, onBack, backLabel, submitLabel = 'Continue', children }: Props) => {
  const styles = useThemedStyles(createStyles)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)

  const verify = async () => {
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from the email.')
      return
    }
    setBusy(true)
    setError(null)
    setError(await onVerify(code))
    setBusy(false)
  }

  const resend = async () => {
    setBusy(true)
    setError(null)
    const problem = await onResend()
    setError(problem)
    setResent(!problem)
    setBusy(false)
  }

  return (
    <View style={styles.body}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.subtitle}>
        Enter the 6-digit code we sent to <Text style={styles.emphasis}>{email}</Text>.
      </Text>
      <TextField
        label="Code"
        placeholder="123456"
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        autoFocus
        maxLength={6}
        returnKeyType="done"
        onSubmitEditing={() => void verify()}
      />
      {children}
      <InlineMessage message={error} />
      <Button label={submitLabel} size="lg" loading={busy} loadingLabel="Checking…" onPress={() => void verify()} />
      <View style={styles.links}>
        <Button label={resent ? 'Sent. Send another code' : 'Send a new code'} variant="text" onPress={() => void resend()} disabled={busy} />
        <Button label={backLabel} variant="text" onPress={onBack} disabled={busy} />
      </View>
    </View>
  )
}

export default EmailCodeStep

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    body: { gap: spacing.lg },
    title: { color: colors.onSurface, fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 40 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, marginTop: -spacing.sm },
    emphasis: { color: colors.onSurface, fontFamily: fonts.semibold },
    links: { gap: spacing.xs },
  })
