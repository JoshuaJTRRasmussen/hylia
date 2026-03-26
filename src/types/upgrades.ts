export interface AxeLevel {
  level: number;
  name: string;
  woodPerTree: number;
  upgradeCost: number; // gold to reach next level, 0 if max
}

export const AXE_UPGRADES: readonly AxeLevel[] = [
  { level: 1, name: 'Wooden Axe', woodPerTree: 3, upgradeCost: 10 },
  { level: 2, name: 'Stone Axe', woodPerTree: 5, upgradeCost: 25 },
  { level: 3, name: 'Iron Axe', woodPerTree: 8, upgradeCost: 50 },
  { level: 4, name: 'Steel Axe', woodPerTree: 12, upgradeCost: 100 },
  { level: 5, name: 'Mythril Axe', woodPerTree: 18, upgradeCost: 0 }, // max level
] as const;

export const MAX_AXE_LEVEL = AXE_UPGRADES.length;

export function getAxeUpgrade(level: number): AxeLevel {
  const index = Math.max(0, Math.min(level - 1, AXE_UPGRADES.length - 1));
  return AXE_UPGRADES[index];
}

export function getNextAxeUpgrade(currentLevel: number): AxeLevel | null {
  if (currentLevel >= MAX_AXE_LEVEL) return null;
  return AXE_UPGRADES[currentLevel];
}
