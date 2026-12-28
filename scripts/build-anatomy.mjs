/**
 * Builds public/models/anatomy.glb, src/data/anatomy-parts.json and src/data/rig.json.
 *
 *   node scripts/build-anatomy.mjs <folder with BodyParts3D 4.0 files>
 *
 * The folder must hold isa_element_parts.txt, partof_element_parts.txt and obj/all/*.obj from
 * https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ (CC BY 4.0, Database Center for Life Science).
 * Latissimus dorsi and rectus abdominis are not in that dataset. They are modelled here from their
 * textbook attachments and marked `modelled: true`.
 *
 * Source space is millimetres, x to the person's left, -y forward, z up.
 * Output is metres, x left, y up, z forward, with the floor at y = 0.
 */
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";

const SRC = process.argv[2];
if (!SRC) throw new Error("Pass the BodyParts3D folder.");
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const started = Date.now();
const log = (...a) => console.log(((Date.now() - started) / 1000).toFixed(1).padStart(6), ...a);

/* ---------- source files ---------- */

const PARTS = new Map();
for (const file of ["isa_element_parts.txt", "partof_element_parts.txt"]) {
  for (const line of fs.readFileSync(path.join(SRC, file), "utf8").split(/\r?\n/).slice(1)) {
    const [, name, id] = line.split("\t");
    if (id) (PARTS.get(name) ?? PARTS.set(name, new Set()).get(name)).add(id);
  }
}
const FLOOR = -78.2;
const toOut = (x, y, z) => [x / 1000, (z - FLOOR) / 1000, -y / 1000];

function loadObj(id) {
  const pos = [], idx = [];
  for (const line of fs.readFileSync(path.join(SRC, "obj/all", `${id}.obj`), "latin1").split("\n")) {
    if (line.startsWith("v ")) {
      const p = line.split(/\s+/);
      pos.push(...toOut(+p[1], +p[2], +p[3]));
    } else if (line.startsWith("f ")) {
      const f = line.trim().split(/\s+/).slice(1).map((t) => parseInt(t, 10) - 1);
      for (let i = 2; i < f.length; i++) idx.push(f[0], f[i - 1], f[i]);
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

/** Loads a structure, keeping one side: "L" is x > 0, "R" is x < 0, null keeps everything. */
function loadPart(name, side) {
  const ids = PARTS.get(name);
  if (!ids) throw new Error(`Not in the dataset: ${name}`);
  const meshes = [];
  for (const id of ids) {
    const m = loadObj(id);
    let cx = 0;
    for (let i = 0; i < m.pos.length; i += 3) cx += m.pos[i];
    cx /= m.pos.length / 3;
    if (side === "L" && cx <= 0.0008) continue;
    if (side === "R" && cx >= -0.0008) continue;
    meshes.push(m);
  }
  if (!meshes.length) throw new Error(`Nothing on side ${side}: ${name}`);
  return merge(meshes);
}

function merge(meshes) {
  const pos = new Float32Array(meshes.reduce((n, m) => n + m.pos.length, 0));
  const idx = new Uint32Array(meshes.reduce((n, m) => n + m.idx.length, 0));
  let vp = 0, ip = 0;
  for (const m of meshes) {
    pos.set(m.pos, vp);
    for (let i = 0; i < m.idx.length; i++) idx[ip + i] = m.idx[i] + vp / 3;
    vp += m.pos.length;
    ip += m.idx.length;
  }
  return { pos, idx };
}

function weld({ pos, idx }, grid = 1e-5) {
  const map = new Map(), out = [], remap = new Uint32Array(pos.length / 3);
  for (let i = 0; i < pos.length; i += 3) {
    const key = `${Math.round(pos[i] / grid)},${Math.round(pos[i + 1] / grid)},${Math.round(pos[i + 2] / grid)}`;
    let at = map.get(key);
    if (at === undefined) {
      at = out.length / 3;
      map.set(key, at);
      out.push(pos[i], pos[i + 1], pos[i + 2]);
    }
    remap[i / 3] = at;
  }
  const faces = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = remap[idx[i]], b = remap[idx[i + 1]], c = remap[idx[i + 2]];
    if (a !== b && b !== c && a !== c) faces.push(a, b, c);
  }
  return { pos: new Float32Array(out), idx: new Uint32Array(faces) };
}

function compact({ pos, idx }) {
  const remap = new Int32Array(pos.length / 3).fill(-1), out = [];
  const next = idx.map((i) => {
    if (remap[i] < 0) {
      remap[i] = out.length / 3;
      out.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    }
    return remap[i];
  });
  return { pos: new Float32Array(out), idx: next };
}

/** Cuts a mesh where a linear field changes sign and keeps the positive side, so the edge is clean. */
function clip({ pos, idx }, field) {
  const out = [...pos], keep = [], cut = new Map(), f = (i) => field(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]);
  const cross = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!cut.has(key)) {
      const t = f(a) / (f(a) - f(b));
      cut.set(key, out.length / 3);
      for (let k = 0; k < 3; k++) out.push(out[a * 3 + k] + (out[b * 3 + k] - out[a * 3 + k]) * t);
    }
    return cut.get(key);
  };
  for (let i = 0; i < idx.length; i += 3) {
    const loop = [];
    for (let k = 0; k < 3; k++) {
      const a = idx[i + k], b = idx[i + ((k + 1) % 3)];
      if (f(a) >= 0) loop.push(a);
      if (f(a) >= 0 !== f(b) >= 0) loop.push(cross(a, b));
    }
    for (let k = 2; k < loop.length; k++) keep.push(loop[0], loop[k - 1], loop[k]);
  }
  return compact({ pos: new Float32Array(out), idx: new Uint32Array(keep) });
}

function simplify(mesh, triangles, error = 0.05) {
  if (mesh.idx.length / 3 <= triangles) return mesh;
  const [idx] = MeshoptSimplifier.simplify(mesh.idx, mesh.pos, 3, Math.floor(triangles) * 3, error, ["Prune"]);
  return compact({ pos: mesh.pos, idx: idx });
}

function geometry({ pos, idx }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  return g;
}

function area({ pos, idx }) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let sum = 0;
  for (let i = 0; i < idx.length; i += 3) {
    a.fromArray(pos, idx[i] * 3); b.fromArray(pos, idx[i + 1] * 3); c.fromArray(pos, idx[i + 2] * 3);
    sum += b.sub(a).cross(c.sub(a)).length() / 2;
  }
  return sum;
}

const DIRS = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), t = i * 2.399963;
  return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
});

