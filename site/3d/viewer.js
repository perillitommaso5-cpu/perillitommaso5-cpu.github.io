// The example home in 3D. Loaded only when a visitor asks for it.
import * as THREE from 'three';
import { OrbitControls } from './OrbitControls.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';

export async function show(box) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a7a68', 2.2));
  const sun = new THREE.DirectionalLight('#ffe7c4', 2.2);
  sun.position.set(6, 10, 4);
  scene.add(sun);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: home } = await loader.loadAsync(new URL('./home.glb', import.meta.url).href);
  scene.add(home);
  const size = new THREE.Box3().setFromObject(home).getSize(new THREE.Vector3());
  const radius = Math.hypot(size.x, size.z) / 2;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'The example home in 3D. Drag to turn it, or use the buttons below.');
  box.replaceChildren(canvas);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.maxPolarAngle = 1.3;
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener('change', draw);

  // Far enough to see the whole home, also on a narrow screen.
  const distance = () => (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) / Math.min(1, camera.aspect * 0.9) * 0.9;
  const place = (polar, azimuth, length = distance()) => {
    camera.position.setFromSphericalCoords(length, polar, azimuth);
    controls.update();
    draw();
  };
  const resize = () => {
    renderer.setSize(box.clientWidth, box.clientHeight, false);
    camera.aspect = box.clientWidth / box.clientHeight;
    camera.updateProjectionMatrix();
    controls.minDistance = radius;
    controls.maxDistance = distance() * 1.3;
    draw();
  };
  resize();
  place(0.85, 0.7);
  new ResizeObserver(resize).observe(box);

  const now = () => new THREE.Spherical().setFromVector3(camera.position);
  return {
    top: () => place(0.001, 0),
    corner: () => place(0.85, 0.7),
    left: () => { const s = now(); place(s.phi, s.theta - Math.PI / 4, s.radius); },
    right: () => { const s = now(); place(s.phi, s.theta + Math.PI / 4, s.radius); },
    closer: () => { const s = now(); place(s.phi, s.theta, Math.max(radius, s.radius * 0.8)); },
    farther: () => { const s = now(); place(s.phi, s.theta, Math.min(controls.maxDistance, s.radius * 1.25)); },
  };
}
