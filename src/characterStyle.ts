import { z } from 'zod'

export const topStyles = [
  { name: ['Classic tee', 'เสื้อยืดคลาสสิก'], color: '#789ff0', detail: 'plain' },
  {
    name: ['Coral stripes', 'เสื้อลายทางปะการัง'],
    color: '#ed927f',
    detail: 'stripe',
  },
  { name: ['Sunshine hoodie', 'ฮู้ดดี้แสงแดด'], color: '#e8b951', detail: 'hood' },
  { name: ['Mint polo', 'โปโลมิ้นต์'], color: '#74b99a', detail: 'collar' },
  {
    name: ['Lavender sweater', 'เสื้อไหมพรมลาเวนเดอร์'],
    color: '#aa91d7',
    detail: 'knit',
  },
  { name: ['Sky jacket', 'แจ็กเก็ตสีฟ้า'], color: '#75b6de', detail: 'zip' },
  { name: ['Rose blouse', 'เสื้อเชิ้ตสีโรส'], color: '#dc879f', detail: 'buttons' },
  {
    name: ['Cream cardigan', 'คาร์ดิแกนสีครีม'],
    color: '#d5ad80',
    detail: 'cardigan',
  },
  {
    name: ['Forest varsity', 'แจ็กเก็ตวาร์ซิตี้สีเขียว'],
    color: '#568f77',
    detail: 'badge',
  },
  {
    name: ['Midnight blazer', 'เบลเซอร์สีกรม'],
    color: '#52668e',
    detail: 'lapel',
  },
] as const

export const bottomStyles = [
  { name: ['Denim pants', 'กางเกงเดนิม'], color: '#6587b8', shape: 'pants' },
  { name: ['Khaki pants', 'กางเกงสีกากี'], color: '#c2a77d', shape: 'pants' },
  { name: ['Charcoal pants', 'กางเกงสีถ่าน'], color: '#535e73', shape: 'pants' },
  {
    name: ['Mint joggers', 'กางเกงจ็อกเกอร์มิ้นต์'],
    color: '#73a996',
    shape: 'pants',
  },
  {
    name: ['Rose shorts', 'กางเกงขาสั้นสีโรส'],
    color: '#c88192',
    shape: 'shorts',
  },
  { name: ['Navy skirt', 'กระโปรงกรม'], color: '#526994', shape: 'skirt' },
  { name: ['Coral skirt', 'กระโปรงปะการัง'], color: '#dd897b', shape: 'skirt' },
  {
    name: ['Gold pleats', 'กระโปรงพลีตสีทอง'],
    color: '#d6aa54',
    shape: 'pleats',
  },
  { name: ['Mint skirt', 'กระโปรงมิ้นต์'], color: '#78b79f', shape: 'skirt' },
  {
    name: ['Lilac pleats', 'กระโปรงพลีตไลแลค'],
    color: '#a48acb',
    shape: 'pleats',
  },
] as const

export const hatStyles = [
  { name: ['Blue cap', 'หมวกแก๊ปฟ้า'], color: '#729aec', shape: 'cap' },
  {
    name: ['Coral beanie', 'หมวกไหมพรมปะการัง'],
    color: '#e89480',
    shape: 'beanie',
  },
  { name: ['Golden crown', 'มงกุฎทอง'], color: '#e9b74d', shape: 'crown' },
] as const

export const outfitSchema = z.object({
  top: z.number().int().min(0).max(9).default(0),
  bottom: z.number().int().min(0).max(9).default(0),
  hat: z.number().int().min(-1).max(2).default(-1),
})
export type Outfit = z.infer<typeof outfitSchema>
export const defaultOutfit: Outfit = { top: 0, bottom: 0, hat: -1 }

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
