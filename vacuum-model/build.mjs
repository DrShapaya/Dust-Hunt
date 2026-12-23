import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rolldown } from './tooling/node_modules/rolldown/dist/index.mjs';
import * as THREE from './tooling/node_modules/three/build/three.module.js';
import { GLTFExporter } from './tooling/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from './tooling/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';

const here = name => new URL(name, import.meta.url);
const tau = 2 * Math.PI;
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const xy = (x, y) => new THREE.Vector2(x, y);
const materials = {
  enamel: new THREE.MeshPhysicalMaterial({
    name: 'Vermilion enamel', color: 0xc81c29, roughness: 0.32,
    metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.31,
  }),
  button: new THREE.MeshPhysicalMaterial({
    name: 'Signal red', color: 0xfa2a36, roughness: 0.31, clearcoat: 0.45,
  }),
  plastic: matte('Graphite polymer', 0x383841, 0.48),
  dark: matte('Recessed graphite', 0x16161c, 0.68),
  rubber: matte('Tire rubber', 0x212124, 0.72),
  hose: matte('Flexible graphite rubber', 0x33343b, 0.47),
  interior: matte('Intake interior', 0x17171e, 0.67),
  rim: matte('Nozzle edge', 0x45444c, 0.45),
  metal: new THREE.MeshStandardMaterial({
    name: 'Satin nickel', color: 0xb9b8bf, roughness: 0.35, metalness: 0.77,
  }),
  spring: new THREE.MeshStandardMaterial({
    name: 'Blackened spring steel', color: 0x5e6069, roughness: 0.37, metalness: 0.66,
  }),
};

function matte(name, color, roughness) {
  return new THREE.MeshStandardMaterial({ name, color, roughness });
}

function group(parent, name, x = 0, y = 0, z = 0) {
  const result = new THREE.Group();
  result.name = name;
  result.position.set(x, y, z);
  parent?.add(result);
  return result;
}

function mesh(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

function box(parent, name, width, height, depth, bevel, material, x, y, z) {
  return mesh(parent, name, new RoundedBoxGeometry(width, height, depth, 2, bevel), material, x, y, z);
}

function tankHatch(parent, name, width, height, depth, bevel, material, y) {
  const rings = [];
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24 - 0.5) * width;
    const corner = Math.max(0, Math.abs(x) - width / 2 + bevel);
    const halfLength = depth / 2 - bevel + Math.sqrt(Math.max(0, bevel * bevel - corner * corner));
    const sag = 0.66 * (1 - Math.sqrt(1 - (x / 0.6204) ** 2));
    const section = [];
    for (let j = 0; j < 32; j++) {
      const a = j / 32 * tau;
      const round = value => Math.sign(value) * Math.pow(Math.abs(value), 0.24);
      section.push(point(x, -sag + height / 2 * round(Math.cos(a)), halfLength * round(Math.sin(a))));
    }
    rings.push(section);
  }
  for (const [end, side] of [[rings[0], -1], [rings.at(-1), 1]]) {
    const center = end[0].clone().add(end[end.length / 2]).multiplyScalar(0.5);
    const cap = end.map(vertex => vertex.clone().lerp(center, 0.999));
    if (side < 0) rings.unshift(cap);
    else rings.push(cap);
  }
  return mesh(parent, name, loft(rings), material, 0, y, 0.55);
}

function cylinder(parent, name, radius, length, material, x, y, z, segments = 32) {
  return mesh(parent, name, new THREE.CylinderGeometry(radius, radius, length, segments), material, x, y, z);
}

function lathe(parent, name, profile, segments, material, x = 0, y = 0, z = 0) {
  return mesh(parent, name, new THREE.LatheGeometry(profile.map(([r, a]) => xy(r, a)), segments), material, x, y, z);
}

function screw(parent, x, y, z, direction, size = 0.033) {
  const fastener = group(parent, 'Recessed slotted fastener', x, y, z);
  fastener.quaternion.setFromUnitVectors(point(0, 0, 1), direction);
  const head = lathe(fastener, 'Screw head', [
    [0, -0.003], [size * 0.82, -0.003], [size, 0.000],
    [size * 0.94, 0.006], [size * 0.77, 0.009], [0, 0.009],
  ], 16, materials.metal);
  head.rotation.x = Math.PI / 2;
  const recess = box(fastener, 'Drive slot', size * 1.17, size * 0.22, 0.003, 0.0014, materials.dark, 0, 0, 0.009);
  recess.rotation.z = x * 8 + z * 4 + 0.46;
}

