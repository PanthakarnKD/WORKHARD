import { z } from 'zod'

export const rarityOrder = [
  'gray',
  'green',
  'blue',
  'gold',
  'purple',
  'red',
] as const
export type Rarity = (typeof rarityOrder)[number]

export const rarityMeta: Record<
  Rarity,
  { name: readonly [string, string]; color: string; price: number }
> = {
  gray: { name: ['Common', 'Common'], color: '#94a3b8', price: 80 },
  green: { name: ['Uncommon', 'Uncommon'], color: '#22c55e', price: 180 },
  blue: { name: ['Rare', 'Rare'], color: '#3b82f6', price: 320 },
  gold: { name: ['Epic', 'Epic'], color: '#f59e0b', price: 650 },
  purple: { name: ['Legendary', 'Legendary'], color: '#a855f7', price: 1200 },
  red: { name: ['Mythic', 'Mythic'], color: '#ef4444', price: 2400 },
}

export const faceStyles = [
  { id: 0, key: 'smile', name: ['Smile', 'ยิ้มสดใส'] },
  { id: 1, key: 'happy', name: ['Happy', 'ยิ้มกว้าง'] },
  { id: 2, key: 'cool', name: ['Cool', 'เท่สุขุม'] },
  { id: 3, key: 'wink', name: ['Wink', 'ขยิบตา'] },
  { id: 4, key: 'focused', name: ['Focused', 'ตั้งใจทำงาน'] },
  { id: 5, key: 'star', name: ['Starry', 'ตาเป็นประกาย'] },
] as const

export const skinTones = [
  { id: 0, name: ['Porcelain', 'ขาวอมชมพู'], main: '#fde2cf', side: '#e5bfa7', light: '#fff2e8' },
  { id: 1, name: ['Warm Fair', 'ขาวเหลือง'], main: '#f3caa7', side: '#d8a67e', light: '#fce0c7' },
  { id: 2, name: ['Peach', 'ผิวสองสีอ่อน'], main: '#e6b289', side: '#c78f65', light: '#f4caa8' },
  { id: 3, name: ['Honey Tan', 'ผิวแทนน้ำผึ้ง'], main: '#cf9364', side: '#ae7244', light: '#e2ac80' },
  { id: 4, name: ['Caramel', 'คาราเมล'], main: '#a86c43', side: '#86502d', light: '#bf845b' },
  { id: 5, name: ['Deep Cocoa', 'ผิวเข้ม'], main: '#76462b', side: '#58311b', light: '#8f5a3c' },
] as const

export const hairStyles = [
  { id: 0, key: 'short', name: ['Classic', 'สั้นเรียบ'] },
  { id: 1, key: 'spiky', name: ['Spiky', 'ผมตั้ง'] },
  { id: 2, key: 'sidePart', name: ['Side Part', 'แสกข้าง'] },
  { id: 3, key: 'bob', name: ['Bob', 'บ๊อบสั้น'] },
  { id: 4, key: 'long', name: ['Long', 'ผมยาว'] },
  { id: 5, key: 'twinTails', name: ['Twin Tails', 'มัดแกละ'] },
  { id: 6, key: 'ponytail', name: ['Ponytail', 'หางม้า'] },
  { id: 7, key: 'curly', name: ['Fluffy', 'ฟูหยักศก'] },
] as const

export const hairColors = [
  { id: 0, name: ['Espresso', 'น้ำตาลเข้ม'], main: '#463339', side: '#2f2126', light: '#634a52' },
  { id: 1, name: ['Jet Black', 'ดำสนิท'], main: '#23262f', side: '#14161c', light: '#3b404f' },
  { id: 2, name: ['Chestnut', 'น้ำตาลเกาลัด'], main: '#7c4a32', side: '#5a3320', light: '#9c6347' },
  { id: 3, name: ['Ash Blonde', 'บลอนด์ทอง'], main: '#d8b468', side: '#b48f44', light: '#ecd08d' },
  { id: 4, name: ['Rose Pink', 'ชมพูพาสเทล'], main: '#e2849e', side: '#be627d', light: '#f4a8bd' },
  { id: 5, name: ['Sky Blue', 'ฟ้าคราม'], main: '#5b9bd5', side: '#3d77ad', light: '#82b9ec' },
  { id: 6, name: ['Silver', 'เงินสว่าง'], main: '#cbd5e1', side: '#94a3b8', light: '#f1f5f9' },
  { id: 7, name: ['Crimson', 'แดงทับทิม'], main: '#c43b49', side: '#922632', light: '#e35d6a' },
] as const

