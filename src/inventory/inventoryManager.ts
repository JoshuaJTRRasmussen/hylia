import { ItemType, ItemStack, ITEM_DEFINITIONS } from '../types/items';
import { gameEvents } from '../types/events';

const MAX_SLOTS = 30;

export class InventoryManager {
  private slots: Map<ItemType, ItemStack> = new Map();

  /**
   * Adds items to the inventory
   */
  add(type: ItemType, quantity: number): void {
    if (quantity <= 0) return;

    const existing = this.slots.get(type);
    if (existing) {
      existing.quantity += quantity;
    } else {
      if (this.slots.size >= MAX_SLOTS) {
        console.warn('Inventory full!');
        return;
      }

      const definition = ITEM_DEFINITIONS[type];
      this.slots.set(type, {
        ...definition,
        quantity,
      });
    }

    const newQuantity = this.slots.get(type)!.quantity;
    gameEvents.emit({
      type: 'inventoryChanged',
      itemType: type,
      newQuantity,
    });
  }

  /**
   * Removes items from the inventory
   * @returns true if successful, false if not enough items
   */
  remove(type: ItemType, quantity: number): boolean {
    const existing = this.slots.get(type);
    if (!existing || existing.quantity < quantity) {
      return false;
    }

    existing.quantity -= quantity;
    if (existing.quantity <= 0) {
      this.slots.delete(type);
    }

    gameEvents.emit({
      type: 'inventoryChanged',
      itemType: type,
      newQuantity: existing.quantity,
    });

    return true;
  }

  /**
   * Gets all item stacks in the inventory
   */
  getAll(): ItemStack[] {
    return Array.from(this.slots.values());
  }

  /**
   * Gets a specific item stack
   */
  get(type: ItemType): ItemStack | undefined {
    return this.slots.get(type);
  }

  /**
   * Gets the total number of occupied slots
   */
  getSlotCount(): number {
    return this.slots.size;
  }
}
