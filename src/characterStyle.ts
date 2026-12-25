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

export const genderSchema = z.enum(['female', 'male'])
export type CharacterGender = z.infer<typeof genderSchema>
export type ItemGender = CharacterGender | 'unisex'

export type TopStyleDef = {
  name: readonly [string, string]
  color: string
  side: string
  accent: string
  detail:
    | 'plain'
    | 'stripe'
    | 'hood'
    | 'collar'
    | 'knit'
    | 'zip'
    | 'buttons'
    | 'cardigan'
    | 'badge'
    | 'lapel'
  rarity: Rarity
  gender?: CharacterGender
}

export const topStyles: readonly TopStyleDef[] = [
  // Existing unisex styles (0..9)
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
  // Male Tops (10..15)
  { name: ['Basic Oversized Tee', 'Basic Oversized Tee'], color: '#334155', side: '#1e293b', accent: '#cbd5e1', detail: 'plain', rarity: 'gray', gender: 'male' },
  { name: ['Urban Hoodie', 'Urban Hoodie'], color: '#1f2937', side: '#111827', accent: '#4ade80', detail: 'hood', rarity: 'green', gender: 'male' },
  { name: ['Varsity Jacket', 'Varsity Jacket'], color: '#1d4ed8', side: '#1e3a8a', accent: '#f8fafc', detail: 'buttons', rarity: 'blue', gender: 'male' },
  { name: ['Techwear Tactical Jacket', 'Techwear Tactical Jacket'], color: '#18181b', side: '#09090b', accent: '#f59e0b', detail: 'zip', rarity: 'gold', gender: 'male' },
  { name: ['Midnight Royal Coat', 'Midnight Royal Coat'], color: '#312e81', side: '#1e1b4b', accent: '#e9d5ff', detail: 'badge', rarity: 'purple', gender: 'male' },
  { name: ['Phantom Energy Armor', 'Phantom Energy Armor'], color: '#450a0a', side: '#1c0505', accent: '#f43f5e', detail: 'lapel', rarity: 'red', gender: 'male' },
  // Female Tops (16..21)
  { name: ['Basic Crop Top', 'Basic Crop Top'], color: '#f472b6', side: '#db2777', accent: '#fce7f3', detail: 'plain', rarity: 'gray', gender: 'female' },
  { name: ['Oversized Hoodie', 'Oversized Hoodie'], color: '#86efac', side: '#22c55e', accent: '#f0fdf4', detail: 'hood', rarity: 'green', gender: 'female' },
  { name: ['Varsity Jacket', 'Varsity Jacket'], color: '#ec4899', side: '#be185d', accent: '#fff1f2', detail: 'buttons', rarity: 'blue', gender: 'female' },
  { name: ['Cyber Techwear Jacket', 'Cyber Techwear Jacket'], color: '#1e293b', side: '#0f172a', accent: '#fbbf24', detail: 'zip', rarity: 'gold', gender: 'female' },
  { name: ['Midnight Luxury Blazer', 'Midnight Luxury Blazer'], color: '#3b0764', side: '#1e0338', accent: '#f5d0fe', detail: 'badge', rarity: 'purple', gender: 'female' },
  { name: ['Celestial Goddess Armor', 'Celestial Goddess Armor'], color: '#9f1239', side: '#4c0519', accent: '#fde047', detail: 'lapel', rarity: 'red', gender: 'female' },
] as const

export type BottomStyleDef = {
  name: readonly [string, string]
  color: string
  side: string
  accent: string
  shape: 'pants' | 'shorts' | 'skirt' | 'pleats'
  rarity: Rarity
  gender?: CharacterGender
}

