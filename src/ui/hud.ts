import { gameEvents } from '../types/events';
import { InventoryManager } from '../inventory/inventoryManager';
import { ItemType } from '../types/items';

const CONTROLS_FADE_DELAY = 8000;

export class HUD {
  private controlsElement: HTMLElement;
  private statsElement: HTMLElement;
  private inventoryManager: InventoryManager | null = null;

  // Stats values
  private goldAmount = 0;
  private axeName = 'Wooden Axe';
  private workerCount = 0;

  constructor() {
    this.controlsElement = this.createControlsHUD();
    this.statsElement = this.createStatsHUD();
    const uiRoot = document.getElementById('ui-root')!;
    uiRoot.appendChild(this.controlsElement);
    uiRoot.appendChild(this.statsElement);

    // Fade out controls after delay
    setTimeout(() => {
      this.controlsElement.classList.add('faded');
    }, CONTROLS_FADE_DELAY);

    this.setupEventListeners();
  }

  /**
   * Sets the inventory manager for tracking gold
   */
  setInventoryManager(inventoryManager: InventoryManager): void {
    this.inventoryManager = inventoryManager;
    this.updateGold();
  }

  private setupEventListeners(): void {
    gameEvents.on('inventoryChanged', (event) => {
      if (event.type === 'inventoryChanged' && event.itemType === ItemType.Gold) {
        this.goldAmount = event.newQuantity;
        this.updateStatsDisplay();
      }
    });

    gameEvents.on('playerStatsChanged', (event) => {
      if (event.type === 'playerStatsChanged') {
        this.axeName = event.axeName;
        this.updateStatsDisplay();
      }
    });

    gameEvents.on('workerCountChanged', (event) => {
      if (event.type === 'workerCountChanged') {
        this.workerCount = event.workerCount;
        this.updateStatsDisplay();
      }
    });
  }

  private updateGold(): void {
    if (this.inventoryManager) {
      this.goldAmount = this.inventoryManager.get(ItemType.Gold)?.quantity ?? 0;
      this.updateStatsDisplay();
    }
  }

  private updateStatsDisplay(): void {
    const goldEl = this.statsElement.querySelector('.stat-gold')!;
    const axeEl = this.statsElement.querySelector('.stat-axe')!;
    const workersEl = this.statsElement.querySelector('.stat-workers')!;

    goldEl.textContent = `Gold: ${this.goldAmount}`;
    axeEl.textContent = this.axeName;
    workersEl.textContent = `Workers: ${this.workerCount}`;
  }

  private createStatsHUD(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'stats-hud';
    container.innerHTML = `
      <div class="stat-row"><span class="stat-icon">🪙</span><span class="stat-gold">Gold: 0</span></div>
      <div class="stat-row"><span class="stat-icon">🪓</span><span class="stat-axe">Wooden Axe</span></div>
      <div class="stat-row"><span class="stat-icon">👷</span><span class="stat-workers">Workers: 0</span></div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      .stats-hud {
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0, 0, 0, 0.7);
        padding: 12px 16px;
        border-radius: 8px;
        border: 1px solid rgba(212, 168, 67, 0.4);
        font-size: 14px;
        color: #d4a843;
        z-index: 50;
        min-width: 140px;
      }

      .stat-row {
        display: flex;
        gap: 8px;
        padding: 4px 0;
        align-items: center;
      }

      .stat-icon {
        font-size: 16px;
        min-width: 24px;
      }

      .stat-gold, .stat-axe, .stat-workers {
        font-weight: 500;
      }
    `;
    document.head.appendChild(style);

    return container;
  }

  private createControlsHUD(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'controls-hud';
    container.innerHTML = `
      <div class="controls-row"><span class="key">W A S D</span> Move</div>
      <div class="controls-row"><span class="key">Mouse</span> Look</div>
      <div class="controls-row"><span class="key">E</span> Interact</div>
      <div class="controls-row"><span class="key">I</span> Inventory</div>
      <div class="controls-row"><span class="key">M</span> Toggle music</div>
      <div class="controls-row"><span class="key">Esc</span> Release mouse</div>
      <div class="controls-row"><span class="key">Click</span> Lock mouse</div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      .controls-hud {
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: rgba(0, 0, 0, 0.6);
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.8);
        z-index: 50;
        transition: opacity 1s ease;
      }

      .controls-hud.faded {
        opacity: 0;
        pointer-events: none;
      }

      .controls-hud:hover {
        opacity: 1;
      }

      .controls-row {
        display: flex;
        gap: 8px;
        padding: 2px 0;
      }

      .controls-row .key {
        color: #ffd700;
        font-weight: 600;
        min-width: 60px;
      }
    `;
    document.head.appendChild(style);

    return container;
  }
}
