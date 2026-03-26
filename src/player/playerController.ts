import * as THREE from 'three';
import { Player } from './player';
import { InputManager } from '../engine/inputManager';
import { getTerrainBounds } from '../world/terrain';

const MOVE_SPEED = 5;

export class PlayerController {
  private player: Player;
  private inputManager: InputManager;
  private moveDirection = new THREE.Vector3();
  private enabled = true;

  constructor(player: Player, inputManager: InputManager) {
    this.player = player;
    this.inputManager = inputManager;
  }

  /**
   * Enable or disable player movement
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Updates player position based on input
   */
  update(delta: number, cameraYaw: number): void {
    if (!this.enabled) {
      this.player.setState('idle');
      return;
    }

    // Get input direction
    this.moveDirection.set(0, 0, 0);

    if (this.inputManager.isKeyDown('KeyW')) {
      this.moveDirection.z += 1;
    }
    if (this.inputManager.isKeyDown('KeyS')) {
      this.moveDirection.z -= 1;
    }
    if (this.inputManager.isKeyDown('KeyA')) {
      this.moveDirection.x += 1;
    }
    if (this.inputManager.isKeyDown('KeyD')) {
      this.moveDirection.x -= 1;
    }

    // If moving, update player state and position
    if (this.moveDirection.lengthSq() > 0) {
      this.moveDirection.normalize();

      // Rotate movement direction by camera yaw (negated for correct direction)
      const rotatedDirection = new THREE.Vector3(
        this.moveDirection.x * Math.cos(cameraYaw) + this.moveDirection.z * Math.sin(cameraYaw),
        0,
        -this.moveDirection.x * Math.sin(cameraYaw) + this.moveDirection.z * Math.cos(cameraYaw)
      );

      // Move player
      this.player.position.add(rotatedDirection.multiplyScalar(MOVE_SPEED * delta));

      // Clamp to terrain bounds
      const bounds = getTerrainBounds();
      this.player.position.x = THREE.MathUtils.clamp(
        this.player.position.x,
        bounds.min + 1,
        bounds.max - 1
      );
      this.player.position.z = THREE.MathUtils.clamp(
        this.player.position.z,
        bounds.min + 1,
        bounds.max - 1
      );

      // Keep on ground
      this.player.position.y = 0;

      // Face movement direction
      const facingYaw = Math.atan2(rotatedDirection.x, rotatedDirection.z);
      this.player.setTargetYaw(facingYaw);

      this.player.setState('walking');
    } else {
      this.player.setState('idle');
    }

    this.player.update(delta);
  }
}
