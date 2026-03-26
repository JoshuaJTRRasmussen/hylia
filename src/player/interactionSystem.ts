import * as THREE from 'three';
import { Player } from './player';
import { PlayerStats } from './playerStats';
import { Tree } from '../world/tree';
import { Shop } from '../world/shop';
import { InputManager } from '../engine/inputManager';
import { InventoryManager } from '../inventory/inventoryManager';
import { InteractionPrompt } from '../ui/interactionPrompt';
import { ItemType } from '../types/items';
import { TreeRespawnManager } from '../world/treeRespawnManager';
import { WorkerManager } from '../npc/workerManager';
import { audioManager } from '../engine/audioManager';

const INTERACT_RADIUS = 3.5;
const SHOP_INTERACT_RADIUS = 4.5;
const COARSE_CHECK_DISTANCE = 20;
const GOLD_PER_WOOD = 1;

type InteractionTarget =
  | { type: 'tree'; target: Tree }
  | { type: 'shop'; target: Shop };

export class InteractionSystem {
  private player: Player;
  private playerStats: PlayerStats;
  private inputManager: InputManager;
  private inventoryManager: InventoryManager;
  private prompt: InteractionPrompt;
  private scene: THREE.Scene;
  private trees: Tree[] = [];
  private shops: Shop[] = [];
  private currentTarget: InteractionTarget | null = null;
  private enabled = true;
  private respawnManager: TreeRespawnManager | null = null;
  private workerManager: WorkerManager | null = null;

  constructor(
    player: Player,
    playerStats: PlayerStats,
    inputManager: InputManager,
    inventoryManager: InventoryManager,
    prompt: InteractionPrompt,
    scene: THREE.Scene
  ) {
    this.player = player;
    this.playerStats = playerStats;
    this.inputManager = inputManager;
    this.inventoryManager = inventoryManager;
    this.prompt = prompt;
    this.scene = scene;
  }

  /**
   * Sets the tree respawn manager for scheduling respawns
   */
  setRespawnManager(manager: TreeRespawnManager): void {
    this.respawnManager = manager;
  }

  /**
   * Sets the worker manager for hiring workers
   */
  setWorkerManager(manager: WorkerManager): void {
    this.workerManager = manager;
  }

  /**
   * Sets the trees to check for interaction
   */
  setTrees(trees: Tree[]): void {
    this.trees = trees;
  }

  /**
   * Sets the shops to check for interaction
   */
  setShops(shops: Shop[]): void {
    this.shops = shops;
  }

  /**
   * Enable or disable interaction
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.currentTarget = null;
      this.prompt.hide();
    }
  }

  /**
   * Updates interaction state and handles E-key input
   */
  update(): void {
    if (!this.enabled) return;

    this.findNearestTarget();

    if (this.currentTarget) {
      if (this.currentTarget.type === 'tree') {
        this.prompt.show('Tree', 'Chop Tree');
      } else if (this.currentTarget.type === 'shop') {
        this.updateShopPrompt(this.currentTarget.target);
      }

      if (this.inputManager.isKeyJustPressed('KeyE')) {
        this.inputManager.consumeKey('KeyE');
        this.handleInteraction();
      }
    } else {
      this.prompt.hide();
    }
  }

  private updateShopPrompt(shop: Shop): void {
    switch (shop.shopType) {
      case 'trading': {
        const woodCount = this.inventoryManager.get(ItemType.Wood)?.quantity ?? 0;
        if (woodCount > 0) {
          this.prompt.show(shop.name, `Sell Wood (${woodCount} → ${woodCount} gold)`);
        } else {
          this.prompt.show(shop.name, 'No wood to sell');
        }
        break;
      }
      case 'blacksmith': {
        if (this.playerStats.isMaxLevel()) {
          this.prompt.show(shop.name, `${this.playerStats.getAxeName()} (MAX)`);
        } else {
          const nextUpgrade = this.playerStats.getNextUpgrade();
          if (nextUpgrade) {
            const canAfford = this.playerStats.canUpgrade();
            const gold = this.inventoryManager.get(ItemType.Gold)?.quantity ?? 0;
            if (canAfford) {
              this.prompt.show(shop.name, `Upgrade to ${nextUpgrade.name} (${nextUpgrade.cost} gold)`);
            } else {
              this.prompt.show(shop.name, `${nextUpgrade.name}: ${nextUpgrade.cost} gold (have ${gold})`);
            }
          }
        }
        break;
      }
      case 'worker': {
        if (this.workerManager) {
          const cost = this.workerManager.getNextWorkerCost();
          const gold = this.inventoryManager.get(ItemType.Gold)?.quantity ?? 0;
          const workerCount = this.workerManager.getWorkerCount();
          if (gold >= cost) {
            this.prompt.show(shop.name, `Hire Worker #${workerCount + 1} (${cost} gold)`);
          } else {
            this.prompt.show(shop.name, `Worker: ${cost} gold (have ${gold})`);
          }
        } else {
          this.prompt.show(shop.name, 'Worker Shop');
        }
        break;
      }
    }
  }

