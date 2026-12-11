import React, { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";
import { MAX_DESCRIPTION } from "@/components/ScanDescribeView";
import { fonts, radius, spacing, useThemedStyles, type ThemeColors } from "@/theme";

const DETAILS = ["Cooked in butter", "Half a portion", "No oil"];

type ScanHintSheetProps = {
  visible: boolean;
  /** What the user wrote last time, to edit rather than retype. */
  initialText?: string;
  /** The scan has a photo, so it is looked at again with the note. */
  hasImage: boolean;
  onClose: () => void;
  onSubmit: (hint: string) => void;
};

/** "Not right? Add a hint": a note for the AI, then the same meal is analysed again. */
const ScanHintSheet = ({ visible, initialText = "", hasImage, onClose, onSubmit }: ScanHintSheetProps) => {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(initialText);
  const trimmed = text.trim();

  // Start from the latest note each time the sheet opens (state adjusted during render, not in an effect).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setText(initialText);
  }

  const addDetail = (detail: string) =>
    setText((current) => {
      const base = current.trim().replace(/[.,]$/, "");
      return (base ? `${base}, ${detail.toLowerCase()}` : detail).slice(0, MAX_DESCRIPTION);
    });

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.handle} />
          <View style={styles.heading}>
            <Text style={styles.title} accessibilityRole="header">
              Tell us more
            </Text>
            <Text style={styles.subtitle}>
              {hasImage ? "We’ll look at the same photo again, with your note." : "We’ll read your meal again, with your note."}
            </Text>
          </View>

          <TextField
            label="What’s on the plate?"
            value={text}
            onChangeText={setText}
            placeholder="e.g. beef tibs with onions, about one plate"
            multiline
            autoFocus
            maxLength={MAX_DESCRIPTION}
            hint={text.length > MAX_DESCRIPTION - 100 ? `${text.length} / ${MAX_DESCRIPTION}` : undefined}
          />

          <View style={styles.details}>
            <Text style={styles.detailsLabel}>Add a detail</Text>
            <View style={styles.chips}>
              {DETAILS.map((detail) => (
                <Pressable
                  key={detail}
                  accessibilityRole="button"
                  accessibilityLabel={`Add “${detail}”`}
                  onPress={() => addDetail(detail)}
                  style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
                >
                  <Text style={styles.chipText}>{detail}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.actions}>
            <Button label="Analyze again" size="lg" disabled={!trimmed} onPress={() => onSubmit(trimmed)} />
            <Button label="Cancel" variant="text" onPress={onClose} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default ScanHintSheet;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: "flex-end" },
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      gap: spacing.lg,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
    handle: { alignSelf: "center", backgroundColor: colors.outline, borderRadius: 2, height: 4, width: 40 },
    heading: { gap: 6 },
    title: { color: colors.onSurface, fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
    subtitle: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
    details: { gap: spacing.sm },
    detailsLabel: { color: colors.onSurfaceVariant, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    chip: {
      backgroundColor: colors.surface,
      borderColor: colors.outline,
      borderRadius: 18,
      borderWidth: 1,
      justifyContent: "center",
      minHeight: 36,
      paddingHorizontal: 14,
    },
    chipPressed: { backgroundColor: colors.surfaceVariant },
    chipText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 14 },
    actions: { gap: spacing.xs },
  });
