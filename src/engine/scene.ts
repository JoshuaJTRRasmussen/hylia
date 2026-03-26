import * as THREE from 'three';

const SKY_COLOR = 0x87ceeb;
const FOG_DENSITY = 0.015;
const SUN_COLOR = 0xfff4e0;
const SUN_INTENSITY = 1.2;
const AMBIENT_COLOR = 0x88aacc;
const AMBIENT_INTENSITY = 0.4;

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();

  scene.background = new THREE.Color(SKY_COLOR);
  scene.fog = new THREE.FogExp2(SKY_COLOR, FOG_DENSITY);

  return scene;
}

export function createLighting(scene: THREE.Scene): {
  sun: THREE.DirectionalLight;
  ambient: THREE.AmbientLight;
} {
  // Directional light (sun)
  const sun = new THREE.DirectionalLight(SUN_COLOR, SUN_INTENSITY);
  sun.position.set(50, 100, 50);
  sun.castShadow = true;

  // Shadow map settings
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 200;
  sun.shadow.camera.left = -50;
  sun.shadow.camera.right = 50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  sun.shadow.bias = -0.0001;

  scene.add(sun);

  // Ambient light for fill
  const ambient = new THREE.AmbientLight(AMBIENT_COLOR, AMBIENT_INTENSITY);
  scene.add(ambient);

  return { sun, ambient };
}
