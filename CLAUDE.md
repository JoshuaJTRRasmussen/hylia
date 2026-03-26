# CLAUDE.md — 3D World Explorer (Three.js + TypeScript)

## Project Overview

Build a browser-based 3D open-world game using **Three.js** and **TypeScript** (compiled with Vite). The player controls a character in a third-person over-the-shoulder perspective, can explore a world populated with trees, interact with them to harvest wood, and manage their inventory through a Baldur's Gate 3-inspired modal.

---

## Tech Stack

| Layer | Choice |
|---|---|
| 3D Engine | Three.js (`three`) |
| Language | TypeScript (strict mode) |
| Build Tool | Vite |
| Physics (optional) | Cannon-es or custom AABB |
| Entry Point | `index.html` → `src/main.ts` |

**Install dependencies:**
```bash
npm create vite@latest . -- --template vanilla-ts
npm install three
npm install -D @types/three
```

---

## Directory Structure

```
src/
  main.ts                  # Entry: init engine, game loop
  engine/
    renderer.ts            # Three.js WebGLRenderer setup
    camera.ts              # Over-the-shoulder camera controller
    scene.ts               # Scene, lighting, fog, skybox
    inputManager.ts        # Keyboard + mouse input state
    gameLoop.ts            # RAF loop, delta time
  world/
    terrain.ts             # Ground plane / terrain mesh
    tree.ts                # Tree class (mesh + state)
    worldGenerator.ts      # Spawns trees, decorations
  player/
    player.ts              # Player class: position, mesh, state machine
    playerController.ts    # Movement, rotation logic
    interactionSystem.ts   # Proximity detection, E-key harvesting
  inventory/
    inventoryManager.ts    # Item store: add, remove, get
    inventoryUI.ts         # DOM overlay: BG3-style grid modal
  ui/
    interactionPrompt.ts   # "Press E to chop tree" HUD element
    hud.ts                 # Any persistent HUD elements
  types/
    items.ts               # ItemType enum, ItemStack interface
    events.ts              # Custom game event types
index.html
```

---

## Implementation Specifications

### 1. Renderer & Scene (`engine/`)

- Create a `WebGLRenderer` with `antialias: true`, shadow maps enabled (`PCFSoftShadowMap`).
- Set pixel ratio to `Math.min(window.devicePixelRatio, 2)`.
- Add a `DirectionalLight` (sunlight) with shadows + a soft `AmbientLight`.
- Add atmospheric `Fog` (linear or exponential) to sell depth.
- Sky: use a `Color` background or a simple gradient sky shader — avoid a blank canvas.
- Handle window resize events to update renderer size and camera aspect.

### 2. Camera (`engine/camera.ts`)

Implement an **over-the-shoulder (third-person) camera**:

```
- Target: player position + small vertical offset (e.g. y + 1.6)
- Camera offset: behind and slightly above the player
  (e.g. offset = new Vector3(0, 2.5, -5) in player-local space)
- Rotate camera horizontally with mouse X (yaw around player)
- Optional: vertical pitch clamp (e.g. -20° to +45°)
- Use pointer lock (document.body.requestPointerLock()) for mouse capture
- Camera faces the player's back; player mesh yaw follows camera yaw
- Smooth follow using lerp on camera position each frame
```

**Pointer lock flow:**
- Click the canvas → request pointer lock
- On `pointerlockchange`, enable/disable mouse look
- When inventory is open, release pointer lock

### 3. Player (`player/`)

**Mesh:**
- Use a simple capsule or box stand-in for the body (can use `CapsuleGeometry` or a grouped `BoxGeometry` body + `SphereGeometry` head).
- Cast and receive shadows.
- The mesh should visually indicate facing direction (e.g. a small "face" marker or slightly colored front face).

**Movement (`playerController.ts`):**
- WASD moves relative to camera yaw (not world axes).
- W = forward (into screen relative to camera), S = backward, A/D = strafe.
- Player mesh yaw rotates to face movement direction smoothly (slerp).
- Movement speed: ~5 units/sec.
- Keep player on terrain (y = 0 or terrain height if you add height variation).
- No movement while inventory is open.

