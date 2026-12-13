/**
 * Optional: shrink the source GLB without changing its look.
 * Usage: npx tsx scripts/optimize-model.ts <in.glb> <out.glb> [steps]
 *   steps: comma list of dedup,prune,weld (default: dedup,prune)
 * Lossless only. No simplification and no quantization, so every vertex stays
 * editable for sculpting and exports stay exact.
 */
import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, weld } from '@gltf-transform/functions';

const [input, output, stepArg = 'dedup,prune'] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: tsx scripts/optimize-model.ts <in.glb> <out.glb> [steps]');
  process.exit(1);
}
const all = { dedup: () => dedup(), prune: () => prune({ keepLeaves: false }), weld: () => weld() };
const steps = stepArg.split(',').map((s) => all[s as keyof typeof all]).filter(Boolean).map((f) => f());
const io = new NodeIO();
const doc = await io.read(input);
await doc.transform(...steps);
await io.write(output, doc);
console.log(`wrote ${output} (${stepArg})`);
