import React, { forwardRef, useState, type ReactNode } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { fonts, radius, spacing, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
};

const TextField = forwardRef<TextInputInstance, TextFieldProps>(
  ({ label, error, hint, leadingIcon, trailing, style, multiline, onFocus, onBlur, ...inputProps }, ref) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
    const [focused, setFocused] = useState(false);

    return (
      <View style={styles.wrapper}>
        <Text style={styles.label}>{label}</Text>
        <View
          style={[
            styles.field,
            multiline && styles.fieldMultiline,
            focused && styles.fieldFocused,
            error ? styles.fieldError : null,
          ]}
        >
          {leadingIcon}
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            multiline={multiline}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            placeholderTextColor={colors.placeholder}
            style={[styles.input, multiline && styles.inputMultiline, style]}
            {...inputProps}
          />
          {trailing}
        </View>
        {error ? (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        ) : hint ? (
          <Text style={styles.hint}>{hint}</Text>
        ) : null}
      </View>
    );
  },
);

TextField.displayName = "TextField";
export default TextField;

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  wrapper: {
    marginTop: spacing.lg,
  },
  label: {
    color: colors.onSurface,
    fontSize: 14,
    fontFamily: fonts.semibold,
    marginBottom: spacing.sm,
  },
  field: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.outline,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  fieldMultiline: {
    alignItems: "flex-start",
    paddingVertical: spacing.md,
  },
  fieldFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
    paddingHorizontal: 13,
  },
  fieldError: {
    borderColor: colors.error,
  },
  input: {
    color: colors.onSurface,
    flex: 1,
    fontFamily: fonts.regular, fontSize: 16,
    minHeight: 48,
    // The field's own border shows focus; drop the browser's outline on web.
    outlineWidth: 0,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  error: {
    color: colors.error,
    fontFamily: fonts.regular, fontSize: 13,
    marginTop: 6,
  },
  hint: {
    color: colors.onSurfaceVariant,
    fontFamily: fonts.regular, fontSize: 13,
    marginTop: 6,
  },
});
