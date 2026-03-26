import { ItemType } from './items';

export interface InventoryChangedEvent {
  type: 'inventoryChanged';
  itemType: ItemType;
  newQuantity: number;
}

export interface TreeChoppedEvent {
  type: 'treeChopped';
  position: { x: number; y: number; z: number };
}

export interface PlayerStatsChangedEvent {
  type: 'playerStatsChanged';
  axeLevel: number;
  axeName: string;
  woodPerTree: number;
}

export interface WorkerCountChangedEvent {
  type: 'workerCountChanged';
  workerCount: number;
}

export type GameEvent =
  | InventoryChangedEvent
  | TreeChoppedEvent
  | PlayerStatsChangedEvent
  | WorkerCountChangedEvent;

export class GameEventEmitter {
  private listeners: Map<string, Set<(event: GameEvent) => void>> = new Map();

  on(eventType: string, callback: (event: GameEvent) => void): void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(callback);
  }

  off(eventType: string, callback: (event: GameEvent) => void): void {
    this.listeners.get(eventType)?.delete(callback);
  }

  emit(event: GameEvent): void {
    this.listeners.get(event.type)?.forEach(callback => callback(event));
  }
}

export const gameEvents = new GameEventEmitter();
