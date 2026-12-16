import sharp from 'sharp';
import type { ImageType } from './image-type.js';

/** Longest side of a stored scan photo, in pixels: enough to recognise food. */
export const MAX_PHOTO_SIDE = 1280;
/** Photos up to this size (and side) are kept as sent, unless they carry metadata. */
const MAX_KEPT_BYTES = 600 * 1024;

/**
 * Makes an uploaded photo small enough to store and send to the recogniser.
 * Phone photos (several MB, 4000 px) become a JPEG at most MAX_PHOTO_SIDE on
 * the long side (about 150–300 KB), turned upright. Photos with EXIF, XMP or
 * IPTC metadata are always re-encoded, which drops it (phones put the GPS
 * location there). Small photos without metadata are kept byte for byte.
 * Null when the bytes can't be decoded as an image.
 */
export const shrinkPhoto = async (
  bytes: Buffer,
  type: ImageType,
): Promise<{ bytes: Buffer; type: ImageType } | null> => {
  let width: number;
  let height: number;
  let hasMetadata: boolean;
  try {
    const meta = await sharp(bytes).metadata();
    width = meta.width;
    height = meta.height;
    hasMetadata = Boolean(meta.exif || meta.xmp || meta.iptc);
  } catch {
    return null;
  }

  const tooBig =
    width > MAX_PHOTO_SIDE ||
    height > MAX_PHOTO_SIDE ||
    bytes.length > MAX_KEPT_BYTES;
  if (!tooBig && !hasMetadata) return { bytes, type };

  try {
    const shrunk = await sharp(bytes)
      .rotate()
      .resize({
        width: MAX_PHOTO_SIDE,
        height: MAX_PHOTO_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    return { bytes: shrunk, type: 'jpg' };
  } catch {
    return null;
  }
};
