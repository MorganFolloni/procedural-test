// ✅ terrain.js — LOD dynamique robuste basé sur position (cx, cz) uniquement

import * as THREE from 'three';

const chunkSize = 50;
const renderDistance = 4;
const waterLevel = 2;

const chunks = new Map(); // key = "cx,cz", value = { mesh, resolution }
let camera;
let worker;

function getLODResolution(distance) {
  if (distance < 150) return 128;
  if (distance < 300) return 16;
  return 8;
}

export function generateTerrain(scene, cam) {
  camera = cam;

  const waterGeo = new THREE.PlaneGeometry(5000, 5000);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3366cc,
    transparent: true,
    opacity: 0.5
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = waterLevel;
  scene.add(water);

  worker = new Worker(new URL('./terrainWorker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const { key, positions, colors } = e.data;
    const [cx, cz, resolution] = key.split(',').map(Number);
    const geometry = new THREE.PlaneGeometry(chunkSize, chunkSize, resolution, resolution);
    geometry.rotateX(-Math.PI / 2);

    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(cx * chunkSize, 0, cz * chunkSize);

    const posKey = `${cx},${cz}`;
    const old = chunks.get(posKey);
    if (old) {
      scene.remove(old.mesh);
      old.mesh.geometry.dispose();
      old.mesh.material.dispose();
    }

    chunks.set(posKey, { mesh, resolution });
    scene.add(mesh);
  };

  updateChunks(scene);
}

function updateChunks(scene) {
  const cx = Math.floor(camera.position.x / chunkSize);
  const cz = Math.floor(camera.position.z / chunkSize);
  const active = new Set();

  for (let dx = -renderDistance; dx <= renderDistance; dx++) {
    for (let dz = -renderDistance; dz <= renderDistance; dz++) {
      const dist = Math.sqrt(dx * dx + dz * dz) * chunkSize;
      const resolution = getLODResolution(dist);
      const px = cx + dx;
      const pz = cz + dz;
      const posKey = `${px},${pz}`;
      active.add(posKey);

      const existing = chunks.get(posKey);
      if (!existing || existing.resolution !== resolution) {
        if (existing) {
          scene.remove(existing.mesh);
          existing.mesh.geometry.dispose();
          existing.mesh.material.dispose();
          chunks.delete(posKey);
        }

        const key = `${px},${pz},${resolution}`;
        worker.postMessage({
          cx: px,
          cz: pz,
          chunkSize,
          resolution,
          waterLevel,
          key
        });
      }
    }
  }

  // Décharge les chunks trop loin
  for (const [key, { mesh }] of chunks.entries()) {
    if (!active.has(key)) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      chunks.delete(key);
    }
  }
}

export function setupMovement(camera) {
  const keys = {};
  window.addEventListener('keydown', e => keys[e.code] = true);
  window.addEventListener('keyup', e => keys[e.code] = false);
  window.addEventListener('wheel', e => camera.position.y -= e.deltaY * 0.01);

  return function move(delta) {
    const speed = 30 * delta;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(camera.up, forward).normalize();

    if (keys['ArrowUp']) camera.position.addScaledVector(forward, speed);
    if (keys['ArrowDown']) camera.position.addScaledVector(forward, -speed);
    if (keys['ArrowLeft']) camera.position.addScaledVector(right, -speed);
    if (keys['ArrowRight']) camera.position.addScaledVector(right, speed);
  };
}

export function tickUpdate(scene) {
  updateChunks(scene);
}
