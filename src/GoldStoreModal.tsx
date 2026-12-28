import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import Modal from './Modal'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'

type GoldPack = {
  id: string
  gold: number
  bonus: number
  priceThb: number
  badge?: readonly [string, string]
  featured?: boolean
}

const GOLD_PACKS: readonly GoldPack[] = [
  { id: 'gold_100', gold: 100, bonus: 0, priceThb: 19 },
  {
    id: 'gold_350',
    gold: 300,
    bonus: 50,
    priceThb: 59,
    badge: ['Popular', 'ยอดนิยม'],
  },
  { id: 'gold_800', gold: 650, bonus: 150, priceThb: 129 },
  {
    id: 'gold_1800',
    gold: 1400,
    bonus: 400,
    priceThb: 279,
    badge: ['Best Value', 'คุ้มสุด'],
    featured: true,
  },
  { id: 'gold_4000', gold: 3000, bonus: 1000, priceThb: 599 },
  {
    id: 'gold_9000',
    gold: 6500,
    bonus: 2500,
    priceThb: 1190,
    badge: ['Mythic Vault', 'จัดเต็ม'],
  },
]

type ActiveQrOrder = {
  paymentIntentId: string
  productId: string
  label: string
  amountThb: number
  qrImage: string
  hostedUrl: string | null
  expiresAt: number
}

