import React, { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions, type BarcodeScanningResult, type BarcodeType } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { History, ImageIcon, MessageSquareText, X, Zap, ZapOff } from "lucide-react-native";
import Button from "@/components/ui/Button";
import PressableScale from "@/components/ui/PressableScale";
import InlineMessage from "@/components/ui/InlineMessage";
import type { ScanNotice } from "@/types/scan";
import { fonts, spacing, useTheme, useThemedStyles, type ThemeColors } from "@/theme";

type ScanCameraViewProps = {
  /** Pause the camera while another step is on screen. */
  active: boolean;
  flashEnabled: boolean;
  onToggleFlash: () => void;
  onClose: () => void;
  onCapturePhoto: (photoUri: string) => void;
  onPickFromGallery: () => void;
  /** Describe the meal in words instead of taking a photo. */
  onDescribe: () => void;
  /** Open past scans. */
  onHistory: () => void;
  /** A packaged product's barcode came into view. */
  onBarcode: (barcode: string) => void;
  /** Busy or offline after a photo: shown in place of the framing hint. */
  notice?: ScanNotice | null;
};

/** Step 1 of a scan: live camera with close, flash, gallery, shutter, and describing the meal in words. */
/** Food barcodes: EAN-13/8 (most of the world) and UPC-A/E (North America). */
const FOOD_BARCODES: BarcodeType[] = ["ean13", "ean8", "upc_a", "upc_e"];

const ScanCameraView = ({ active, flashEnabled, onToggleFlash, onClose, onCapturePhoto, onPickFromGallery, onDescribe, onHistory, onBarcode, notice }: ScanCameraViewProps) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  // The camera reports a barcode on every frame it sees it: act on the first one only.
  const barcodeSeen = useRef(false);

  const handleBarcode = ({ data }: BarcodeScanningResult) => {
    const digits = data.replace(/\D/g, "");
    if (barcodeSeen.current || isCapturing || !/^(\d{8}|\d{12,14})$/.test(digits)) return;
    barcodeSeen.current = true;
    onBarcode(digits);
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.75, skipProcessing: true });
      if (photo?.uri) onCapturePhoto(photo.uri);
    } finally {
      setIsCapturing(false);
    }
  };

  const closeButton = (
    <PressableScale accessibilityRole="button" accessibilityLabel="Close scanner" onPress={onClose} style={styles.roundButton}>
      <X size={20} color={colors.onCamera} />
    </PressableScale>
  );

  if (!permission) {
    return (
      <View style={styles.screen}>
        <ActivityIndicator color={colors.onCamera} style={styles.fill} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.screen}>
        <View style={[styles.topBar, { top: insets.top + spacing.md }]}>{closeButton}</View>
        <View style={styles.permission}>
          <Text style={styles.permissionTitle}>Allow the camera to scan meals</Text>
          <Text style={styles.permissionCopy}>NutriLens uses the camera only while you take a photo of your plate. You can also pick a photo or describe the meal in words.</Text>
          <Button label="Allow camera" onPress={() => void requestPermission()} style={styles.permissionButton} />
          <Button label="Choose from gallery" variant="text" onPress={onPickFromGallery} />
          <Button label="Describe it instead" variant="text" onPress={onDescribe} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        active={active}
        animateShutter
        enableTorch={flashEnabled}
        facing="back"
        mode="picture"
        barcodeScannerSettings={{ barcodeTypes: FOOD_BARCODES }}
        // Paused while a message is up, so a busy lookup isn't retried on every frame.
        onBarcodeScanned={active && !notice ? handleBarcode : undefined}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.topBar, { top: insets.top + spacing.md }]}>
        {closeButton}
        <Text style={styles.title}>Scan a meal</Text>
        <View style={styles.topActions}>
          <PressableScale accessibilityRole="button" accessibilityLabel="Past scans" onPress={onHistory} style={styles.roundButton}>
            <History size={20} color={colors.onCamera} />
          </PressableScale>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={flashEnabled ? "Turn flash off" : "Turn flash on"}
            onPress={onToggleFlash}
            style={styles.roundButton}
          >
            {flashEnabled ? <Zap size={20} color={colors.onCamera} /> : <ZapOff size={20} color={colors.onCamera} />}
          </PressableScale>
        </View>
      </View>

      <View pointerEvents="none" style={styles.frame}>
        <View style={[styles.corner, styles.cornerTopLeft]} />
        <View style={[styles.corner, styles.cornerTopRight]} />
        <View style={[styles.corner, styles.cornerBottomLeft]} />
        <View style={[styles.corner, styles.cornerBottomRight]} />
      </View>

      {notice ? (
        <View style={[styles.hintWrap, styles.noticeWrap]}>
          <InlineMessage message={notice.message} actionLabel={notice.actionLabel} onAction={notice.onAction} />
        </View>
      ) : (
        <View pointerEvents="none" style={styles.hintWrap}>
          <Text style={styles.hint}>Fit the whole plate in the frame, or point at a barcode</Text>
        </View>
      )}

      <View style={[styles.dock, { bottom: insets.bottom + spacing.xxxl }]}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Choose a photo from your gallery" onPress={onPickFromGallery} style={styles.sideAction}>
          <View style={styles.sideIcon}>
            <ImageIcon size={22} color={colors.onCamera} />
          </View>
          <Text style={styles.sideLabel}>Gallery</Text>
        </PressableScale>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          accessibilityState={{ busy: isCapturing }}
          disabled={isCapturing}
          onPress={() => void capturePhoto()}
          scaleTo={0.92}
          style={styles.shutterOuter}
        >
          <View style={styles.shutterInner}>{isCapturing && <ActivityIndicator color={colors.camera} />}</View>
        </PressableScale>

        <PressableScale accessibilityRole="button" accessibilityLabel="Describe your meal in words" onPress={onDescribe} style={styles.sideAction}>
          <View style={styles.sideIcon}>
            <MessageSquareText size={22} color={colors.onCamera} />
          </View>
          <Text style={styles.sideLabel}>Describe</Text>
        </PressableScale>
      </View>
    </View>
  );
};

