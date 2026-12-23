import * as THREE from './tooling/node_modules/three/build/three.module.js';
import { OrbitControls } from './tooling/node_modules/three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from './tooling/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from './tooling/node_modules/three/examples/jsm/environments/RoomEnvironment.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.90;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf5f5f6);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
camera.position.set(6.6, 3.65, 6.35);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.14, 0.92);
controls.enablePan = false;
controls.enableDamping = true;
controls.minZoom = 0.69;
controls.maxZoom = 2.9;
controls.minPolarAngle = 0.1;
controls.maxPolarAngle = Math.PI * 0.96;
controls.update();

const environment = new RoomEnvironment();
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = pmrem.fromScene(environment, 0.06);
scene.environment = studio.texture;
scene.environmentIntensity = 0.83;
environment.dispose();
pmrem.dispose();

function light(color, intensity, x, y, z) {
  const lamp = new THREE.DirectionalLight(color, intensity);
  lamp.position.set(x, y, z);
  scene.add(lamp);
  return lamp;
}

const key = light(0xfff3ee, 2.35, -3.4, 8.8, 4.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 22 });
key.shadow.normalBias = 0.024;
key.shadow.bias = -0.00006;
key.shadow.radius = 6;
light(0xe4edff, 1.0, 4.5, 4, -3);
scene.add(new THREE.HemisphereLight(0xfffeff, 0xc3bbc5, 0.95));

const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.09 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.018;
floor.receiveShadow = true;
scene.add(floor);

const mask = document.createElement('canvas');
mask.width = mask.height = 96;
const context = mask.getContext('2d');
const falloff = context.createRadialGradient(48, 48, 2, 48, 48, 47);
falloff.addColorStop(0, 'rgba(24,18,23,0.40)');
falloff.addColorStop(0.35, 'rgba(24,18,23,0.24)');
falloff.addColorStop(0.75, 'rgba(24,18,23,0.07)');
falloff.addColorStop(1, 'rgba(24,18,23,0)');
context.fillStyle = falloff;
context.fillRect(0, 0, 96, 96);
const shadowMap = new THREE.CanvasTexture(mask);
shadowMap.colorSpace = THREE.SRGBColorSpace;
function contactShadow(x, z, width, length, opacity) {
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, opacity, depthWrite: false,
  }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(x, -0.013, z);
  scene.add(surface);
}
contactShadow(0, 0, 2.9, 3.6, 0.64);
for (const x of [-0.71, 0.71]) {
  for (const z of [-0.72, 0.72]) contactShadow(x, z, 0.79, 0.91, 0.76);
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / height;
  const halfHeight = Math.max(1.86, 2.27 / aspect);
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  render();
}

function render() {
  renderer.render(scene, camera);
}

window.addEventListener('resize', resize);
controls.addEventListener('change', render);
renderer.setAnimationLoop(() => controls.update());
resize();

const bytes = Uint8Array.from(atob(document.querySelector('#model').textContent.trim()), c => c.charCodeAt(0));
new GLTFLoader().parse(bytes.buffer, '', gltf => {
  gltf.scene.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(gltf.scene);
  canvas.dataset.ready = 'true';
  render();
}, error => {
  document.querySelector('p').textContent = 'Не удалось открыть 3D-модель';
  console.error(error);
});
