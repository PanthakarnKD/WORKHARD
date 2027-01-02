import { lazy, Suspense, useEffect, useState } from 'react'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Headphones,
  Loader2,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import GoldCoinIcon from './components/GoldCoinIcon'
import { useSlidingToggle } from './lib/useSlidingToggle'
import Modal from './Modal'
import { useLocale } from './locale'
import { useLocalWorkspace } from './localWorkspace'
import { useAuth } from './authContext'
import { isAdminUid } from './lib/accountHelpers'

const BillingHistoryModal = lazy(() => import('./BillingHistoryModal'))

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
  kind: 'gold' | 'member'
  label: string
  amountThb: number
  goldAdded: number
  daysAdded: number
  qrImage: string
  hostedUrl: string | null
  expiresAt: number
}

type PaidSuccess = {
  kind: 'gold' | 'member'
  productId: string
  label: string
  amountThb: number
  goldAdded: number
  daysAdded: number
  goldExpiresAt?: number | null
}

type LastPaymentRecord = {
  paymentIntentId: string
  productId: string
  label: string
  amountThb: number
  createdAt: number
}

function lastPaymentKeyFor(uid?: string) {
  return uid ? `workhard-last-payment-v1:${uid}` : 'workhard-last-payment-v1'
}

const COIN_SHOWER = [
  { left: '6%', delay: '0s', dur: '2.2s', size: 22, drift: '14px' },
  { left: '13%', delay: '0.35s', dur: '2.5s', size: 17, drift: '-12px' },
  { left: '20%', delay: '0.15s', dur: '2.1s', size: 24, drift: '18px' },
  { left: '27%', delay: '0.65s', dur: '2.6s', size: 18, drift: '-16px' },
  { left: '34%', delay: '0.25s', dur: '2.3s', size: 21, drift: '10px' },
  { left: '41%', delay: '0.8s', dur: '2.4s', size: 16, drift: '-10px' },
  { left: '48%', delay: '0.1s', dur: '2.0s', size: 25, drift: '14px' },
  { left: '55%', delay: '0.5s', dur: '2.5s', size: 19, drift: '-18px' },
  { left: '62%', delay: '0.3s', dur: '2.2s', size: 23, drift: '12px' },
  { left: '69%', delay: '0.75s', dur: '2.6s', size: 17, drift: '-14px' },
  { left: '76%', delay: '0.2s', dur: '2.1s', size: 22, drift: '16px' },
  { left: '83%', delay: '0.55s', dur: '2.4s', size: 18, drift: '-12px' },
  { left: '90%', delay: '0.4s', dur: '2.3s', size: 21, drift: '-10px' },
  { left: '10%', delay: '1.1s', dur: '2.4s', size: 16, drift: '12px' },
  { left: '31%', delay: '1.25s', dur: '2.2s', size: 20, drift: '-14px' },
  { left: '52%', delay: '1.05s', dur: '2.5s', size: 18, drift: '16px' },
  { left: '72%', delay: '1.2s', dur: '2.1s', size: 22, drift: '-12px' },
  { left: '88%', delay: '1.35s', dur: '2.4s', size: 17, drift: '10px' },
] as const