function loft(rings) {
  const pointsPerRing = rings[0].length;
  const vertices = rings.flatMap(ring => ring.flatMap(vertex => vertex.toArray()));
  const indices = [];
  for (let row = 0; row < rings.length - 1; row++) {
    for (let col = 0; col < pointsPerRing; col++) {
      const a = row * pointsPerRing + col;
      const b = row * pointsPerRing + (col + 1) % pointsPerRing;
      const c = a + pointsPerRing;
      const d = b + pointsPerRing;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const vacuum = group(null, 'Dust Hunt vacuum');
vacuum.userData = { forward: '+Z', up: '+Y' };
const body = group(vacuum, 'Tank and chassis');
const tankProfile = [];
for (let i = 0; i <= 16; i++) {
  const a = i / 16 * Math.PI / 2;
  tankProfile.push([Math.sin(a) * 0.66, -0.72 - Math.cos(a) * 0.52]);
}
tankProfile.push([0.66, 0.72]);
for (let i = 1; i <= 16; i++) {
  const a = i / 16 * Math.PI / 2;
  tankProfile.push([Math.cos(a) * 0.66, 0.72 + Math.sin(a) * 0.52]);
}
const shell = lathe(body, 'Rounded enamel shell', tankProfile, 72, materials.enamel, 0, 0.81);
shell.rotation.x = Math.PI / 2;
shell.scale.x = 0.94;
box(body, 'Undercarriage', 1.02, 0.20, 1.91, 0.095, materials.dark, 0, 0.30, 0);
box(body, 'Bottom access plate', 0.84, 0.044, 1.31, 0.022, materials.plastic, 0, 0.19, 0);
for (const x of [-0.33, 0.33]) {
  for (const z of [-0.51, 0.51]) screw(body, x, 0.166, z, point(0, -1, 0), 0.024);
}

const wheels = group(vacuum, 'Wheel assemblies');
const tireProfile = [
  [0.275, -0.159], [0.326, -0.157], [0.371, -0.151], [0.405, -0.134],
  [0.428, -0.104], [0.439, -0.064], [0.442, -0.027], [0.442, 0.027],
  [0.439, 0.064], [0.428, 0.104], [0.405, 0.134], [0.371, 0.151],
  [0.326, 0.157], [0.275, 0.159], [0.236, 0.153], [0.234, 0.127],
  [0.234, -0.127], [0.236, -0.153], [0.275, -0.159],
];
const hubProfile = [
  [0, 0.149], [0.188, 0.149], [0.224, 0.156], [0.238, 0.173],
  [0.238, 0.191], [0.224, 0.208], [0.199, 0.216], [0.124, 0.222], [0, 0.224],
];
for (const [axleName, z] of [['Front', 0.72], ['Rear', -0.72]]) {
  const axle = cylinder(body, axleName + ' axle', 0.092, 1.48, materials.spring, 0, 0.442, z);
  axle.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    const wheel = group(wheels, axleName + (side < 0 ? ' left wheel' : ' right wheel'), side * 0.71, 0.442, z);
    wheel.rotation.z = -side * Math.PI / 2;
    lathe(wheel, 'Rounded tire', tireProfile, 56, materials.rubber);
    lathe(wheel, 'Hub gasket', [[0, 0.139], [0.241, 0.139], [0.258, 0.151],
      [0.257, 0.165], [0.244, 0.178], [0, 0.178]], 56, materials.dark);
    lathe(wheel, 'Satin metal hubcap', hubProfile, 56, materials.metal);
    const groove = mesh(wheel, 'Molded sidewall bead', new THREE.TorusGeometry(0.302, 0.005, 6, 56),
      materials.hose, 0, 0.158);
    groove.rotation.x = -Math.PI / 2;
  }
}

const rear = group(body, 'Rear service cover', 0, 0.83, -1.222);
box(rear, 'Rear cover gasket', 0.43, 0.38, 0.05, 0.027, materials.dark, 0, 0, 0);
box(rear, 'Rear cover', 0.395, 0.34, 0.058, 0.035, materials.plastic, 0, 0, -0.021);
for (const x of [-0.14, 0.14]) {
  for (const y of [-0.112, 0.112]) screw(rear, x, y, -0.051, point(0, 0, -1), 0.024);
}

const top = group(vacuum, 'Top controls');
tankHatch(top, 'Curved front hatch seal', 0.65, 0.043, 0.48, 0.021, materials.dark, 1.451);
tankHatch(top, 'Curved front hatch', 0.61, 0.060, 0.44, 0.029, materials.plastic, 1.473);
for (const x of [-0.205, 0.205]) {
  screw(top, x, 1.468, 0.64, point(x * 1.7, 1, 0).normalize(), 0.024);
}
box(top, 'Motor housing skirt', 0.79, 0.141, 0.81, 0.057, materials.dark, 0, 1.406, -0.33);
box(top, 'Motor housing core', 0.69, 0.275, 0.75, 0.050, materials.dark, 0, 1.558, -0.33);
box(top, 'Motor housing lid', 0.82, 0.109, 0.84, 0.052, materials.plastic, 0, 1.691, -0.33);
box(top, 'Rear face plate', 0.78, 0.229, 0.055, 0.030, materials.plastic, 0, 1.554, -0.711);
box(top, 'Front face plate', 0.78, 0.229, 0.055, 0.030, materials.plastic, 0, 1.554, 0.051);

function roundedRect(path, w, h, r, x = 0, y = 0) {
  const l = x - w / 2, b = y - h / 2, right = x + w / 2, top = y + h / 2;
  path.moveTo(l + r, b);
  path.lineTo(right - r, b);
  path.quadraticCurveTo(right, b, right, b + r);
  path.lineTo(right, top - r);
  path.quadraticCurveTo(right, top, right - r, top);
  path.lineTo(l + r, top);
  path.quadraticCurveTo(l, top, l, top - r);
  path.lineTo(l, b + r);
  path.quadraticCurveTo(l, b, l + r, b);
}

const grillShape = new THREE.Shape();
roundedRect(grillShape, 0.761, 0.229, 0.041);
for (let i = -3; i <= 3; i++) {
  const slot = new THREE.Path();
  roundedRect(slot, 0.042, 0.147, 0.018, i * 0.087);
  grillShape.holes.push(slot);
}
const grill = new THREE.ExtrudeGeometry(grillShape, {
  depth: 0.020, bevelEnabled: true, bevelSize: 0.0045, bevelThickness: 0.0045,
  bevelSegments: 2, curveSegments: 4, steps: 1,
});
for (const side of [-1, 1]) {
  const vent = mesh(top, side < 0 ? 'Left vent grille' : 'Right vent grille', grill, materials.plastic, side * 0.383, 1.548, -0.33);
  vent.rotation.y = side * Math.PI / 2;
  screw(top, side * 0.294, 1.608, 0.080, point(0, 0, 1), 0.023);
  screw(top, side * 0.294, 1.608, -0.740, point(0, 0, -1), 0.023);
}
box(top, 'Power switch socket', 0.36, 0.081, 0.32, 0.037, materials.dark, -0.07, 1.758, -0.21);
box(top, 'Power switch', 0.275, 0.10, 0.238, 0.030, materials.button, -0.07, 1.822, -0.21);

const antenna = group(top, 'Spring antenna', 0.243, 1.718, -0.566);
lathe(antenna, 'Antenna foot', [[0, 0], [0.067, 0], [0.067, 0.022], [0.045, 0.052], [0, 0.052]], 32, materials.dark);
const rodPath = new THREE.CatmullRomCurve3([
  point(0, 0.035, 0), point(0.008, 0.17, -0.005), point(0.055, 0.315, -0.051),
  point(0.13, 0.436, -0.10), point(0.205, 0.525, -0.15),
]);
mesh(antenna, 'Antenna rod', new THREE.TubeGeometry(rodPath, 30, 0.016, 10, false), materials.spring);
const coilPoints = [];
for (let i = 0; i <= 86; i++) {
  const t = i / 86;
  const along = 0.28 + 0.53 * t;
  const center = rodPath.getPoint(along);
  const axis = rodPath.getTangent(along).normalize();
  const u = point(0, 0, 1).cross(axis).normalize();
  const v = axis.clone().cross(u);
  const radius = (0.100 - 0.028 * t) * (0.84 + 0.16 * Math.sin(Math.PI * t));
  const angle = tau * 3.05 * t;
  coilPoints.push(center.addScaledVector(u, Math.cos(angle) * radius).addScaledVector(v, Math.sin(angle) * radius));
}
const coil = new THREE.CatmullRomCurve3(coilPoints);
mesh(antenna, 'Antenna spring', new THREE.TubeGeometry(coil, 106, 0.013, 8, false), materials.spring);
mesh(antenna, 'Red antenna tip', new THREE.SphereGeometry(0.065, 24, 16), materials.button, 0.205, 0.525, -0.15);

const hose = group(vacuum, 'Hose and funnel');
const flange = lathe(hose, 'Front hose mounting flange', [
  [0, -0.05], [0.245, -0.05], [0.276, -0.02], [0.277, 0.015], [0.249, 0.045],
  [0.197, 0.056], [0.182, 0.10], [0.165, 0.146], [0, 0.146],
], 56, materials.plastic, 0, 0.81, 1.207);
flange.rotation.x = Math.PI / 2;
for (let i = 0; i < 5; i++) {
  const a = i / 5 * tau + 0.26;
  screw(hose, Math.cos(a) * 0.226, 0.81 + Math.sin(a) * 0.226, 1.26, point(0, 0, 1), 0.024);
}
const hosePath = new THREE.CatmullRomCurve3([
  point(0, 0.81, 1.30), point(0, 0.782, 1.52), point(0, 0.896, 1.82),
  point(0, 1.21, 1.98), point(0, 1.66, 2.035), point(0, 2.05, 2.17),
  point(0, 2.215, 2.44), point(0, 2.226, 2.71), point(0, 2.191, 2.88),
]);
hosePath.arcLengthDivisions = 512;
const ridges = 28;
const hoseSegments = ridges * 7;
const frames = hosePath.computeFrenetFrames(hoseSegments, false);
const hoseRings = [];
for (let i = 0; i <= hoseSegments; i++) {
  const t = i / hoseSegments;
  const center = hosePath.getPointAt(t);
  const crest = Math.pow((1 - Math.cos(t * ridges * tau)) / 2, 0.63);
  const radius = 0.142 + 0.039 * crest - 0.011 * t;
  hoseRings.push(Array.from({ length: 28 }, (_, j) => {
    const a = j / 28 * tau;
    return center.clone().addScaledVector(frames.normals[i], radius * Math.cos(a))
      .addScaledVector(frames.binormals[i], radius * Math.sin(a));
  }));
}
mesh(hose, 'Molded accordion hose', loft(hoseRings), materials.hose);

const nozzle = group(hose, 'Hollow trapezoid nozzle', 0, 2.192, 2.83);
nozzle.rotation.x = 0.23;
const coupling = lathe(nozzle, 'Molded nozzle cuff', [
  [0, -0.072], [0.145, -0.072], [0.162, -0.045], [0.162, 0.059], [0.149, 0.09], [0, 0.09],
], 48, materials.plastic);
coupling.rotation.x = Math.PI / 2;

function nozzleRing(z, upper, lower, height, roundness) {
  const corners = [xy(upper, height), xy(-upper, height), xy(-lower, -height), xy(lower, -height)];
  const ring = [];
  for (let i = 0; i < corners.length; i++) {
    const corner = corners[i];
    const before = corner.clone().lerp(corners[(i + 3) % 4], roundness);
    const after = corner.clone().lerp(corners[(i + 1) % 4], roundness);
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const u = 1 - t;
      const p = before.clone().multiplyScalar(u * u)
        .addScaledVector(corner, 2 * t * u).addScaledVector(after, t * t);
      ring.push(point(p.x, p.y, z));
    }
  }
  return ring;
}

const lip = nozzleRing(0.475, 0.387, 0.273, 0.316, 0.16);
const mouth = nozzleRing(0.495, 0.348, 0.238, 0.274, 0.18);
mesh(nozzle, 'Tapered funnel exterior', loft([
  nozzleRing(0.031, 0.152, 0.152, 0.142, 0.49),
  nozzleRing(0.082, 0.179, 0.166, 0.157, 0.42),
  nozzleRing(0.438, 0.374, 0.262, 0.305, 0.17),
  nozzleRing(0.458, 0.386, 0.273, 0.316, 0.16),
  lip,
]), materials.plastic);
mesh(nozzle, 'Rounded intake lip', loft([
  lip, nozzleRing(0.491, 0.379, 0.267, 0.307, 0.16),
  nozzleRing(0.500, 0.361, 0.251, 0.290, 0.17), mouth,
]), materials.rim);
mesh(nozzle, 'Dark funnel walls', loft([
  mouth, nozzleRing(0.482, 0.340, 0.232, 0.268, 0.18),
  nozzleRing(0.371, 0.291, 0.200, 0.226, 0.22),
  nozzleRing(0.091, 0.121, 0.110, 0.114, 0.44),
]), materials.interior);
const throat = cylinder(nozzle, 'Recessed throat', 0.127, 0.028, materials.dark, 0, 0, 0.094, 32);
throat.rotation.x = Math.PI / 2;

// Give the model a grounded, centered chassis pivot for later use.
vacuum.updateMatrixWorld(true);
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const glb = Buffer.from(await new GLTFExporter().parseAsync(vacuum, { binary: true }));
await writeFile(here('vacuum.glb'), glb);
await writeFile(here('sand-asset.js'), 'const sandVacuumGLB = "' + glb.toString('base64') + '";\n');

const bundle = await rolldown({ input: fileURLToPath(here('preview.mjs')) });
const { output } = await bundle.generate({ format: 'iife', minify: true });
const renderer = output.find(part => part.type === 'chunk').code;
await bundle.close();
const template = await readFile(here('preview-template.html'), 'utf8');
await writeFile(here('preview.html'), template
  .replace('<!-- model -->', glb.toString('base64'))
  .replace('<!-- renderer -->', () => renderer.replaceAll('</script', '<\\/script')));
console.log('Vacuum exported', glb.length, 'bytes');