export const bottomStyles: readonly BottomStyleDef[] = [
  // Existing unisex styles (0..9)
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
  // Male Pants (10..15)
  { name: ['Basic Straight Jeans', 'Basic Straight Jeans'], color: '#3b5998', side: '#243b6b', accent: '#93c5fd', shape: 'pants', rarity: 'gray', gender: 'male' },
  { name: ['Urban Cargo Pants', 'Urban Cargo Pants'], color: '#3f4f3c', side: '#283326', accent: '#86efac', shape: 'pants', rarity: 'green', gender: 'male' },
  { name: ['Destroyed Denim', 'Destroyed Denim'], color: '#2563eb', side: '#1e40af', accent: '#e2e8f0', shape: 'pants', rarity: 'blue', gender: 'male' },
  { name: ['Tactical Tech Pants', 'Tactical Tech Pants'], color: '#18181b', side: '#09090b', accent: '#f59e0b', shape: 'pants', rarity: 'gold', gender: 'male' },
  { name: ['Royal Leather Pants', 'Royal Leather Pants'], color: '#2e1065', side: '#170733', accent: '#c084fc', shape: 'pants', rarity: 'purple', gender: 'male' },
  { name: ['Phantom Battle Trousers', 'Phantom Battle Trousers'], color: '#450a0a', side: '#1c0505', accent: '#fb7185', shape: 'pants', rarity: 'red', gender: 'male' },
  // Female Pants (16..21)
  { name: ['Wide-leg Denim', 'Wide-leg Denim'], color: '#6082b6', side: '#3f5f91', accent: '#dbeafe', shape: 'pants', rarity: 'gray', gender: 'female' },
  { name: ['Urban Cargo Pants', 'Urban Cargo Pants'], color: '#4d5d4b', side: '#334031', accent: '#bbf7d0', shape: 'pants', rarity: 'green', gender: 'female' },
  { name: ['Distressed Jeans', 'Distressed Jeans'], color: '#3b82f6', side: '#1d4ed8', accent: '#f1f5f9', shape: 'pants', rarity: 'blue', gender: 'female' },
  { name: ['Cyber Tactical Pants', 'Cyber Tactical Pants'], color: '#1e293b', side: '#0f172a', accent: '#fbbf24', shape: 'pants', rarity: 'gold', gender: 'female' },
  { name: ['Luxury Leather Trousers', 'Luxury Leather Trousers'], color: '#3b0764', side: '#1e0338', accent: '#e879f9', shape: 'pants', rarity: 'purple', gender: 'female' },
  { name: ['Celestial Battle Pants', 'Celestial Battle Pants'], color: '#881337', side: '#4c0519', accent: '#fde047', shape: 'pants', rarity: 'red', gender: 'female' },
] as const

export type ShoeStyleDef = {
  name: readonly [string, string]
  color: string
  side: string
  accent: string
  rarity: Rarity
  gender?: CharacterGender
}

export const shoeStyles: readonly ShoeStyleDef[] = [
  // Existing unisex styles (0..5)
  { name: ['Canvas Shoes', 'รองเท้าผ้าใบ'], color: '#64748b', side: '#475569', accent: '#f1f5f9', rarity: 'gray' },
  { name: ['Forest Sneakers', 'สนีกเกอร์เขียว'], color: '#22c55e', side: '#15803d', accent: '#ffffff', rarity: 'green' },
  { name: ['Ocean Runners', 'รองเท้าวิ่งฟ้า'], color: '#3b82f6', side: '#1d4ed8', accent: '#bae6fd', rarity: 'blue' },
  { name: ['Golden Loafers', 'โลฟเฟอร์ทอง'], color: '#f59e0b', side: '#b45309', accent: '#fef9c3', rarity: 'gold' },
  { name: ['Royal Boots', 'บูทตำนานม่วง'], color: '#9333ea', side: '#6b21a8', accent: '#f3e8ff', rarity: 'purple' },
  { name: ['Crimson Wings', 'รองเท้าปีกเพลิง'], color: '#ef4444', side: '#991b1b', accent: '#fde047', rarity: 'red' },
  // Male Shoes (6..11)
  { name: ['Classic White Sneakers', 'Classic White Sneakers'], color: '#f8fafc', side: '#cbd5e1', accent: '#94a3b8', rarity: 'gray', gender: 'male' },
  { name: ['High-top Street Sneakers', 'High-top Street Sneakers'], color: '#16a34a', side: '#14532d', accent: '#f0fdf4', rarity: 'green', gender: 'male' },
  { name: ['Chunky Runner', 'Chunky Runner'], color: '#2563eb', side: '#1e3a8a', accent: '#e0f2fe', rarity: 'blue', gender: 'male' },
  { name: ['Cyber Sneakers', 'Cyber Sneakers'], color: '#18181b', side: '#09090b', accent: '#fbbf24', rarity: 'gold', gender: 'male' },
  { name: ['Obsidian Luxury Boots', 'Obsidian Luxury Boots'], color: '#3b0764', side: '#1e0338', accent: '#d8b4fe', rarity: 'purple', gender: 'male' },
  { name: ['Voidwalker Boots', 'Voidwalker Boots'], color: '#7f1d1d', side: '#450a0a', accent: '#f43f5e', rarity: 'red', gender: 'male' },
  // Female Shoes (12..17)
  { name: ['Classic Platform Sneakers', 'Classic Platform Sneakers'], color: '#ffffff', side: '#e2e8f0', accent: '#f472b6', rarity: 'gray', gender: 'female' },
  { name: ['Chunky Sneakers', 'Chunky Sneakers'], color: '#4ade80', side: '#16a34a', accent: '#ffffff', rarity: 'green', gender: 'female' },
  { name: ['Knee-high Boots', 'Knee-high Boots'], color: '#1e3a8a', side: '#172554', accent: '#93c5fd', rarity: 'blue', gender: 'female' },
  { name: ['Cybernetic Boots', 'Cybernetic Boots'], color: '#0f172a', side: '#020617', accent: '#fbbf24', rarity: 'gold', gender: 'female' },
  { name: ['Crystal High Heels', 'Crystal High Heels'], color: '#a855f7', side: '#6b21a8', accent: '#f5d0fe', rarity: 'purple', gender: 'female' },
  { name: ['Starlight Goddess Heels', 'Starlight Goddess Heels'], color: '#e11d48', side: '#881337', accent: '#fde047', rarity: 'red', gender: 'female' },
] as const