function loadLastPayment(uid?: string): LastPaymentRecord | null {
  try {
    const raw = localStorage.getItem(lastPaymentKeyFor(uid))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LastPaymentRecord>
    if (
      typeof parsed.paymentIntentId === 'string' &&
      typeof parsed.productId === 'string' &&
      typeof parsed.createdAt === 'number' &&
      Date.now() - parsed.createdAt < 24 * 60 * 60 * 1000
    ) {
      return {
        paymentIntentId: parsed.paymentIntentId,
        productId: parsed.productId,
        label: parsed.label || parsed.productId,
        amountThb: Number(parsed.amountThb || 0),
        createdAt: parsed.createdAt,
      }
    }
  } catch {
    // ignore
  }
  return null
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
  const storeTabRef = useSlidingToggle(tab)
  const [billingOpen, setBillingOpen] = useState(false)
  const [creatingId, setCreatingId] = useState<string | null>(null)
  const [qrOrder, setQrOrder] = useState<ActiveQrOrder | null>(null)
  const [paidSuccess, setPaidSuccess] = useState<PaidSuccess | null>(null)
  const [closing, setClosing] = useState(false)
  const [remainingMs, setRemainingMs] = useState(0)
  const [notice, setNotice] = useState('')
  const [lastPayment, setLastPayment] = useState<LastPaymentRecord | null>(() =>
    loadLastPayment(user?.uid),
  )
  const [supportBusy, setSupportBusy] = useState(false)
  const [supportSent, setSupportSent] = useState<{
    ticketId: string
    email: string
  } | null>(null)
  const isGold = data.plan === 'gold'
  const isAdmin = isAdminUid(user?.uid)

  const perks = [
    l(
      'ป้าย GOLD สีทองโดดเด่นในรายชื่อเพื่อน',
      'Golden GOLD badge in Friends list',
    ),
    l(
      'สร้าง Office ได้ 7 ห้อง + Premium Office 3 ห้อง (Member: 1 ห้อง)',
      '7 Offices + 3 Premium Offices (Member: 1 Office)',
    ),
    l(
      'สมาชิกสูงสุด 35 คน/Premium Office (Office ธรรมดา 5 คน)',
      'Up to 35 people/Premium Office (Office: 5)',
    ),
    l(
      'สร้างงานส่วนตัวได้ 30 งาน · 30 ขั้นตอน (Member ปกติ 3 งาน · 5 ขั้นตอน)',
      'Up to 30 personal tasks · 30 steps (Member: 3 tasks · 5 steps)',
    ),
    l(
      'Premium Office สูงสุด 30 โปรเจกต์ · 30 ขั้นตอน (Office: 3 โปรเจกต์ · 5 ขั้นตอน)',
      'Premium Office: 30 projects · 30 steps (Office: 3 projects · 5 steps)',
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
    let expired = false
    const tick = () => {
      const left = Math.max(0, qrOrder.expiresAt - Date.now())
      setRemainingMs(left)
      if (left <= 0 && !expired) {
        expired = true
        window.clearInterval(poller)
      }
    }

    const poll = async () => {
      if (!active || expired) return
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
          goldExpiresAt?: number | null
        }
        if (body.status === 'succeeded' && active) {
          setPaidSuccess({
            kind: qrOrder.kind,
            productId: qrOrder.productId,
            label: qrOrder.label,
            amountThb: qrOrder.amountThb,
            goldAdded: qrOrder.goldAdded,
            daysAdded: qrOrder.daysAdded,
            goldExpiresAt: body.goldExpiresAt ?? null,
          })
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
    tick()
    const clock = window.setInterval(tick, 1000)
    return () => {
      active = false
      window.clearInterval(clock)
      window.clearInterval(poller)
    }
  }, [qrOrder, user, locale])

  const handleSmoothConfirm = () => {
    if (closing) return
    const celebrateGold =
      paidSuccess?.kind === 'gold' ? paidSuccess.goldAdded : 0
    setClosing(true)
    window.setTimeout(() => {
      setPaidSuccess(null)
      onClose()
      if (celebrateGold > 0) {
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('workhard:gold-celebrate', {
              detail: { amount: celebrateGold },
            }),
          )
        }, 60)
      }
    }, 270)
  }

  const handleContactSupport = async () => {
    if (supportBusy) return
    if (!user) {
      setNotice(
        l(
          'กรุณาเข้าสู่ระบบก่อนติดต่อเจ้าหน้าที่',
          'Please sign in before contacting support.',
        ),
      )
      return
    }
    const target = qrOrder
      ? {
          paymentIntentId: qrOrder.paymentIntentId,
          productId: qrOrder.productId,
          label: qrOrder.label,
          amountThb: qrOrder.amountThb,
        }
      : lastPayment
    setSupportBusy(true)
    setNotice('')
    try {
      const { getCurrentIdToken } = await import('./lib/firebase/auth')
      const token = await getCurrentIdToken()
      if (!token) {
        setNotice(
          l(
            'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่',
            'Session expired. Please sign in again.',
          ),
        )
        return
      }
      const resp = await fetch('/api/payment-support', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paymentIntentId: target?.paymentIntentId || '',
          productId: target?.productId || '',
          productLabel: target?.label || '',
          amountThb: target?.amountThb || 0,
        }),
      })
      const body = (await resp.json().catch(() => ({}))) as {
        ticketId?: string
        error?: string
      }
      if (!resp.ok) {
        setNotice(
          l(
            'ไม่สามารถส่งเรื่องแจ้งเจ้าหน้าที่ได้ กรุณาลองใหม่อีกครั้ง',
            'Could not submit support request. Please try again.',
          ),
        )
        return
      }
      setSupportSent({
        ticketId: body.ticketId || 'SUP',
        email: user.email || '',
      })
    } catch {
      setNotice(
        l(
          'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง',
          'Network error. Please retry.',
        ),
      )
    } finally {
      setSupportBusy(false)
    }
  }

  const startPromptPay = async (
    productId: string,
    label: string,
    priceThb: number,
    meta: { kind: 'gold' | 'member'; goldAdded?: number; daysAdded?: number },
  ) => {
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
              `ระบบชำระเงิน PromptPay กำลังปรับปรุงชั่วคราว กรุณาลองใหม่อีกครั้งภายหลัง`,
              `PromptPay payment gateway is temporarily unavailable. Please try again shortly.`,
            ),
          )
        } else {
          setNotice(
            l(
              'ไม่สามารถสร้าง PromptPay QR ได้ กรุณาลองใหม่อีกครั้ง',
              'Could not generate PromptPay QR. Please try again.',
            ),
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

      const record: LastPaymentRecord = {
        paymentIntentId: body.paymentIntentId,
        productId,
        label,
        amountThb: priceThb,
        createdAt: new Date().getTime(),
      }
      setLastPayment(record)
      try {
        localStorage.setItem(lastPaymentKeyFor(user?.uid), JSON.stringify(record))
      } catch {
        // ignore
      }

      setQrOrder({
        paymentIntentId: body.paymentIntentId,
        productId,
        kind: meta.kind,
        label,
        amountThb: priceThb,
        goldAdded: meta.goldAdded ?? 0,
        daysAdded: meta.daysAdded ?? 0,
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
          'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ชำระเงินได้ กรุณาลองใหม่อีกครั้ง',
          'Could not reach payment service. Please try again.',
        ),
      )
    } finally {
      setCreatingId(null)
    }
  }

  return (
    <Modal
      wide
      closing={closing}
      title={l('ร้านค้า Gold & สมาชิก Gold Member', 'Gold Store & Membership')}
      onClose={onClose}
    >
      <div className="gold-store-modal">
        {supportSent ? (
          <div className="payment-support-confirm" role="status">
            <span className="payment-support-confirm-icon" aria-hidden="true">
              <CheckCircle2 size={40} />
            </span>
            <h3>{l('ส่งข้อมูลแจ้งเจ้าหน้าที่แล้ว', 'Support Ticket Submitted')}</h3>
            <p className="payment-support-confirm-msg">
              {l(
                'ระบบได้ทำการแจ้งเจ้าหน้าที่แล้ว เจ้าหน้าที่จะติดต่อกลับผ่านทาง Email ภายใน 24 ชม.',
                'Our team has been notified with your full payment details and will contact you via Email within 24 hours.',
              )}
            </p>
            <div className="payment-support-confirm-meta">
              <span>
                {l('หมายเลขอ้างอิง', 'Ticket ID')}: <strong>{supportSent.ticketId}</strong>
              </span>
              {supportSent.email && (
                <span>
                  Email: <strong>{supportSent.email}</strong>
                </span>
              )}
            </div>
            <button
              type="button"
              className="gold-wow-ok-btn"
              onClick={() => {
                setSupportSent(null)
              }}
            >
              {l('ตกลง', 'OK')}
            </button>
          </div>
        ) : paidSuccess ? (
          <div
            className={`promptpay-wow-stage ${paidSuccess.kind === 'member' ? 'is-member' : 'is-gold'}`}
            role="status"
          >
            {/* Falling golden coins shower */}
            <div className="coin-shower-layer" aria-hidden="true">
              {COIN_SHOWER.map((coin, idx) => (
                <span
                  key={idx}
                  className="falling-gold-coin"
                  style={
                    {
                      left: coin.left,
                      width: `${coin.size}px`,
                      height: `${coin.size}px`,
                      animationDelay: coin.delay,
                      animationDuration: coin.dur,
                      '--coin-drift': coin.drift,
                    } as React.CSSProperties
                  }
                >
                  {paidSuccess.kind === 'member' && idx % 3 === 0 ? '✦' : 'G'}
                </span>
              ))}
            </div>

            <div className="promptpay-wow-content">
              <div className="promptpay-wow-emblem" aria-hidden="true">
                <span className="promptpay-wow-ring" />
                <span className="promptpay-wow-ring is-outer" />
                {paidSuccess.kind === 'member' ? (
                  <Crown size={40} />
                ) : (
                  <GoldCoinIcon size={44} />
                )}
              </div>

              {paidSuccess.kind === 'member' ? (
                <>
                  <span className="promptpay-wow-kicker">
                    <Sparkles size={13} aria-hidden="true" /> GOLD MEMBER UNLOCKED
                  </span>
                  <h3 className="promptpay-wow-title">
                    {l('ยินดีต้อนรับเข้าสู่ Gold Member!', 'Welcome to Gold Member!')}
                  </h3>
                  <p className="promptpay-wow-sub">
                    {l(
                      `เปิดใช้งานสิทธิ์ VIP ${paidSuccess.daysAdded} วันเรียบร้อยแล้ว สนุกกับสิทธิพิเศษทั้งหมดของคุณได้เลย`,
                      `Your ${paidSuccess.daysAdded}-day VIP membership is active! Enjoy all your unlocked perks.`,
                    )}
                  </p>
                  {(paidSuccess.goldExpiresAt ?? data.goldExpiresAt) && (
                    <div className="promptpay-wow-pill is-member">
                      <Crown size={15} aria-hidden="true" />
                      <span>
                        {l('ใช้งานได้ถึง', 'Valid until')}{' '}
                        <strong>
                          {new Date(
                            paidSuccess.goldExpiresAt ?? data.goldExpiresAt ?? 0,
                          ).toLocaleDateString(
                            locale === 'th' ? 'th-TH' : 'en-US',
                            { year: 'numeric', month: 'short', day: 'numeric' },
                          )}
                        </strong>
                      </span>
                    </div>
                  )}
                  <ul className="promptpay-wow-perks">
                    {perks.map((perk) => (
                      <li key={perk}>
                        <Check size={14} aria-hidden="true" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <span className="promptpay-wow-kicker">
                    <Sparkles size={13} aria-hidden="true" /> PAYMENT CONFIRMED
                  </span>
                  <h3 className="promptpay-wow-title">
                    {l('เติม Gold สำเร็จ!', 'Gold Top-Up Complete!')}
                  </h3>
                  <div className="promptpay-wow-amount">
                    <GoldCoinIcon size={26} />
                    <strong>+{paidSuccess.goldAdded.toLocaleString(locale)}</strong>
                    <span>Gold</span>
                  </div>
                  <p className="promptpay-wow-sub">
                    {l(
                      'ระบบยืนยันยอดโอน PromptPay เรียบร้อยแล้ว กดตกลงเพื่อรับเหรียญเข้ากระเป๋าของคุณ',
                      'PromptPay transfer verified! Tap OK to collect your coins.',
                    )}
                  </p>
                </>
              )}

              <button
                type="button"
                className="gold-wow-ok-btn"
                disabled={closing}
                onClick={handleSmoothConfirm}
              >
                {l('ตกลง', 'OK')}
              </button>
            </div>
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
                {remainingMs > 0 ? (
                  <img
                    src={qrOrder.qrImage}
                    alt="PromptPay QR Code"
                    className="promptpay-qr-img"
                  />
                ) : (
                  <div style={{ padding: '24px 12px', textAlign: 'center' }}>
                    <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#b91c1c' }}>
                      {l('QR Code หมดเวลาแล้ว', 'QR Code Expired')}
                    </p>
                    <button
                      type="button"
                      className="gold-buy-btn is-primary"
                      onClick={() => setQrOrder(null)}
                    >
                      {l('สร้าง QR ใหม่', 'Generate New QR')}
                    </button>
                  </div>
                )}
              </div>

              <div className="promptpay-status-pill" role="status">
                <Loader2 size={14} className="spin" aria-hidden="true" />
                <span>
                  {l(
                    'กำลังรอการโอนเงิน... ได้รับอัตโนมัติโดยปกติภายในไม่กี่วินาทีหลังธนาคารยืนยันยอด',
                    'Waiting for transfer... Credits automatically, typically within seconds after bank confirmation',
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

              <div className="promptpay-support-row">
                <button
                  type="button"
                  className="promptpay-support-btn"
                  disabled={supportBusy}
                  onClick={() => void handleContactSupport()}
                >
                  {supportBusy ? (
                    <Loader2 size={13} className="spin" aria-hidden="true" />
                  ) : (
                    <Headphones size={13} aria-hidden="true" />
                  )}
                  <span>{l('ติดต่อเจ้าหน้าที่', 'Contact Support')}</span>
                </button>
                <small className="promptpay-support-note">
                  {l('*หากชำระเงินไม่สำเร็จ', '*If payment failed or did not credit')}
                </small>
              </div>
              {notice && (
                <p className="gold-dev-notice" role="status">
                  {notice}
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Current Balance + Tab Switcher */}
            <div className="gold-store-top">
              <div className="gold-store-balance">
                <span className="gold-store-balance-icon" aria-hidden="true">
                  <GoldCoinIcon size={24} />
                </span>
                <div>
                  <small>{l('Gold คงเหลือของคุณ', 'Your Gold Balance')}</small>
                  <strong>{data.goldCoins.toLocaleString(locale)} Gold</strong>
                </div>
                {user && (
                  <button
                    type="button"
                    className="secondary-button"
                    style={{
                      marginLeft: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 10px',
                      fontSize: 12,
                    }}
                    onClick={() => setBillingOpen(true)}
                  >
                    <Receipt size={13} aria-hidden="true" />
                    {l('ใบเสร็จ', 'Receipts')}
                  </button>
                )}
              </div>

              <div
                ref={storeTabRef}
                className="gold-store-tabs sliding-toggle is-tabs"
                role="tablist"
              >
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
                  <GoldCoinIcon size={16} />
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
                          <GoldCoinIcon
                            size={24}
                            className="gold-pack-coin"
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
                              { kind: 'gold', goldAdded: total },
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
                          { kind: 'member', daysAdded: 30 },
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
                          { kind: 'member', daysAdded: 365 },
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

            {import.meta.env.DEV && isAdmin && (
              <div className="admin-sim-strip">
                <span className="admin-sim-label">
                  <Sparkles size={13} aria-hidden="true" />
                  {l('โหมดทดสอบแอดมิน (จำลองหน้าสำเร็จ — ไม่หักเงินจริง)', 'Admin Test Simulator (UI Preview Only)')}
                </span>
                <div className="admin-sim-actions">
                  <button
                    type="button"
                    className="admin-sim-btn"
                    onClick={() => {
                      setClosing(false)
                      setPaidSuccess({
                        kind: 'gold',
                        productId: 'gold_100',
                        label: '100 Gold',
                        amountThb: 19,
                        goldAdded: 100,
                        daysAdded: 0,
                      })
                    }}
                  >
                    <GoldCoinIcon size={15} />
                    {l('จำลองเติม 100 Gold', 'Simulate +100 Gold')}
                  </button>
                  <button
                    type="button"
                    className="admin-sim-btn is-gold"
                    onClick={() => {
                      setClosing(false)
                      setPaidSuccess({
                        kind: 'member',
                        productId: 'member_monthly',
                        label: l('Gold Member รายเดือน (30 วัน)', 'Gold Member Monthly (30d)'),
                        amountThb: 49,
                        goldAdded: 0,
                        daysAdded: 30,
                      })
                    }}
                  >
                    <Crown size={13} aria-hidden="true" />
                    {l('จำลองเติม Gold Member', 'Simulate Gold Member')}
                  </button>
                </div>
              </div>
            )}

            <div className="promptpay-support-row is-store-footer">
              <button
                type="button"
                className="promptpay-support-btn"
                disabled={supportBusy}
                onClick={() => void handleContactSupport()}
              >
                {supportBusy ? (
                  <Loader2 size={13} className="spin" aria-hidden="true" />
                ) : (
                  <Headphones size={13} aria-hidden="true" />
                )}
                <span>{l('ติดต่อเจ้าหน้าที่', 'Contact Support')}</span>
              </button>
              <small className="promptpay-support-note">
                {l('*หากชำระเงินไม่สำเร็จ', '*If payment failed')}
              </small>
            </div>
          </>
        )}
      </div>
      {billingOpen && (
        <Suspense fallback={null}>
          <BillingHistoryModal onClose={() => setBillingOpen(false)} />
        </Suspense>
      )}
    </Modal>
  )
}