/** Drops triangles that no ray can reach from outside: the hidden inner walls of layered meshes. */
function dropHidden(mesh, rays = 26) {
  const g = geometry(mesh), bvh = new MeshBVH(g), dirs = DIRS(rays), ray = new THREE.Ray();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const keep = [];
  const src = g.index.array;
  for (let i = 0; i < src.length; i += 3) {
    a.fromArray(mesh.pos, src[i] * 3); b.fromArray(mesh.pos, src[i + 1] * 3); c.fromArray(mesh.pos, src[i + 2] * 3);
    n.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
    a.add(b).add(c).divideScalar(3);
    ray.origin.copy(a).addScaledVector(n, 2e-4);
    let open = 0;
    for (const d of dirs) {
      if (d.dot(n) < 0.05) continue;
      ray.direction.copy(d);
      if (!bvh.raycastFirst(ray, THREE.DoubleSide)) { open++; if (open > 1) break; }
    }
    if (open > 1) keep.push(src[i], src[i + 1], src[i + 2]);
  }
  return compact({ pos: mesh.pos, idx: new Uint32Array(keep) });
}

/* ---------- structures ---------- */

// [dataset name, shown name, depth, skin segments, options]
const M = (group, rows) => rows.map(([source, name, depth, segs, opt = {}]) => ({ group, source, name, depth, segs, ...opt }));
const S = "surface", D = "deep";
const ARM = ["scapula", "upperarm", "forearm"], LOW = ["upperarm", "forearm", "hand"], WRIST = ["forearm", "hand"];

const MUSCLES = [
  ...M("chest", [
    ["clavicular part of pectoralis major", "Pectoralis major, clavicular head", S, ["thorax", "scapula", "upperarm"], { fan: 1 }],
    ["sternocostal part of pectoralis major", "Pectoralis major, sternal head", S, ["thorax", "upperarm"], { fan: 1, tris: 900 }],
    ["abdominal part of pectoralis major", "Pectoralis major, abdominal head", S, ["thorax", "upperarm"], { fan: 1 }],
    ["pectoralis minor", "Pectoralis minor", D, ["thorax", "scapula"]],
  ]),
  ...M("serratus", [["serratus anterior", "Serratus anterior", S, ["thorax", "scapula"], { sheet: 1, tris: 1100 }]]),
  ...M("front-delts", [
    ["clavicular part of deltoid", "Deltoid, anterior head", S, ["scapula", "upperarm"], { fan: 1, tris: 520 }],
    ["coracobrachialis", "Coracobrachialis", D, ["scapula", "upperarm"]],
  ]),
  ...M("side-delts", [["acromial part of deltoid", "Deltoid, lateral head", S, ["scapula", "upperarm"], { fan: 1, tris: 460 }]]),
  ...M("rear-delts", [["spinal part of deltoid", "Deltoid, posterior head", S, ["scapula", "upperarm"], { fan: 1, tris: 520 }]]),
  ...M("rotator-cuff", [
    ["infraspinatus", "Infraspinatus", S, ["scapula", "upperarm"], { fan: 1 }],
    ["teres minor", "Teres minor", S, ["scapula", "upperarm"]],
    ["supraspinatus", "Supraspinatus", D, ["scapula", "upperarm"]],
    ["subscapularis", "Subscapularis", D, ["scapula", "upperarm"], { fan: 1 }],
  ]),
  ...M("upper-traps", [
    ["descending part of trapezius", "Trapezius, upper fibres", S, ["head", "neck", "thorax", "scapula"], { sheet: 1, tris: 700 }],
    ["levator scapulae", "Levator scapulae", D, ["neck", "scapula"]],
  ]),
  ...M("mid-traps", [
    ["transverse part of trapezius", "Trapezius, middle fibres", S, ["thorax", "scapula"], { sheet: 1, tris: 520 }],
    ["ascending part of trapezius", "Trapezius, lower fibres", S, ["thorax", "scapula"], { sheet: 1, fan: 1, tris: 620 }],
    ["rhomboid major", "Rhomboid major", D, ["thorax", "scapula"]],
    ["rhomboid minor", "Rhomboid minor", D, ["thorax", "scapula"]],
  ]),
  ...M("lats", [
    ["*lat", "Latissimus dorsi", S, ["pelvis", "lumbar", "thorax", "upperarm"], { sheet: 1, fan: 1, tris: 1500 }],
    ["teres major", "Teres major", S, ["scapula", "upperarm"]],
  ]),
  ...M("biceps", [
    ["long head of biceps brachii", "Biceps brachii, long head", S, ARM, { tris: 420 }],
    ["short head of biceps brachii", "Biceps brachii, short head", S, ARM, { tris: 420 }],
    ["brachialis", "Brachialis", D, ["upperarm", "forearm"]],
  ]),
  ...M("triceps", [
    ["long head of triceps brachii", "Triceps brachii, long head", S, ARM, { tris: 460 }],
    ["lateral head of triceps brachii", "Triceps brachii, lateral head", S, ["upperarm", "forearm"], { tris: 420 }],
    ["medial head of triceps brachii", "Triceps brachii, medial head", S, ["upperarm", "forearm"]],
    ["anconeus", "Anconeus", S, ["upperarm", "forearm"]],
  ]),
  ...M("forearms", [
    ["brachioradialis", "Brachioradialis", S, LOW],
    ["extensor carpi radialis longus", "Extensor carpi radialis longus", S, LOW],
    ["extensor carpi radialis brevis", "Extensor carpi radialis brevis", S, LOW],
    ["extensor carpi ulnaris", "Extensor carpi ulnaris", S, LOW],
    ["extensor digitorum", "Extensor digitorum", S, [...LOW, "fingers"]],
    ["flexor carpi radialis", "Flexor carpi radialis", S, LOW],
    ["palmaris longus", "Palmaris longus", S, LOW],
    ["humeral head of flexor carpi ulnaris", "Flexor carpi ulnaris", S, LOW],
    ["flexor digitorum superficialis", "Flexor digitorum superficialis", D, [...LOW, "fingers"]],
    ["flexor digitorum profundus", "Flexor digitorum profundus", D, [...WRIST, "fingers"]],
    ["flexor pollicis longus", "Flexor pollicis longus", D, [...WRIST, "thumb"]],
    ["abductor pollicis longus", "Abductor pollicis longus", D, WRIST],
    ["extensor pollicis longus", "Extensor pollicis longus", D, [...WRIST, "thumb"]],
    ["extensor pollicis brevis", "Extensor pollicis brevis", D, [...WRIST, "thumb"]],
    ["humeral head of pronator teres", "Pronator teres", S, ["upperarm", "forearm"]],
    ["supinator", "Supinator", D, ["forearm"]],
  ]),
  ...M("abs", [["*rectus", "Rectus abdominis", S, ["pelvis", "lumbar", "thorax"], { tris: 1300 }]]),
  ...M("obliques", [["external oblique", "External oblique", S, ["pelvis", "lumbar", "thorax"], { sheet: 1, tris: 1700 }]]),
  ...M("erectors", [
    ["iliocostalis lumborum", "Iliocostalis lumborum", D, ["pelvis", "lumbar", "thorax"]],
    ["iliocostalis thoracis", "Iliocostalis thoracis", D, ["lumbar", "thorax"]],
    ["longissimus thoracis", "Longissimus thoracis", D, ["pelvis", "lumbar", "thorax"], { tris: 700 }],
    ["spinalis thoracis", "Spinalis thoracis", D, ["lumbar", "thorax"]],
    ["semispinalis thoracis", "Semispinalis thoracis", D, ["thorax", "neck"]],
  ]),
  ...M("hip-flexors", [
    ["iliacus", "Iliacus", D, ["pelvis", "thigh"], { fan: 1 }],
    ["psoas major", "Psoas major", D, ["lumbar", "pelvis", "thigh"]],
    ["sartorius", "Sartorius", S, ["pelvis", "thigh", "shin"], { tris: 420 }],
    ["tensor fasciae latae", "Tensor fasciae latae", S, ["pelvis", "thigh"]],
  ]),
  ...M("glutes", [
    ["gluteus maximus", "Gluteus maximus", S, ["pelvis", "thigh"], { tris: 900 }],
    ["piriformis", "Piriformis", D, ["pelvis", "thigh"]],
    ["quadratus femoris", "Quadratus femoris", D, ["pelvis", "thigh"]],
    ["obturator internus", "Obturator internus", D, ["pelvis", "thigh"]],
  ]),
  ...M("glute-med", [
    ["gluteus medius", "Gluteus medius", S, ["pelvis", "thigh"], { fan: 1, tris: 460 }],
    ["gluteus minimus", "Gluteus minimus", D, ["pelvis", "thigh"], { fan: 1 }],
  ]),
  ...M("quads", [
    ["rectus femoris", "Rectus femoris", S, ["pelvis", "thigh", "shin"], { tris: 620 }],
    ["vastus lateralis", "Vastus lateralis", S, ["thigh", "shin"], { tris: 700 }],
    ["vastus medialis", "Vastus medialis", S, ["thigh", "shin"], { tris: 560 }],
    ["vastus intermedius", "Vastus intermedius", D, ["thigh", "shin"]],
  ]),
  ...M("hamstrings", [
    ["long head of biceps femoris", "Biceps femoris, long head", S, ["pelvis", "thigh", "shin"], { tris: 520 }],
    ["short head of biceps femoris", "Biceps femoris, short head", D, ["thigh", "shin"]],
    ["semitendinosus", "Semitendinosus", S, ["pelvis", "thigh", "shin"], { tris: 480 }],
    ["semimembranosus", "Semimembranosus", S, ["pelvis", "thigh", "shin"], { tris: 480 }],
  ]),
  ...M("adductors", [
    ["adductor longus", "Adductor longus", S, ["pelvis", "thigh"]],
    ["adductor brevis", "Adductor brevis", D, ["pelvis", "thigh"]],
    ["adductor magnus", "Adductor magnus", D, ["pelvis", "thigh"], { fan: 1, tris: 520 }],
    ["gracilis", "Gracilis", S, ["pelvis", "thigh", "shin"]],
    ["pectineus", "Pectineus", S, ["pelvis", "thigh"]],
  ]),
  ...M("calves", [
    ["medial head of gastrocnemius", "Gastrocnemius, medial head", S, ["thigh", "shin", "foot"], { tris: 480 }],
    ["lateral head of gastrocnemius", "Gastrocnemius, lateral head", S, ["thigh", "shin", "foot"], { tris: 460 }],
    ["soleus", "Soleus", D, ["shin", "foot"], { tris: 480 }],
    ["calcaneal tendon", "Achilles tendon", S, ["shin", "foot"], { tendon: 1 }],
    ["fibularis longus", "Fibularis longus", S, ["shin", "foot"]],
    ["fibularis brevis", "Fibularis brevis", S, ["shin", "foot"]],
    ["tibialis posterior", "Tibialis posterior", D, ["shin", "foot"]],
    ["flexor digitorum longus", "Flexor digitorum longus", D, ["shin", "foot"]],
    ["flexor hallucis longus", "Flexor hallucis longus", D, ["shin", "foot"]],
  ]),
  ...M("tibialis", [
    ["tibialis anterior", "Tibialis anterior", S, ["shin", "foot"]],
    ["extensor digitorum longus", "Extensor digitorum longus", S, ["shin", "foot"]],
    ["extensor hallucis longus", "Extensor hallucis longus", D, ["shin", "foot"]],
  ]),
  ...M("neck", [
    ["sternocleidomastoid", "Sternocleidomastoid", S, ["head", "neck", "thorax"], { tris: 420 }],
    ["scalenus anterior", "Scalenus anterior", D, ["neck", "thorax"]],
    ["scalenus medius", "Scalenus medius", D, ["neck", "thorax"]],
    ["scalenus posterior", "Scalenus posterior", D, ["neck", "thorax"]],
    ["splenius capitis", "Splenius capitis", D, ["head", "neck", "thorax"]],
    ["semispinalis capitis", "Semispinalis capitis", D, ["head", "neck", "thorax"]],
    ["sternohyoid", "Sternohyoid", S, ["neck", "thorax"]],
    ["omohyoid", "Omohyoid", S, ["neck", "scapula"]],
  ]),
];

