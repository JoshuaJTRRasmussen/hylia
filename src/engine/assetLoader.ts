import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const modelCache = new Map<string, THREE.Group>();

/**
 * Loads a GLTF model and caches it for reuse
 */
export async function loadModel(path: string): Promise<THREE.Group> {
  // Check cache first
  const cached = modelCache.get(path);
  if (cached) {
    return cached.clone();
  }

  return new Promise((resolve, reject) => {
    gltfLoader.load(
      path,
      (gltf: GLTF) => {
        const model = gltf.scene;

        // Enable shadows and fix materials on all meshes
        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            // Handle vertex colors (used by Kenney models)
            if (child.geometry.attributes.color) {
              const material = child.material as THREE.MeshStandardMaterial;
              material.vertexColors = true;
            }
          }
        });

        // Cache the original
        modelCache.set(path, model);

        // Return a clone
        resolve(model.clone());
      },
      undefined,
      (error) => {
        console.error(`Failed to load model: ${path}`, error);
        reject(error);
      }
    );
  });
}

/**
 * Preloads multiple models
 */
export async function preloadModels(paths: string[]): Promise<void> {
  await Promise.all(paths.map((path) => loadModel(path)));
}

/**
 * Gets a clone of a cached model (must be preloaded first)
 */
export function getModelClone(path: string): THREE.Group | null {
  const cached = modelCache.get(path);
  if (cached) {
    return cached.clone();
  }
  return null;
}