export default ScanCameraView;

const CORNER = 36;

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { backgroundColor: colors.camera, flex: 1 },
    fill: { flex: 1 },
    topBar: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      left: spacing.lg,
      position: "absolute",
      right: spacing.lg,
    },
    title: { color: colors.onCamera, fontFamily: fonts.semibold, fontSize: 16 },
    topActions: { flexDirection: "row", gap: spacing.sm },
    roundButton: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    frame: { height: 310, left: 40, position: "absolute", right: 40, top: "25%" },
    corner: { borderColor: colors.onCamera, height: CORNER, position: "absolute", width: CORNER },
    cornerTopLeft: { borderLeftWidth: 3, borderTopLeftRadius: 20, borderTopWidth: 3, left: 0, top: 0 },
    cornerTopRight: { borderRightWidth: 3, borderTopRightRadius: 20, borderTopWidth: 3, right: 0, top: 0 },
    cornerBottomLeft: { borderBottomLeftRadius: 20, borderBottomWidth: 3, borderLeftWidth: 3, bottom: 0, left: 0 },
    cornerBottomRight: { borderBottomRightRadius: 20, borderBottomWidth: 3, borderRightWidth: 3, bottom: 0, right: 0 },
    hintWrap: { alignItems: "center", left: 0, position: "absolute", right: 0, top: "65%" },
    noticeWrap: { alignItems: "stretch", paddingHorizontal: spacing.lg },
    hint: {
      backgroundColor: colors.scrim,
      borderRadius: 16,
      color: colors.onCamera,
      fontFamily: fonts.medium,
      fontSize: 15,
      overflow: "hidden",
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    dock: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      left: spacing.xxxl,
      position: "absolute",
      right: spacing.xxxl,
    },
    sideAction: { alignItems: "center", gap: 6, width: 64 },
    sideIcon: {
      alignItems: "center",
      backgroundColor: colors.scrim,
      borderColor: colors.scrimBorder,
      borderRadius: 16,
      borderWidth: 1,
      height: 52,
      justifyContent: "center",
      width: 52,
    },
    sideLabel: { color: colors.onCamera, fontFamily: fonts.medium, fontSize: 13 },
    shutterOuter: {
      alignItems: "center",
      borderColor: colors.onCamera,
      borderRadius: 40,
      borderWidth: 4,
      height: 80,
      justifyContent: "center",
      width: 80,
    },
    shutterInner: {
      alignItems: "center",
      backgroundColor: colors.onCamera,
      borderRadius: 32,
      height: 64,
      justifyContent: "center",
      width: 64,
    },
    permission: { flex: 1, gap: spacing.md, justifyContent: "center", paddingHorizontal: spacing.xxl },
    permissionTitle: { color: colors.onCamera, fontFamily: fonts.display, fontSize: 24, lineHeight: 30, textAlign: "center" },
    permissionCopy: { color: "rgba(255,255,255,0.78)", fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, textAlign: "center" },
    permissionButton: { marginTop: spacing.md },
  });
