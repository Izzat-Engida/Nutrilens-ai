import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Where e2e tests store uploaded photos (emptied before and after each run). */
export const TEST_UPLOAD_DIR = join(tmpdir(), 'nutrilens-test-uploads');
