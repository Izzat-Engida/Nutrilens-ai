import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/components/ui/Button";
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

type ConfirmSheetProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Deleting, discarding or signing out: the confirm button is red. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** "Are you sure?" in the app's own style, instead of the phone's system dialog. */
const ConfirmSheet = ({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmSheetProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onCancel}>
      <View style={styles.fill}>
        <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onCancel} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            <Button
              label={confirmLabel}
              size="lg"
              loading={loading}
              onPress={onConfirm}
              style={destructive ? { backgroundColor: colors.error } : undefined}
            />
            <Button label={cancelLabel} variant="text" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default ConfirmSheet;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: "flex-end" },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      gap: spacing.sm,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
    handle: { alignSelf: "center", backgroundColor: colors.outline, borderRadius: 2, height: 4, marginBottom: spacing.sm, width: 40 },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    message: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    actions: { gap: spacing.xs, marginTop: spacing.lg },
  });