function formatMMSS(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function GoldStoreModal({
  onClose,
  initialTab = 'topup',
}: {
  onClose: () => void
  initialTab?: 'topup' | 'member'
}) {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const { data } = useLocalWorkspace()
  const { user } = useAuth()
  const [tab, setTab] = useState<'topup' | 'member'>(initialTab)
  const [creatingId, setCreatingId] = useState<string | null>(null)
  const [qrOrder, setQrOrder] = useState<ActiveQrOrder | null>(null)
  const [paidSuccess, setPaidSuccess] = useState<string | null>(null)
  const [remainingMs, setRemainingMs] = useState(0)
  const [notice, setNotice] = useState('')
  const isGold = data.plan === 'gold'

  const perks = [
    l(
      'ป้าย GOLD สีทองโดดเด่นในรายชื่อเพื่อน',
      'Golden GOLD badge in Friends list',
    ),
    l(
      'สร้าง Office ได้ 7 ห้อง + Premium Office 3 ห้อง (Member: 3 ห้อง)',
      '7 Offices + 3 Premium Offices (Member: 3 Offices)',
    ),
    l(
      'สมาชิกสูงสุด 35 คน/Premium Office (Office ธรรมดา 7 คน)',
      'Up to 35 people/Premium Office (Office: 7)',
    ),
    l(
      'สร้างงานส่วนตัวได้ 30 งาน (Member ปกติ 7 งาน)',
      'Up to 30 personal tasks (Member: 7)',
    ),
    l(
      'Premium Office สูงสุด 30 โปรเจกต์ · 30 ขั้นตอน (Office: 7)',
      'Premium Office: 30 projects · 30 steps (Office: 7)',
    ),
    l(
      'ปลดล็อกมงกุฎทอง & ชุด Exclusive ระดับ Epic ฟรีในตู้',
      'Unlock Epic Gold-exclusive outfits & crown',
    ),
  ]

  // Countdown + auto-poll PromptPay payment status every 3 seconds
  useEffect(() => {
    if (!qrOrder || !user) return
    let active = true
    const tick = () => {
      const left = Math.max(0, qrOrder.expiresAt - Date.now())
      setRemainingMs(left)
    }
    tick()
    const clock = window.setInterval(tick, 1000)

    const poll = async () => {
      if (!active) return
      try {
        const { getCurrentIdToken } = await import('./lib/firebase/auth')
        const token = await getCurrentIdToken()
        if (!token || !active) return
        const resp = await fetch(
          `/api/promptpay-status?id=${encodeURIComponent(qrOrder.paymentIntentId)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        )
        if (!resp.ok || !active) return
        const body = (await resp.json()) as {
          status?: string
          fulfilled?: boolean
        }
        if (body.status === 'succeeded' && active) {
          setPaidSuccess(qrOrder.label)
          setQrOrder(null)
        } else if (body.status === 'canceled' && active) {
          setNotice(
            locale === 'th'
              ? 'รายการชำระเงินหมดเวลาแล้ว กรุณาสร้าง QR ใหม่'
              : 'Payment expired. Please generate a new QR.',
          )
          setQrOrder(null)
        }
      } catch {
        // Ignore transient network errors while polling
      }
    }

    const poller = window.setInterval(() => void poll(), 3000)
    return () => {
      active = false
      window.clearInterval(clock)
      window.clearInterval(poller)
    }
  }, [qrOrder, user, locale])

  const startPromptPay = async (productId: string, label: string, priceThb: number) => {
    setNotice('')
    if (!user) {
      setNotice(
        l(
          'กรุณาเข้าสู่ระบบด้วยบัญชีจริง (ยืนยันอีเมลแล้ว) ก่อนทำรายการชำระเงิน',
          'Please sign in with a verified account before purchasing.',
        ),
      )
      return
    }
    setCreatingId(productId)
    try {
      const { getCurrentIdToken } = await import('./lib/firebase/auth')
      const token = await getCurrentIdToken()
      if (!token) {
        setNotice(
          l(
            'ไม่พบเซสชันการเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
            'Session expired. Please sign in again.',
          ),
        )
        return
      }
      const resp = await fetch('/api/promptpay-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId }),
      })
      const body = (await resp.json().catch(() => ({}))) as {
        paymentIntentId?: string
        qrImagePng?: string | null
        qrImageSvg?: string | null
        hostedUrl?: string | null
        expiresAt?: number
        code?: string
        error?: string
      }

      if (!resp.ok) {
        if (body.code === 'PAYMENT_NOT_CONFIGURED' || resp.status === 404) {
          setNotice(
            l(
              `เลือก ${label} (฿${priceThb.toLocaleString()}) — กรุณาตั้งค่า STRIPE_SECRET_KEY และ FIREBASE_SERVICE_ACCOUNT_JSON ใน Vercel ตามคู่มือ PROMPTPAY_SETUP.md เพื่อเปิดรับสแกน PromptPay จริง`,
              `Selected ${label} (฿${priceThb.toLocaleString()}) — Configure STRIPE_SECRET_KEY & FIREBASE_SERVICE_ACCOUNT_JSON in Vercel (see PROMPTPAY_SETUP.md) to enable live PromptPay QR.`,
            ),
          )
        } else {
          setNotice(
            body.error ||
              l('ไม่สามารถสร้าง PromptPay QR ได้ กรุณาลองใหม่', 'Could not generate PromptPay QR.'),
          )
        }
        return
      }

      const qrImage = body.qrImagePng || body.qrImageSvg || ''
      if (!body.paymentIntentId || !qrImage) {
        setNotice(
          l('ไม่ได้รับภาพ QR จากระบบชำระเงิน กรุณาลองใหม่', 'QR image unavailable. Please retry.'),
        )
        return
      }

      setQrOrder({
        paymentIntentId: body.paymentIntentId,
        productId,
        label,
        amountThb: priceThb,
        qrImage,
        hostedUrl: body.hostedUrl ?? null,
        expiresAt:
          typeof body.expiresAt === 'number'
            ? body.expiresAt
            : new Date().getTime() + 15 * 60 * 1000,
      })
    } catch {
      setNotice(
        l(
          'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ชำระเงินได้ (โหมดทดสอบในเครื่องให้ deploy ขึ้น Vercel พร้อมตั้งค่า Stripe Key)',
          'Could not reach payment API. Deploy to Vercel with Stripe keys configured.',
        ),
      )
    } finally {
      setCreatingId(null)
    }
  }

  return (
    <Modal
      wide
      title={l('ร้านค้า Gold & สมาชิก Gold Member', 'Gold Store & Membership')}
      onClose={onClose}
    >
      <div className="gold-store-modal">
        {paidSuccess ? (
          <div className="promptpay-success-box" role="status">
            <span className="promptpay-success-icon" aria-hidden="true">
              <CheckCircle2 size={44} />
            </span>
            <h3>{l('ชำระเงินสำเร็จ!', 'Payment Confirmed!')}</h3>
            <p>
              {l(
                `ระบบได้รับยอดโอน PromptPay แล้ว และเติม "${paidSuccess}" เข้าบัญชีของคุณเรียบร้อยทันที`,
                `PromptPay transfer verified! "${paidSuccess}" has been added to your account immediately.`,
              )}
            </p>
            <div className="promptpay-success-balance">
              <Coins size={18} aria-hidden="true" />
              <strong>{data.goldCoins.toLocaleString(locale)} Gold</strong>
            </div>
            <button
              type="button"
              className="gold-buy-btn is-primary"
              onClick={() => {
                setPaidSuccess(null)
                onClose()
              }}
            >
              {l('ตกลง กลับไปใช้งาน', 'Done')}
            </button>
          </div>
        ) : qrOrder ? (
          <div className="promptpay-qr-view">
            <button
              type="button"
              className="promptpay-back-btn"
              onClick={() => setQrOrder(null)}
            >
              <ArrowLeft size={15} aria-hidden="true" />{' '}
              {l('เปลี่ยนแพ็กเกจ', 'Choose another package')}
            </button>

            <div className="promptpay-card">
              <div className="promptpay-card-banner">
                <QrCode size={18} aria-hidden="true" />
                <strong>Thai QR Payment · PromptPay</strong>
              </div>

              <div className="promptpay-summary">
                <span>{qrOrder.label}</span>
                <strong>฿{qrOrder.amountThb.toLocaleString()}.00</strong>
              </div>

              <div className="promptpay-qr-frame">
                <img
                  src={qrOrder.qrImage}
                  alt="PromptPay QR Code"
                  className="promptpay-qr-img"
                />
              </div>

              <div className="promptpay-status-pill" role="status">
                <Loader2 size={14} className="spin" aria-hidden="true" />
                <span>
                  {l(
                    'กำลังรอการโอนเงิน... โอนเสร็จได้รับทันทีอัตโนมัติ',
                    'Waiting for transfer... Credits automatically on scan',
                  )}
                </span>
              </div>

              <p className="promptpay-timer">
                {l('QR หมดอายุใน', 'Expires in')}{' '}
                <strong>{formatMMSS(remainingMs)}</strong>
              </p>

              <p className="promptpay-hint">
                {l(
                  'รองรับทุกแอปธนาคารไทย (K PLUS, SCB EASY, Krungthai NEXT, กรุงศรี, บัวหลวง ฯลฯ) — ไม่ต้องส่งสลิป',
                  'Works with all Thai banking apps — instant auto-credit, no slip needed.',
                )}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Current Balance + Tab Switcher */}
            <div className="gold-store-top">
              <div className="gold-store-balance">
                <span className="gold-store-balance-icon" aria-hidden="true">
                  <Coins size={20} />
                </span>
                <div>
                  <small>{l('Gold คงเหลือของคุณ', 'Your Gold Balance')}</small>
                  <strong>{data.goldCoins.toLocaleString(locale)} Gold</strong>
                </div>
              </div>

              <div className="gold-store-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'topup'}
                  className={tab === 'topup' ? 'is-active' : ''}
                  onClick={() => {
                    setTab('topup')
                    setNotice('')
                  }}
                >
                  <Coins size={15} aria-hidden="true" />
                  {l('เติม Gold', 'Top Up Gold')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'member'}
                  className={tab === 'member' ? 'is-active' : ''}
                  onClick={() => {
                    setTab('member')
                    setNotice('')
                  }}
                >
                  <Crown size={15} aria-hidden="true" />
                  {l('ซื้อ Gold Member', 'Gold Member')}
                </button>
              </div>
            </div>

            {tab === 'topup' ? (
              <div className="gold-topup-section">
                <div className="gold-topup-grid">
                  {GOLD_PACKS.map((pack) => {
                    const total = pack.gold + pack.bonus
                    const busy = creatingId === pack.id
                    return (
                      <article
                        key={pack.id}
                        className={`gold-pack-card ${pack.featured ? 'is-featured' : ''}`}
                      >
                        {pack.badge && (
                          <span className="gold-pack-ribbon">
                            <Sparkles size={10} aria-hidden="true" />{' '}
                            {pack.badge[locale === 'th' ? 1 : 0]}
                          </span>
                        )}
                        <div className="gold-pack-amount">
                          <Coins
                            size={22}
                            className="gold-pack-coin"
                            aria-hidden="true"
                          />
                          <strong>{total.toLocaleString(locale)}</strong>
                          <span>Gold</span>
                        </div>
                        <div className="gold-pack-bonus">
                          {pack.bonus > 0
                            ? l(
                                `${pack.gold.toLocaleString()} + โบนัส ${pack.bonus.toLocaleString()}`,
                                `${pack.gold.toLocaleString()} + ${pack.bonus.toLocaleString()} bonus`,
                              )
                            : l('แพ็กเกจเริ่มต้น', 'Starter pack')}
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(creatingId)}
                          className={`gold-buy-btn ${pack.featured ? 'is-primary' : ''}`}
                          onClick={() =>
                            void startPromptPay(
                              pack.id,
                              `${total.toLocaleString()} Gold`,
                              pack.priceThb,
                            )
                          }
                        >
                          {busy ? (
                            <Loader2 size={14} className="spin" />
                          ) : (
                            <QrCode size={14} aria-hidden="true" />
                          )}{' '}
                          ฿{pack.priceThb.toLocaleString()}
                        </button>
                      </article>
                    )
                  })}
                </div>

                <div className="gold-payment-methods">
                  <span className="gold-pay-chip">
                    <QrCode size={13} aria-hidden="true" /> PromptPay QR Auto
                  </span>
                  <span className="gold-pay-chip">
                    <CreditCard size={13} aria-hidden="true" />{' '}
                    {l('รับ Gold ทันทีไม่ต้องส่งสลิป', 'Instant auto-credit')}
                  </span>
                  <span className="gold-pay-chip">
                    <Wallet size={13} aria-hidden="true" />{' '}
                    {l('รองรับทุกธนาคารไทย', 'All Thai Banks')}
                  </span>
                  <span className="gold-pay-secure">
                    <ShieldCheck size={13} aria-hidden="true" />{' '}
                    {l('ปลอดภัยผ่าน Stripe', 'Secured by Stripe')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="gold-promo-modal">
                <div className="gold-promo-hero">
                  <span className="gold-hero-crown" aria-hidden="true">
                    <Crown size={28} />
                  </span>
                  <h3>
                    {isGold
                      ? l(
                          'คุณเป็นสมาชิก Gold Member อยู่แล้ว',
                          'You are a Gold Member',
                        )
                      : l(
                          'ยกระดับ Workspace ของคุณเป็น Gold Member',
                          'Upgrade your Workspace to Gold',
                        )}
                  </h3>
                  <p>
                    {isGold && data.goldExpiresAt
                      ? l(
                          `หมดอายุ: ${new Date(data.goldExpiresAt).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })} — สามารถซื้อต่ออายุเพิ่มได้`,
                          `Expires: ${new Date(data.goldExpiresAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} — Extend anytime`,
                        )
                      : l(
                          'ปลดล็อกขีดจำกัดสูงสุดและไอเท็มสุดเอ็กซ์คลูซีฟระดับ Epic',
                          'Unlock maximum limits & Epic exclusive items',
                        )}
                  </p>
                </div>

                <ul className="gold-perks-list">
                  {perks.map((text) => (
                    <li key={text}>
                      <Check size={15} aria-hidden="true" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>

                <div className="gold-plans-grid">
                  <article className="gold-plan-card">
                    <small>{l('รายเดือน / Monthly', 'Monthly')}</small>
                    <div className="gold-plan-price">
                      <strong>49</strong>
                      <span>{l('บาท / เดือน', 'THB / mo')}</span>
                    </div>
                    <p className="gold-plan-sub">
                      {l('สแกน PromptPay รับสิทธิ์ 30 วันทันที', 'Scan PromptPay for instant 30 days')}
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(creatingId)}
                      className="gold-buy-btn"
                      onClick={() =>
                        void startPromptPay(
                          'member_monthly',
                          l('Gold Member รายเดือน (30 วัน)', 'Gold Member Monthly (30d)'),
                          49,
                        )
                      }
                    >
                      {creatingId === 'member_monthly' ? (
                        <Loader2 size={15} className="spin" />
                      ) : (
                        <QrCode size={15} aria-hidden="true" />
                      )}{' '}
                      {isGold ? l('ต่ออายุ ฿49', 'Extend ฿49') : l('สแกนจ่าย ฿49', 'Pay ฿49')}
                    </button>
                  </article>

                  <article className="gold-plan-card is-featured">
                    <span className="gold-save-ribbon">
                      <Sparkles size={11} aria-hidden="true" />{' '}
                      {l('ประหยัด 129 บาท', 'Save 129 THB')}
                    </span>
                    <small>{l('รายปี / Yearly', 'Yearly')}</small>
                    <div className="gold-plan-price">
                      <strong>459</strong>
                      <span>{l('บาท / ปี', 'THB / yr')}</span>
                    </div>
                    <p className="gold-plan-sub">
                      {l(
                        'เฉลี่ยเพียง 38 บาท/เดือน (จากปกติ 588 บาท)',
                        'Only 38 THB/mo (normally 588)',
                      )}
                    </p>
                    <button
                      type="button"
                      disabled={Boolean(creatingId)}
                      className="gold-buy-btn is-primary"
                      onClick={() =>
                        void startPromptPay(
                          'member_yearly',
                          l('Gold Member รายปี (365 วัน)', 'Gold Member Yearly (365d)'),
                          459,
                        )
                      }
                    >
                      {creatingId === 'member_yearly' ? (
                        <Loader2 size={15} className="spin" />
                      ) : (
                        <QrCode size={15} aria-hidden="true" />
                      )}{' '}
                      {isGold ? l('ต่ออายุรายปี ฿459', 'Extend ฿459') : l('สแกนจ่าย ฿459', 'Pay ฿459')}
                    </button>
                  </article>
                </div>
              </div>
            )}

            {notice && (
              <p className="gold-dev-notice" role="status">
                {notice}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
