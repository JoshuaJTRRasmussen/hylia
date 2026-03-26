import { createRenderer, setupResizeHandler } from './engine/renderer';
import { createScene, createLighting } from './engine/scene';
import { CameraController } from './engine/camera';
import { InputManager } from './engine/inputManager';
import { GameLoop } from './engine/gameLoop';
import { audioManager } from './engine/audioManager';
import { createTerrain } from './world/terrain';
import { WorldGenerator } from './world/worldGenerator';
import { TreeRespawnManager } from './world/treeRespawnManager';
import { Player } from './player/player';
import { PlayerController } from './player/playerController';
import { PlayerStats } from './player/playerStats';
import { InteractionSystem } from './player/interactionSystem';
import { InventoryManager } from './inventory/inventoryManager';
import { InventoryUI } from './inventory/inventoryUI';
import { InteractionPrompt } from './ui/interactionPrompt';
import { HUD } from './ui/hud';
import { WorkerManager } from './npc/workerManager';

async function init() {
  // Initialize core engine systems
  const renderer = createRenderer();
  const scene = createScene();
  createLighting(scene);
  const cameraController = new CameraController();
  const inputManager = new InputManager();

  // Set up resize handling
  setupResizeHandler(renderer, cameraController.camera);

  // Create world
  const terrain = createTerrain();
  scene.add(terrain);

  // Preload assets and generate world
  const worldGenerator = new WorldGenerator();
  await worldGenerator.preloadAssets();
  let trees = worldGenerator.generateTrees(scene);

  // Create shops
  // Trading post at (12, 0)
  const tradingPost = worldGenerator.createShop(scene, 12, 0, 'Trading Post', 'trading');
  // Blacksmith at (-12, 0)
  worldGenerator.createBlacksmith(scene, -12, 0);
  // Worker guild at (0, 12)
  worldGenerator.createWorkerShop(scene, 0, 12);
  const shops = worldGenerator.getShops();

  // Create tree respawn manager
  const respawnManager = new TreeRespawnManager(scene);

  // Create player
  const player = new Player();
  scene.add(player.mesh);
  cameraController.setPositionImmediate(player.position);

  const playerController = new PlayerController(player, inputManager);

  // Create inventory system
  const inventoryManager = new InventoryManager();
  const inventoryUI = new InventoryUI(inventoryManager);

  // Create player stats (for axe upgrades)
  const playerStats = new PlayerStats(inventoryManager);

  // Create UI elements
  const interactionPrompt = new InteractionPrompt();
  const hud = new HUD();
  hud.setInventoryManager(inventoryManager);

  // Create worker manager
  const workerManager = new WorkerManager(scene, inventoryManager, playerStats);
  workerManager.setTrees(trees);
  workerManager.setTradingPost(tradingPost);
  workerManager.setRespawnManager(respawnManager);

  // Create interaction system
  const interactionSystem = new InteractionSystem(
    player,
    playerStats,
    inputManager,
    inventoryManager,
    interactionPrompt,
    scene
  );
  interactionSystem.setTrees(trees);
  interactionSystem.setShops(shops);
  interactionSystem.setRespawnManager(respawnManager);
  interactionSystem.setWorkerManager(workerManager);

  // Handle inventory toggle
  function handleInventoryToggle(): void {
    if (inputManager.isKeyJustPressed('KeyI')) {
      inputManager.consumeKey('KeyI');
      inventoryUI.toggle();

      if (inventoryUI.isOpen) {
        inputManager.releasePointerLock();
        playerController.setEnabled(false);
        interactionSystem.setEnabled(false);
      } else {
        inputManager.requestPointerLock();
        playerController.setEnabled(true);
        interactionSystem.setEnabled(true);
      }
    }

    // Escape closes inventory
    if (inputManager.isKeyJustPressed('Escape') && inventoryUI.isOpen) {
      inputManager.consumeKey('Escape');
      inventoryUI.close();
      inputManager.requestPointerLock();
      playerController.setEnabled(true);
      interactionSystem.setEnabled(true);
    }
  }

  // Handle music toggle
  function handleMusicToggle(): void {
    if (inputManager.isKeyJustPressed('KeyM')) {
      inputManager.consumeKey('KeyM');
      audioManager.toggleMusic();
    }
  }

  // Create and start game loop
  const gameLoop = new GameLoop(renderer, scene, cameraController.camera);

  gameLoop.addUpdate((delta) => {
    // Handle input toggles first
    handleInventoryToggle();
    handleMusicToggle();

    // Get mouse delta before clearing it
    const mouseDelta = { x: inputManager.mouseDelta.x, y: inputManager.mouseDelta.y };

    // Update player movement
    playerController.update(delta, cameraController.getYaw());

    // Update camera
    if (!inventoryUI.isOpen) {
      const isMoving = player.state === 'walking';
      cameraController.update(player.position, delta, mouseDelta, isMoving, player.getYaw());
    }

    // Update interaction system
    interactionSystem.update();

    // Update tree respawning
    const currentTime = performance.now();
    const newTrees = respawnManager.update(currentTime);
    if (newTrees.length > 0) {
      trees = [...trees, ...newTrees];
      interactionSystem.setTrees(trees);
      for (const tree of newTrees) {
        workerManager.addTree(tree);
      }
    }

    // Update workers
    workerManager.update(delta, currentTime);

    // Clear input state at end of frame
    inputManager.update();
  });

  gameLoop.start();
}

init().catch(console.error);