export const topStyles = [
  { name: ['Classic Tee', 'เสื้อยืดคลาสสิก'], color: '#6b94e8', side: '#4b71c4', accent: '#dbeafe', detail: 'plain', rarity: 'gray' },
  { name: ['Coral Stripes', 'เสื้อลายทางปะการัง'], color: '#ea8a77', side: '#c66654', accent: '#fff1e6', detail: 'stripe', rarity: 'gray' },
  { name: ['Sunshine Hoodie', 'ฮู้ดดี้แสงแดด'], color: '#e8b648', side: '#c29129', accent: '#fef3c7', detail: 'hood', rarity: 'green' },
  { name: ['Mint Polo', 'โปโลมิ้นต์'], color: '#5cb38f', side: '#3e8e6e', accent: '#dcfce7', detail: 'collar', rarity: 'green' },
  { name: ['Lavender Knit', 'สเวตเตอร์ลาเวนเดอร์'], color: '#9c7fd6', side: '#785cb4', accent: '#ede9fe', detail: 'knit', rarity: 'blue' },
  { name: ['Sky Tech Jacket', 'แจ็กเก็ตไซเบอร์ฟ้า'], color: '#4ea2d9', side: '#307cb0', accent: '#bae6fd', detail: 'zip', rarity: 'blue' },
  { name: ['Royal Rose Suit', 'สูทโรสขอบทอง'], color: '#d46b8c', side: '#a64867', accent: '#fde047', detail: 'buttons', rarity: 'gold' },
  { name: ['Gold Cardigan', 'คาร์ดิแกนทองหรู'], color: '#d4a353', side: '#a87a31', accent: '#fef08a', detail: 'cardigan', rarity: 'gold' },
  { name: ['Arcane Varsity', 'แจ็กเก็ตตำนานม่วง'], color: '#6d3fb5', side: '#4c268a', accent: '#e9d5ff', detail: 'badge', rarity: 'purple' },
  { name: ['Crimson Sovereign', 'ชุดจอมราชันย์แดง'], color: '#991b1b', side: '#6b1010', accent: '#fde047', detail: 'lapel', rarity: 'red' },
] as const

export const bottomStyles = [
  { name: ['Denim Pants', 'กางเกงเดนิม'], color: '#5b7eb2', side: '#3e5e8f', accent: '#bfdbfe', shape: 'pants', rarity: 'gray' },
  { name: ['Khaki Cargo', 'กางเกงคาร์โก้'], color: '#c2a374', side: '#9c7e52', accent: '#fef3c7', shape: 'pants', rarity: 'gray' },
  { name: ['Charcoal Slacks', 'กางเกงสแล็คเทา'], color: '#4a5568', side: '#2d3748', accent: '#cbd5e1', shape: 'pants', rarity: 'green' },
  { name: ['Mint Joggers', 'กางเกงจ็อกเกอร์มิ้นต์'], color: '#5fa38a', side: '#3f7f67', accent: '#bbf7d0', shape: 'pants', rarity: 'green' },
  { name: ['Rose Shorts', 'กางเกงขาสั้นโรส'], color: '#c87389', side: '#9e4f64', accent: '#fbcfe8', shape: 'shorts', rarity: 'blue' },
  { name: ['Navy Skirt', 'กระโปรงกรมท่า'], color: '#415a88', side: '#2a3f66', accent: '#93c5fd', shape: 'skirt', rarity: 'blue' },
  { name: ['Coral Royal Skirt', 'กระโปรงปะการังทอง'], color: '#db7a6c', side: '#b05548', accent: '#fde047', shape: 'skirt', rarity: 'gold' },
  { name: ['Gold Pleats', 'กระโปรงพลีตทอง'], color: '#d9a53b', side: '#a87a1e', accent: '#fef9c3', shape: 'pleats', rarity: 'gold' },
  { name: ['Arcane Skirt', 'กระโปรงเวทม่วง'], color: '#7c3aed', side: '#5b21b6', accent: '#f3e8ff', shape: 'skirt', rarity: 'purple' },
  { name: ['Mythic Pleats', 'กระโปรงเพลิงแดง'], color: '#b91c1c', side: '#7f1d1d', accent: '#fde047', shape: 'pleats', rarity: 'red' },
] as const

