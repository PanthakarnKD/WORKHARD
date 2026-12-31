import type { Rarity } from '../characterStyle'

/**
 * Curated Limited Edition / Seasonal 3D wardrobe items across hats, tops, held items, and wings.
 */
export const LIMITED_ITEM_KEYS = new Set<string>([
  'hat:2',
  'hat:7',
  'top:9',
  'top:15',
  'held:5',
  'held:6',
  'wings:2',
  'wings:3',
])

export function isLimitedWardrobeItem(key: string, rarity: Rarity): boolean {
  return rarity === 'red' || LIMITED_ITEM_KEYS.has(key)
}
