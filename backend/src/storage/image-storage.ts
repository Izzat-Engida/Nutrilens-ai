/**
 * Where meal photos are kept. Injected by this abstract class; StorageModule
 * picks the implementation (local disk now, object storage in production).
 */
export abstract class ImageStorage {
  /** Stores the photo and returns its key (a path relative to the store). */
  abstract save(
    userId: number,
    image: Buffer,
    extension: string,
  ): Promise<string>;

  /** The photo stored under `key` (from `save`). */
  abstract read(key: string): Promise<Buffer>;

  /** Deletes one photo; a photo that is already gone is not an error. */
  abstract remove(key: string): Promise<void>;

  /** Deletes every photo of the user (account deletion). */
  abstract removeUserImages(userId: number): Promise<void>;
}
