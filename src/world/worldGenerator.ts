import * as THREE from 'three';
import { Tree, TREE_MODELS } from './tree';
import { Shop, SHOP_MODELS, ShopType } from './shop';
import { getTerrainBounds } from './terrain';
import { preloadModels } from '../engine/assetLoader';

const TREE_COUNT_MIN = 40;
const TREE_COUNT_MAX = 80;
const MIN_TREE_SPACING = 5;
const SPAWN_CLEAR_ZONE = 15;
const TERRAIN_MARGIN = 10;

export class WorldGenerator {
  private trees: Tree[] = [];
  private shops: Shop[] = [];
  private modelsLoaded = false;

  /**
   * Preloads all models
   */
  async preloadAssets(): Promise<void> {
    try {
      const shopModels = Object.values(SHOP_MODELS);
      await preloadModels([...TREE_MODELS, ...shopModels]);
      this.modelsLoaded = true;
      console.log('Models loaded successfully');
    } catch (error) {
      console.warn('Failed to load models:', error);
      this.modelsLoaded = false;
    }
  }

  /**
   * Creates a shop at the specified position
   */
  createShop(
    scene: THREE.Scene,
    x: number,
    z: number,
    name: string = 'Trading Post',
    shopType: ShopType = 'trading'
  ): Shop {
    const shop = new Shop(x, z, name, shopType);
    this.shops.push(shop);
    scene.add(shop.mesh);
    return shop;
  }

  /**
   * Creates a blacksmith shop for axe upgrades
   */
  createBlacksmith(scene: THREE.Scene, x: number, z: number): Shop {
    return this.createShop(scene, x, z, 'Blacksmith', 'blacksmith');
  }

  /**
   * Creates a worker shop for hiring workers
   */
  createWorkerShop(scene: THREE.Scene, x: number, z: number): Shop {
    return this.createShop(scene, x, z, 'Worker Guild', 'worker');
  }

  /**
   * Returns all shops
   */
  getShops(): Shop[] {
    return this.shops;
  }

  /**
   * Generates trees and adds them to the scene
   */
  generateTrees(scene: THREE.Scene): Tree[] {
    const bounds = getTerrainBounds();
    const treeCount = Math.floor(
      Math.random() * (TREE_COUNT_MAX - TREE_COUNT_MIN + 1) + TREE_COUNT_MIN
    );

    const placedPositions: THREE.Vector2[] = [];

    for (let i = 0; i < treeCount; i++) {
      const position = this.findValidTreePosition(bounds, placedPositions);
      if (position) {
        // Pick a random tree model if models are loaded
        const modelPath = this.modelsLoaded
          ? TREE_MODELS[Math.floor(Math.random() * TREE_MODELS.length)]
          : undefined;

        const tree = new Tree(position.x, position.y, modelPath);
        this.trees.push(tree);
        scene.add(tree.mesh);
        placedPositions.push(position);
      }
    }

    console.log(`Generated ${this.trees.length} trees`);
    return this.trees;
  }

  private findValidTreePosition(
    bounds: { min: number; max: number },
    placedPositions: THREE.Vector2[]
  ): THREE.Vector2 | null {
    const maxAttempts = 50;
    const usableBounds = {
      min: bounds.min + TERRAIN_MARGIN,
      max: bounds.max - TERRAIN_MARGIN,
    };

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = Math.random() * (usableBounds.max - usableBounds.min) + usableBounds.min;
      const z = Math.random() * (usableBounds.max - usableBounds.min) + usableBounds.min;
      const position = new THREE.Vector2(x, z);

      // Check spawn clear zone
      if (position.length() < SPAWN_CLEAR_ZONE) {
        continue;
      }

      // Check spacing from other trees
      let tooClose = false;
      for (const other of placedPositions) {
        if (position.distanceTo(other) < MIN_TREE_SPACING) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        return position;
      }
    }

    return null;
  }

  /**
   * Returns all trees
   */
  getTrees(): Tree[] {
    return this.trees;
  }

  /**
   * Returns only non-chopped trees
   */
  getStandingTrees(): Tree[] {
    return this.trees.filter(tree => !tree.isChopped);
  }
}
