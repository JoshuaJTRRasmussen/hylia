import * as THREE from 'three';
import { getModelClone } from '../engine/assetLoader';

export const SHOP_MODELS = {
  trading: '/models/stall-green.glb',
  blacksmith: '/models/stall-red.glb',
  worker: '/models/stall.glb',
};

export type ShopType = 'trading' | 'blacksmith' | 'worker';

export class Shop {
  readonly mesh: THREE.Group;
  readonly position: THREE.Vector3;
  readonly name: string;
  readonly shopType: ShopType;

  constructor(x: number, z: number, name: string = 'Trading Post', shopType: ShopType = 'trading') {
    this.position = new THREE.Vector3(x, 0, z);
    this.name = name;
    this.shopType = shopType;

    const modelPath = SHOP_MODELS[shopType];
    const model = getModelClone(modelPath);
    if (model) {
      this.mesh = model;
      this.mesh.scale.setScalar(1);
    } else {
      // Fallback to a simple box if model not loaded
      this.mesh = this.createFallbackMesh();
    }

    this.mesh.position.copy(this.position);
    // Rotate to face the center of the map
    this.mesh.rotation.y = Math.atan2(-x, -z);
  }

  private createFallbackMesh(): THREE.Group {
    const group = new THREE.Group();

    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const box = new THREE.Mesh(geometry, material);
    box.position.y = 1;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    return group;
  }
}