const SKELETON = {
  pelvis: ["hip bone", "sacrum"],
  lumbar: ["first", "second", "third", "fourth", "fifth"].map((n) => `${n} lumbar vertebra`),
  thorax: [
    ...["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"].flatMap((n) => [`${n} rib`, `${n} thoracic vertebra`]),
    "costal cartilage", "sternum",
  ],
  neck: ["atlas", "axis", "third cervical vertebra", "fourth cervical vertebra", "fifth cervical vertebra", "sixth cervical vertebra", "seventh cervical vertebra"],
  head: ["frontal bone", "parietal bone", "occipital bone", "temporal bone", "sphenoid bone", "ethmoid", "maxilla", "mandible", "zygomatic bone", "nasal bone", "tooth"],
};
const FINGERS = ["index finger", "middle finger", "ring finger", "little finger"], TOES = ["big toe", "second toe", "third toe", "fourth toe", "little toe"];
const LIMB_BONES = {
  scapula: ["scapula", "clavicle"],
  upperarm: ["humerus"],
  forearm: ["ulna", "radius"],
  hand: ["scaphoid", "lunate", "triquetral", "pisiform", "trapezium", "trapezoid", "capitate", "hamate", "second metacarpal bone", "third metacarpal bone", "fourth metacarpal bone", "fifth metacarpal bone"],
  fingers: FINGERS.map((f) => `proximal phalanx of ${f}`),
  tips: FINGERS.flatMap((f) => [`middle phalanx of ${f}`, `distal phalanx of ${f}`]),
  thumb: ["first metacarpal bone", "proximal phalanx of thumb", "distal phalanx of thumb"],
  thigh: ["femur"],
  shin: ["tibia", "fibula", "patella"],
  foot: ["talus", "calcaneus", "navicular bone of foot", "cuboid bone", "medial cuneiform bone", "intermediate cuneiform bone", "lateral cuneiform bone", ...["first", "second", "third", "fourth", "fifth"].map((n) => `${n} metatarsal bone`)],
  toes: TOES.map((t) => `proximal phalanx of ${t}`).concat(TOES.map((t) => `distal phalanx of ${t}`)),
};

