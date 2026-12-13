import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { MessageSquareText } from 'lucide-react-native';
import { useScanPhoto } from '@/hooks/useScanPhoto';
import type { FoodAnalysis } from '@/store/types';
import { radius, fonts, useTheme, useThemedStyles, type ThemeColors } from '@/theme';

/** "Tibs, Injera +2", or what a scan without foods was. */
export const scanTitle = (scan: FoodAnalysis) => {
  if (scan.items.length === 0) {
    if (scan.status !== 'failed') return 'No foods';
    return scan.barcode ? 'Product not found' : 'No food found';
  }
  const names = scan.items.map((item) => item.name);
  return names.length > 2 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
};

/** Saved (confirmed), not saved yet, or no food found (try again). */
export const scanStatus = (scan: FoodAnalysis) =>
  scan.status === 'confirmed' ? ('saved' as const) : scan.status === 'failed' ? ('retry' as const) : ('unsaved' as const);

export const StatusChip = ({ scan }: { scan: FoodAnalysis }) => {
  const styles = useThemedStyles(createStyles);
  const status = scanStatus(scan);
  const label = status === 'saved' ? 'Saved' : status === 'retry' ? 'Try again' : 'Not saved';
  return (
    <View style={[styles.chip, status === 'saved' ? styles.chipSaved : status === 'retry' ? styles.chipRetry : styles.chipUnsaved]}>
      <Text style={[styles.chipText, status === 'saved' ? styles.chipTextSaved : status === 'retry' ? styles.chipTextRetry : styles.chipTextUnsaved]}>
        {label}
      </Text>
    </View>
  );
};

/** The scan's photo, or a text icon for a scan from a description. */
export const ScanThumb = ({ scan, size = 56 }: { scan: FoodAnalysis; size?: number }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const photo = useScanPhoto(scan.id, scan.has_image);
  const box = { width: size, height: size, borderRadius: size / 4 };
  return photo ? (
    <Image source={photo} style={[styles.thumb, box]} contentFit="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={[styles.thumb, styles.thumbText, box]}>
      <MessageSquareText size={24} color={colors.onSurfaceVariant} />
    </View>
  );
};


const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    thumb: { backgroundColor: colors.surfaceVariant, flexShrink: 0, overflow: 'hidden' },
    thumbText: { alignItems: 'center', justifyContent: 'center' },
    chip: { borderRadius: radius.full, flexShrink: 0, paddingHorizontal: 10, paddingVertical: 4 },
    chipSaved: { backgroundColor: colors.successContainer },
    chipRetry: { backgroundColor: colors.warningContainer },
    chipUnsaved: { backgroundColor: colors.surfaceVariant },
    chipText: { fontFamily: fonts.semibold, fontSize: 12 },
    chipTextSaved: { color: colors.success },
    chipTextRetry: { color: colors.warning },
    chipTextUnsaved: { color: colors.onSurfaceVariant },
  });