export const shoeStyles = [
  { name: ['Canvas Shoes', 'รองเท้าผ้าใบ'], color: '#64748b', side: '#475569', accent: '#f1f5f9', rarity: 'gray' },
  { name: ['Forest Sneakers', 'สนีกเกอร์เขียว'], color: '#22c55e', side: '#15803d', accent: '#ffffff', rarity: 'green' },
  { name: ['Ocean Runners', 'รองเท้าวิ่งฟ้า'], color: '#3b82f6', side: '#1d4ed8', accent: '#bae6fd', rarity: 'blue' },
  { name: ['Golden Loafers', 'โลฟเฟอร์ทอง'], color: '#f59e0b', side: '#b45309', accent: '#fef9c3', rarity: 'gold' },
  { name: ['Royal Boots', 'บูทตำนานม่วง'], color: '#9333ea', side: '#6b21a8', accent: '#f3e8ff', rarity: 'purple' },
  { name: ['Crimson Wings', 'รองเท้าปีกเพลิง'], color: '#ef4444', side: '#991b1b', accent: '#fde047', rarity: 'red' },
] as const

export const hatStyles = [
  { name: ['Blue Cap', 'หมวกแก๊ปฟ้า'], color: '#5c8ce8', side: '#3b67bf', accent: '#ffffff', shape: 'cap', rarity: 'green' },
  { name: ['Coral Beanie', 'หมวกไหมพรมปะการัง'], color: '#e68373', side: '#be5f50', accent: '#fff1e6', shape: 'beanie', rarity: 'blue' },
  { name: ['Royal Gold Crown', 'มงกุฎทองอลังการ'], color: '#facc15', side: '#ca8a04', accent: '#ef4444', shape: 'crown', rarity: 'gold' },
  { name: ['Mythic Crimson Helm', 'หมวกจอมราชันย์แดง'], color: '#dc2626', side: '#991b1b', accent: '#fde047', shape: 'helm', rarity: 'red' },
] as const

export const glassesStyles = [
  { name: ['Round Glasses', 'แว่นกลม'], color: '#475569', accent: '#e2e8f0', shape: 'round', rarity: 'gray' },
  { name: ['Mint Shades', 'แว่นกันแดดมิ้นต์'], color: '#16a34a', accent: '#86efac', shape: 'sun', rarity: 'green' },
  { name: ['Sky Visor', 'แว่นไซเบอร์ฟ้า'], color: '#2563eb', accent: '#7dd3fc', shape: 'visor', rarity: 'blue' },
  { name: ['Gold Frames', 'แว่นกรอบทอง'], color: '#d97706', accent: '#fef08a', shape: 'round', rarity: 'gold' },
  { name: ['Arcane Visor', 'แว่นเวทม่วง'], color: '#9333ea', accent: '#e9d5ff', shape: 'visor', rarity: 'purple' },
  { name: ['Ruby Shades', 'แว่นแดงทับทิม'], color: '#dc2626', accent: '#fde047', shape: 'visor', rarity: 'red' },
] as const

export const heldStyles = [
  { name: ['Coffee Cup', 'แก้วกาแฟ'], color: '#92400e', icon: '☕', shape: 'coffee', rarity: 'gray' },
  { name: ['Notebook', 'สมุดโน้ต'], color: '#16a34a', icon: '📒', shape: 'book', rarity: 'green' },
  { name: ['Holo Tablet', 'แท็บเล็ตโฮโล'], color: '#2563eb', icon: '📱', shape: 'tablet', rarity: 'blue' },
  { name: ['Gold Trophy', 'ถ้วยรางวัลทอง'], color: '#d97706', icon: '🏆', shape: 'trophy', rarity: 'gold' },
  { name: ['Arcane Staff', 'คทาเวทม่วง'], color: '#9333ea', icon: '🪄', shape: 'wand', rarity: 'purple' },
  { name: ['Flame Blade', 'ดาบเพลิงแดง'], color: '#dc2626', icon: '⚔️', shape: 'sword', rarity: 'red' },
] as const

