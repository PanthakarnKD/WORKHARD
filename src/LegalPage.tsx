import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react'
import { useLocale } from './locale'

export default function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)
  const isPrivacy = kind === 'privacy'

  return (
    <div className="welcome-screen legal-screen">
      <div className="legal-container">
        <Link to="/welcome" className="room-back">
          <ArrowLeft size={16} aria-hidden="true" />
          {l('กลับหน้าเข้าสู่ระบบ', 'Back to Sign in')}
        </Link>

        <article className="legal-card">
          <header className="legal-head">
            <span className="legal-icon" aria-hidden="true">
              {isPrivacy ? <ShieldCheck size={22} /> : <FileText size={22} />}
            </span>
            <div>
              <small>WORKHARD by pasework</small>
              <h1>
                {isPrivacy
                  ? l('นโยบายความเป็นส่วนตัว', 'Privacy Policy')
                  : l('เงื่อนไขการใช้งาน', 'Terms of Service')}
              </h1>
              <p className="legal-updated">
                {l('อัปเดตล่าสุด: 24 ธันวาคม 2569', 'Last updated: December 24, 2026')}
              </p>
            </div>
          </header>

          {isPrivacy ? (
            <div className="legal-body">
              <section>
                <h2>{l('1. ข้อมูลที่เราจัดเก็บ', '1. Information We Collect')}</h2>
                <p>
                  {l(
                    'เราจัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการให้บริการ ได้แก่ อีเมล (Email), ชื่อเล่น, ตำแหน่งงาน, สถานะการทำงานประจำวัน, วันลา, ห้องทำงาน โปรเจกต์ และข้อมูลการแต่งตัวอวตารของคุณ',
                    'We collect only the information needed to provide the service: email address, nickname, job position, daily work status, leave days, office rooms, projects, and avatar customization.',
                  )}
                </p>
              </section>
              <section>
                <h2>{l('2. การใช้ข้อมูลและความปลอดภัย', '2. Data Usage & Security')}</h2>
                <p>
                  {l(
                    'ข้อมูลทั้งหมดจัดเก็บบน Google Cloud Firestore พร้อมกฎความปลอดภัยระดับ Server (Firestore Security Rules) ที่จำกัดสิทธิ์การเข้าถึงเฉพาะเจ้าของบัญชีและสมาชิกห้องที่ได้รับเชิญเท่านั้น เราไม่มีนโยบายขายหรือเปิดเผยข้อมูลส่วนบุคคลให้บุคคลภายนอก',
                    'All data is stored in Google Cloud Firestore protected by server-enforced Security Rules restricting access strictly to account owners and invited office members. We never sell or share personal data with third parties.',
                  )}
                </p>
              </section>
              <section>
                <h2>{l('3. สิทธิ์ของผู้ใช้งานและการลบข้อมูล', '3. User Rights & Data Deletion')}</h2>
                <p>
                  {l(
                    'คุณสามารถแก้ไขข้อมูลส่วนตัวได้ตลอดเวลา และสามารถร้องขอให้ลบบัญชีและข้อมูลทั้งหมดออกจากระบบได้ผ่านผู้ดูแลระบบ',
                    'You may update your profile at any time and request permanent deletion of your account and data through the administrator.',
                  )}
                </p>
              </section>
            </div>
          ) : (
            <div className="legal-body">
              <section>
                <h2>{l('1. การใช้งานบริการ', '1. Use of Service')}</h2>
                <p>
                  {l(
                    'WORKHARD เป็นแพลตฟอร์มจัดการห้องทำงาน โปรเจกต์ และทีมงาน ผู้ใช้ต้องลงทะเบียนด้วยอีเมลที่ถูกต้องและยืนยันตัวตนก่อนใช้งานฟีเจอร์ร่วมกับผู้อื่น',
                    'WORKHARD is a workspace, project, and team collaboration platform. Users must register with a valid email address and verify their identity before using shared office features.',
                  )}
                </p>
              </section>
              <section>
                <h2>{l('2. ข้อห้ามในการใช้งาน', '2. Acceptable Use')}</h2>
                <p>
                  {l(
                    'ห้ามใช้บอท สคริปต์อัตโนมัติ การสแปมคำเชิญ การโจมตีระบบ หรือความพยายามเข้าถึงข้อมูลของผู้อื่นโดยไม่ได้รับอนุญาต บัญชีที่ละเมิดอาจถูกระงับการใช้งานทันที',
                    'Automated bots, invite spam, denial-of-service attempts, or unauthorized access attempts are strictly prohibited and may result in immediate account suspension.',
                  )}
                </p>
              </section>
              <section>
                <h2>{l('3. สมาชิก Gold Member และสิทธิ์โควต้า', '3. Gold Membership & Quotas')}</h2>
                <p>
                  {l(
                    'สมาชิก Member และ Gold Member จะได้รับโควต้าจำนวน Office, สมาชิกต่อห้อง และสิทธิพิเศษตามที่ระบุไว้ในแพ็กเกจ หากสมาชิก Gold หมดอายุ บัญชีจะปรับกลับเป็น Member โดยอัตโนมัติโดยข้อมูลงานยังคงอยู่ครบถ้วน',
                    'Member and Gold Member tiers receive the room, member capacity, and perks specified in their plan. When Gold expires, accounts revert to Member automatically while preserving work data.',
                  )}
                </p>
              </section>
            </div>
          )}

          <footer className="legal-foot">
            <Link to={isPrivacy ? '/terms' : '/privacy'}>
              {isPrivacy
                ? l('อ่านเงื่อนไขการใช้งาน →', 'Read Terms of Service →')
                : l('อ่านนโยบายความเป็นส่วนตัว →', 'Read Privacy Policy →')}
            </Link>
          </footer>
        </article>
      </div>
    </div>
  )
}
