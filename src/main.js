import * as THREE from 'three';
import { generateTerrain, setupMovement, tickUpdate } from './terrain.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 100, 200);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

generateTerrain(scene, camera);
const move = setupMovement(camera);

const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(100, 100, 100);
scene.add(light);
scene.add(new THREE.AmbientLight(0x888888));

let isMouseDown = false;
let lastX = 0, lastY = 0;

window.addEventListener('mousedown', (e) => {
  isMouseDown = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
window.addEventListener('mouseup', () => isMouseDown = false);
window.addEventListener('mousemove', (e) => {
  if (!isMouseDown) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  camera.rotation.y -= dx * 0.002;
  camera.rotation.x -= dy * 0.002;
  camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x));
  lastX = e.clientX;
  lastY = e.clientY;
});

let lastChunkX = null, lastChunkZ = null;

function animate() {
  requestAnimationFrame(animate);

  move(0.016);
  tickUpdate(scene);

  const cx = Math.floor(camera.position.x / 100);
  const cz = Math.floor(camera.position.z / 100);
  if (cx !== lastChunkX || cz !== lastChunkZ) {
    console.log(`📍 Moved to new chunk: ${cx}, ${cz}`);
    lastChunkX = cx;
    lastChunkZ = cz;
  }

  renderer.render(scene, camera);
}
animate();