**State Machine:**
- States: `idle | walking | interacting`
- Transition cleanly; log state changes in dev mode.

### 4. World Generation (`world/`)

**Terrain (`terrain.ts`):**
- Large `PlaneGeometry` (e.g. 200×200), rotated -90° on X to lay flat.
- Grass-colored `MeshLambertMaterial` or a simple shader.
- Receives shadows.

**Trees (`tree.ts` + `worldGenerator.ts`):**
- Each tree is a `THREE.Group` composed of:
  - Trunk: `CylinderGeometry` with a brown `MeshLambertMaterial`
  - Canopy: One or two `ConeGeometry` or `SphereGeometry` meshes with green material
- Trees cast and receive shadows.
- `Tree` class holds:
  ```ts
  class Tree {
    mesh: THREE.Group;
    position: THREE.Vector3;
    isChopped: boolean;
    chop(): void; // remove from scene, mark isChopped
  }
  ```
- Spawn 40–80 trees at random positions across the terrain using `worldGenerator.ts`. Ensure minimum spacing (e.g. 5 units) between trees so they don't overlap. Keep a clear zone (~15 units radius) around the player spawn point (0,0,0).

### 5. Interaction System (`player/interactionSystem.ts`)

**Proximity detection (run every frame):**
```ts
const INTERACT_RADIUS = 3.5; // units
// For each tree in scene:
//   if distance(player.position, tree.position) < INTERACT_RADIUS && !tree.isChopped
//     nearbyTree = tree  (keep closest one)
// else nearbyTree = null
```

**E-key interaction:**
- When `nearbyTree !== null` and the player presses `E`:
  1. Call `tree.chop()` — play a brief visual effect (scale tween to 0, then remove), or simply remove immediately.
  2. Call `inventoryManager.add(ItemType.Wood, 3)` — grant 3 wood.
  3. Hide the interaction prompt.

**Interaction prompt (`ui/interactionPrompt.ts`):**
- A DOM overlay element positioned in the lower-center of the screen.
- Shows when `nearbyTree !== null`.
- Content: an icon (🪵 or a simple SVG axe), the tree name, and `[E] Chop Tree`.
- Style: semi-transparent dark pill/card, white text, subtle pulsing border or glow animation.
- Hides (opacity → 0, pointer-events: none) when no tree is nearby.

### 6. Inventory System

**Manager (`inventory/inventoryManager.ts`):**
```ts
interface ItemStack {
  type: ItemType;
  quantity: number;
  displayName: string;
  icon: string; // emoji or path to SVG
}

enum ItemType {
  Wood = 'wood',
  Stone = 'stone', // reserved for future
  // etc.
}

class InventoryManager {
  private slots: Map<ItemType, ItemStack>;
  add(type: ItemType, qty: number): void;
  remove(type: ItemType, qty: number): boolean;
  getAll(): ItemStack[];
  get(type: ItemType): ItemStack | undefined;
}
```

- Max 30 inventory slots for future expansion.
- Emit a custom `inventoryChanged` event each time the inventory updates so the UI can re-render.

**UI (`inventory/inventoryUI.ts`) — Baldur's Gate 3 Style:**

Reference aesthetic: BG3's inventory is a dark, ornate modal with a grid of item slots, each showing an icon and a quantity badge in the corner. It has a decorative frame, a title bar, and a close button. The grid items have hover states with a golden/amber highlight.

Implement this as a **DOM overlay** (not a Three.js texture) for ease of interaction:

```
┌─────────────────────────────────────────────┐
│  ⚔  INVENTORY                          [X]  │  ← Header bar (dark, serif title)
├─────────────────────────────────────────────┤
│  [Wood icon]  [Empty]  [Empty]  [Empty] ...  │
│     x 9                                      │
│  [Empty]  [Empty]  [Empty]  ...              │
│  ...                                         │
└─────────────────────────────────────────────┘
```

