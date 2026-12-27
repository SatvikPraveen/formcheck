// Puts the runtime assets under public/ so the app serves them from its
// own origin and never contacts a third party while running:
//   1. the MediaPipe WebAssembly runtime, copied from node_modules;
//   2. the pose model, downloaded once and pinned by SHA-256;
//   3. the licence and notice texts of the app and of what it bundles.
// A model whose hash differs is refused, never used.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = {
  url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
  sha256: '5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1',
  path: join(root, 'public/models/pose_landmarker_full.task'),
};

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const exists = (p) => access(p).then(() => true, () => false);

// Licence and notice texts travel with the app (Apache-2.0, section 4).
await mkdir(join(root, 'public/licenses'), { recursive: true });
for (const [from, to] of [
  ['LICENSE', 'LICENSE.txt'],
  ['NOTICE', 'NOTICE.txt'],
  ['THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md'],
  ['node_modules/@mediapipe/tasks-vision/LICENSE', 'mediapipe-LICENSE.txt'],
  ['node_modules/@mediapipe/tasks-vision/NOTICE', 'mediapipe-NOTICE.txt'],
]) {
  await cp(join(root, from), join(root, 'public/licenses', to));
}

await mkdir(join(root, 'public/mediapipe'), { recursive: true });
await cp(join(root, 'node_modules/@mediapipe/tasks-vision/wasm'), join(root, 'public/mediapipe/wasm'), { recursive: true });

if (await exists(MODEL.path)) {
  const got = sha(await readFile(MODEL.path));
  if (got !== MODEL.sha256) {
    console.error(`Pose model hash mismatch.\n  expected ${MODEL.sha256}\n  found    ${got}\nDelete ${MODEL.path} and run again.`);
    process.exit(1);
  }
} else {
  console.log('Downloading pose model (9 MB, once)...');
  const res = await fetch(MODEL.url);
  if (!res.ok) throw new Error(`Model download failed: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const got = sha(buf);
  if (got !== MODEL.sha256) {
    console.error(`Downloaded model hash mismatch (expected ${MODEL.sha256}, got ${got}). Not saved.`);
    process.exit(1);
  }
  await mkdir(dirname(MODEL.path), { recursive: true });
  await writeFile(MODEL.path, buf);
}
console.log('Assets ready.');
