import * as THREE from 'three';

const MAX_DELTA = 0.05; // Cap delta at 50ms to prevent spiral of death

type UpdateCallback = (delta: number) => void;

export class GameLoop {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private lastTime = 0;
  private updateCallbacks: UpdateCallback[] = [];
  private isRunning = false;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  /**
   * Adds an update callback to be called each frame
   */
  addUpdate(callback: UpdateCallback): void {
    this.updateCallbacks.push(callback);
  }

  /**
   * Starts the game loop
   */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.tick.bind(this));
  }

  /**
   * Stops the game loop
   */
  stop(): void {
    this.isRunning = false;
  }

  private tick(timestamp: number): void {
    if (!this.isRunning) return;

    const delta = Math.min((timestamp - this.lastTime) / 1000, MAX_DELTA);
    this.lastTime = timestamp;

    // Run all update callbacks
    for (const callback of this.updateCallbacks) {
      callback(delta);
    }

    // Render
    this.renderer.render(this.scene, this.camera);

    requestAnimationFrame(this.tick.bind(this));
  }
}