const parts = [];
const add = (p) => (parts.push(p), p);
const mirror = ({ pos, idx }) => {
  const out = pos.slice();
  for (let i = 0; i < out.length; i += 3) out[i] = -out[i];
  const flipped = idx.slice();
  for (let i = 0; i < flipped.length; i += 3) [flipped[i + 1], flipped[i + 2]] = [idx[i + 2], idx[i + 1]];
  return { pos: out, idx: flipped };
};

/* ---------- bones ---------- */

const cloud = {}; // bone vertices for each segment, left side for limbs
const boneTris = (mesh, name) => Math.max(40, Math.min(1500, Math.round(area(mesh) * (/(phalanx|metat|metac)/.test(name) ? 36000 : 26000))));

for (const [seg, names] of Object.entries(SKELETON)) {
  for (const name of names) {
    let raw = weld(loadPart(name, null));
    raw = simplify(raw, 14000);
    if (["head", "thorax", "pelvis"].includes(seg)) raw = dropHidden(raw);
    const mesh = simplify(raw, name === "costal cartilage" ? 900 : name === "tooth" ? 700 : boneTris(raw, name));
    (cloud[seg] ??= []).push(...mesh.pos);
    add({ kind: "bone", name, seg, side: null, mesh });
  }
}
for (const [seg, names] of Object.entries(LIMB_BONES)) {
  for (const name of names) {
    if (!PARTS.has(name)) { log("skip", name); continue; }
    let raw = simplify(weld(loadPart(name, "L")), 9000);
    if (name === "scapula") raw = dropHidden(raw);
    const mesh = simplify(raw, boneTris(raw, name));
    (cloud[seg] ??= []).push(...mesh.pos);
    const own = name === "radius" ? "radius" : name === "patella" ? "patella" : seg;
    add({ kind: "bone", name, seg: own, side: "L", mesh });
    add({ kind: "bone", name, seg: own, side: "R", mesh: mirror(mesh) });
  }
}
log("bones", parts.reduce((n, p) => n + p.mesh.idx.length / 3, 0));

/* ---------- joints ---------- */

const find = (name, side) => parts.find((p) => p.name === name && p.side === side).mesh.pos;
const box = (pos, test = () => true) => {
  const b = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) if (test(v.fromArray(pos, i))) b.expandByPoint(v);
  return b;
};
const mid = (b) => b.getCenter(new THREE.Vector3());

/** Least-squares sphere through the vertices that pass the test: the centre of a ball joint. */
function sphere(pos, test) {
  const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], B = [0, 0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) {
    const p = [pos[i], pos[i + 1], pos[i + 2]];
    if (!test(...p)) continue;
    const row = [2 * p[0], 2 * p[1], 2 * p[2], 1], rhs = p[0] ** 2 + p[1] ** 2 + p[2] ** 2;
    for (let r = 0; r < 4; r++) { for (let c = 0; c < 4; c++) A[r][c] += row[r] * row[c]; B[r] += row[r] * rhs; }
  }
  for (let i = 0; i < 4; i++) {
    let p = i;
    for (let r = i + 1; r < 4; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [B[i], B[p]] = [B[p], B[i]];
    for (let r = 0; r < 4; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 4; c++) A[r][c] -= f * A[i][c]; B[r] -= f * B[i]; }
  }
  return new THREE.Vector3(B[0] / A[0][0], B[1] / A[1][1], B[2] / A[2][2]);
}

const femur = find("femur", "L"), humerus = find("humerus", "L"), fb = box(femur), hb = box(humerus);
const hipJ = sphere(femur, (x, y) => y > fb.max.y - 0.045 && x < fb.min.x + 0.042);
const kneeJ = mid(box(femur, (v) => v.y < fb.min.y + 0.035)); kneeJ.y = fb.min.y + 0.022;
const shoulderJ = sphere(humerus, (x, y) => y > hb.max.y - 0.035 && x < hb.min.x + 0.03);
const elbowJ = mid(box(humerus, (v) => v.y < hb.min.y + 0.02)); elbowJ.y = hb.min.y + 0.010;
const lowArm = box([...find("radius", "L"), ...find("ulna", "L")]);
const wristJ = mid(box([...find("radius", "L"), ...find("ulna", "L")], (v) => v.y < lowArm.min.y + 0.014)); wristJ.y = lowArm.min.y - 0.002;
const talus = box(find("talus", "L"));
const ankleJ = mid(talus); ankleJ.y = talus.max.y - 0.012;
const prox = FINGERS.map((f) => box(find(`proximal phalanx of ${f}`, "L")));
const middle = FINGERS.map((f) => box(find(`middle phalanx of ${f}`, "L")));
const avg = (list) => list.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(list.length);
const topOf = (b) => { const c = mid(b); c.y = b.max.y; return c; };
const knuckleJ = avg(prox.map(topOf)), tipJ = avg(middle.map(topOf));
const thumbJ = topOf(box(find("first metacarpal bone", "L")));
const toeB = box(find("proximal phalanx of second toe", "L")), toeJ = mid(toeB); toeJ.z = toeB.min.z;
const v = (n) => mid(box(find(n, null)));
const L5 = v("fifth lumbar vertebra"), T12 = v("twelfth thoracic vertebra"), C7 = v("seventh cervical vertebra"), C1 = v("atlas");
const clav = box(find("clavicle", "L"));
const scJ = new THREE.Vector3(clav.min.x + 0.012, 0, 0);
scJ.y = mid(box(find("clavicle", "L"), (p) => p.x < clav.min.x + 0.02)).y; scJ.z = mid(box(find("clavicle", "L"), (p) => p.x < clav.min.x + 0.02)).z;

const J = {
  pelvis: new THREE.Vector3(0, hipJ.y, hipJ.z),
  lumbar: new THREE.Vector3(0, L5.y - 0.012, L5.z + 0.012),
  thorax: new THREE.Vector3(0, T12.y - 0.015, T12.z + 0.012),
  neck: new THREE.Vector3(0, C7.y - 0.008, C7.z + 0.010),
  head: new THREE.Vector3(0, C1.y + 0.008, C1.z + 0.010),
  scapula: scJ, upperarm: shoulderJ, forearm: elbowJ, hand: wristJ, fingers: knuckleJ, tips: tipJ, thumb: thumbJ,
  thigh: hipJ, shin: kneeJ, foot: ankleJ, toes: toeJ,
};
log("joints", Object.entries(J).map(([k, p]) => `${k} ${p.toArray().map((n) => n.toFixed(3))}`).join(" | "));

/* ---------- the two muscles the dataset leaves out ---------- */

