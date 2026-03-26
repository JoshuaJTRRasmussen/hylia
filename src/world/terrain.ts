import * as THREE from 'three';

const TERRAIN_SIZE = 200;
const TERRAIN_COLOR = 0x4a7c32;

export function createTerrain(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, 32, 32);
  const material = new THREE.MeshLambertMaterial({ color: TERRAIN_COLOR });

  const terrain = new THREE.Mesh(geometry, material);
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;

  return terrain;
}

export function getTerrainBounds(): { min: number; max: number } {
  const halfSize = TERRAIN_SIZE / 2;
  return { min: -halfSize, max: halfSize };
}