**CSS design requirements:**
- **Background**: Very dark (`#1a1510`) with a subtle parchment/noise texture overlay using CSS `background-image` or a pseudo-element.
- **Border**: 2–3px solid `#8b6914` (gold) with `box-shadow: 0 0 20px rgba(180,130,30,0.3)`.
- **Title bar**: Slightly lighter dark background, serif font (e.g. `Cinzel`, `Palatino`, or any serif), uppercase letter spacing, gold color `#d4a843`.
- **Grid**: CSS grid, 6 columns, auto rows. Each cell ~72×72px.
- **Slot styling**:
  - Background: `#2a2218` border: `1px solid #4a3a20`
  - Hover: border color → `#d4a843`, background → `#3a2e1a`, subtle glow
  - Occupied slot: item icon (large emoji or SVG, ~40px), quantity badge bottom-right (`#d4a843` text, small bold font)
  - Empty slot: faint inner shadow, no content
- **Close button**: `×` in top-right, gold, hover turns white
- **Animation**: Modal scales in from 0.9 → 1.0 with opacity 0 → 1 on open (CSS transition, ~150ms)
- **Font**: Load `Cinzel` from Google Fonts for the title; use a clean sans-serif for quantities

**Open/Close logic:**
- Press `I` to toggle inventory.
- When open: show modal, release pointer lock, pause player movement.
- When closed: hide modal, re-request pointer lock, resume player movement.
- `Escape` also closes the inventory.

---

## Input Manager (`engine/inputManager.ts`)

Centralize all input:

```ts
class InputManager {
  keys: Set<string>;           // currently held keys
  mouseDelta: { x: number; y: number };

  isKeyDown(key: string): boolean;
  isKeyJustPressed(key: string): boolean; // true only for one frame
  consumeKey(key: string): void;          // mark as consumed this frame
  update(): void;                         // call at end of each frame to clear justPressed
}
```

- Listen to `keydown` / `keyup` on `window`.
- Listen to `mousemove` and accumulate delta only when pointer is locked.
- Reset `mouseDelta` at the end of each frame.
- Prevent default on keys that could scroll the page (`Space`, arrow keys).

---

## Game Loop (`engine/gameLoop.ts`)

```ts
// Pseudocode
function tick(timestamp: number) {
  const delta = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime = timestamp;

  inputManager.update();          // process raw input
  playerController.update(delta); // move player
  camera.update(delta);           // follow camera
  interactionSystem.update();     // check proximity, show/hide prompt
  inventoryUI.update();           // sync UI if dirty
  renderer.render(scene, camera); // draw

  requestAnimationFrame(tick);
}
```

- Delta time is in **seconds**.
- Cap delta to prevent spiral of death on tab switch.

---

## Visual Polish Requirements

- **Shadows**: ALL meshes should cast and receive shadows. Set `castShadow = true` and `receiveShadow = true` on terrain, player, and all tree parts.
- **Fog**: `scene.fog = new THREE.FogExp2(0x87ceeb, 0.015)` or similar.
- **Lighting**: Directional sun light angled at ~45°, warm color `0xfff4e0`, intensity 1.2. Ambient `0x88aacc`, intensity 0.4.
- **Tree variation**: Randomize trunk height (1.5–3.5), canopy size, and slight rotation tilt per tree for organic feel.
- **Ground**: Add some color variation or a simple grid of grass patches using instanced meshes if performance allows.

---

## Performance Guidelines

