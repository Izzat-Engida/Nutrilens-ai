import { Platform } from 'react-native';
import { File } from 'expo-file-system';

/**
 * The photo at `uri` as multipart form data, field `image`, plus the user's
 * optional `description` (what POST /api/food-analysis/analyze/ expects).
 *
 * - Android/iOS: an expo-file-system `File`, which is a Blob the global fetch
 *   (expo/fetch in SDK 58) uploads directly.
 * - Web: the camera and picker give a blob: or data: URL; read it as a Blob.
 */
export const photoFormData = async (uri: string, description?: string) => {
  const form = new FormData();
  if (description) form.append('description', description);
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('image', blob, 'meal.jpg');
  } else {
    form.append('image', new File(uri));
  }
  return form;
};
