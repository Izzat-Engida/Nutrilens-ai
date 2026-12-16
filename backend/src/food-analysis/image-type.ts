/** The parts of an uploaded file (multer, in memory) the scan uses. */
export interface UploadedImage {
  buffer: Buffer;
  size: number;
}

/**
 * The photo's real type, read from its first bytes (the declared content type
 * is chosen by the client and can't be trusted). Null for anything else.
 */
export type ImageType = 'jpg' | 'png' | 'webp';

export const detectImageType = (bytes: Buffer): ImageType | null => {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'jpg';
  }
  if (
    bytes.length >= 8 &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
};
