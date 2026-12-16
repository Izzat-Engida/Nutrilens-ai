import { InMemoryDisk } from '@nestjs/storage';
import { DiskImageStorage } from './disk-image-storage.js';

describe('DiskImageStorage', () => {
  const setup = () => {
    const disk = new InMemoryDisk();
    return { disk, images: new DiskImageStorage(disk) };
  };

  it('saves under the user’s prefix with a random name, and reads it back', async () => {
    const { disk, images } = setup();
    const key = await images.save(7, Buffer.from('photo'), 'jpg');
    expect(key).toMatch(/^7\/[0-9a-f-]{36}\.jpg$/);
    expect(await images.read(key)).toEqual(Buffer.from('photo'));
    expect((await disk.stat(key)).contentType).toBe('image/jpeg');
  });

  it('removes one photo; removing it again is not an error', async () => {
    const { images, disk } = setup();
    const key = await images.save(7, Buffer.from('photo'), 'png');
    await images.remove(key);
    await images.remove(key);
    expect(await disk.exists(key)).toBe(false);
  });

  it('removes every photo of one user and no one else’s', async () => {
    const { images, disk } = setup();
    await images.save(7, Buffer.from('a'), 'jpg');
    await images.save(7, Buffer.from('b'), 'jpg');
    const other = await images.save(70, Buffer.from('c'), 'jpg');
    await images.removeUserImages(7);
    expect(disk.keys()).toEqual([other]);
  });
});
