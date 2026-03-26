import * as THREE from 'three';

const CAMERA_OFFSET = new THREE.Vector3(0, 2.5, -5);
const PLAYER_HEIGHT_OFFSET = 1.6;
const CAMERA_LERP_FACTOR = 8;
const MOUSE_SENSITIVITY = 0.002;
const PITCH_MIN = -0.35; // ~-20 degrees
const PITCH_MAX = 0.78;  // ~45 degrees
const DEFAULT_PITCH = 0.2;
const RESET_LERP_SPEED = 3; // How fast camera resets when moving

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;

  private yaw = 0;
  private pitch = 0.2;
  private targetPosition = new THREE.Vector3();
  private currentPosition = new THREE.Vector3();

  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
  }

  /**
   * Updates camera position to follow the player
   */
  update(
    playerPosition: THREE.Vector3,
    delta: number,
    mouseDelta: { x: number; y: number },
    isMoving: boolean,
    playerYaw: number
  ): void {
    // Update yaw and pitch from mouse input
    this.yaw -= mouseDelta.x * MOUSE_SENSITIVITY;
    this.pitch -= mouseDelta.y * MOUSE_SENSITIVITY;
    this.pitch = THREE.MathUtils.clamp(this.pitch, PITCH_MIN, PITCH_MAX);

    // When moving, smoothly reset camera to behind the player
    if (isMoving) {
      const resetFactor = 1 - Math.exp(-RESET_LERP_SPEED * delta);

      // Lerp yaw towards player facing direction
      let yawDiff = playerYaw - this.yaw;
      // Normalize to [-PI, PI]
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.yaw += yawDiff * resetFactor;

      // Lerp pitch back to default
      this.pitch += (DEFAULT_PITCH - this.pitch) * resetFactor;
    }

    // Calculate camera target (where the player is looking)
    const lookTarget = new THREE.Vector3(
      playerPosition.x,
      playerPosition.y + PLAYER_HEIGHT_OFFSET,
      playerPosition.z
    );

    // Calculate camera position offset rotated by yaw and pitch
    const offset = CAMERA_OFFSET.clone();

    // Apply pitch rotation (around local X axis)
    const pitchQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      this.pitch
    );
    offset.applyQuaternion(pitchQuat);

    // Apply yaw rotation (around world Y axis)
    const yawQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      this.yaw
    );
    offset.applyQuaternion(yawQuat);

    // Set target position
    this.targetPosition.copy(lookTarget).add(offset);

    // Smooth camera movement
    const lerpFactor = 1 - Math.exp(-CAMERA_LERP_FACTOR * delta);
    this.currentPosition.lerp(this.targetPosition, lerpFactor);
    this.camera.position.copy(this.currentPosition);

    // Look at player
    this.camera.lookAt(lookTarget);
  }

  /**
   * Gets the yaw angle for player movement direction
   */
  getYaw(): number {
    return this.yaw;
  }

  /**
   * Initialize camera position instantly (no lerp)
   */
  setPositionImmediate(playerPosition: THREE.Vector3): void {
    const lookTarget = new THREE.Vector3(
      playerPosition.x,
      playerPosition.y + PLAYER_HEIGHT_OFFSET,
      playerPosition.z
    );

    const offset = CAMERA_OFFSET.clone();
    const yawQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      this.yaw
    );
    offset.applyQuaternion(yawQuat);

    this.currentPosition.copy(lookTarget).add(offset);
    this.targetPosition.copy(this.currentPosition);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(lookTarget);
  }
}
