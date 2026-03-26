import { getAxeUpgrade, getNextAxeUpgrade, MAX_AXE_LEVEL } from '../types/upgrades';
import { gameEvents } from '../types/events';
import { InventoryManager } from '../inventory/inventoryManager';
import { ItemType } from '../types/items';

export class PlayerStats {
  private axeLevel = 1;
  private inventoryManager: InventoryManager;

  constructor(inventoryManager: InventoryManager) {
    this.inventoryManager = inventoryManager;
    this.emitStatsChanged();
  }

  /**
   * Gets the current axe level (1-5)
   */
  getAxeLevel(): number {
    return this.axeLevel;
  }

  /**
   * Gets the current axe name
   */
  getAxeName(): string {
    return getAxeUpgrade(this.axeLevel).name;
  }

  /**
   * Gets the wood yield per tree based on current axe level
   */
  getWoodPerTree(): number {
    return getAxeUpgrade(this.axeLevel).woodPerTree;
  }

  /**
   * Gets the cost to upgrade to the next axe level (0 if maxed)
   */
  getUpgradeCost(): number {
    return getAxeUpgrade(this.axeLevel).upgradeCost;
  }

  /**
   * Checks if the axe can be upgraded
   */
  canUpgrade(): boolean {
    if (this.axeLevel >= MAX_AXE_LEVEL) return false;
    const cost = this.getUpgradeCost();
    const gold = this.inventoryManager.get(ItemType.Gold)?.quantity ?? 0;
    return gold >= cost;
  }

  /**
   * Checks if the axe is at max level
   */
  isMaxLevel(): boolean {
    return this.axeLevel >= MAX_AXE_LEVEL;
  }

  /**
   * Gets the next upgrade info, or null if maxed
   */
  getNextUpgrade(): { name: string; cost: number } | null {
    const next = getNextAxeUpgrade(this.axeLevel);
    if (!next) return null;
    return { name: next.name, cost: getAxeUpgrade(this.axeLevel).upgradeCost };
  }

  /**
   * Attempts to upgrade the axe
   * @returns true if successful, false if not enough gold or already maxed
   */
  upgradeAxe(): boolean {
    if (this.isMaxLevel()) return false;

    const cost = this.getUpgradeCost();
    if (!this.inventoryManager.remove(ItemType.Gold, cost)) {
      return false;
    }

    this.axeLevel++;
    this.emitStatsChanged();
    return true;
  }

  private emitStatsChanged(): void {
    const upgrade = getAxeUpgrade(this.axeLevel);
    gameEvents.emit({
      type: 'playerStatsChanged',
      axeLevel: this.axeLevel,
      axeName: upgrade.name,
      woodPerTree: upgrade.woodPerTree,
    });
  }
}
