import sharp from 'sharp';
import { MAX_PHOTO_SIDE, shrinkPhoto } from './photo-shrink.js';

const image = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: '#c86432' },
  });

describe('shrinkPhoto', () => {
  it('keeps a small photo without metadata byte for byte', async () => {
    const bytes = await image(64, 48).png().toBuffer();
    const result = await shrinkPhoto(bytes, 'png');
    expect(result).toEqual({ bytes, type: 'png' });
  });

  it('shrinks a large photo to a JPEG within the size limit', async () => {
    const bytes = await image(4000, 3000).png().toBuffer();
    const result = await shrinkPhoto(bytes, 'png');
    expect(result?.type).toBe('jpg');
    const meta = await sharp(result!.bytes).metadata();
    expect(meta.format).toBe('jpeg');
    expect([meta.width, meta.height]).toEqual([MAX_PHOTO_SIDE, 960]);
  });

  it('drops EXIF (a phone’s GPS location) even from a small photo', async () => {
    const bytes = await image(64, 48)
      .withExif({ IFD0: { Make: 'Phone', Model: 'Camera' } })
      .jpeg()
      .toBuffer();
    expect((await sharp(bytes).metadata()).exif).toBeDefined();
    const result = await shrinkPhoto(bytes, 'jpg');
    expect(result!.bytes).not.toEqual(bytes);
    expect((await sharp(result!.bytes).metadata()).exif).toBeUndefined();
  });

  it('turns a photo upright from its EXIF orientation', async () => {
    // Stored 80×40 with "rotate 90°" (orientation 6): upright it is 40×80.
    const bytes = await image(80, 40)
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const result = await shrinkPhoto(bytes, 'jpg');
    const meta = await sharp(result!.bytes).metadata();
    expect([meta.width, meta.height]).toEqual([40, 80]);
    expect(meta.orientation).toBeUndefined();
  });

  it('returns null for bytes that only look like a photo', async () => {
    const fake = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.from('not really a jpeg'),
    ]);
    expect(await shrinkPhoto(fake, 'jpg')).toBeNull();
  });
});
