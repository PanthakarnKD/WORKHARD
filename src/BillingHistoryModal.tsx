import { useEffect, useState } from 'react'
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore'
import { Crown, Printer, Receipt, Sparkles } from 'lucide-react'
import Modal from './Modal'
import { useAuth } from './authContext'
import { useLocale } from './locale'
import { getWorkhardFirestore } from './lib/firebase/firestore'
import { LEGAL_OPERATOR } from './lib/legalConfig'

export type PaymentReceipt = {
  id: string
  itemId: string
  itemName: string
  kind: 'gold' | 'member'
  amountThb: number
  goldGranted: number
  daysGranted: number
  status: string
  email: string
  createdAtMs: number
}

export default function BillingHistoryModal({
  onClose,
}: {
  onClose: () => void
}) {
  const { user, configured } = useAuth()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const [items, setItems] = useState<PaymentReceipt[]>([])
  const [loading, setLoading] = useState(() => Boolean(user?.uid && configured))
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<PaymentReceipt | null>(null)

  useEffect(() => {
    if (!user?.uid || !configured) {
      return
    }
    let active = true
    const load = async () => {
      try {
        const q = query(
          collection(getWorkhardFirestore(), 'workhard_payments'),
          where('uid', '==', user.uid),
          limit(50),
        )
        const snap = await getDocs(q)
        if (!active) return
        const rows: PaymentReceipt[] = snap.docs
          .map((d) => {
            const raw = d.data() as Record<string, unknown>
            const amountSatang =
              typeof raw.amountSatang === 'number'
                ? raw.amountSatang
                : typeof raw.amount === 'number'
                  ? raw.amount
                  : 0
            const amountThb =
              typeof raw.amountThb === 'number'
                ? raw.amountThb
                : Math.round(amountSatang / 100)
            const kind: 'gold' | 'member' =
              raw.kind === 'member' || String(raw.itemId || '').includes('member')
                ? 'member'
                : 'gold'
            const createdAtMs =
              typeof raw.fulfilledAtMs === 'number'
                ? raw.fulfilledAtMs
                : typeof raw.createdAtMs === 'number'
                  ? raw.createdAtMs
                  : 0
            return {
              id: d.id,
              itemId: typeof raw.itemId === 'string' ? raw.itemId : '',
              itemName:
                typeof raw.itemName === 'string' && raw.itemName
                  ? raw.itemName
                  : kind === 'member'
                    ? 'Gold Member'
                    : 'Gold Pack',
              kind,
              amountThb,
              goldGranted:
                typeof raw.goldGranted === 'number' ? raw.goldGranted : 0,
              daysGranted:
                typeof raw.daysGranted === 'number' ? raw.daysGranted : 0,
              status: typeof raw.status === 'string' ? raw.status : 'succeeded',
              email:
                typeof raw.email === 'string' ? raw.email : (user.email ?? ''),
              createdAtMs,
            }
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
        setItems(rows)
      } catch {
        if (active) {
          setError(
            locale === 'th'
              ? 'ไม่สามารถโหลดประวัติการชำระเงินได้ในขณะนี้'
              : 'Unable to load billing history right now.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [user?.uid, user?.email, configured, locale])

  const formatDateTime = (ms: number) => {
    if (!ms) return '—'
    return new Date(ms).toLocaleString(locale === 'th' ? 'th-TH' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const printReceipt = (receipt: PaymentReceipt) => {
    const win = window.open('', '_blank', 'width=640,height=780')
    if (!win) {
      window.print()
      return
    }
    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
    const sellerName =
      locale === 'th' ? LEGAL_OPERATOR.legalName : LEGAL_OPERATOR.legalNameEn
    const sellerAddr =
      locale === 'th' ? LEGAL_OPERATOR.address : LEGAL_OPERATOR.addressEn
    const taxRow = LEGAL_OPERATOR.taxId
      ? `<div class="muted"><strong>${locale === 'th' ? 'เลขประจำตัวผู้เสียภาษี' : 'Tax ID'}:</strong> ${esc(LEGAL_OPERATOR.taxId)}</div>`
      : ''
    win.document.write(`<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<title>WORKHARD Payment Confirmation - ${esc(receipt.id)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 32px; max-width: 560px; margin: 0 auto; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; }
  h1 { margin: 0; font-size: 20px; }
  .muted { color: #475569; font-size: 12.5px; line-height: 1.55; }
  .notice { margin-top: 8px; padding: 6px 10px; border-radius: 8px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 12px; font-weight: 700; display: inline-block; }
  table { width: 100%; border-collapse: collapse; margin: 18px 0; }
  th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
  .right { text-align: right; }
  .total { font-size: 18px; font-weight: 800; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 12px; font-weight: 700; }
  .foot { margin-top: 28px; font-size: 12px; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h1>${locale === 'th' ? 'ใบยืนยันการชำระเงิน' : 'Payment Confirmation'}</h1>
      <div class="muted"><strong>${esc(sellerName)}</strong></div>
      <div class="muted">${esc(sellerAddr)}</div>
      <div class="muted">${esc(LEGAL_OPERATOR.supportEmail)}</div>
      ${taxRow}
    </div>
    <div style="text-align:right">
      <span class="badge">${esc(receipt.status.toUpperCase())}</span>
      <div class="muted" style="margin-top:6px">${esc(formatDateTime(receipt.createdAtMs))}</div>
    </div>
  </div>
  <div class="muted"><strong>${locale === 'th' ? 'เลขที่อ้างอิง' : 'Reference ID'}:</strong> ${esc(receipt.id)}</div>
  <div class="muted"><strong>${locale === 'th' ? 'อีเมลผู้ชำระเงิน' : 'Customer Email'}:</strong> ${esc(receipt.email)}</div>
  <div class="muted"><strong>${locale === 'th' ? 'ช่องทางชำระเงิน' : 'Payment Method'}:</strong> Stripe PromptPay (THB)</div>
  <div class="notice">${locale === 'th' ? 'เอกสารนี้เป็นใบยืนยันการชำระเงินอิเล็กทรอนิกส์ (ไม่ใช่ใบกำกับภาษี)' : 'Electronic Payment Confirmation (Not a Tax Invoice)'}</div>
  <table>
    <thead>
      <tr><th>${locale === 'th' ? 'รายการ' : 'Description'}</th><th class="right">${locale === 'th' ? 'จำนวนเงิน (บาท)' : 'Amount (THB)'}</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>${esc(receipt.itemName)}${receipt.goldGranted > 0 ? ` (+${receipt.goldGranted} Gold)` : ''}${receipt.daysGranted > 0 ? ` (${receipt.daysGranted} days)` : ''}</td>
        <td class="right">฿${receipt.amountThb.toLocaleString()}</td>
      </tr>
      <tr>
        <td class="total">${locale === 'th' ? 'ยอดชำระสุทธิ' : 'Total Paid'}</td>
        <td class="right total">฿${receipt.amountThb.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>
  <div class="foot">${locale === 'th' ? 'ขอบคุณที่ใช้บริการ WORKHARD · หากพบปัญหาการชำระเงินติดต่อ ' : 'Thank you for using WORKHARD · Billing support: '}${esc(LEGAL_OPERATOR.supportEmail)}</div>
  <script>window.onload = function(){ window.print(); }</script>
</body>
</html>`)
    win.document.close()
  }

  return (
    <Modal
      wide
      title={l('ประวัติการชำระเงิน & ใบยืนยันการชำระเงิน', 'Billing History & Payment Confirmations')}
      onClose={onClose}
    >
      <div className="history-modal-body">
        {loading ? (
          <p className="history-empty">
            {l('กำลังโหลดประวัติการชำระเงิน...', 'Loading billing history...')}
          </p>
        ) : error ? (
          <p className="form-error" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        ) : items.length === 0 ? (
          <div className="history-empty">
            <Receipt size={28} style={{ marginBottom: 6, opacity: 0.6 }} />
            <p style={{ margin: 0 }}>
              {l(
                'ยังไม่มีประวัติการชำระเงินผ่าน PromptPay',
                'No PromptPay payment receipts yet.',
              )}
            </p>
          </div>
        ) : (
          <div className="history-list">
            {items.map((item) => {
              const isRefunded = item.status === 'refunded'
              return (
                <article
                  key={item.id}
                  className={`history-item-card ${isRefunded ? 'is-trash' : ''}`}
                >
                  <div className="history-item-head">
                    <div className="history-item-title-block">
                      <div className="history-item-title-row">
                        {item.kind === 'member' ? (
                          <Crown size={15} color="#d97706" aria-hidden="true" />
                        ) : (
                          <Sparkles size={15} color="#f59e0b" aria-hidden="true" />
                        )}
                        <h3>{item.itemName}</h3>
                        <span
                          className={`history-badge ${isRefunded ? 'is-trash' : 'is-done'}`}
                        >
                          {isRefunded
                            ? l('คืนเงินแล้ว', 'Refunded')
                            : l('ชำระสำเร็จ', 'Paid')}
                        </span>
                      </div>
                      <div className="history-item-meta">
                        <span>{formatDateTime(item.createdAtMs)}</span>
                        <span>
                          ID: <code>{item.id.slice(0, 18)}</code>
                        </span>
                        {item.goldGranted > 0 && (
                          <span>+{item.goldGranted} Gold</span>
                        )}
                        {item.daysGranted > 0 && (
                          <span>
                            +{item.daysGranted} {l('วัน', 'days')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <strong style={{ fontSize: 16, color: '#0f172a' }}>
                        ฿{item.amountThb.toLocaleString()}
                      </strong>
                      <button
                        type="button"
                        className="secondary-button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '6px 11px',
                          fontSize: 12,
                        }}
                        onClick={() => setSelected(item)}
                      >
                        <Printer size={13} aria-hidden="true" />
                        {l('ใบเสร็จ', 'Receipt')}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {selected && (
          <Modal
            title={l('ใบยืนยันการชำระเงิน', 'Payment Confirmation')}
            onClose={() => setSelected(null)}
          >
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'grid',
                  gap: 6,
                  fontSize: 13,
                }}
              >
                <div>
                  <b>{l(LEGAL_OPERATOR.legalName, LEGAL_OPERATOR.legalNameEn)}</b>
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  {l(LEGAL_OPERATOR.address, LEGAL_OPERATOR.addressEn)} ·{' '}
                  {LEGAL_OPERATOR.supportEmail}
                </div>
                {LEGAL_OPERATOR.taxId && (
                  <div style={{ fontSize: 12, color: '#475569' }}>
                    {l('เลขประจำตัวผู้เสียภาษี', 'Tax ID')}: {LEGAL_OPERATOR.taxId}
                  </div>
                )}
                <div
                  style={{
                    fontSize: 11.5,
                    color: '#92400e',
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontWeight: 700,
                  }}
                >
                  {l(
                    'เอกสารนี้เป็นใบยืนยันการชำระเงินอิเล็กทรอนิกส์ (ไม่ใช่ใบกำกับภาษี)',
                    'Electronic Payment Confirmation (Not a Tax Invoice)',
                  )}
                </div>
                <div>
                  {l('เลขที่อ้างอิง', 'Reference ID')}: <code>{selected.id}</code>
                </div>
                <div>
                  {l('วันที่', 'Date')}: {formatDateTime(selected.createdAtMs)}
                </div>
                <div>
                  {l('อีเมลผู้ชำระ', 'Email')}: {selected.email}
                </div>
                <div>
                  {l('รายการ', 'Item')}: <b>{selected.itemName}</b>
                </div>
                <div style={{ fontSize: 16, marginTop: 4 }}>
                  {l('ยอดชำระสุทธิ', 'Total Paid')}:{' '}
                  <b>฿{selected.amountThb.toLocaleString()}</b>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setSelected(null)}
                >
                  {l('ปิด', 'Close')}
                </button>
                <button
                  type="button"
                  className="primary-action"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => printReceipt(selected)}
                >
                  <Printer size={14} aria-hidden="true" />
                  {l('พิมพ์ / บันทึก PDF', 'Print / Save PDF')}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </Modal>
  )
}