export type HatShape =
  | 'cap'
  | 'beanie'
  | 'crown'
  | 'helm'
  | 'bucket'
  | 'beret'
  | 'visor'
  | 'tiara'

export type HatStyleDef = {
  name: readonly [string, string]
  color: string
  side: string
  accent: string
  shape: HatShape
  rarity: Rarity
  gender?: CharacterGender
}

export const hatStyles: readonly HatStyleDef[] = [
  // Existing unisex styles (0..3)
  { name: ['Blue Cap', 'หมวกแก๊ปฟ้า'], color: '#5c8ce8', side: '#3b67bf', accent: '#ffffff', shape: 'cap', rarity: 'green' },
  { name: ['Coral Beanie', 'หมวกไหมพรมปะการัง'], color: '#e68373', side: '#be5f50', accent: '#fff1e6', shape: 'beanie', rarity: 'blue' },
  { name: ['Royal Gold Crown', 'มงกุฎทองอลังการ'], color: '#facc15', side: '#ca8a04', accent: '#ef4444', shape: 'crown', rarity: 'gold' },
  { name: ['Mythic Crimson Helm', 'หมวกจอมราชันย์แดง'], color: '#dc2626', side: '#991b1b', accent: '#fde047', shape: 'helm', rarity: 'red' },
  // Male Headwear (4..9)
  { name: ['Black Baseball Cap', 'Black Baseball Cap'], color: '#1e293b', side: '#0f172a', accent: '#e2e8f0', shape: 'cap', rarity: 'gray', gender: 'male' },
  { name: ['Urban Bucket Hat', 'Urban Bucket Hat'], color: '#166534', side: '#14532d', accent: '#bbf7d0', shape: 'bucket', rarity: 'green', gender: 'male' },
  { name: ['Tactical Street Cap', 'Tactical Street Cap'], color: '#1d4ed8', side: '#1e3a8a', accent: '#38bdf8', shape: 'cap', rarity: 'blue', gender: 'male' },
  { name: ['Cyber Visor', 'Cyber Visor'], color: '#0f172a', side: '#020617', accent: '#fbbf24', shape: 'visor', rarity: 'gold', gender: 'male' },
  { name: ['Silver Emperor Crown', 'Silver Emperor Crown'], color: '#e2e8f0', side: '#94a3b8', accent: '#a855f7', shape: 'crown', rarity: 'purple', gender: 'male' },
  { name: ['Shadow Demon Crown', 'Shadow Demon Crown'], color: '#18181b', side: '#09090b', accent: '#ef4444', shape: 'helm', rarity: 'red', gender: 'male' },
  // Female Headwear (10..15)
  { name: ['Classic Baseball Cap', 'Classic Baseball Cap'], color: '#f472b6', side: '#db2777', accent: '#ffffff', shape: 'cap', rarity: 'gray', gender: 'female' },
  { name: ['Soft Bucket Hat', 'Soft Bucket Hat'], color: '#86efac', side: '#22c55e', accent: '#ffffff', shape: 'bucket', rarity: 'green', gender: 'female' },
  { name: ['Parisian Beret', 'Parisian Beret'], color: '#2563eb', side: '#1e40af', accent: '#e0f2fe', shape: 'beret', rarity: 'blue', gender: 'female' },
  { name: ['Cyber Crystal Visor', 'Cyber Crystal Visor'], color: '#312e81', side: '#1e1b4b', accent: '#fbbf24', shape: 'visor', rarity: 'gold', gender: 'female' },
  { name: ['Diamond Queen Tiara', 'Diamond Queen Tiara'], color: '#e9d5ff', side: '#a855f7', accent: '#38bdf8', shape: 'tiara', rarity: 'purple', gender: 'female' },
  { name: ['Eternal Goddess Crown', 'Eternal Goddess Crown'], color: '#facc15', side: '#b45309', accent: '#f43f5e', shape: 'crown', rarity: 'red', gender: 'female' },
] as const

