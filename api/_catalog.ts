export type StoreProduct =
  | {
      id: string
      kind: 'gold'
      gold: number
      priceThb: number
      labelTh: string
      labelEn: string
    }
  | {
      id: string
      kind: 'member'
      days: 30 | 365
      priceThb: number
      labelTh: string
      labelEn: string
    }

/**
 * Authoritative server-side catalog.
 * Clients ONLY send `productId`; prices and rewards are ALWAYS resolved on the server.
 */
export const STORE_CATALOG: Record<string, StoreProduct> = {
  gold_100: {
    id: 'gold_100',
    kind: 'gold',
    gold: 100,
    priceThb: 19,
    labelTh: '100 Gold',
    labelEn: '100 Gold',
  },
  gold_350: {
    id: 'gold_350',
    kind: 'gold',
    gold: 350,
    priceThb: 59,
    labelTh: '350 Gold (300 + โบนัส 50)',
    labelEn: '350 Gold (300 + 50 Bonus)',
  },
  gold_800: {
    id: 'gold_800',
    kind: 'gold',
    gold: 800,
    priceThb: 129,
    labelTh: '800 Gold (650 + โบนัส 150)',
    labelEn: '800 Gold (650 + 150 Bonus)',
  },
  gold_1800: {
    id: 'gold_1800',
    kind: 'gold',
    gold: 1800,
    priceThb: 279,
    labelTh: '1,800 Gold (1,400 + โบนัส 400)',
    labelEn: '1,800 Gold (1,400 + 400 Bonus)',
  },
  gold_4000: {
    id: 'gold_4000',
    kind: 'gold',
    gold: 4000,
    priceThb: 599,
    labelTh: '4,000 Gold (3,000 + โบนัส 1,000)',
    labelEn: '4,000 Gold (3,000 + 1,000 Bonus)',
  },
  gold_9000: {
    id: 'gold_9000',
    kind: 'gold',
    gold: 9000,
    priceThb: 1190,
    labelTh: '9,000 Gold (6,500 + โบนัส 2,500)',
    labelEn: '9,000 Gold (6,500 + 2,500 Bonus)',
  },
  member_monthly: {
    id: 'member_monthly',
    kind: 'member',
    days: 30,
    priceThb: 49,
    labelTh: 'Gold Member รายเดือน (30 วัน)',
    labelEn: 'Gold Member Monthly (30 Days)',
  },
  member_yearly: {
    id: 'member_yearly',
    kind: 'member',
    days: 365,
    priceThb: 459,
    labelTh: 'Gold Member รายปี (365 วัน)',
    labelEn: 'Gold Member Yearly (365 Days)',
  },
}
