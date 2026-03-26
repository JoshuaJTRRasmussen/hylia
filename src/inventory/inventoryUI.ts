import { InventoryManager } from './inventoryManager';
import { gameEvents } from '../types/events';
import { ItemType } from '../types/items';

const GRID_COLUMNS = 6;
const TOTAL_SLOTS = 30;

export class InventoryUI {
  private container: HTMLElement;
  private grid: HTMLElement;
  private goldDisplay: HTMLElement;
  private inventoryManager: InventoryManager;
  private _isOpen = false;

  constructor(inventoryManager: InventoryManager) {
    this.inventoryManager = inventoryManager;
    this.container = this.createUI();
    this.grid = this.container.querySelector('.inventory-grid')!;
    this.goldDisplay = this.container.querySelector('.gold-amount')!;

    document.getElementById('ui-root')!.appendChild(this.container);

    // Listen for inventory changes
    gameEvents.on('inventoryChanged', () => this.render());
  }

  private createUI(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'inventory-modal';
    container.innerHTML = `
      <div class="inventory-content">
        <div class="inventory-header">
          <span class="inventory-title">⚔ INVENTORY</span>
          <div class="gold-display">
            <span class="gold-icon">🪙</span>
            <span class="gold-amount">0</span>
          </div>
          <button class="inventory-close">×</button>
        </div>
        <div class="inventory-grid"></div>
      </div>
    `;

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      .inventory-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: center;
        align-items: center;
        background: rgba(0, 0, 0, 0.6);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.15s ease;
        z-index: 1000;
      }

      .inventory-modal.open {
        opacity: 1;
        pointer-events: auto;
      }

      .inventory-content {
        background: #1a1510;
        border: 3px solid #8b6914;
        box-shadow: 0 0 20px rgba(180, 130, 30, 0.3), inset 0 0 50px rgba(0, 0, 0, 0.5);
        border-radius: 4px;
        min-width: 500px;
        transform: scale(0.9);
        transition: transform 0.15s ease;
      }

      .inventory-modal.open .inventory-content {
        transform: scale(1);
      }

      .inventory-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: #231c14;
        border-bottom: 2px solid #4a3a20;
      }

      .inventory-title {
        font-family: 'Cinzel', serif;
        font-size: 18px;
        font-weight: 600;
        color: #d4a843;
        letter-spacing: 2px;
        text-transform: uppercase;
      }

      .gold-display {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #2a2218;
        padding: 6px 12px;
        border-radius: 4px;
        border: 1px solid #4a3a20;
      }

      .gold-icon {
        font-size: 20px;
      }

      .gold-amount {
        font-family: 'Cinzel', serif;
        font-size: 18px;
        font-weight: 700;
        color: #ffd700;
        text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5);
        min-width: 40px;
      }

      .inventory-close {
        background: none;
        border: none;
        color: #d4a843;
        font-size: 24px;
        cursor: pointer;
        padding: 0 4px;
        line-height: 1;
        transition: color 0.1s;
      }

      .inventory-close:hover {
        color: #fff;
      }

      .inventory-grid {
        display: grid;
        grid-template-columns: repeat(${GRID_COLUMNS}, 72px);
        gap: 4px;
        padding: 16px;
      }

      .inventory-slot {
        width: 72px;
        height: 72px;
        background: #2a2218;
        border: 1px solid #4a3a20;
        border-radius: 2px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        position: relative;
        box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.3);
        transition: border-color 0.1s, background-color 0.1s, box-shadow 0.1s;
      }

      .inventory-slot:hover {
        border-color: #d4a843;
        background: #3a2e1a;
        box-shadow: 0 0 8px rgba(212, 168, 67, 0.3), inset 0 2px 4px rgba(0, 0, 0, 0.3);
      }

      .inventory-slot.empty {
        opacity: 0.6;
      }

      .inventory-slot .item-icon {
        font-size: 32px;
        line-height: 1;
      }

      .inventory-slot .item-quantity {
        position: absolute;
        bottom: 4px;
        right: 6px;
        font-size: 12px;
        font-weight: bold;
        color: #d4a843;
        text-shadow: 1px 1px 1px #000;
      }
    `;
    document.head.appendChild(style);

    // Close button handler
    container.querySelector('.inventory-close')!.addEventListener('click', () => {
      this.close();
    });

    return container;
  }

  /**
   * Renders the inventory grid
   */
  render(): void {
    // Update gold display
    const goldStack = this.inventoryManager.get(ItemType.Gold);
    this.goldDisplay.textContent = String(goldStack?.quantity ?? 0);

    // Get non-gold items for the grid
    const items = this.inventoryManager.getAll().filter(item => item.type !== ItemType.Gold);
    this.grid.innerHTML = '';

    // Create slots
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const slot = document.createElement('div');
      slot.className = 'inventory-slot';

      const item = items[i];
      if (item) {
        slot.innerHTML = `
          <span class="item-icon">${item.icon}</span>
          <span class="item-quantity">x${item.quantity}</span>
        `;
      } else {
        slot.classList.add('empty');
      }

      this.grid.appendChild(slot);
    }
  }

  /**
   * Opens the inventory modal
   */
  open(): void {
    this._isOpen = true;
    this.render();
    this.container.classList.add('open');
  }

  /**
   * Closes the inventory modal
   */
  close(): void {
    this._isOpen = false;
    this.container.classList.remove('open');
  }

  /**
   * Toggles the inventory modal
   */
  toggle(): void {
    if (this._isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  get isOpen(): boolean {
    return this._isOpen;
  }
}
