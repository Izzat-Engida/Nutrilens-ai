import { rmSync } from 'node:fs';
import { TEST_UPLOAD_DIR } from './paths.js';

/** Each e2e run starts with no test photos, and leaves none behind. */
export default function setup() {
  const clean = () => rmSync(TEST_UPLOAD_DIR, { recursive: true, force: true });
  clean();
  return clean;
}