- Use `InstancedMesh` for trees if count > 50 (or keep as Groups for simplicity under 80).
- Frustum cull aggressively (Three.js does this by default — don't disable it).
- Avoid allocating `new Vector3()` inside the render loop — cache and reuse.
- The interaction system should only check trees within a coarse distance first (skip trees > 20 units away entirely).

---

## File: `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>3D World Explorer</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { overflow: hidden; background: #000; }
    canvas { display: block; width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <div id="ui-root"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

---

## Controls Reference (display in a small HUD)

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look / rotate camera |
| E | Interact (chop tree) |
| I | Open / close inventory |
| Esc | Close inventory / release mouse |
| Click canvas | Lock mouse |

Render this as a small translucent pill in the bottom-left corner of the screen. Fade it out after 8 seconds.

---

## Development Milestones (suggested build order)

1. **Scaffold**: Vite + TS, renderer, empty scene renders.
2. **Player**: Box mesh appears, WASD moves it in world space.
3. **Camera**: Over-the-shoulder camera follows player, mouse look works.
4. **Terrain + Trees**: Ground plane, trees spawned randomly.
5. **Interaction Prompt**: Walk near tree, prompt appears/disappears.
6. **Harvesting**: Press E, tree disappears, wood added to console-logged inventory.
7. **Inventory UI**: Press I, BG3-style modal opens showing wood count.
8. **Polish**: Shadows, fog, lighting, tree variation, controls HUD.

---

## Code Quality Standards

- **Strict TypeScript** — `"strict": true` in `tsconfig.json`. No `any` types.
- Each class in its own file. No god files.
- Use `readonly` where applicable. Prefer `const` and immutability.
- No magic numbers — define named constants at the top of each file.
- Add JSDoc comments to public class methods.
- All DOM elements created programmatically (no innerHTML for logic) or carefully sanitized.

---

## Stretch Goals (implement after core is solid)

- **Tree chop animation**: Scale trunk down on Y axis over 0.3s, then fade canopy out.
- **Sound**: Use `AudioContext` for a simple procedural "thud" on chop.
- **Stone rocks**: Add harvestable rock objects yielding `ItemType.Stone`.
- **Crafting**: Press `C` to open a crafting panel (2 Wood → 1 Plank, etc.).
- **Day/night cycle**: Animate `DirectionalLight` position and color over time.
- **Minimap**: Small canvas overlay in corner showing player position and tree locations.
- **Item tooltips**: Hover over inventory slot → tooltip with item description.
- **Multiple item types**: Berries, stone, feathers — different trees yield different resources.

---

## Incremental Game Mechanics

The game includes idle/incremental mechanics where the player can invest gold to automate and scale up resource gathering.

### 7. Economy & Shops

**Trading Post (existing):**
- Location: Near spawn point
- Function: Sell wood for gold (1 wood = 1 gold)
- Model: `stall-green.glb` from Kenney Fantasy Town Kit

**Blacksmith Shop (Axe Upgrades):**
- Location: Opposite side of spawn from Trading Post
- Model: Use `stall-red.glb` or similar from Kenney kit
- Function: Upgrade the player's axe to increase wood yield per tree

**Axe Upgrade System:**
```ts
interface AxeLevel {
  level: number;
  name: string;
  woodPerTree: number;
  upgradeCost: number; // gold to reach next level, 0 if max
}

const AXE_LEVELS: AxeLevel[] = [
  { level: 1, name: 'Wooden Axe',    woodPerTree: 3,  upgradeCost: 10 },
  { level: 2, name: 'Stone Axe',     woodPerTree: 5,  upgradeCost: 25 },
  { level: 3, name: 'Iron Axe',      woodPerTree: 8,  upgradeCost: 50 },
  { level: 4, name: 'Steel Axe',     woodPerTree: 12, upgradeCost: 100 },
  { level: 5, name: 'Mythril Axe',   woodPerTree: 18, upgradeCost: 0 }, // max level
];
```

**Blacksmith Interaction:**
- Shows current axe level and stats
- Shows cost to upgrade (if not max level)
- Press E to purchase upgrade if player has enough gold
- Prompt format: `"[E] Upgrade to Stone Axe (25 gold)"` or `"Mythril Axe (MAX)"`

### 8. Tree Respawning

Trees respawn after being chopped to ensure infinite resource gathering.

**Respawn System (`world/treeRespawnManager.ts`):**
```ts
const TREE_RESPAWN_DELAY = 30; // seconds

interface ChoppedTreeRecord {
  originalPosition: THREE.Vector3;
  modelPath: string;
  choppedAt: number; // timestamp
}

class TreeRespawnManager {
  private choppedTrees: ChoppedTreeRecord[] = [];

  // Called when a tree is chopped
  registerChoppedTree(position: Vector3, modelPath: string): void;

  // Called each frame with current time
  update(currentTime: number, scene: Scene, trees: Tree[]): void;
  // Checks for trees ready to respawn, creates new Tree instances
}
```

**Respawn Behavior:**
- When a tree is chopped, record its position and model type
- After `TREE_RESPAWN_DELAY` seconds, spawn a new tree at that position
- New tree can be a different random model variant for visual variety
- Optional: Add a subtle "growing" animation (scale from 0 to 1 over 0.5s)

### 9. Worker NPCs (Automation)

Workers are AI-controlled characters that automatically harvest and sell wood, generating passive income for the player.

**Worker Shop:**
- Location: Third shop location in the world
- Model: `stall.glb` (plain stall) from Kenney kit
- Function: Purchase worker NPCs

**Worker Pricing:**
```ts
const WORKER_BASE_COST = 50;      // First worker costs 50 gold
const WORKER_COST_MULTIPLIER = 1.5; // Each subsequent worker costs 1.5x more

function getWorkerCost(currentWorkerCount: number): number {
  return Math.floor(WORKER_BASE_COST * Math.pow(WORKER_COST_MULTIPLIER, currentWorkerCount));
}
// Worker 1: 50, Worker 2: 75, Worker 3: 112, Worker 4: 168, etc.
```

**Worker Class (`entities/worker.ts`):**
```ts
type WorkerState = 'idle' | 'walking_to_tree' | 'chopping' | 'walking_to_market' | 'selling';

class Worker {
  mesh: THREE.Group;
  position: THREE.Vector3;
  state: WorkerState;
  targetTree: Tree | null;
  carriedWood: number;

  // Visual: Smaller capsule mesh, different color (e.g., brown/tan)
  // Moves at 3 units/sec (slower than player)
}
```

**Worker AI State Machine:**
1. **idle**: Look for nearest non-chopped tree
   - Transition → `walking_to_tree` when tree found

2. **walking_to_tree**: Move toward target tree
   - If tree gets chopped by someone else → back to `idle`
   - When within chop range → `chopping`

3. **chopping**: Wait 2 seconds (simulated chopping)
   - Remove tree, gain wood (uses player's axe level for wood amount)
   - Transition → `walking_to_market`

4. **walking_to_market**: Move toward Trading Post
   - When within interaction range → `selling`

5. **selling**: Instant sell, add gold to player's inventory
   - Transition → `idle`

**Worker Pathfinding:**
- Simple direct movement toward target (no obstacle avoidance needed since terrain is flat)
- Workers should spread out and not all target the same tree
- Each worker claims a tree when entering `walking_to_tree` state
- Claimed trees are deprioritized by other workers

**Worker Visual Indicators:**
- Small floating icon above worker showing current state:
  - 🌲 when walking to tree
  - 🪓 when chopping
  - 🪵 when carrying wood to market
  - 🪙 when selling
- Workers have a slightly different mesh color than player

### 10. Persistent HUD Updates

Update the HUD to show incremental game stats:

**Top-right corner persistent display:**
```
┌─────────────────┐
│  🪙 Gold: 142   │
│  🪓 Steel Axe   │
│  👷 Workers: 3  │
└─────────────────┘
```

- Always visible (not just in inventory)
- Updates in real-time as values change
- Semi-transparent dark background, gold text

### 11. Updated Directory Structure

```
src/
  ...existing files...
  entities/
    worker.ts              # Worker NPC class
    workerManager.ts       # Spawns and updates all workers
  world/
    ...existing...
    treeRespawnManager.ts  # Handles tree respawn timing
  player/
    playerStats.ts         # Axe level, upgrade logic
  shops/
    shopTypes.ts           # Shop type definitions
    blacksmithShop.ts      # Axe upgrade shop
    workerShop.ts          # Worker purchase shop
```

### 12. Balance Considerations

- **Early game**: Player manually chops trees, sells wood, saves for first axe upgrade
- **Mid game**: Better axe + first workers provide steady income
- **Late game**: Multiple workers generate significant passive income; player focuses on upgrades
- Tree respawn rate should be tuned so workers don't run out of trees
- Worker cost scaling prevents instant automation

**Suggested starting balance:**
- Trees: 60 on map, 30 second respawn
- Base wood per tree: 3
- First axe upgrade: 10 gold (after selling ~4 trees worth)
- First worker: 50 gold
- Workers chop 1 tree every ~10 seconds (travel + chop time)
