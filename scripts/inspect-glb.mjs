// Memeriksa file GLB tanpa library: membaca chunk JSON, menghitung matriks dunia
// tiap node, lalu mencetak kotak pembatas dunia tiap primitive mesh.
// Pakai: node scripts/inspect-glb.mjs [file.glb] [output.json]
import { readFileSync, writeFileSync } from 'node:fs';

const input = process.argv[2] ?? 'public/models/gitar.glb';
const output = process.argv[3] ?? 'aset/gitar-3d/inspect.json';

const buf = readFileSync(input);
if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('Bukan file GLB');
const jsonLen = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// Matriks kolom-mayor seperti glTF.
function mul(a, b) {
  const r = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) r[c * 4 + row] += a[k * 4 + row] * b[c * 4 + k];
  return r;
}

function trs(node) {
  if (node.matrix) return node.matrix.slice();
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

const apply = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];

const round = (v) => v.map((n) => Math.round(n * 1e4) / 1e4);
const rows = [];

function visit(index, parent) {
  const node = gltf.nodes[index];
  const world = mul(parent, trs(node));
  if (node.mesh !== undefined) {
    const mesh = gltf.meshes[node.mesh];
    mesh.primitives.forEach((prim, p) => {
      const acc = gltf.accessors[prim.attributes.POSITION];
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (let corner = 0; corner < 8; corner++) {
        const local = [0, 1, 2].map((k) => ((corner >> k) & 1 ? acc.max[k] : acc.min[k]));
        apply(world, local).forEach((v, k) => {
          lo[k] = Math.min(lo[k], v);
          hi[k] = Math.max(hi[k], v);
        });
      }
      const material = prim.material !== undefined ? gltf.materials[prim.material].name : null;
      rows.push({
        node: node.name ?? `#${index}`,
        mesh: mesh.name ?? `#${node.mesh}`,
        primitive: p,
        material,
        vertices: acc.count,
        min: round(lo),
        max: round(hi),
        size: round(hi.map((h, k) => h - lo[k])),
        world: round(world),
      });
    });
  }
  (node.children ?? []).forEach((c) => visit(c, world));
}

const scene = gltf.scenes[gltf.scene ?? 0];
scene.nodes.forEach((n) => visit(n, identity()));

console.table(
  rows.map((r) => ({
    node: r.node,
    mesh: r.mesh,
    prim: r.primitive,
    material: r.material,
    verts: r.vertices,
    min: r.min.map((n) => n.toFixed(3)).join(', '),
    max: r.max.map((n) => n.toFixed(3)).join(', '),
    size: r.size.map((n) => n.toFixed(3)).join(', '),
  })),
);

const summary = {
  file: input,
  bytes: buf.length,
  images: gltf.images?.length ?? 0,
  textures: gltf.textures?.length ?? 0,
  meshes: rows,
};
writeFileSync(output, JSON.stringify(summary, null, 2) + '\n');
console.log(`images=${summary.images} textures=${summary.textures} -> ${output}`);