function wrapField(names, side) {
  const mesh = merge([
    ...names.map((n) => simplify(weld(loadPart(n, side)), 9000)),
    ...parts.filter((p) => p.seg === "thorax" || p.seg === "pelvis" || p.seg === "lumbar").map((p) => p.mesh),
  ]);
  return new MeshBVH(geometry(mesh));
}
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function blur(grid, w, h, passes) {
  for (let p = 0; p < passes; p++) {
    const src = grid.slice();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let s = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= w || b >= h) continue;
        const k = di || dj ? 1 : 2; s += src[b * w + a] * k; n += k;
      }
      grid[j * w + i] = s / n;
    }
  }
}

/** Closes a sheet: outer grid, inner grid and a rim. */
function slab(outer, inner, w, h) {
  const pos = new Float32Array([...outer, ...inner]), idx = [], o = w * h;
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = j * w + i, b = a + 1, c = a + w + 1, d = a + w;
    quad(a, b, c, d); quad(o + a, o + d, o + c, o + b);
  }
  for (let i = 0; i < w - 1; i++) { const a = i, b = i + 1, c = (h - 1) * w + i, d = c + 1; quad(b, a, o + a, o + b); quad(c, d, o + d, o + c); }
  for (let j = 0; j < h - 1; j++) { const a = j * w, b = a + w, c = a + w - 1, d = c + w; quad(a, b, o + b, o + a); quad(d, c, o + c, o + d); }
  return { pos, idx: new Uint32Array(idx) };
}

/** Makes sure the slab faces outward, by the sign of its volume. */
function faceOut(mesh) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let vol = 0;
  for (let i = 0; i < mesh.idx.length; i += 3) {
    a.fromArray(mesh.pos, mesh.idx[i] * 3); b.fromArray(mesh.pos, mesh.idx[i + 1] * 3); c.fromArray(mesh.pos, mesh.idx[i + 2] * 3);
    vol += a.dot(b.cross(c));
  }
  if (vol < 0) for (let i = 0; i < mesh.idx.length; i += 3) [mesh.idx[i + 1], mesh.idx[i + 2]] = [mesh.idx[i + 2], mesh.idx[i + 1]];
  return mesh;
}

/** Rectus abdominis: pubic crest to the fifth to seventh costal cartilages, with three tendinous intersections. */
function buildRectus() {
  const bvh = wrapField(["external oblique"], "L"), ray = new THREE.Ray();
  const hipB = box(find("hip bone", null)), stern = box(find("sternum", null));
  const y0 = hipB.min.y + 0.052, y1 = stern.min.y + 0.004, W = 15, H = 58;
  const depth = new Float32Array(W * H), xs = new Float32Array(W * H), ys = new Float32Array(W * H);
  const half = (t) => 0.021 + 0.040 * smoothstep(0, 0.42, t) + 0.010 * smoothstep(0.5, 1, t);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = j / (H - 1), u = i / (W - 1), k = j * W + i;
    xs[k] = 0.0035 + u * half(t); ys[k] = y0 + t * (y1 - y0) - 0.012 * u * u * smoothstep(0.85, 1, t);
    ray.origin.set(Math.max(xs[k], 0.006), ys[k], 0.6); ray.direction.set(0, 0, -1);
    depth[k] = bvh.raycastFirst(ray, THREE.DoubleSide)?.point.z ?? NaN;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Number.isNaN(depth[j * W + i])) depth[j * W + i] = depth[j * W + Math.max(0, i - 1)] || depth[Math.max(0, j - 1) * W + i];
  blur(depth, W, H, 14);
  const cuts = [0.55, 0.71, 0.87], outer = [], inner = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = j / (H - 1), u = i / (W - 1), k = j * W + i;
    // Full right up to the midline, tapering only at the outer edge.
    const across = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), u < 0.5 ? 9 : 2.6)), 0.5);
    const ends = smoothstep(0, 0.07, t) * (1 - smoothstep(0.93, 1, t) * 0.75);
    const groove = cuts.reduce((g, c, n) => g * (1 - 0.62 * Math.exp(-(((t - c - 0.012 * Math.sin(u * 5 + n)) / 0.013) ** 2))), 1);
    outer.push(xs[k], ys[k], depth[k] + 0.0030 + 0.0095 * across * ends * groove);
    inner.push(xs[k], ys[k], depth[k] - 0.003);
  }
  return faceOut(slab(outer, inner, W, H));
}

/** Latissimus dorsi: T7 to L5 and the iliac crest, round the ribs, to the floor of the groove in the upper humerus. */
function buildLat() {
  const bvh = wrapField(["serratus anterior", "external oblique", "iliocostalis lumborum", "iliocostalis thoracis", "longissimus thoracis", "infraspinatus", "teres major", "teres minor"], "L"), ray = new THREE.Ray();
  const spine = (n) => mid(box(find(n, null)));
  const T7 = spine("seventh thoracic vertebra"), crest = box(find("hip bone", null));
  const axisZ = 0.055, W = 44, H = 26;
  const insert = new THREE.Vector3(shoulderJ.x + 0.010, shoulderJ.y - 0.055, shoulderJ.z + 0.004);
  const theta = new Float32Array(W * H), ys = new Float32Array(W * H), rad = new Float32Array(W * H);
  // j runs along the origin from T7 down to the outer iliac crest; i runs from origin to insertion.
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v0 = j / (H - 1), u = i / (W - 1), k = j * W + i;
    const down = Math.min(1, v0 / 0.72), along = Math.max(0, (v0 - 0.72) / 0.28);
    const yo = THREE.MathUtils.lerp(T7.y - 0.012, crest.max.y + 0.004, Math.pow(down, 0.95)) - 0.004 * along, to = 0.02 + along * 0.98;
    // The upper border runs almost level; the lower fibres climb steeply.
    const reach = 1.62 - 0.05 * v0, yi = THREE.MathUtils.lerp(insert.y - 0.066, insert.y - 0.108, v0);
    theta[k] = THREE.MathUtils.lerp(to, reach, Math.pow(u, 1 - 0.12 * v0));
    ys[k] = THREE.MathUtils.lerp(yo, yi, Math.pow(u, 1.0 + 0.85 * v0));
    const dir = new THREE.Vector3(Math.sin(theta[k]), 0, -Math.cos(theta[k]));
    ray.origin.set(0, ys[k], axisZ).addScaledVector(dir, 0.6); ray.direction.copy(dir).negate();
    const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
    rad[k] = hit ? 0.6 - hit.distance : 0.1;
  }
  // Stretch over hollows, then relax.
  for (let p = 0; p < 10; p++) { const before = rad.slice(); blur(rad, W, H, 1); for (let k = 0; k < rad.length; k++) rad[k] = Math.max(rad[k], before[k] * 0.55 + rad[k] * 0.45); }
  const outer = [], inner = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v0 = j / (H - 1), u = i / (W - 1), k = j * W + i;
    const dir = new THREE.Vector3(Math.sin(theta[k]), 0, -Math.cos(theta[k]));
    const belly = smoothstep(0.10 + 0.14 * v0, 0.5, u), rim = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v0 * 2 - 1), 6)));
    const thick = 0.0012 + 0.0100 * belly * (0.35 + 0.65 * rim);
    const a = new THREE.Vector3(0, ys[k], axisZ).addScaledVector(dir, rad[k] + 0.0008 + thick), b = new THREE.Vector3(0, ys[k], axisZ).addScaledVector(dir, rad[k] - 0.0012);
    // Last part leaves the ribs and narrows to a flat tendon that twists as it reaches the humerus.
    const leave = smoothstep(0.70, 1, u);
    const goal = insert.clone().add(new THREE.Vector3(0, (v0 - 0.5) * 0.042, 0));
    a.lerp(goal.clone().add(new THREE.Vector3(-0.001, 0, -0.0035)), leave); b.lerp(goal.clone().add(new THREE.Vector3(0.001, 0, 0.0025)), leave);
    outer.push(...a); inner.push(...b);
  }
  return faceOut(slab(outer, inner, W, H));
}

