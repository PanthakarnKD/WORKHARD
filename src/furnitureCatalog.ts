export const deskStyles = [
  'basic',
  'modern',
  'studio',
  'executive',
  'luxury',
] as const
export type DeskStyle = (typeof deskStyles)[number]
export const decorKinds = [
  'plant',
  'sofa',
  'lamp',
  'rug',
  'coffeeTable',
  'fan',
  'flowers',
] as const
export type DecorKind = (typeof decorKinds)[number]

type Furniture = {
  id: string
  price: number
  icon: string
} & (
  | { category: 'desk'; style: DeskStyle }
  | { category: 'decor'; kind: DecorKind }
)

// Prices are in gold coins. Purchases place one item in the selected room.
export const furnitureCatalog: readonly Furniture[] = [
  { id: 'basic', category: 'desk', style: 'basic', price: 100, icon: '🪵' },
  { id: 'modern', category: 'desk', style: 'modern', price: 250, icon: '🖥️' },
  { id: 'studio', category: 'desk', style: 'studio', price: 500, icon: '🎨' },
  {
    id: 'executive',
    category: 'desk',
    style: 'executive',
    price: 900,
    icon: '💼',
  },
  { id: 'luxury', category: 'desk', style: 'luxury', price: 1800, icon: '✨' },
  {
    id: 'coffeeTable',
    category: 'decor',
    kind: 'coffeeTable',
    price: 220,
    icon: '☕',
  },
  { id: 'fan', category: 'decor', kind: 'fan', price: 110, icon: '🌀' },
  { id: 'plant', category: 'decor', kind: 'plant', price: 90, icon: '🪴' },
  { id: 'flowers', category: 'decor', kind: 'flowers', price: 140, icon: '💐' },
  { id: 'rug', category: 'decor', kind: 'rug', price: 180, icon: '▧' },
  { id: 'lamp', category: 'decor', kind: 'lamp', price: 120, icon: '💡' },
  { id: 'sofa', category: 'decor', kind: 'sofa', price: 650, icon: '🛋️' },
]