  private findNearestTarget(): void {
    this.currentTarget = null;
    let closestDistance = Infinity;

    // Check trees
    for (const tree of this.trees) {
      if (tree.isChopped) continue;

      const dx = tree.position.x - this.player.position.x;
      const dz = tree.position.z - this.player.position.z;
      const coarseDistance = Math.abs(dx) + Math.abs(dz);

      if (coarseDistance > COARSE_CHECK_DISTANCE) continue;

      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < INTERACT_RADIUS && distance < closestDistance) {
        closestDistance = distance;
        this.currentTarget = { type: 'tree', target: tree };
      }
    }

    // Check shops (prioritize shops over trees if both in range)
    for (const shop of this.shops) {
      const dx = shop.position.x - this.player.position.x;
      const dz = shop.position.z - this.player.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < SHOP_INTERACT_RADIUS && distance < closestDistance) {
        closestDistance = distance;
        this.currentTarget = { type: 'shop', target: shop };
      }
    }
  }

  private handleInteraction(): void {
    if (!this.currentTarget) return;

    if (this.currentTarget.type === 'tree') {
      this.chopTree(this.currentTarget.target);
    } else if (this.currentTarget.type === 'shop') {
      this.handleShopInteraction(this.currentTarget.target);
    }
  }

  private handleShopInteraction(shop: Shop): void {
    switch (shop.shopType) {
      case 'trading':
        this.sellWood();
        break;
      case 'blacksmith':
        this.upgradeAxe();
        break;
      case 'worker':
        this.hireWorker();
        break;
    }
  }

  private chopTree(tree: Tree): void {
    this.player.setState('interacting');

    // Play chop sound effect
    audioManager.playChopSound();

    // Schedule respawn before removing
    if (this.respawnManager) {
      this.respawnManager.scheduleRespawn(tree.position.clone(), tree.modelPath);
    }

    tree.chop(this.scene);
    const woodYield = this.playerStats.getWoodPerTree();
    this.inventoryManager.add(ItemType.Wood, woodYield);

    this.currentTarget = null;
    this.prompt.hide();

    setTimeout(() => {
      if (this.player.state === 'interacting') {
        this.player.setState('idle');
      }
    }, 100);
  }

  private sellWood(): void {
    const woodStack = this.inventoryManager.get(ItemType.Wood);
    if (!woodStack || woodStack.quantity <= 0) return;

    this.player.setState('interacting');

    const woodCount = woodStack.quantity;
    const goldEarned = woodCount * GOLD_PER_WOOD;

    this.inventoryManager.remove(ItemType.Wood, woodCount);
    this.inventoryManager.add(ItemType.Gold, goldEarned);

    setTimeout(() => {
      if (this.player.state === 'interacting') {
        this.player.setState('idle');
      }
    }, 100);
  }

  private upgradeAxe(): void {
    if (!this.playerStats.canUpgrade()) return;

    this.player.setState('interacting');
    this.playerStats.upgradeAxe();

    setTimeout(() => {
      if (this.player.state === 'interacting') {
        this.player.setState('idle');
      }
    }, 100);
  }

  private hireWorker(): void {
    if (!this.workerManager) return;

    const cost = this.workerManager.getNextWorkerCost();
    const gold = this.inventoryManager.get(ItemType.Gold)?.quantity ?? 0;
    if (gold < cost) return;

    this.player.setState('interacting');
    this.inventoryManager.remove(ItemType.Gold, cost);
    this.workerManager.hireWorker();

    setTimeout(() => {
      if (this.player.state === 'interacting') {
        this.player.setState('idle');
      }
    }, 100);
  }
}