/* ---------- muscles ---------- */

for (const m of MUSCLES) {
  const modelled = m.source.startsWith("*");
  let mesh = modelled ? weld(m.source === "*lat" ? buildLat() : buildRectus()) : weld(loadPart(m.source, "L"));
  const target = m.tris ?? Math.max(130, Math.min(m.depth === D ? 320 : 560, Math.round(area(mesh) * 15000)));
  if (!modelled) {
    mesh = simplify(mesh, 16000, 0.02);
    if (m.sheet || mesh.idx.length > 12000 * 3) mesh = dropHidden(mesh);
  }
  mesh = simplify(mesh, target, 0.08);
  for (const side of ["L", "R"]) add({ ...m, kind: "muscle", modelled, side, mesh: side === "L" ? mesh : mirror(mesh) });
}
log("muscles", parts.filter((p) => p.kind === "muscle").reduce((n, p) => n + p.mesh.idx.length / 3, 0));

/* ---------- head, hands and feet from the skin surface ---------- */
{
  const skin = weld(loadPart("skin", null));
  const armDir = wristJ.clone().sub(elbowJ).normalize();
  const jaw = box(find("mandible", null));
  const region = (x, y, z) => {
    const ax = Math.abs(x);
    if (new THREE.Vector3(ax, y, z).sub(wristJ).dot(armDir) > -0.012 && ax > 0.18) return "hand";
    if (y < ankleJ.y + 0.012 && ax < 0.2) return "foot";
    // The neckline slopes from just under the chin up to the nape.
    const slope = THREE.MathUtils.mapLinear(z, J.head.z - 0.07, jaw.max.z, J.head.y - 0.030, jaw.min.y - 0.012);
    return ax < 0.13 && y > Math.max(slope, jaw.min.y - 0.014) - 0.018 ? "head" : null;
  };
  const pick = { hand: [], foot: [], head: [] };
  for (let i = 0; i < skin.idx.length; i += 3) {
    const [a, b, c] = [skin.idx[i], skin.idx[i + 1], skin.idx[i + 2]];
    const r = [a, b, c].map((n) => region(skin.pos[n * 3], skin.pos[n * 3 + 1], skin.pos[n * 3 + 2]));
    if (r[0] && r[0] === r[1] && r[1] === r[2]) pick[r[0]].push(a, b, c);
  }
  for (const [name, target] of [["head", 3600], ["hand", 5200], ["foot", 2600]]) {
    let mesh = compact({ pos: skin.pos, idx: new Uint32Array(pick[name]) });
    mesh = dropHidden(simplify(mesh, 30000, 0.01), 34);
    mesh = simplify(mesh, target, 0.03);
    if (name === "head") {
      const low = J.head.y - 0.030, back = J.head.z - 0.07, rise = (jaw.min.y - 0.012 - low) / (jaw.max.z - back);
      mesh = clip(clip(mesh, (x, y, z) => y - low - (z - back) * rise), (x, y) => y - jaw.min.y + 0.014);
    }
    log("skin", name, mesh.idx.length / 3);
    if (name === "head") add({ kind: "skin", name, side: null, segs: ["head", "neck"], mesh });
    else for (const side of ["L", "R"]) {
      const idx = [];
      for (let i = 0; i < mesh.idx.length; i += 3) if (mesh.pos[mesh.idx[i] * 3] > 0 === (side === "L")) idx.push(mesh.idx[i], mesh.idx[i + 1], mesh.idx[i + 2]);
      add({ kind: "skin", name, side, segs: name === "hand" ? ["hand", "fingers", "tips", "thumb"] : ["foot", "toes"], mesh: compact({ pos: mesh.pos, idx: new Uint32Array(idx) }) });
    }
  }
}

/* ---------- skinning ---------- */

const LIMB = ["scapula", "upperarm", "forearm", "hand", "fingers", "tips", "thumb", "thigh", "shin", "foot", "toes"];
/** Helper bones turn half as far as their joint, so flesh keeps its volume where it bends. */
const HELPERS = { "scapula>upperarm": "shoulderMid", "thorax>upperarm": "shoulderMid", "upperarm>forearm": "elbowMid", "pelvis>thigh": "hipMid", "lumbar>thigh": "hipMid", "thigh>shin": "kneeMid" };
const BONES = ["pelvis", "lumbar", "thorax", "neck", "head"];
for (const side of ["L", "R"]) for (const b of ["scapula", "shoulderMid", "upperarm", "elbowMid", "forearm", "twist", "hand", "fingers", "tips", "thumb", "hipMid", "thigh", "kneeMid", "shin", "foot", "toes"]) BONES.push(`${b}${side}`);
const boneIndex = (name, side) => BONES.indexOf(LIMB.includes(name) || /Mid$|twist/.test(name) ? `${name}${side}` : name);

const cells = {};
for (const [seg, pts] of Object.entries(cloud)) {
  const map = new Map();
  for (let i = 0; i < pts.length; i += 3) {
    const key = `${Math.floor(pts[i] / 0.03)},${Math.floor(pts[i + 1] / 0.03)},${Math.floor(pts[i + 2] / 0.03)}`;
    (map.get(key) ?? map.set(key, []).get(key)).push(pts[i], pts[i + 1], pts[i + 2]);
  }
  cells[seg] = map;
}
function distanceTo(seg, x, y, z) {
  const cx = Math.floor(x / 0.03), cy = Math.floor(y / 0.03), cz = Math.floor(z / 0.03);
  let best = Infinity;
  for (let r = 0; r <= 14; r++) {
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
      const list = cells[seg].get(`${cx + i},${cy + j},${cz + k}`);
      if (list) for (let n = 0; n < list.length; n += 3) best = Math.min(best, (list[n] - x) ** 2 + (list[n + 1] - y) ** 2 + (list[n + 2] - z) ** 2);
    }
    if (best < (r * 0.03) ** 2) break;
  }
  return Math.sqrt(best);
}

