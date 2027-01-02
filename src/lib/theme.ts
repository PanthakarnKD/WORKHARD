export type AppTheme = 'mint' | 'sakura' | 'dark'

const STORAGE_KEY = 'workhard-theme'

export const THEME_META: Record<
  AppTheme,
  {
    id: AppTheme
    labelTh: string
    labelEn: string
    descTh: string
    descEn: string
    themeColor: string
    swatches: [string, string, string]
  }
> = {
  mint: {
    id: 'mint',
    labelTh: 'มินิมอล มิ้นต์',
    labelEn: 'Minimal Mint',
    descTh: 'สะอาดตา ลื่นไหล โทนมิ้นต์–เนวี่',
    descEn: 'Clean Mint & Navy workspace',
    themeColor: '#243B53',
    swatches: ['#F5FAF8', '#ADEBDC', '#243B53'],
  },
  sakura: {
    id: 'sakura',
    labelTh: 'ซากุระ ชมพู-ขาว',
    labelEn: 'Sakura Pink',
    descTh: 'น่ารักละมุน สดใส โทนชมพูพาสเทล',
    descEn: 'Soft pastel pink & pure white',
    themeColor: '#5A354A',
    swatches: ['#FFF6F9', '#F48FB1', '#D95B87'],
  },
  dark: {
    id: 'dark',
    labelTh: 'โหมดมืด',
    labelEn: 'Dark Mode',
    descTh: 'ถนอมสายตา คมชัด พรีเมียม',
    descEn: 'Sleek obsidian dark workspace',
    themeColor: '#0E141B',
    swatches: ['#0E141B', '#1B2633', '#38C6A8'],
  },
}

export const THEME_ORDER: readonly AppTheme[] = ['mint', 'sakura', 'dark']

export function isAppTheme(value: unknown): value is AppTheme {
  return value === 'mint' || value === 'sakura' || value === 'dark'
}

export function readStoredTheme(): AppTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isAppTheme(saved)) return saved
  } catch {
    // ignore storage errors
  }
  return 'mint'
}

export function applyTheme(theme: AppTheme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    if (meta) {
      meta.content = THEME_META[theme].themeColor
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // ignore storage errors
  }
}