export const glassesStyles = [
  { name: ['Round Glasses', 'แว่นกลม'], color: '#475569', accent: '#e2e8f0', shape: 'round', rarity: 'gray' },
  { name: ['Mint Shades', 'แว่นกันแดดมิ้นต์'], color: '#16a34a', accent: '#86efac', shape: 'sun', rarity: 'green' },
  { name: ['Sky Visor', 'แว่นไซเบอร์ฟ้า'], color: '#2563eb', accent: '#7dd3fc', shape: 'visor', rarity: 'blue' },
  { name: ['Gold Frames', 'แว่นกรอบทอง'], color: '#d97706', accent: '#fef08a', shape: 'round', rarity: 'gold' },
  { name: ['Arcane Visor', 'แว่นเวทม่วง'], color: '#9333ea', accent: '#e9d5ff', shape: 'visor', rarity: 'purple' },
  { name: ['Ruby Shades', 'แว่นแดงทับทิม'], color: '#dc2626', accent: '#fde047', shape: 'visor', rarity: 'red' },
] as const

export type HeldShape =
  | 'coffee'
  | 'book'
  | 'tablet'
  | 'trophy'
  | 'wand'
  | 'sword'
  | 'phone'
  | 'icedDrink'
  | 'skateboard'
  | 'briefcase'
  | 'bag'
  | 'mirror'
  | 'orb'

export type HeldStyleDef = {
  name: readonly [string, string]
  color: string
  accent?: string
  icon: string
  shape: HeldShape
  rarity: Rarity
  gender?: CharacterGender
}

export const heldStyles: readonly HeldStyleDef[] = [
  // Existing unisex styles (0..5)
  { name: ['Coffee Cup', 'แก้วกาแฟ'], color: '#92400e', icon: '☕', shape: 'coffee', rarity: 'gray' },
  { name: ['Notebook', 'สมุดโน้ต'], color: '#16a34a', icon: '📒', shape: 'book', rarity: 'green' },
  { name: ['Holo Tablet', 'แท็บเล็ตโฮโล'], color: '#2563eb', icon: '📱', shape: 'tablet', rarity: 'blue' },
  { name: ['Gold Trophy', 'ถ้วยรางวัลทอง'], color: '#d97706', icon: '🏆', shape: 'trophy', rarity: 'gold' },
  { name: ['Arcane Staff', 'คทาเวทม่วง'], color: '#9333ea', icon: '🪄', shape: 'wand', rarity: 'purple' },
  { name: ['Flame Blade', 'ดาบเพลิงแดง'], color: '#dc2626', icon: '⚔️', shape: 'sword', rarity: 'red' },
  // Male Held Items (6..11)
  { name: ['Smartphone', 'Smartphone'], color: '#1e293b', accent: '#38bdf8', icon: '📱', shape: 'phone', rarity: 'gray', gender: 'male' },
  { name: ['Iced Coffee', 'Iced Coffee'], color: '#92400e', accent: '#fde68a', icon: '🧋', shape: 'icedDrink', rarity: 'green', gender: 'male' },
  { name: ['Street Skateboard', 'Street Skateboard'], color: '#2563eb', accent: '#38bdf8', icon: '🛹', shape: 'skateboard', rarity: 'blue', gender: 'male' },
  { name: ['Executive Briefcase', 'Executive Briefcase'], color: '#27272a', accent: '#fbbf24', icon: '💼', shape: 'briefcase', rarity: 'gold', gender: 'male' },
  { name: ['Holographic Command Tablet', 'Holographic Command Tablet'], color: '#6d28d9', accent: '#e879f9', icon: '🖥️', shape: 'tablet', rarity: 'purple', gender: 'male' },
  { name: ['Cosmic Energy Orb', 'Cosmic Energy Orb'], color: '#dc2626', accent: '#fde047', icon: '🔮', shape: 'orb', rarity: 'red', gender: 'male' },
  // Female Held Items (12..17)
  { name: ['Smartphone', 'Smartphone'], color: '#f472b6', accent: '#fce7f3', icon: '📱', shape: 'phone', rarity: 'gray', gender: 'female' },
  { name: ['Iced Matcha', 'Iced Matcha'], color: '#16a34a', accent: '#dcfce7', icon: '🍵', shape: 'icedDrink', rarity: 'green', gender: 'female' },
  { name: ['Mini Shoulder Bag', 'Mini Shoulder Bag'], color: '#3b82f6', accent: '#dbeafe', icon: '👜', shape: 'bag', rarity: 'blue', gender: 'female' },
  { name: ['Luxury Designer Handbag', 'Luxury Designer Handbag'], color: '#92400e', accent: '#fbbf24', icon: '👜', shape: 'bag', rarity: 'gold', gender: 'female' },
  { name: ['Holographic Magic Mirror', 'Holographic Magic Mirror'], color: '#9333ea', accent: '#f5d0fe', icon: '🪞', shape: 'mirror', rarity: 'purple', gender: 'female' },
  { name: ['Enchanted Butterfly Orb', 'Enchanted Butterfly Orb'], color: '#e11d48', accent: '#fde047', icon: '🦋', shape: 'orb', rarity: 'red', gender: 'female' },
] as const