const foreAxis = wristJ.clone().sub(elbowJ), foreLen = foreAxis.length();
foreAxis.normalize();
const tmp = new THREE.Vector3();

function skinWeights(part) {
  const { pos } = part.mesh, n = pos.length / 3, out = Array.from({ length: n }, () => new Map());
  if (part.kind === "bone" && !["radius", "patella"].includes(part.seg)) {
    for (const w of out) w.set(boneIndex(part.seg, part.side), 1);
    return out;
  }
  const segs = part.seg === "radius" ? ["forearm"] : part.seg === "patella" ? ["thigh", "shin"] : part.segs;
  const sign = part.side === "R" ? -1 : 1;
  let W = segs.map(() => new Float32Array(n));
  const power = part.kind === "skin" ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3] * sign, y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (part.seg === "patella") { W[0][i] = 0.5; W[1][i] = 0.5; continue; }
    const w = segs.map((s) => 1 / Math.pow(distanceTo(s, x, y, z) + 0.004, power));
    const sum = w.reduce((a, b) => a + b, 0);
    segs.forEach((_, s) => (W[s][i] = w[s] / sum));
  }
  // Relax the weights over the surface, so nothing tears where two bones compete.
  const rings = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < part.mesh.idx.length; i += 3) {
    const [a, b, c] = part.mesh.idx.subarray(i, i + 3);
    rings[a].add(b).add(c); rings[b].add(a).add(c); rings[c].add(a).add(b);
  }
  for (let pass = 0; pass < (part.kind === "skin" ? 3 : 8); pass++) W = W.map((w) => w.map((value, i) => { let s = 0; for (const j of rings[i]) s += w[j]; return rings[i].size ? value * 0.4 + (s / rings[i].size) * 0.6 : value; }));

  for (let i = 0; i < n; i++) {
    const map = out[i], put = (name, w) => { const b = boneIndex(name, part.side); map.set(b, (map.get(b) ?? 0) + w); };
    // Share between neighbours passes through the helper bone.
    let order = segs.map((s, k) => [s, W[k][i], k]).filter(([, w]) => w > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const total = order.reduce((s, o) => s + o[1], 0);
    order = order.map(([s, w, k]) => [s, w / total, k]).sort((a, b) => a[2] - b[2]);
    for (let k = 0; k < order.length - 1; k++) {
      const helper = HELPERS[`${order[k][0]}>${order[k + 1][0]}`];
      if (!helper) continue;
      const share = Math.min(order[k][1], order[k + 1][1]);
      order[k][1] -= share; order[k + 1][1] -= share;
      put(helper, share * 2);
    }
    for (const [s, w] of order) {
      if (w <= 0) continue;
      if (s === "forearm" && part.seg !== "ulna") {
        // Turning the palm: the radius side rolls over the ulna, more toward the wrist.
        const t = smoothstep(0.12, 0.98, tmp.set(pos[i * 3] * sign, pos[i * 3 + 1], pos[i * 3 + 2]).sub(elbowJ).dot(foreAxis) / foreLen);
        put("forearm", w * Math.max(0, 1 - 2 * t)); put("twist", w * (1 - Math.abs(2 * t - 1))); put("hand", w * Math.max(0, 2 * t - 1));
      } else put(s, w);
    }
  }
  return out;
}

/* ---------- surface data: fibre coordinates, tendon, shade ---------- */

function normals({ pos, idx }) {
  const g = geometry({ pos, idx });
  g.computeVertexNormals();
  return g.attributes.normal.array;
}

function principalAxis(pos) {
  const c = new THREE.Vector3(), n = pos.length / 3;
  for (let i = 0; i < pos.length; i += 3) c.add(tmp.fromArray(pos, i));
  c.divideScalar(n);
  const m = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - c.x, y = pos[i + 1] - c.y, z = pos[i + 2] - c.z; m[0] += x * x; m[1] += x * y; m[2] += x * z; m[3] += y * y; m[4] += y * z; m[5] += z * z; }
  const a = new THREE.Vector3(0.3, 1, 0.2).normalize();
  for (let k = 0; k < 60; k++) a.set(m[0] * a.x + m[1] * a.y + m[2] * a.z, m[1] * a.x + m[3] * a.y + m[4] * a.z, m[2] * a.x + m[4] * a.y + m[5] * a.z).normalize();
  return { c, a };
}

const everything = new MeshBVH(geometry(merge(parts.map((p) => p.mesh))));
const flesh = new MeshBVH(geometry(merge(parts.filter((p) => p.kind !== "bone" || true).map((p) => p.mesh))));
const AO = DIRS(56), ray = new THREE.Ray(), nrm = new THREE.Vector3();

