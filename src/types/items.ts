export enum ItemType {
  Wood = 'wood',
  Stone = 'stone',
  Gold = 'gold',
}

export interface ItemStack {
  type: ItemType;
  quantity: number;
  displayName: string;
  icon: string;
}

export const ITEM_DEFINITIONS: Record<ItemType, Omit<ItemStack, 'quantity'>> = {
  [ItemType.Wood]: {
    type: ItemType.Wood,
    displayName: 'Wood',
    icon: '🪵',
  },
  [ItemType.Stone]: {
    type: ItemType.Stone,
    displayName: 'Stone',
    icon: '🪨',
  },
  [ItemType.Gold]: {
    type: ItemType.Gold,
    displayName: 'Gold',
    icon: '🪙',
  },
};