export type AccessoryDef = {
  name: readonly [string, string]
  color: string
  accent: string
  style: string
  rarity: Rarity
  gender: CharacterGender
}

export const necklaceStyles: readonly AccessoryDef[] = [
  // Male Necklaces (0..5)
  { name: ['Silver Chain', 'Silver Chain'], color: '#cbd5e1', accent: '#f8fafc', style: 'chain', rarity: 'gray', gender: 'male' },
  { name: ['Dog Tag', 'Dog Tag'], color: '#94a3b8', accent: '#4ade80', style: 'tag', rarity: 'green', gender: 'male' },
  { name: ['Cross Pendant', 'Cross Pendant'], color: '#e2e8f0', accent: '#38bdf8', style: 'cross', rarity: 'blue', gender: 'male' },
  { name: ['Diamond Chain', 'Diamond Chain'], color: '#f8fafc', accent: '#fbbf24', style: 'gem', rarity: 'gold', gender: 'male' },
  { name: ['Royal Necklace', 'Royal Necklace'], color: '#facc15', accent: '#a855f7', style: 'royal', rarity: 'purple', gender: 'male' },
  { name: ['Soul Eater Necklace', 'Soul Eater Necklace'], color: '#18181b', accent: '#ef4444', style: 'soul', rarity: 'red', gender: 'male' },
  // Female Necklaces (6..11)
  { name: ['Simple Silver Chain', 'Simple Silver Chain'], color: '#e2e8f0', accent: '#ffffff', style: 'chain', rarity: 'gray', gender: 'female' },
  { name: ['Heart Pendant', 'Heart Pendant'], color: '#f472b6', accent: '#fecdd3', style: 'heart', rarity: 'green', gender: 'female' },
  { name: ['Pearl Necklace', 'Pearl Necklace'], color: '#f8fafc', accent: '#bfdbfe', style: 'pearl', rarity: 'blue', gender: 'female' },
  { name: ['Diamond Choker', 'Diamond Choker'], color: '#1e293b', accent: '#fbbf24', style: 'choker', rarity: 'gold', gender: 'female' },
  { name: ['Royal Sapphire Necklace', 'Royal Sapphire Necklace'], color: '#38bdf8', accent: '#c084fc', style: 'royal', rarity: 'purple', gender: 'female' },
  { name: ['Moon Goddess Necklace', 'Moon Goddess Necklace'], color: '#fde047', accent: '#f43f5e', style: 'moon', rarity: 'red', gender: 'female' },
] as const

