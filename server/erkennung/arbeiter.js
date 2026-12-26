// Rechnet die Bilderkennung in einem eigenen Thread, damit die App dabei bedienbar bleibt
import { readFileSync } from 'node:fs';
import { parentPort } from 'node:worker_threads';
import sharp from 'sharp';
import * as ort from './ort.wasm.min.mjs';

sharp.cache(false); sharp.concurrency(1);
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href;
ort.env.wasm.wasmBinary = readFileSync(new URL('./ort-wasm-simd-threaded.wasm', import.meta.url));
const NAMES = ['FEMALE_GENITALIA_COVERED', 'FACE_FEMALE', 'BUTTOCKS_EXPOSED', 'FEMALE_BREAST_EXPOSED', 'FEMALE_GENITALIA_EXPOSED', 'MALE_BREAST_EXPOSED', 'ANUS_EXPOSED', 'FEET_EXPOSED', 'BELLY_COVERED', 'FEET_COVERED', 'ARMPITS_COVERED', 'ARMPITS_EXPOSED', 'FACE_MALE', 'BELLY_EXPOSED', 'MALE_GENITALIA_EXPOSED', 'ANUS_COVERED', 'FEMALE_BREAST_COVERED', 'BUTTOCKS_COVERED'];
const model = ort.InferenceSession.create(readFileSync(new URL('./320n.onnx', import.meta.url)), { executionProviders: ['wasm'] });

/** Höchster Wert je Körperstelle, ein Durchgang mit der Kantenlänge `size` */
async function pass(file, size) {
  const { data } = await sharp(file, { failOn: 'none' }).flatten({ background: '#000' }).toColourspace('srgb').resize(size, size, { fit: 'contain', position: 'left top', background: '#000', kernel: 'linear' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = size * size, x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = data[i * 3 + c] / 255;
  const s = await model, out = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, size, size]) }))[s.outputNames[0]], k = out.dims[2], res = {};
  for (let i = 0; i < k; i++) {
    let best = 0, v = 0;
    for (let c = 0; c < NAMES.length; c++) if (out.data[(c + 4) * k + i] > v) { v = out.data[(c + 4) * k + i]; best = c; }
    if (v > 0.15 && v > (res[NAMES[best]] || 0)) res[NAMES[best]] = v;
  }
  return res;
}
parentPort.on('message', async ({ id, file, sizes }) => {
  try {
    const all = {};
    for (const s of sizes) for (const [k, v] of Object.entries(await pass(file, s))) all[k] = Math.max(all[k] || 0, v);
    parentPort.postMessage({ id, res: all });
  } catch (e) { parentPort.postMessage({ id, error: String(e?.message || e) }); }
});
