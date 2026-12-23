import { useState } from 'react'
import { Check, Crown, Sparkles } from 'lucide-react'
import Modal from './Modal'
import { useLocale } from './locale'

export default function GoldPromoModal({ onClose }: { onClose: () => void }) {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const [notice, setNotice] = useState('')

  const perks = [
    l('กรอบชื่อสีทองสุดหรูในรายชื่อเพื่อน', 'Golden glowing frame in Friends list'),
    l('สร้าง Office ได้ 7 ห้อง + Premium Office 3 ห้อง (Member: Office 3 ห้อง)', '7 Offices + 3 Premium Offices (Member: 3 Offices)'),
    l('สมาชิกสูงสุด 35 คน/Premium Office (Office ธรรมดา 7 คน)', 'Up to 35 people/Premium Office (Office: 7)'),
    l('สร้างงานส่วนตัวได้ 100 งาน (Member ปกติ 10 งาน)', 'Up to 100 personal tasks (Member: 10)'),
    l('ปลดล็อกมงกุฎทอง & ชุด Exclusive ระดับ Epic ฟรีในตู้', 'Unlock Epic Gold-exclusive outfits & crown'),
  ]

  const onBuy = () =>
    setNotice(
      l(
        'ระบบชำระเงินอยู่ระหว่างพัฒนา ขอบคุณที่ให้ความสนใจ Gold Member!',
        'Payment system is under development. Thank you for your interest!',
      ),
    )

  return (
    <Modal title="Gold Member" onClose={onClose}>
      <div className="gold-promo-modal">
        <div className="gold-promo-hero">
          <span className="gold-hero-crown" aria-hidden="true">
            <Crown size={28} />
          </span>
          <h3>{l('ยกระดับ Workspace ของคุณเป็น Gold Member', 'Upgrade your Workspace to Gold')}</h3>
          <p>{l('ปลดล็อกขีดจำกัดสูงสุดและไอเท็มสุดเอ็กซ์คลูซีฟระดับ Epic', 'Unlock maximum limits & Epic exclusive items')}</p>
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
              {l('ยืดหยุ่น ยกเลิกได้ทุกเมื่อ', 'Flexible monthly access')}
            </p>
            <button type="button" className="gold-buy-btn" onClick={onBuy}>
              <Crown size={15} aria-hidden="true" /> {l('ซื้อ', 'Buy')}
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
              {l('เฉลี่ยเพียง 38 บาท/เดือน (จากปกติ 588 บาท)', 'Only 38 THB/mo (normally 588)')}
            </p>
            <button
              type="button"
              className="gold-buy-btn is-primary"
              onClick={onBuy}
            >
              <Crown size={15} aria-hidden="true" /> {l('ซื้อ', 'Buy')}
            </button>
          </article>
        </div>

        {notice && (
          <p className="gold-dev-notice" role="status">
            {notice}
          </p>
        )}
      </div>
    </Modal>
  )
}