export const earringStyles: readonly AccessoryDef[] = [
  // Male Earrings (0..5)
  { name: ['Silver Stud', 'Silver Stud'], color: '#cbd5e1', accent: '#ffffff', style: 'stud', rarity: 'gray', gender: 'male' },
  { name: ['Black Hoop', 'Black Hoop'], color: '#18181b', accent: '#4ade80', style: 'hoop', rarity: 'green', gender: 'male' },
  { name: ['Cross Earring', 'Cross Earring'], color: '#e2e8f0', accent: '#38bdf8', style: 'cross', rarity: 'blue', gender: 'male' },
  { name: ['Diamond Earring', 'Diamond Earring'], color: '#f8fafc', accent: '#fbbf24', style: 'diamond', rarity: 'gold', gender: 'male' },
  { name: ['Dragon Earring', 'Dragon Earring'], color: '#a855f7', accent: '#f5d0fe', style: 'dragon', rarity: 'purple', gender: 'male' },
  { name: ['Celestial Earring', 'Celestial Earring'], color: '#ef4444', accent: '#fde047', style: 'celestial', rarity: 'red', gender: 'male' },
  // Female Earrings (6..11)
  { name: ['Tiny Stud', 'Tiny Stud'], color: '#e2e8f0', accent: '#ffffff', style: 'stud', rarity: 'gray', gender: 'female' },
  { name: ['Pearl Earrings', 'Pearl Earrings'], color: '#f8fafc', accent: '#bbf7d0', style: 'pearl', rarity: 'green', gender: 'female' },
  { name: ['Butterfly Earrings', 'Butterfly Earrings'], color: '#60a5fa', accent: '#dbeafe', style: 'butterfly', rarity: 'blue', gender: 'female' },
  { name: ['Crystal Drop Earrings', 'Crystal Drop Earrings'], color: '#fbbf24', accent: '#fef9c3', style: 'drop', rarity: 'gold', gender: 'female' },
  { name: ['Diamond Star Earrings', 'Diamond Star Earrings'], color: '#c084fc', accent: '#ffffff', style: 'star', rarity: 'purple', gender: 'female' },
  { name: ['Celestial Halo Earrings', 'Celestial Halo Earrings'], color: '#f43f5e', accent: '#fde047', style: 'halo', rarity: 'red', gender: 'female' },
] as const

export const wristStyles: readonly AccessoryDef[] = [
  // Male Wrist (0..5)
  { name: ['Basic Watch', 'Basic Watch'], color: '#475569', accent: '#e2e8f0', style: 'watch', rarity: 'gray', gender: 'male' },
  { name: ['Leather Bracelet', 'Leather Bracelet'], color: '#78350f', accent: '#4ade80', style: 'band', rarity: 'green', gender: 'male' },
  { name: ['Silver Cuff', 'Silver Cuff'], color: '#cbd5e1', accent: '#38bdf8', style: 'cuff', rarity: 'blue', gender: 'male' },
  { name: ['Smart Hologram Band', 'Smart Hologram Band'], color: '#0f172a', accent: '#fbbf24', style: 'holo', rarity: 'gold', gender: 'male' },
  { name: ['Royal Gold Watch', 'Royal Gold Watch'], color: '#f59e0b', accent: '#c084fc', style: 'watch', rarity: 'purple', gender: 'male' },
  { name: ['Infinity Energy Ring', 'Infinity Energy Ring'], color: '#ef4444', accent: '#fde047', style: 'energy', rarity: 'red', gender: 'male' },
  // Female Wrist (6..11)
  { name: ['Simple Bracelet', 'Simple Bracelet'], color: '#cbd5e1', accent: '#ffffff', style: 'band', rarity: 'gray', gender: 'female' },
  { name: ['Pearl Bracelet', 'Pearl Bracelet'], color: '#f8fafc', accent: '#86efac', style: 'pearl', rarity: 'green', gender: 'female' },
  { name: ['Silver Bangle', 'Silver Bangle'], color: '#e2e8f0', accent: '#60a5fa', style: 'cuff', rarity: 'blue', gender: 'female' },
  { name: ['Crystal Cuff', 'Crystal Cuff'], color: '#fbbf24', accent: '#fef08a', style: 'cuff', rarity: 'gold', gender: 'female' },
  { name: ['Royal Diamond Bracelet', 'Royal Diamond Bracelet'], color: '#c084fc', accent: '#ffffff', style: 'gem', rarity: 'purple', gender: 'female' },
  { name: ['Eternal Light Bracelet', 'Eternal Light Bracelet'], color: '#f43f5e', accent: '#fde047', style: 'energy', rarity: 'red', gender: 'female' },
] as const

