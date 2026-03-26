import * as THREE from 'three';
import { Tree, TREE_MODELS } from './tree';

const TREE_RESPAWN_DELAY = 30000; // 30 seconds in milliseconds
const GROW_ANIMATION_DURATION = 500; // 0.5 seconds

interface ChoppedTreeRecord {
  originalPosition: THREE.Vector3;
  modelPath: string | undefined;
  choppedAt: number;
}

interface GrowingTree {
  tree: Tree;
  startTime: number;
}

export class TreeRespawnManager {
  private choppedTrees: ChoppedTreeRecord[] = [];
  private growingTrees: GrowingTree[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  /**
   * Schedule a tree to respawn after the delay
   */
  scheduleRespawn(position: THREE.Vector3, modelPath: string | undefined): void {
    this.choppedTrees.push({
      originalPosition: position.clone(),
      modelPath,
      choppedAt: performance.now(),
    });
  }

  /**
   * Update method to check for trees ready to respawn
   * @returns Array of newly spawned trees
   */
  update(currentTime: number): Tree[] {
    const newTrees: Tree[] = [];

    // Check for trees ready to respawn
    const readyToRespawn = this.choppedTrees.filter(
      (record) => currentTime - record.choppedAt >= TREE_RESPAWN_DELAY
    );

    // Remove from pending list and spawn new trees
    for (const record of readyToRespawn) {
      const index = this.choppedTrees.indexOf(record);
      if (index > -1) {
        this.choppedTrees.splice(index, 1);
      }

      // Spawn new tree (optionally with different model variant for variety)
      const useRandomModel = Math.random() < 0.3; // 30% chance of different model
      const modelPath = useRandomModel
        ? TREE_MODELS[Math.floor(Math.random() * TREE_MODELS.length)]
        : record.modelPath;

      const tree = new Tree(record.originalPosition.x, record.originalPosition.z, modelPath);
      this.scene.add(tree.mesh);
      newTrees.push(tree);

      // Start growth animation
      tree.mesh.scale.setScalar(0.01);
      this.growingTrees.push({
        tree,
        startTime: currentTime,
      });
    }

    // Update growing animations
    this.updateGrowingTrees(currentTime);

    return newTrees;
  }

  private updateGrowingTrees(currentTime: number): void {
    const completed: GrowingTree[] = [];

    for (const growing of this.growingTrees) {
      const elapsed = currentTime - growing.startTime;
      const progress = Math.min(elapsed / GROW_ANIMATION_DURATION, 1);

      // Easing function for smooth growth
      const eased = 1 - Math.pow(1 - progress, 3);

      // Scale from 0 to normal (with slight randomization)
      const targetScale = 0.8 + Math.random() * 0.4;
      growing.tree.mesh.scale.setScalar(eased * targetScale);

      if (progress >= 1) {
        completed.push(growing);
      }
    }

    // Remove completed animations
    for (const done of completed) {
      const index = this.growingTrees.indexOf(done);
      if (index > -1) {
        this.growingTrees.splice(index, 1);
      }
    }
  }

  /**
   * Gets the number of trees pending respawn
   */
  getPendingCount(): number {
    return this.choppedTrees.length;
  }
}
