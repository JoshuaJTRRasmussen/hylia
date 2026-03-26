import * as THREE from 'three';

const BODY_COLOR = 0x4488cc;
const HEAD_COLOR = 0xffcc99;
const FACE_MARKER_COLOR = 0x333333;

export type PlayerState = 'idle' | 'walking' | 'interacting';

export class Player {
  readonly mesh: THREE.Group;
  readonly position: THREE.Vector3;

  private _state: PlayerState = 'idle';
  private targetYaw = 0;
  private currentYaw = 0;

  constructor() {
    this.position = new THREE.Vector3(0, 0, 0);
    this.mesh = this.createPlayerMesh();
  }

  private createPlayerMesh(): THREE.Group {
    const group = new THREE.Group();

    // Body (capsule approximation using cylinder + spheres)
    const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.35, 1.0, 16);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: BODY_COLOR });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.7;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    const headMaterial = new THREE.MeshLambertMaterial({ color: HEAD_COLOR });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.45;
    head.castShadow = true;
    head.receiveShadow = true;
    group.add(head);

    // Face marker (to indicate forward direction)
    const faceMarkerGeometry = new THREE.SphereGeometry(0.06, 8, 8);
    const faceMarkerMaterial = new THREE.MeshLambertMaterial({ color: FACE_MARKER_COLOR });
    const faceMarker = new THREE.Mesh(faceMarkerGeometry, faceMarkerMaterial);
    faceMarker.position.set(0, 1.45, 0.22);
    group.add(faceMarker);

    return group;
  }

  get state(): PlayerState {
    return this._state;
  }

  setState(newState: PlayerState): void {
    if (this._state !== newState) {
      this._state = newState;
    }
  }

  /**
   * Sets the target yaw (facing direction)
   */
  setTargetYaw(yaw: number): void {
    this.targetYaw = yaw;
  }

  /**
   * Gets the current yaw (facing direction)
   */
  getYaw(): number {
    return this.currentYaw;
  }

  /**
   * Updates player mesh position and rotation
   */
  update(delta: number): void {
    // Update mesh position
    this.mesh.position.copy(this.position);

    // Smoothly rotate to face target direction
    const yawDiff = this.targetYaw - this.currentYaw;

    // Handle wrap-around
    let normalizedDiff = yawDiff;
    while (normalizedDiff > Math.PI) normalizedDiff -= Math.PI * 2;
    while (normalizedDiff < -Math.PI) normalizedDiff += Math.PI * 2;

    const rotSpeed = 10;
    this.currentYaw += normalizedDiff * Math.min(1, rotSpeed * delta);

    this.mesh.rotation.y = this.currentYaw;
  }
}