function surface(part, normal) {
  const { pos, idx } = part.mesh, n = pos.length / 3;
  const fibre = new Float32Array(n * 3), tendon = new Float32Array(n), shade = new Float32Array(n);
  const { c, a } = principalAxis(pos), sign = part.side === "R" ? -1 : 1;
  const basis = new THREE.Vector3(Math.abs(a.x) < 0.8 ? 1 : 0, Math.abs(a.x) < 0.8 ? 0 : 1, 0).cross(a).normalize(), other = a.clone().cross(basis);
  // Fan-shaped muscles: fibres gather at the insertion, the end nearest the moving bone.
  let focus = null;
  if (part.fan) {
    const seg = part.segs.at(-1), d = Array.from({ length: n }, (_, i) => [distanceTo(seg, pos[i * 3] * sign, pos[i * 3 + 1], pos[i * 3 + 2]), i]).sort((p, q) => p[0] - q[0]).slice(0, Math.max(6, n * 0.06));
    focus = d.reduce((s, [, i]) => s.add(tmp.fromArray(pos, i * 3)), new THREE.Vector3()).divideScalar(d.length);
  }
  let lo = Infinity, hi = -Infinity;
  const along = new Float32Array(n), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) { p.fromArray(pos, i * 3); along[i] = focus ? p.distanceTo(focus) : p.sub(c).dot(a); lo = Math.min(lo, along[i]); hi = Math.max(hi, along[i]); }
  const own = part.kind === "muscle" ? new MeshBVH(geometry(part.mesh)) : null;
  const toCentre = focus ? c.clone().sub(focus).normalize() : null, fu = focus && new THREE.Vector3(0, 1, 0).cross(toCentre).normalize(), fv = focus && toCentre.clone().cross(fu);
  for (let i = 0; i < n; i++) {
    p.fromArray(pos, i * 3); nrm.fromArray(normal, i * 3);
    if (focus) { const d = p.clone().sub(focus), r = d.length() || 1e-6; fibre.set([(Math.atan2(d.dot(fu), d.dot(toCentre)) * (hi - lo)) * 0.55, (Math.atan2(d.dot(fv), d.dot(toCentre)) * (hi - lo)) * 0.55, r], i * 3); }
    else { const d = p.clone().sub(c); fibre.set([d.dot(basis), d.dot(other), d.dot(a)], i * 3); }
    if (own) {
      ray.origin.copy(p).addScaledVector(nrm, -3e-4); ray.direction.copy(nrm).negate();
      const hit = own.raycastFirst(ray, THREE.DoubleSide), thick = hit ? hit.distance : 0.03;
      const t = (along[i] - lo) / (hi - lo || 1), end = Math.min(t, 1 - t);
      tendon[i] = part.tendon ? 1 : part.sheet || focus
        ? Math.max(1 - smoothstep(0.02, 0.10, t), part.sheet ? (1 - smoothstep(0.0, 0.12, 1 - t)) * 0.9 : 0)
        : Math.max((1 - smoothstep(0.003, 0.0085, thick)) * smoothstep(0.5, 0.2, end) , 1 - smoothstep(0, 0.045, end));
    }
    let open = 0, seen = 0;
    for (const d of AO) {
      const f = d.dot(nrm);
      if (f <= 0.02) continue;
      seen += f; ray.origin.copy(p).addScaledVector(nrm, 6e-4); ray.direction.copy(d);
      const hit = (part.kind === "bone" ? everything : flesh).raycastFirst(ray, THREE.DoubleSide, 0, 0.11);
      open += f * (hit ? Math.min(1, hit.distance / 0.11) ** 0.8 : 1);
    }
    shade[i] = seen ? open / seen : 1;
  }
  if (part.source === "*rectus") {
    const b = box(pos);
    for (let i = 0; i < n; i++) { const t = (pos[i * 3 + 1] - b.min.y) / (b.max.y - b.min.y); tendon[i] = Math.max(1 - smoothstep(0, 0.09, t), ...[0.55, 0.71, 0.87].map((k) => 0.85 * Math.exp(-(((t - k) / 0.011) ** 2)))); }
  }
  if (part.source === "external oblique") {
    // In front of the semilunar line this muscle is a flat pale sheet.
    for (let i = 0; i < n; i++) { const x = Math.abs(pos[i * 3]), z = pos[i * 3 + 2]; tendon[i] = Math.max(tendon[i] * 0.3, (1 - smoothstep(0.072, 0.098, x)) * smoothstep(0.09, 0.13, z)); }
  }
  for (let pass = 0; pass < 2; pass++) for (const field of [tendon, shade]) {
    const sum = new Float32Array(n), cnt = new Float32Array(n);
    for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const q = idx[i + k]; sum[q] += field[idx[i + ((k + 1) % 3)]] + field[idx[i + ((k + 2) % 3)]]; cnt[q] += 2; }
    for (let i = 0; i < n; i++) if (cnt[i]) field[i] = field[i] * 0.5 + (sum[i] / cnt[i]) * 0.5;
  }
  return { fibre, tendon, shade };
}

/* ---------- write ---------- */

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const POS = 16000, table = [];

for (const kind of ["muscle", "bone", "skin"]) {
  const list = parts.filter((p) => p.kind === kind), pos = [], nor = [], joi = [], wei = [], fib = [], dat = [], idx = [];
  for (const part of list) {
    const base = pos.length / 3, id = kind === "muscle" ? table.length : 0, normal = normals(part.mesh), s = surface(part, normal), w = skinWeights(part);
    const { pos: P } = part.mesh;
    for (let i = 0; i < P.length / 3; i++) {
      pos.push(Math.round(P[i * 3] * POS), Math.round(P[i * 3 + 1] * POS), Math.round(P[i * 3 + 2] * POS));
      nor.push(...[0, 1, 2].map((k) => Math.round(normal[i * 3 + k] * 127)), 0);
      const top = [...w[i]].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((t, e) => t + e[1], 0);
      const bytes = top.map((e) => Math.round((e[1] / sum) * 255)); bytes[0] += 255 - bytes.reduce((t, e) => t + e, 0);
      for (let k = 0; k < 4; k++) { joi.push(top[k]?.[0] ?? 0); wei.push(bytes[k] ?? 0); }
      if (kind === "muscle") fib.push(...[0, 1, 2].map((k) => Math.round(s.fibre[i * 3 + k] * POS)));
      dat.push(id, Math.round(s.tendon[i] * 255), Math.round(Math.min(1, s.shade[i]) * 255), 0);
    }
    for (const i of part.mesh.idx) idx.push(i + base);
    if (kind === "muscle") {
      const b = box(P), centre = mid(b);
      // Label anchor: the outermost vertex near the middle of the muscle.
      let best = 0, score = -Infinity;
      for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i] - centre.x, P[i + 1] - centre.y, P[i + 2] - centre.z), out = s.shade[i / 3]; const q = out - d * 6; if (q > score) { score = q; best = i; } }
      table.push({ name: part.name, group: part.group, side: part.side, depth: part.depth, modelled: part.modelled, at: [0, 1, 2].map((k) => +P[best + k].toFixed(4)), n: [0, 1, 2].map((k) => +normal[best + k].toFixed(2)) });
    }
  }
  // Reorder for the vertex cache and for compression.
  const indices = new Uint32Array(idx), [remap, unique] = MeshoptEncoder.reorderMesh(indices, true, true);
  const shuffle = (src, size, Type) => { const out = new Type(unique * size); for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < size; k++) out[remap[i] * size + k] = src[i * size + k]; return out; };
  const acc = (type, array, normalized = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
  const prim = doc.createPrimitive()
    .setIndices(acc("SCALAR", unique < 65535 ? new Uint16Array(indices) : indices))
    .setAttribute("POSITION", acc("VEC3", shuffle(pos, 3, Int16Array)))
    .setAttribute("NORMAL", acc("VEC4", shuffle(nor, 4, Int8Array), true))
    .setAttribute("JOINTS_0", acc("VEC4", shuffle(joi, 4, Uint8Array)))
    .setAttribute("WEIGHTS_0", acc("VEC4", shuffle(wei, 4, Uint8Array), true))
    .setAttribute("_DATA", acc("VEC4", shuffle(dat, 4, Uint8Array)));
  if (kind === "muscle") prim.setAttribute("_FIBRE", acc("VEC3", shuffle(fib, 3, Int16Array)));
  scene.addChild(doc.createNode(kind).setMesh(doc.createMesh(kind).addPrimitive(prim)));
  log(kind, "triangles", idx.length / 3, "vertices", unique);
}

const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const glb = await io.writeBinary(doc);
fs.mkdirSync("public/models", { recursive: true });
fs.writeFileSync("public/models/anatomy.glb", glb);
fs.writeFileSync("src/data/anatomy-parts.json", `[\n${table.map((t) => JSON.stringify(t)).join(",\n")}\n]\n`);
fs.writeFileSync("src/data/rig.json", `${JSON.stringify({ scale: 1 / POS, bones: BONES, joints: Object.fromEntries(Object.entries(J).map(([k, p]) => [k, p.toArray().map((n) => +n.toFixed(4))])) }, null, 1)}\n`);
log("wrote", (glb.length / 1024).toFixed(0), "KB");
