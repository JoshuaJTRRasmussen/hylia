import * as THREE from 'three';
import { getModelClone } from '../engine/assetLoader';

// Tree model variants from Kenney Fantasy Town Kit
export const TREE_MODELS = [
  '/models/tree.glb',
  '/models/tree-crooked.glb',
  '/models/tree-high.glb',
  '/models/tree-high-crooked.glb',
  '/models/tree-high-round.glb',
];

// Fallback colors for procedural trees
const TRUNK_COLOR = 0x8b5a2b;
const CANOPY_COLOR = 0x228b22;

export class Tree {
  readonly mesh: THREE.Group;
  readonly position: THREE.Vector3;
  readonly modelPath: string | undefined;
  private _isChopped = false;

  constructor(x: number, z: number, modelPath?: string) {
    this.position = new THREE.Vector3(x, 0, z);
    this.modelPath = modelPath;

    // Try to use GLTF model, fall back to procedural
    if (modelPath) {
      const model = getModelClone(modelPath);
      if (model) {
        this.mesh = model;
        // Randomize scale slightly for variety
        const scale = 0.8 + Math.random() * 0.4;
        this.mesh.scale.setScalar(scale);
        // Random rotation
        this.mesh.rotation.y = Math.random() * Math.PI * 2;
      } else {
        this.mesh = this.createProceduralTree();
      }
    } else {
      this.mesh = this.createProceduralTree();
    }

    this.mesh.position.copy(this.position);
  }

  private createProceduralTree(): THREE.Group {
    const group = new THREE.Group();

    // Randomize tree proportions for variety
    const trunkHeight = 1.5 + Math.random() * 2;
    const trunkRadius = 0.15 + Math.random() * 0.1;
    const canopyScale = 0.8 + Math.random() * 0.4;

    // Trunk
    const trunkGeometry = new THREE.CylinderGeometry(
      trunkRadius * 0.7,
      trunkRadius,
      trunkHeight,
      8
    );
    const trunkMaterial = new THREE.MeshLambertMaterial({ color: TRUNK_COLOR });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Lower canopy (cone)
    const lowerCanopyGeometry = new THREE.ConeGeometry(1.2 * canopyScale, 2 * canopyScale, 8);
    const canopyMaterial = new THREE.MeshLambertMaterial({ color: CANOPY_COLOR });
    const lowerCanopy = new THREE.Mesh(lowerCanopyGeometry, canopyMaterial);
    lowerCanopy.position.y = trunkHeight + 0.8 * canopyScale;
    lowerCanopy.castShadow = true;
    lowerCanopy.receiveShadow = true;
    group.add(lowerCanopy);

    // Upper canopy (smaller cone)
    const upperCanopyGeometry = new THREE.ConeGeometry(0.8 * canopyScale, 1.5 * canopyScale, 8);
    const upperCanopy = new THREE.Mesh(upperCanopyGeometry, canopyMaterial);
    upperCanopy.position.y = trunkHeight + 2 * canopyScale;
    upperCanopy.castShadow = true;
    upperCanopy.receiveShadow = true;
    group.add(upperCanopy);

    // Add slight random tilt for organic feel
    group.rotation.x = (Math.random() - 0.5) * 0.05;
    group.rotation.z = (Math.random() - 0.5) * 0.05;

    return group;
  }

  get isChopped(): boolean {
    return this._isChopped;
  }

  /**
   * Removes the tree from the scene
   */
  chop(scene: THREE.Scene): void {
    if (this._isChopped) return;

    this._isChopped = true;
    scene.remove(this.mesh);

    // Dispose of geometries and materials
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
  }
}
