import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { collection, getDocs, limit, query } from 'firebase/firestore'
import { BarChart3, Crown, Receipt, RefreshCw } from 'lucide-react'
import GoldCoinIcon from '../components/GoldCoinIcon'
import { getWorkhardFirestore } from '../lib/firebase/firestore'

type AdminPaymentRow = {
  id: string
  uid: string
  email: string
  itemId: string
  itemName: string
  kind: 'gold' | 'member'
  amountThb: number
  status: string
  createdAtMs: number
}

export default function AdminRevenuePanel({
  locale,
  enabled,
}: {
  locale: 'th' | 'en'
  enabled: boolean
}) {
  const l = (th: string, en: string) => (locale === 'th' ? th : en)

  const paymentsQuery = useQuery({
    queryKey: ['admin-revenue-payments'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const snap = await getDocs(
        query(
          collection(getWorkhardFirestore(), 'workhard_payments'),
          limit(500),
        ),
      )
      return snap.docs
        .map((d): AdminPaymentRow => {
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
            uid: typeof raw.uid === 'string' ? raw.uid : '',
            email: typeof raw.email === 'string' ? raw.email : '',
            itemId: typeof raw.itemId === 'string' ? raw.itemId : '',
            itemName:
              typeof raw.itemName === 'string' && raw.itemName
                ? raw.itemName
                : kind === 'member'
                  ? 'Gold Member'
                  : 'Gold Pack',
            kind,
            amountThb,
            status: typeof raw.status === 'string' ? raw.status : 'succeeded',
            createdAtMs,
          }
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
    },
  })

  const stats = useMemo(() => {
    const rows = paymentsQuery.data ?? []
    const now = new Date()
    const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    let totalThb = 0
    let thisMonthThb = 0
    let memberThb = 0
    let goldThb = 0
    let paidCount = 0
    let refundedCount = 0
    const byMonth = new Map<string, { thb: number; orders: number }>()

    for (const r of rows) {
      if (r.status === 'refunded') {
        refundedCount++
        continue
      }
      paidCount++
      totalThb += r.amountThb
      if (r.kind === 'member') memberThb += r.amountThb
      else goldThb += r.amountThb

      if (r.createdAtMs > 0) {
        const d = new Date(r.createdAtMs)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        if (key === thisMonthKey) thisMonthThb += r.amountThb
        const prev = byMonth.get(key) ?? { thb: 0, orders: 0 }
        byMonth.set(key, {
          thb: prev.thb + r.amountThb,
          orders: prev.orders + 1,
        })
      }
    }

    const monthly = Array.from(byMonth.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 12)

    return {
      totalThb,
      thisMonthThb,
      memberThb,
      goldThb,
      paidCount,
      refundedCount,
      monthly,
      recent: rows.slice(0, 20),
    }
  }, [paymentsQuery.data])

  return (
    <section className="admin-tool-card">
      <div
        className="admin-tool-head"
        style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={20} aria-hidden="true" />
          <div>
            <h2>{l('สรุปยอดเติมเงินรายเดือน', 'Monthly Revenue Summary')}</h2>
            <p>
              {l(
                'คำนวณจากรายการ PromptPay ที่ยืนยันแล้วใน workhard_payments',
                'Calculated from verified PromptPay receipts in workhard_payments',
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() => void paymentsQuery.refetch()}
          disabled={paymentsQuery.isFetching}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {l('รีเฟรชยอด', 'Refresh')}
        </button>
      </div>

      {paymentsQuery.isLoading ? (
        <p>{l('กำลังคำนวณยอดรายได้...', 'Calculating revenue...')}</p>
      ) : paymentsQuery.isError ? (
        <p className="form-error" role="alert">
          {l('โหลดข้อมูลรายได้ไม่สำเร็จ', 'Could not load payment records.')}
        </p>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          <div
            style={{
              display: 'grid',
              gap: 10,
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            }}
          >
            <div className="admin-stat-box">
              <small>{l('ยอดรวมทั้งหมด', 'Total Revenue')}</small>
              <strong>฿{stats.totalThb.toLocaleString()}</strong>
            </div>
            <div className="admin-stat-box">
              <small>{l('ยอดเดือนนี้', 'This Month')}</small>
              <strong>฿{stats.thisMonthThb.toLocaleString()}</strong>
            </div>
            <div className="admin-stat-box">
              <small>
                <Crown size={12} style={{ marginRight: 4 }} />
                Gold Member
              </small>
              <strong>฿{stats.memberThb.toLocaleString()}</strong>
            </div>
            <div className="admin-stat-box">
              <small>
                <GoldCoinIcon size={14} style={{ marginRight: 4 }} />
                Gold Packs
              </small>
              <strong>฿{stats.goldThb.toLocaleString()}</strong>
            </div>
            <div className="admin-stat-box">
              <small>
                <Receipt size={12} style={{ marginRight: 4 }} />
                {l('สำเร็จ / คืนเงิน', 'Paid / Refunded')}
              </small>
              <strong>
                {stats.paidCount} / {stats.refundedCount}
              </strong>
            </div>
          </div>

          {stats.monthly.length > 0 && (
            <div style={{ display: 'grid', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14, color: '#334155' }}>
                {l('ยอดแยกตามเดือน (12 เดือนล่าสุด)', 'Monthly Breakdown')}
              </h3>
              <div style={{ display: 'grid', gap: 6 }}>
                {stats.monthly.map(([month, info]) => (
                  <div
                    key={month}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: 13,
                    }}
                  >
                    <strong>{month}</strong>
                    <span>
                      {info.orders} {l('รายการ', 'orders')} ·{' '}
                      <b>฿{info.thb.toLocaleString()}</b>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats.recent.length > 0 && (
            <div style={{ display: 'grid', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14, color: '#334155' }}>
                {l('รายการชำระเงินล่าสุด', 'Recent Payments')} (
                {stats.recent.length})
              </h3>
              <div style={{ display: 'grid', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
                {stats.recent.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      fontSize: 13,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{r.itemName}</strong> ·{' '}
                      <span style={{ color: '#64748b' }}>{r.email || r.uid}</span>
                    </div>
                    <div>
                      <b>฿{r.amountThb.toLocaleString()}</b> ·{' '}
                      <span
                        style={{
                          color: r.status === 'refunded' ? '#dc2626' : '#16a34a',
                          fontWeight: 700,
                        }}
                      >
                        {r.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