export const avatarBackgrounds = [
  { id: 'sky', name: ['Sky', 'ท้องฟ้า'], css: 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 55%, #e0e7ff 100%)' },
  { id: 'sunset', name: ['Sunset', 'พระอาทิตย์ตก'], css: 'linear-gradient(135deg, #ffedd5 0%, #fecdd3 55%, #fde68a 100%)' },
  { id: 'forest', name: ['Forest', 'ป่าเขียว'], css: 'linear-gradient(135deg, #dcfce7 0%, #d1fae5 55%, #ccfbf1 100%)' },
  { id: 'lavender', name: ['Lavender', 'ลาเวนเดอร์'], css: 'linear-gradient(135deg, #f3e8ff 0%, #e0e7ff 55%, #fce7f3 100%)' },
  { id: 'midnight', name: ['Midnight', 'ราตรี'], css: 'linear-gradient(135deg, #1e293b 0%, #312e81 55%, #0f172a 100%)' },
  { id: 'gold', name: ['Gold Aura', 'แสงทอง'], css: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fffbeb 100%)' },
] as const

export type WardrobeCategory =
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'hat'
  | 'glasses'
  | 'held'

export type WardrobeItem = {
  key: string
  category: WardrobeCategory
  index: number
  name: readonly [string, string]
  color: string
  rarity: Rarity
  price: number
  icon?: string
  goldOnly?: boolean
}

const GOLD_ONLY_KEYS = new Set([
  'hat:2',
  'bottom:7',
  'shoes:3',
  'glasses:3',
  'held:3',
])

export const wardrobeCatalog: WardrobeItem[] = [
  ...topStyles.map((s, index) => ({
    key: `top:${index}`,
    category: 'top' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
  })),
  ...bottomStyles.map((s, index) => ({
    key: `bottom:${index}`,
    category: 'bottom' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
  })),
  ...shoeStyles.map((s, index) => ({
    key: `shoes:${index}`,
    category: 'shoes' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
  })),
  ...hatStyles.map((s, index) => ({
    key: `hat:${index}`,
    category: 'hat' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
  })),
  ...glassesStyles.map((s, index) => ({
    key: `glasses:${index}`,
    category: 'glasses' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
  })),
  ...heldStyles.map((s, index) => ({
    key: `held:${index}`,
    category: 'held' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    icon: s.icon,
  })),
].map((item) =>
  GOLD_ONLY_KEYS.has(item.key) ? { ...item, goldOnly: true } : item,
)

export const outfitSchema = z.object({
  top: z.number().int().min(0).max(9).default(0),
  bottom: z.number().int().min(0).max(9).default(0),
  hat: z.number().int().min(-1).max(3).default(-1),
  shoes: z.number().int().min(-1).max(5).default(-1),
  glasses: z.number().int().min(-1).max(5).default(-1),
  held: z.number().int().min(-1).max(5).default(-1),
  skin: z.number().int().min(0).max(5).default(1),
  hairStyle: z.number().int().min(0).max(7).default(0),
  hairColor: z.number().int().min(0).max(7).default(0),
  face: z.number().int().min(0).max(5).default(0),
})
export type Outfit = z.infer<typeof outfitSchema>
export const defaultOutfit: Outfit = {
  top: 0,
  bottom: 0,
  hat: -1,
  shoes: -1,
  glasses: -1,
  held: -1,
  skin: 1,
  hairStyle: 0,
  hairColor: 0,
  face: 0,
}

export const genderSchema = z.enum(['female', 'male'])
export type CharacterGender = z.infer<typeof genderSchema>
export const workStatuses = [
  'motivated',
  'working',
  'personalLeave',
  'sickLeave',
  'vacation',
] as const
export const workStatusSchema = z.enum(workStatuses)
export type WorkStatus = z.infer<typeof workStatusSchema>