export const wingsStyles: readonly AccessoryDef[] = [
  // Male Wings (0..3: Rare -> Mythic)
  { name: ['Feather Wings', 'Feather Wings'], color: '#f1f5f9', accent: '#93c5fd', style: 'feather', rarity: 'blue', gender: 'male' },
  { name: ['Dark Angel Wings', 'Dark Angel Wings'], color: '#18181b', accent: '#f59e0b', style: 'darkAngel', rarity: 'gold', gender: 'male' },
  { name: ['Golden Phoenix Wings', 'Golden Phoenix Wings'], color: '#f59e0b', accent: '#fef08a', style: 'phoenix', rarity: 'purple', gender: 'male' },
  { name: ['Cosmic Dragon Wings', 'Cosmic Dragon Wings'], color: '#7f1d1d', accent: '#f43f5e', style: 'dragon', rarity: 'red', gender: 'male' },
  // Female Wings (4..7: Rare -> Mythic)
  { name: ['Fairy Wings', 'Fairy Wings'], color: '#93c5fd', accent: '#f5d0fe', style: 'fairy', rarity: 'blue', gender: 'female' },
  { name: ['Dark Angel Wings', 'Dark Angel Wings'], color: '#1e1b4b', accent: '#fbbf24', style: 'darkAngel', rarity: 'gold', gender: 'female' },
  { name: ['Phoenix Wings', 'Phoenix Wings'], color: '#f97316', accent: '#fde047', style: 'phoenix', rarity: 'purple', gender: 'female' },
  { name: ['Divine Seraphim Wings', 'Divine Seraphim Wings'], color: '#fffbeb', accent: '#f43f5e', style: 'seraphim', rarity: 'red', gender: 'female' },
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
  | 'necklace'
  | 'earring'
  | 'wrist'
  | 'wings'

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
  gender?: CharacterGender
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
    gender: s.gender,
  })),
  ...bottomStyles.map((s, index) => ({
    key: `bottom:${index}`,
    category: 'bottom' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
  ...shoeStyles.map((s, index) => ({
    key: `shoes:${index}`,
    category: 'shoes' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
  ...hatStyles.map((s, index) => ({
    key: `hat:${index}`,
    category: 'hat' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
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
    gender: s.gender,
  })),
  ...necklaceStyles.map((s, index) => ({
    key: `necklace:${index}`,
    category: 'necklace' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
  ...earringStyles.map((s, index) => ({
    key: `earring:${index}`,
    category: 'earring' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
  ...wristStyles.map((s, index) => ({
    key: `wrist:${index}`,
    category: 'wrist' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
  ...wingsStyles.map((s, index) => ({
    key: `wings:${index}`,
    category: 'wings' as const,
    index,
    name: s.name,
    color: s.color,
    rarity: s.rarity,
    price: rarityMeta[s.rarity].price,
    gender: s.gender,
  })),
].map((item) =>
  GOLD_ONLY_KEYS.has(item.key) ? { ...item, goldOnly: true } : item,
)

export const outfitSchema = z.object({
  top: z.number().int().min(0).max(21).default(0),
  bottom: z.number().int().min(0).max(21).default(0),
  hat: z.number().int().min(-1).max(15).default(-1),
  shoes: z.number().int().min(-1).max(17).default(-1),
  glasses: z.number().int().min(-1).max(5).default(-1),
  held: z.number().int().min(-1).max(17).default(-1),
  necklace: z.number().int().min(-1).max(11).default(-1),
  earring: z.number().int().min(-1).max(11).default(-1),
  wrist: z.number().int().min(-1).max(11).default(-1),
  wings: z.number().int().min(-1).max(7).default(-1),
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
  necklace: -1,
  earring: -1,
  wrist: -1,
  wings: -1,
  skin: 1,
  hairStyle: 0,
  hairColor: 0,
  face: 0,
}

export const workStatuses = [
  'motivated',
  'working',
  'personalLeave',
  'sickLeave',
  'vacation',
] as const
export const workStatusSchema = z.enum(workStatuses)
export type WorkStatus = z.infer<typeof workStatusSchema>
