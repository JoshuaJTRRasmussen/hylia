import { audioManager } from './audioManager';

const PREVENT_DEFAULT_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export class InputManager {
  readonly keys: Set<string> = new Set();
  readonly mouseDelta = { x: 0, y: 0 };

  private justPressedKeys: Set<string> = new Set();
  private consumedKeys: Set<string> = new Set();
  private _isPointerLocked = false;
  private hasUserInteracted = false;

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    window.addEventListener('keydown', (e) => {
      if (PREVENT_DEFAULT_KEYS.has(e.code)) {
        e.preventDefault();
      }

      if (!this.keys.has(e.code)) {
        this.justPressedKeys.add(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.consumedKeys.delete(e.code);
    });

    window.addEventListener('mousemove', (e) => {
      if (this._isPointerLocked) {
        this.mouseDelta.x += e.movementX;
        this.mouseDelta.y += e.movementY;
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this._isPointerLocked = document.pointerLockElement !== null;
    });

    // Click to request pointer lock and start music
    document.addEventListener('click', () => {
      if (!this._isPointerLocked) {
        document.body.requestPointerLock();
      }

      // Start background music on first user interaction
      if (!this.hasUserInteracted) {
        this.hasUserInteracted = true;
        audioManager.startMusic();
      }
    });
  }

  /**
   * Check if a key is currently held down
   */
  isKeyDown(key: string): boolean {
    return this.keys.has(key);
  }

  /**
   * Check if a key was just pressed this frame (and not yet consumed)
   */
  isKeyJustPressed(key: string): boolean {
    return this.justPressedKeys.has(key) && !this.consumedKeys.has(key);
  }

  /**
   * Mark a key as consumed so it won't trigger again until released
   */
  consumeKey(key: string): void {
    this.consumedKeys.add(key);
    this.justPressedKeys.delete(key);
  }

  /**
   * Check if pointer is currently locked
   */
  get isPointerLocked(): boolean {
    return this._isPointerLocked;
  }

  /**
   * Release pointer lock
   */
  releasePointerLock(): void {
    if (this._isPointerLocked) {
      document.exitPointerLock();
    }
  }

  /**
   * Request pointer lock
   */
  requestPointerLock(): void {
    if (!this._isPointerLocked) {
      document.body.requestPointerLock();
    }
  }

  /**
   * Call at end of each frame to reset frame-specific state
   */
  update(): void {
    this.justPressedKeys.clear();
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
  }
}
