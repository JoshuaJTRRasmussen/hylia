import * as THREE from 'three';
import { Tree } from '../world/tree';
import { Shop } from '../world/shop';

export type WorkerState = 'idle' | 'walking_to_tree' | 'chopping' | 'walking_to_market' | 'selling';

const WORKER_SPEED = 3; // units per second
const CHOP_DURATION = 2000; // 2 seconds in milliseconds
const SELL_DURATION = 500; // 0.5 seconds
const ARRIVAL_THRESHOLD = 1.5; // Distance to consider "arrived"

// Worker mesh colors
const BODY_COLOR = 0x8b7355; // tan/brown
const HEAD_COLOR = 0xffdbac; // skin tone
const LEGS_COLOR = 0x4a3728; // dark brown

export class Worker {
  readonly mesh: THREE.Group;
  readonly position: THREE.Vector3;
  private _state: WorkerState = 'idle';
  private targetTree: Tree | null = null;
  private targetShop: Shop | null = null;
  private carriedWood = 0;
  private stateStartTime = 0;
  private statusIcon: THREE.Sprite | null = null;

  // Reusable vectors to avoid allocations
  private readonly _direction = new THREE.Vector3();
  private readonly _targetPos = new THREE.Vector3();

  constructor(x: number, z: number) {
    this.position = new THREE.Vector3(x, 0, z);
    this.mesh = this.createMesh();
    this.mesh.position.copy(this.position);
    this.createStatusIcon();
  }

  private createMesh(): THREE.Group {
    const group = new THREE.Group();

    // Body (smaller capsule-like shape)
    const bodyGeometry = new THREE.CapsuleGeometry(0.2, 0.4, 4, 8);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: BODY_COLOR });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.6;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const headMaterial = new THREE.MeshLambertMaterial({ color: HEAD_COLOR });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.05;
    head.castShadow = true;
    group.add(head);

    // Legs
    const legGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6);
    const legMaterial = new THREE.MeshLambertMaterial({ color: LEGS_COLOR });

    const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.1, 0.15, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.1, 0.15, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    return group;
  }

  private createStatusIcon(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    // Draw default icon (tree)
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌲', 32, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
    this.statusIcon = new THREE.Sprite(material);
    this.statusIcon.scale.set(0.5, 0.5, 1);
    this.statusIcon.position.y = 1.5;
    this.mesh.add(this.statusIcon);
  }

  private updateStatusIcon(emoji: string): void {
    if (!this.statusIcon) return;

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 32, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const material = this.statusIcon.material as THREE.SpriteMaterial;
    if (material.map) {
      material.map.dispose();
    }
    material.map = texture;
    material.needsUpdate = true;
  }

  get state(): WorkerState {
    return this._state;
  }

  get isIdle(): boolean {
    return this._state === 'idle';
  }

  get claimedTree(): Tree | null {
    return this.targetTree;
  }

  /**
   * Sets the worker's target tree and begins walking to it
   */
  setTargetTree(tree: Tree): void {
    this.targetTree = tree;
    this.setState('walking_to_tree');
  }

  /**
   * Sets the trading post for selling wood
   */
  setTargetShop(shop: Shop): void {
    this.targetShop = shop;
  }

  private setState(newState: WorkerState): void {
    this._state = newState;
    this.stateStartTime = performance.now();

    // Update status icon based on state
    switch (newState) {
      case 'idle':
        this.updateStatusIcon('💤');
        break;
      case 'walking_to_tree':
        this.updateStatusIcon('🌲');
        break;
      case 'chopping':
        this.updateStatusIcon('🪓');
        break;
      case 'walking_to_market':
        this.updateStatusIcon('🪵');
        break;
      case 'selling':
        this.updateStatusIcon('🪙');
        break;
    }
  }

  /**
   * Updates the worker's AI state machine
   * @returns Object with events that occurred (woodChopped, goldEarned)
   */
  update(delta: number, currentTime: number, woodPerTree: number): { woodChopped: number; goldEarned: number } {
    const result = { woodChopped: 0, goldEarned: 0 };

    switch (this._state) {
      case 'idle':
        // Do nothing, waiting for task assignment
        break;

      case 'walking_to_tree':
        if (this.targetTree && !this.targetTree.isChopped) {
          this._targetPos.copy(this.targetTree.position);
          const arrived = this.moveToward(this._targetPos, delta);
          if (arrived) {
            this.setState('chopping');
          }
        } else {
          // Tree was chopped by someone else, go back to idle
          this.targetTree = null;
          this.setState('idle');
        }
        break;

      case 'chopping':
        if (currentTime - this.stateStartTime >= CHOP_DURATION) {
          // Finished chopping
          if (this.targetTree && !this.targetTree.isChopped) {
            this.carriedWood = woodPerTree;
            result.woodChopped = woodPerTree;
            // Note: Tree chopping is handled by WorkerManager to trigger respawn
          }
          this.targetTree = null;
          this.setState('walking_to_market');
        }
        break;

      case 'walking_to_market':
        if (this.targetShop) {
          this._targetPos.copy(this.targetShop.position);
          const arrived = this.moveToward(this._targetPos, delta);
          if (arrived) {
            this.setState('selling');
          }
        } else {
          // No shop set, just go idle
          this.setState('idle');
        }
        break;

      case 'selling':
        if (currentTime - this.stateStartTime >= SELL_DURATION) {
          // Finished selling
          result.goldEarned = this.carriedWood;
          this.carriedWood = 0;
          this.setState('idle');
        }
        break;
    }

    return result;
  }

  private moveToward(target: THREE.Vector3, delta: number): boolean {
    this._direction.subVectors(target, this.position);
    this._direction.y = 0; // Stay on ground

    const distance = this._direction.length();

    if (distance < ARRIVAL_THRESHOLD) {
      return true; // Arrived
    }

    this._direction.normalize();

    // Move towards target
    const moveAmount = WORKER_SPEED * delta;
    this.position.x += this._direction.x * moveAmount;
    this.position.z += this._direction.z * moveAmount;
    this.mesh.position.copy(this.position);

    // Face movement direction
    this.mesh.rotation.y = Math.atan2(this._direction.x, this._direction.z);

    return false;
  }

  /**
   * Gets the tree this worker has claimed (for conflict avoidance)
   */
  getClaimedTree(): Tree | null {
    if (this._state === 'walking_to_tree' || this._state === 'chopping') {
      return this.targetTree;
    }
    return null;
  }

  /**
   * Marks the tree as chopped (called by WorkerManager after chop completes)
   */
  finishChopping(): Tree | null {
    const tree = this.targetTree;
    this.targetTree = null;
    return tree;
  }

  /**
   * Disposes of worker resources
   */
  dispose(): void {
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });

    if (this.statusIcon) {
      const material = this.statusIcon.material as THREE.SpriteMaterial;
      if (material.map) {
        material.map.dispose();
      }
      material.dispose();
    }
  }
}
