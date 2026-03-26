import * as THREE from 'three';
import { Worker } from './worker';
import { Tree } from '../world/tree';
import { Shop } from '../world/shop';
import { InventoryManager } from '../inventory/inventoryManager';
import { PlayerStats } from '../player/playerStats';
import { TreeRespawnManager } from '../world/treeRespawnManager';
import { ItemType } from '../types/items';
import { gameEvents } from '../types/events';
import { audioManager } from '../engine/audioManager';

const WORKER_BASE_COST = 50;
const WORKER_COST_MULTIPLIER = 1.5;
const COARSE_SEARCH_DISTANCE = 100;

export class WorkerManager {
  private workers: Worker[] = [];
  private scene: THREE.Scene;
  private trees: Tree[] = [];
  private tradingPost: Shop | null = null;
  private inventoryManager: InventoryManager;
  private playerStats: PlayerStats;
  private respawnManager: TreeRespawnManager | null = null;

  constructor(
    scene: THREE.Scene,
    inventoryManager: InventoryManager,
    playerStats: PlayerStats
  ) {
    this.scene = scene;
    this.inventoryManager = inventoryManager;
    this.playerStats = playerStats;
  }

  /**
   * Sets the trees that workers can harvest
   */
  setTrees(trees: Tree[]): void {
    this.trees = trees;
  }

  /**
   * Adds a tree to the list (used when trees respawn)
   */
  addTree(tree: Tree): void {
    this.trees.push(tree);
  }

  /**
   * Sets the trading post for workers to sell at
   */
  setTradingPost(shop: Shop): void {
    this.tradingPost = shop;
  }

  /**
   * Sets the respawn manager for scheduling tree respawns
   */
  setRespawnManager(manager: TreeRespawnManager): void {
    this.respawnManager = manager;
  }

  /**
   * Gets the cost to hire the next worker
   */
  getNextWorkerCost(): number {
    return Math.floor(WORKER_BASE_COST * Math.pow(WORKER_COST_MULTIPLIER, this.workers.length));
  }

  /**
   * Gets the current number of workers
   */
  getWorkerCount(): number {
    return this.workers.length;
  }

  /**
   * Hires a new worker
   */
  hireWorker(): void {
    // Spawn worker near spawn point
    const angle = Math.random() * Math.PI * 2;
    const distance = 3 + Math.random() * 2;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;

    const worker = new Worker(x, z);
    worker.setTargetShop(this.tradingPost!);
    this.workers.push(worker);
    this.scene.add(worker.mesh);

    gameEvents.emit({
      type: 'workerCountChanged',
      workerCount: this.workers.length,
    });

    console.log(`Worker #${this.workers.length} hired! Next worker costs ${this.getNextWorkerCost()} gold.`);
  }

  /**
   * Updates all workers
   */
  update(delta: number, currentTime: number): void {
    for (const worker of this.workers) {
      // Assign idle workers to trees
      if (worker.isIdle) {
        const tree = this.findAvailableTree(worker);
        if (tree) {
          worker.setTargetTree(tree);
        }
      }

      // Save state before update (to detect transitions)
      const stateBefore = worker.state;

      // Update worker AI
      const result = worker.update(delta, currentTime, this.playerStats.getWoodPerTree());

      // Get state after update
      const stateAfter = worker.state;

      // Handle tree chopping completion (when transitioning from chopping to walking_to_market)
      if (stateBefore === 'chopping' && stateAfter === 'walking_to_market') {
        const tree = worker.finishChopping();
        if (tree && !tree.isChopped) {
          // Play chop sound
          audioManager.playChopSound();

          // Schedule respawn before chopping
          if (this.respawnManager) {
            this.respawnManager.scheduleRespawn(tree.position.clone(), tree.modelPath);
          }
          tree.chop(this.scene);
        }
      }

      // Handle gold earned
      if (result.goldEarned > 0) {
        this.inventoryManager.add(ItemType.Gold, result.goldEarned);
      }
    }
  }

  private findAvailableTree(worker: Worker): Tree | null {
    // Get all claimed trees
    const claimedTrees = new Set<Tree>();
    for (const w of this.workers) {
      const claimed = w.getClaimedTree();
      if (claimed) {
        claimedTrees.add(claimed);
      }
    }

    let closestTree: Tree | null = null;
    let closestDistance = Infinity;

    for (const tree of this.trees) {
      // Skip chopped or claimed trees
      if (tree.isChopped || claimedTrees.has(tree)) continue;

      // Coarse distance check
      const dx = tree.position.x - worker.position.x;
      const dz = tree.position.z - worker.position.z;
      const coarseDistance = Math.abs(dx) + Math.abs(dz);

      if (coarseDistance > COARSE_SEARCH_DISTANCE) continue;

      const distance = Math.sqrt(dx * dx + dz * dz);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestTree = tree;
      }
    }

    return closestTree;
  }

  /**
   * Gets all workers
   */
  getWorkers(): readonly Worker[] {
    return this.workers;
  }
}
