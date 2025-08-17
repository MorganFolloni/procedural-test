
// ✅ terrainWorker.js corrigé – génération de maillage sans artefact LOD

import { OpenSimplexNoise } from './noise.js';

const noise = new OpenSimplexNoise(42);
const biomeNoise = new OpenSimplexNoise(1337);

// Réception depuis le main thread
self.onmessage = (e) => {
  const { cx, cz, chunkSize, resolution, waterLevel, key } = e.data;

  const positions = [];
  const colors = [];

  const islandRadius = 500;

  for (let z = 0; z <= resolution; z++) {
    for (let x = 0; x <= resolution; x++) {
      const px = (x / resolution - 0.5) * chunkSize;
      const pz = (z / resolution - 0.5) * chunkSize;

      const worldX = px + cx * chunkSize;
      const worldZ = pz + cz * chunkSize;

      const dist = Math.sqrt(worldX * worldX + worldZ * worldZ);
      const islandFalloff = Math.max(0, 1 - Math.pow(dist / islandRadius, 2));

      const biomeVal = (biomeNoise.noise2D(worldX / 150, worldZ / 150) + 1) / 2;

      const hPlain = noise.noise2D(worldX / 40, worldZ / 40) * 2;
      const hHill = noise.noise2D(worldX / 30, worldZ / 30) * 5 + noise.noise2D(worldX / 10, worldZ / 10) * 1.5;
      const hMount = ridgeNoise(worldX, worldZ) * 20;

      const elevation = lerp(hPlain, hHill, biomeVal);
      const baseHeight = lerp(elevation, hMount, biomeVal * biomeVal);
      const height = baseHeight * islandFalloff;

      positions.push(px, height, pz);

      // Couleurs pastel
      let color;
      if (height < waterLevel + 0.5) {
        color = [0.6, 0.7, 0.9]; // Eau pastel
      } else if (biomeVal < 0.4) {
        color = [0.7, 0.85, 0.7]; // Plaine pastel
      } else if (biomeVal < 0.7) {
        color = [0.5, 0.7, 0.5]; // Colline
      } else {
        color = [0.75, 0.75, 0.75]; // Montagne pastel
      }
      colors.push(...color);
    }
  }

  self.postMessage({ key, positions, colors });
};

function ridgeNoise(x, z) {
  let value = 0;
  let freq = 0.005;
  let amp = 1;
  for (let i = 0; i < 5; i++) {
    const n = 1 - Math.abs(noise.noise2D(x * freq, z * freq));
    value += n * amp;
    freq *= 2;
    amp *= 0.5;
  }
  return value;
}

function lerp(a, b, t) {
  return a * (1 - t) + b * t;
}
