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
              <small>
                WORKHARD{' '}
                <a
                  href="https://pasework.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="brand-pase-link is-inline"
                >
                  by pasework
                </a>
              </small>
              <h1>
                {isPrivacy
                  ? l('นโยบายความเป็นส่วนตัว', 'Privacy Policy')
                  : l('เงื่อนไขการใช้งาน', 'Terms of Service')}
              </h1>
              <p className="legal-updated">
                {l(
                  'มีผลบังคับใช้และอัปเดตล่าสุด: 25 ธันวาคม 2569',
                  'Effective & Last Updated: December 25, 2026',
                )}
              </p>
            </div>
          </header>

          {isPrivacy ? (
            <div className="legal-body">
              <section>
                <h2>
                  {l(
                    '1. ขอบเขตและการยอมรับนโยบาย',
                    '1. Scope and Acceptance',
                  )}
                </h2>
                <p>
                  {l(
                    'นโยบายความเป็นส่วนตัวฉบับนี้อธิบายวิธีการที่ WORKHARD by pasework ("เรา" หรือ "ผู้ให้บริการ") เก็บรวบรวม ใช้ เปิดเผย จัดเก็บ และคุ้มครองข้อมูลส่วนบุคคลของคุณเมื่อคุณเข้าถึงหรือใช้งานเว็บแอปพลิเคชัน WORKHARD โดยจัดทำขึ้นให้สอดคล้องกับพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) ของประเทศไทย รวมถึงหลักการมาตรฐานสากล (GDPR / CCPA) การสมัครใช้งานหรือใช้งานระบบต่อไปถือว่าคุณได้อ่าน เข้าใจ และยอมรับนโยบายฉบับนี้แล้ว',
                    'This Privacy Policy explains how WORKHARD by pasework ("we", "us", or "Provider") collects, uses, discloses, stores, and safeguards your personal data when you access or use the WORKHARD web application. This policy is designed to align with the Thailand Personal Data Protection Act B.E. 2562 (PDPA) and international privacy standards (GDPR / CCPA). By registering or continuing to use the Service, you acknowledge and agree to this Policy.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '2. ข้อมูลส่วนบุคคลที่เราเก็บรวบรวม',
                    '2. Personal Data We Collect',
                  )}
                </h2>
                <p>
                  {l(
                    'เราเก็บเฉพาะข้อมูลที่จำเป็นต่อการให้บริการตามหลัก Data Minimization ได้แก่ (ก) ข้อมูลบัญชี: อีเมล, รหัสประจำตัวผู้ใช้ (UID), ชื่อเล่น และตำแหน่งงาน (ข) ข้อมูลการทำงานร่วมกัน: ห้องทำงาน (Office), รายชื่อสมาชิกและสิทธิ์ในห้อง, โปรเจกต์, ขั้นตอนงาน, กำหนดส่ง, งานส่วนตัว, โน้ตประชุม, สถานะการทำงานประจำวัน และวันลา (ค) ข้อมูลโปรไฟล์เสมือนและสิทธิ์สมาชิก: การตั้งค่าอวตาร 3D, ไอเท็มเสื้อผ้าที่ครอบครอง, ยอด Gold Coins, สถิติการเข้าใช้งานรายวัน และสถานะ/วันหมดอายุของ Gold Member (ง) ข้อมูลด้านความปลอดภัยและระบบ: เวลาที่ใช้งานล่าสุด (Online Presence), บันทึกกิจกรรมสำคัญ (Audit Logs) เพื่อป้องกันการทุจริตและสแปม รวมถึงข้อมูลแคชในอุปกรณ์ (Local Storage)',
                    'We follow the principle of data minimization and collect only data necessary to operate the Service: (a) Account Data: email address, user ID (UID), nickname, and job position; (b) Workspace & Collaboration Data: Office rooms, member rosters and permissions, projects, process steps, deadlines, personal tasks, meeting notes, daily work status, and leave days; (c) Virtual Profile & Membership Data: 3D avatar appearance, owned wardrobe items, Gold Coins balance, daily login streak, and Gold Member tier/expiration; (d) Technical & Security Data: last active timestamp (online presence), security audit logs for fraud/abuse prevention, and local browser cache.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '3. วัตถุประสงค์และฐานทางกฎหมายในการประมวลผล',
                    '3. Legal Basis and Purposes of Processing',
                  )}
                </h2>
                <p>
                  {l(
                    'เราประมวลผลข้อมูลของคุณภายใต้ฐานสัญญา (เพื่อให้บริการระบบจัดการงานและห้องทำงานตามที่คุณร้องขอ), ฐานประโยชน์อันชอบด้วยกฎหมาย (เพื่อรักษาเสถียรภาพ ความปลอดภัย ป้องกันบอท การโจมตี และการละเมิดระบบ), ฐานการปฏิบัติตามกฎหมาย และฐานความยินยอม (ในกรณีที่กฎหมายกำหนด) เราจะไม่นำข้อมูลของคุณไปใช้เพื่อวัตถุประสงค์อื่นที่ขัดต่อนโยบายนี้โดยไม่ได้รับความยินยอม',
                    'We process your data based on: contractual necessity (to deliver workspace, task, and team collaboration features), legitimate interests (security, anti-spam, bot prevention, system reliability, and service improvement), legal obligations, and your consent where required by law. We do not use your data for incompatible purposes without notice.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '4. การเปิดเผยข้อมูลและผู้ให้บริการโครงสร้างพื้นฐาน (Sub-processors)',
                    '4. Data Sharing and Infrastructure Sub-processors',
                  )}
                </h2>
                <p>
                  {l(
                    'เราไม่มีนโยบายขาย ให้เช่า หรือแลกเปลี่ยนข้อมูลส่วนบุคคลของคุณให้แก่บุคคลภายนอกหรือเครือข่ายโฆษณา ข้อมูลของคุณจะถูกประมวลผลผ่านผู้ให้บริการคลาวด์มาตรฐานสากล ได้แก่ Google Cloud / Firebase (ระบบยืนยันตัวตนและฐานข้อมูล Firestore), Cloudflare Workers (ระบบโฮสติ้งเว็บแอปและ API), Stripe Thailand (ระบบรับชำระเงิน PromptPay) และ Resend (ระบบส่งอีเมลคำเชิญ) รวมถึงแสดงข้อมูลโปรไฟล์พื้นฐาน (ชื่อเล่น, ตำแหน่ง, อวตาร, สถานะงาน, วันลา) ให้แก่เพื่อนหรือสมาชิกในห้อง Office เดียวกันที่คุณตอบรับเข้าร่วมเท่านั้น นอกจากนี้เราอาจเปิดเผยข้อมูลเท่าที่จำเป็นหากมีหมายศาลหรือคำสั่งตามกฎหมายที่มีผลบังคับใช้',
                    'We NEVER sell, rent, or trade your personal data to third parties or advertising networks. Data is processed strictly through trusted infrastructure providers: Google Cloud / Firebase (Authentication and Cloud Firestore), Cloudflare Workers (web hosting & edge API), Stripe Thailand (PromptPay billing), and Resend (invitation emails). Basic profile information (nickname, position, avatar, daily status, leave dates) is visible only to accepted friends and fellow members of Offices you join. We may also disclose data only when strictly required by valid law, court order, or governmental authority.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '5. การโอนข้อมูลข้ามพรมแดน',
                    '5. International Data Transfers',
                  )}
                </h2>
                <p>
                  {l(
                    'เนื่องจากระบบใช้โครงสร้างพื้นฐานคลาวด์ของ Google Cloud และ Cloudflare ข้อมูลของคุณอาจถูกจัดเก็บหรือประมวลผลบนเซิร์ฟเวอร์ในต่างประเทศซึ่งมีมาตรฐานการเข้ารหัสข้อมูลระหว่างส่ง (HTTPS/TLS) และการเข้ารหัสขณะจัดเก็บ (Encryption at Rest) ตามมาตรฐานความปลอดภัยระดับสากล',
                    'Because the Service runs on Google Cloud and Cloudflare infrastructure, your data may be stored or processed on servers outside your country, protected by industry-standard encryption in transit (HTTPS/TLS) and encryption at rest.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '6. ระยะเวลาการจัดเก็บและการลบข้อมูลอัตโนมัติ',
                    '6. Data Retention and Automatic Cleanup',
                  )}
                </h2>
                <p>
                  {l(
                    'เราจะจัดเก็บข้อมูลของคุณตลอดระยะเวลาที่บัญชียังเปิดใช้งานอยู่ โดยมีกลไกทำความสะอาดข้อมูลอัตโนมัติ ได้แก่ (ก) โปรเจกต์ที่ถูกลบจะถูกเก็บไว้ในถังขยะชั่วคราว 7 วันก่อนถูกลบถาวร (ข) ห้องทำงานที่มีสมาชิกเพียงคนเดียวและไม่มีความเคลื่อนไหวเกิน 30 วันอาจได้รับการแจ้งเตือนและถูกลบอัตโนมัติหลังครบกำหนด (ค) บันทึกความปลอดภัย (Audit Logs) อาจถูกเก็บรักษาไว้ตามระยะเวลาที่จำเป็นเพื่อการตรวจสอบความปลอดภัยและปฏิบัติตามกฎหมาย เมื่อคุณร้องขอลบบัญชี ข้อมูลส่วนบุคคลของคุณจะถูกลบหรือทำให้ไม่สามารถระบุตัวตนได้ภายในระยะเวลาอันสมควร',
                    'We retain your personal data while your account remains active, subject to automated lifecycle policies: (a) soft-deleted projects are kept in Trash for 7 days before permanent erasure; (b) inactive solo rooms without activity for 30+ days may be flagged and purged automatically; (c) security audit logs may be retained as needed for fraud prevention and legal compliance. Upon verified account deletion, your personal data is permanently removed or anonymized within a reasonable period.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '7. คุกกี้และพื้นที่จัดเก็บในอุปกรณ์ (Local Storage)',
                    '7. Cookies and Local Storage',
                  )}
                </h2>
                <p>
                  {l(
                    'เราใช้ Local Storage และกลไกเซสชันของ Firebase Authentication เพื่อคงสถานะการเข้าสู่ระบบ จดจำภาษาที่เลือก และเพิ่มความเร็วในการแสดงผล โดยไม่มีการใช้คุกกี้ติดตามโฆษณาข้ามเว็บไซต์ (Third-party Ad Tracking Cookies)',
                    'We use browser Local Storage and Firebase Authentication sessions strictly to keep you signed in, remember language preferences, and optimize app performance. We do not use invasive third-party advertising or cross-site tracking cookies.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '8. มาตรการรักษาความปลอดภัยของข้อมูล',
                    '8. Data Security Measures',
                  )}
                </h2>
                <p>
                  {l(
                    'เราใช้มาตรการป้องกันหลายชั้น (Defense-in-Depth) อาทิ กฎความปลอดภัยฝั่งเซิร์ฟเวอร์ (Firestore Security Rules), การบังคับยืนยันอีเมลก่อนใช้งานฟีเจอร์ร่วมกับผู้อื่น, ระบบจำกัดความถี่การเขียนข้อมูล (Rate Limiting), และการจำกัดสิทธิ์ผู้ดูแลระบบเฉพาะบัญชีที่ได้รับอนุญาต อย่างไรก็ตาม ไม่มีระบบอิเล็กทรอนิกส์หรือการรับส่งข้อมูลผ่านอินเทอร์เน็ตใดที่ปลอดภัย 100% ผู้ใช้มีหน้าที่รักษาความลับของรหัสผ่านและบัญชีของตนเอง',
                    'We implement defense-in-depth safeguards including server-enforced Firestore Security Rules, mandatory email verification for collaborative features, write rate-limiting, and strict admin privilege isolation. However, no method of internet transmission or electronic storage is 100% infallible, and you remain responsible for safeguarding your login credentials.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '9. สิทธิ์ของเจ้าของข้อมูลส่วนบุคคล (PDPA / GDPR)',
                    '9. Your Privacy Rights (PDPA / GDPR)',
                  )}
                </h2>
                <p>
                  {l(
                    'ภายใต้กฎหมายคุ้มครองข้อมูลส่วนบุคคล คุณมีสิทธิ์ขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคล, ขอแก้ไขข้อมูลให้ถูกต้องเป็นปัจจุบัน, ขอลบหรือทำลายข้อมูล ("สิทธิ์ที่จะถูกลืม"), ขอระงับการใช้ข้อมูล, ขอคัดค้านการประมวลผล และขอถอนความยินยอม (โดยไม่กระทบต่อความชอบด้วยกฎหมายของการประมวลผลก่อนถอนความยินยอม) รวมถึงสิทธิ์ร้องเรียนต่อคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) หากเห็นว่ามีการละเมิดกฎหมาย',
                    'Under applicable privacy laws (including PDPA and GDPR), you have the right to access and obtain a copy of your data, rectify inaccurate data, request permanent erasure ("Right to be Forgotten"), restrict or object to processing, withdraw consent at any time (without affecting prior lawful processing), and lodge a complaint with the relevant supervisory data protection authority.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '10. ความเป็นส่วนตัวของผู้เยาว์',
                    '10. Children’s Privacy',
                  )}
                </h2>
                <p>
                  {l(
                    'WORKHARD ออกแบบมาเพื่อการทำงานและบริหารทีม ไม่ได้มุ่งเป้าสำหรับเด็กอายุต่ำกว่า 13 ปี (หรือผู้เยาว์ที่ยังไม่ได้รับความยินยอมจากผู้ใช้อำนาจปกครองตามที่กฎหมายกำหนด) หากเราทราบว่ามีการเก็บข้อมูลของผู้เยาว์โดยไม่ได้รับความยินยอมอย่างถูกต้อง เราจะดำเนินการลบข้อมูลดังกล่าวโดยเร็วที่สุด',
                    'WORKHARD is intended for workplace and productivity use and is not directed to children under 13 (or the minimum legal age of digital consent in your jurisdiction without parental authorization). If we learn that data of a minor was collected without proper consent, we will delete it promptly.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '11. การปรับปรุงนโยบายและการติดต่อ',
                    '11. Policy Updates and Contact',
                  )}
                </h2>
                <p>
                  {l(
                    'เราอาจปรับปรุงนโยบายความเป็นส่วนตัวนี้เป็นครั้งคราวเพื่อให้สอดคล้องกับฟีเจอร์ใหม่หรือข้อกำหนดทางกฎหมาย โดยจะแสดงวันที่อัปเดตล่าสุดไว้ด้านบนของหน้านี้ หากคุณต้องการใช้สิทธิ์ตาม PDPA หรือต้องการขอลบบัญชีถาวร กรุณาติดต่อผู้ดูแลระบบของ WORKHARD by pasework ผ่านช่องทางที่ระบุในหน้าบริการ',
                    'We may update this Privacy Policy periodically to reflect new features or legal requirements, with the effective date shown at the top of this page. To exercise your privacy rights or request permanent account deletion, please contact the WORKHARD by pasework administrator through the official service channel.',
                  )}
                </p>
              </section>
            </div>
          ) : (
            <div className="legal-body">
              <section>
                <h2>
                  {l(
                    '1. การยอมรับเงื่อนไขและข้อตกลงที่มีผลผูกพัน',
                    '1. Acceptance of Terms',
                  )}
                </h2>
                <p>
                  {l(
                    'เงื่อนไขการใช้งานฉบับนี้ ("ข้อตกลง") เป็นสัญญาที่มีผลผูกพันทางกฎหมายระหว่างคุณ ("ผู้ใช้") กับ WORKHARD by pasework ("ผู้ให้บริการ") การสมัครสมาชิก การเข้าถึง หรือการใช้งานส่วนใดส่วนหนึ่งของแพลตฟอร์ม WORKHARD ถือว่าคุณตกลงยอมรับและผูกพันตามข้อตกลงนี้และนโยบายความเป็นส่วนตัวทั้งหมด หากคุณไม่ยอมรับเงื่อนไขใดๆ กรุณาหยุดใช้งานบริการทันที',
                    'These Terms of Service ("Terms") constitute a legally binding agreement between you ("User") and WORKHARD by pasework ("Provider"). By registering, accessing, or using any part of WORKHARD, you agree to be bound by these Terms and our Privacy Policy. If you do not agree, you must immediately cease using the Service.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '2. คุณสมบัติผู้ใช้งานและความปลอดภัยของบัญชี',
                    '2. Eligibility and Account Responsibility',
                  )}
                </h2>
                <p>
                  {l(
                    'ผู้ใช้ต้องให้ข้อมูลอีเมลที่ถูกต้องและยืนยันตัวตนทางอีเมลก่อนใช้งานฟีเจอร์การทำงานร่วมกัน คุณเป็นผู้รับผิดชอบแต่เพียงผู้เดียวต่อการเก็บรักษารหัสผ่าน การเข้าถึงอุปกรณ์ และกิจกรรมทั้งหมดที่เกิดขึ้นภายใต้บัญชีของคุณ ผู้ให้บริการจะไม่รับผิดชอบต่อความเสียหายใดๆ ที่เกิดจากการที่บุคคลอื่นเข้าถึงบัญชีของคุณเนื่องจากความประมาทเลินเล่อของคุณเอง',
                    'You must provide a valid email address and complete email verification before accessing collaborative features. You are solely responsible for maintaining the confidentiality of your credentials and for all activities occurring under your account. Provider is not liable for any loss or damage resulting from unauthorized access caused by your failure to protect your account.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '3. การให้บริการ "ตามสภาพที่เป็นอยู่" (Disclaimer of Warranties)',
                    '3. Service Provided "AS IS" and "AS AVAILABLE"',
                  )}
                </h2>
                <p>
                  {l(
                    'บริการนี้จัดให้ใช้งานในลักษณะ "ตามสภาพที่เป็นอยู่" (AS IS) และ "เท่าที่มีให้บริการ" (AS AVAILABLE) ภายใต้ขอบเขตสูงสุดที่กฎหมายอนุญาต ผู้ให้บริการขอปฏิเสธการรับประกันทุกประเภทไม่ว่าโดยชัดแจ้งหรือโดยนัย รวมถึงแต่ไม่จำกัดเพียง การรับประกันความเหมาะสมต่อวัตถุประสงค์เฉพาะ ความต่อเนื่องโดยไม่หยุดชะงัก ความปราศจากข้อผิดพลาด หรือความสมบูรณ์ของข้อมูล ผู้ใช้มีหน้าที่สำรองข้อมูลงานที่สำคัญทางธุรกิจไว้นอกระบบด้วยตนเองเสมอ',
                    'THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS. TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, PROVIDER EXPRESSLY DISCLAIMS ALL WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR STATUTORY, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, UNINTERRUPTED AVAILABILITY, OR ZERO DATA LOSS. YOU ARE SOLELY RESPONSIBLE FOR MAINTAINING INDEPENDENT BACKUPS OF MISSION-CRITICAL BUSINESS DATA.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '4. ข้อจำกัดความรับผิด (Limitation of Liability)',
                    '4. Limitation of Liability',
                  )}
                </h2>
                <p>
                  {l(
                    'ภายใต้ขอบเขตสูงสุดที่กฎหมายอนุญาต ผู้ให้บริการ ผู้พัฒนา พนักงาน และพันธมิตรจะไม่รับผิดชอบต่อความเสียหายทางอ้อม ความเสียหายสืบเนื่อง ความเสียหายพิเศษ การสูญเสียรายได้ กำไร ข้อมูลทางธุรกิจ ชื่อเสียง หรือการหยุดชะงักของการทำงาน ไม่ว่าจะเกิดจากเหตุสัญญา ละเมิด หรือเหตุอื่นใด แม้จะได้รับแจ้งถึงความเป็นไปได้ของความเสียหายนั้นแล้วก็ตาม และในทุกกรณี ความรับผิดรวมสูงสุดของผู้ให้บริการต่อผู้ใช้หนึ่งรายจะไม่เกินจำนวนค่าบริการสมาชิกที่ผู้ใช้ได้ชำระให้แก่เราจริงในช่วง 12 เดือนก่อนเกิดเหตุ (หรือ 0 บาทสำหรับผู้ใช้งานแผนฟรี)',
                    'TO THE MAXIMUM EXTENT PERMITTED BY LAW, PROVIDER, ITS OPERATORS, AFFILIATES, AND CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, REVENUE, BUSINESS DATA, OR GOODWILL ARISING FROM YOUR USE OF OR INABILITY TO USE THE SERVICE. IN ALL CASES, PROVIDER’S TOTAL AGGREGATE LIABILITY SHALL NOT EXCEED THE ACTUAL SUBSCRIPTION FEES PAID BY YOU TO PROVIDER IN THE TWELVE (12) MONTHS IMMEDIATELY PRECEDING THE CLAIM (OR ZERO FOR FREE-TIER USERS).',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '5. การชดใช้ค่าเสียหาย (Indemnification)',
                    '5. Indemnification',
                  )}
                </h2>
                <p>
                  {l(
                    'คุณตกลงที่จะปกป้อง ชดใช้ค่าเสียหาย และทำให้ผู้ให้บริการพ้นจากความรับผิดต่อข้อเรียกร้อง การฟ้องร้อง ความเสียหาย ค่าปรับ และค่าทนายความใดๆ ที่เกิดจาก (ก) เนื้อหาหรือข้อมูลที่คุณอัปโหลดหรือสร้างขึ้นในระบบ (ข) การที่คุณละเมิดข้อตกลงฉบับนี้ หรือ (ค) การที่คุณละเมิดกฎหมายหรือสิทธิ์ของบุคคลภายนอก',
                    'You agree to defend, indemnify, and hold harmless Provider and its operators from any claims, liabilities, damages, losses, fines, and reasonable legal fees arising out of or relating to: (a) your user content; (b) your breach of these Terms; or (c) your violation of any applicable law or third-party rights.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '6. ทรัพย์สินทางปัญญาและสิทธิ์ในเนื้อหาของผู้ใช้',
                    '6. Intellectual Property and User Content',
                  )}
                </h2>
                <p>
                  {l(
                    'คุณยังคงเป็นเจ้าของสิทธิ์ในข้อมูลงาน โปรเจกต์ และข้อความที่คุณสร้างขึ้นในระบบ โดยคุณอนุญาตให้ผู้ให้บริการมีสิทธิ์แบบไม่จำกัดแต่เพียงผู้เดียวในการจัดเก็บ ประมวลผล สำรอง และแสดงผลข้อมูลดังกล่าวเพื่อการให้บริการแก่คุณและสมาชิกห้องที่ได้รับอนุญาตเท่านั้น ส่วนซอฟต์แวร์ ซอร์สโค้ด งานออกแบบ UX/UI อวตาร 3D ไอเท็มตกแต่ง โลโก้ และเครื่องหมายการค้า "WORKHARD by pasework" เป็นทรัพย์สินทางปัญญาของผู้ให้บริการแต่เพียงผู้เดียว ห้ามคัดลอก ดัดแปลง หรือทำวิศวกรรมย้อนกลับโดยไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร',
                    'You retain ownership of the tasks, projects, and content you create, and grant Provider a limited, worldwide, non-exclusive license to host, process, and display such content solely to operate the Service for you and authorized room members. All software, source code, UX/UI designs, 3D avatar assets, artwork, and "WORKHARD by pasework" branding remain the exclusive intellectual property of Provider and may not be copied, redistributed, or reverse-engineered without written permission.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '7. ข้อห้ามในการใช้งานและมาตรการความปลอดภัย',
                    '7. Acceptable Use and Prohibited Conduct',
                  )}
                </h2>
                <p>
                  {l(
                    'ห้ามใช้บอท สคริปต์อัตโนมัติ การสแปมคำเชิญ การยิงคำขอจำนวนมาก (DDoS / Flooding) การพยายามเจาะระบบ ข้ามการตรวจสอบสิทธิ์ ขโมยข้อมูลผู้อื่น หรือนำเข้าข้อมูลที่ผิดกฎหมาย หมิ่นประมาท ลามกอนาจาร หรือขัดต่อพระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 (และที่แก้ไขเพิ่มเติม) การฝ่าฝืนอาจส่งผลให้บัญชีถูกระงับหรือลบทันทีโดยไม่คืนค่าบริการ และอาจถูกดำเนินคดีตามกฎหมาย',
                    'You may not use automated bots, scrapers, invite spam, DDoS/flooding attacks, privilege escalation attempts, unauthorized access probes, or upload unlawful, defamatory, infringing, or harmful material in violation of applicable cybercrime laws (including Thailand’s Computer Crime Act). Violations may result in immediate account termination without refund and potential legal action.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '8. ระบบ Gold Coins, ไอเท็มเสมือน และสมาชิก Gold Member',
                    '8. Virtual Currency (Gold), Digital Items & Gold Membership',
                  )}
                </h2>
                <p>
                  {l(
                    'เหรียญ Gold Coins และไอเท็มแต่งตัว/ของแต่งห้องทั้งหมดเป็นเพียง "สิทธิ์การใช้งานดิจิทัลภายในแอป" ไม่มีมูลค่าเป็นเงินจริง ไม่สามารถแลกเปลี่ยนเป็นเงินสด โอนข้ามบัญชี หรือขอคืนเงินได้ สมาชิก Member และ Gold Member จะได้รับโควต้าจำนวนห้อง จำนวนสมาชิก และสิทธิพิเศษตามเงื่อนไขปัจจุบันซึ่งผู้ให้บริการอาจปรับปรุงได้ตามความเหมาะสม หากสถานะ Gold Member หมดอายุ บัญชีจะปรับกลับเป็น Member โดยอัตโนมัติและถอดไอเท็มเฉพาะ Gold ออกจากตัวละครโดยที่ข้อมูลงานทั้งหมดของคุณยังคงอยู่ครบถ้วน',
                    'Gold Coins, avatar clothing, accessories, and room decor are virtual in-app licenses with zero real-world monetary value; they are non-transferable, non-refundable, and cannot be redeemed for cash. Member and Gold Member quotas and perks are provided as described in the current plan and may be adjusted with reasonable notice. When Gold Membership expires, accounts automatically revert to Member and Gold-exclusive items are unequipped while all work data remains intact.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '9. การจัดเก็บถังขยะและห้องที่ไม่มีการใช้งาน',
                    '9. Trash Retention and Inactive Room Policy',
                  )}
                </h2>
                <p>
                  {l(
                    'โปรเจกต์ที่ถูกลบจะถูกเก็บในถังขยะเป็นเวลา 7 วันเพื่อให้กู้คืนได้ ก่อนจะถูกลบออกจากฐานข้อมูลอย่างถาวร นอกจากนี้เพื่อป้องกันการสร้างห้องทิ้งร้างและรักษาประสิทธิภาพระบบ ห้องทำงานที่มีสมาชิกเพียง 1 คนและไม่มีการใช้งานเกิน 30 วันอาจได้รับการแจ้งเตือนและถูกลบอัตโนมัติเมื่อครบกำหนด',
                    'Deleted projects are retained in Trash for 7 days for recovery before permanent deletion. To prevent abandoned-room bloat and keep the platform fast, solo rooms with no activity for 30+ days may receive a warning and be automatically purged after the grace period.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '10. การระงับหรือยกเลิกบัญชีและเหตุสุดวิสัย',
                    '10. Suspension, Termination, and Force Majeure',
                  )}
                </h2>
                <p>
                  {l(
                    'ผู้ให้บริการขอสงวนสิทธิ์ในการระงับ จำกัดสิทธิ์ หรือลบบัญชีที่ละเมิดข้อตกลง ก่อความเสี่ยงด้านความปลอดภัย หรือใช้งานในทางมิชอบโดยไม่จำเป็นต้องแจ้งล่วงหน้า และผู้ให้บริการไม่ต้องรับผิดชอบต่อความล่าช้าหรือการหยุดชะงักที่เกิดจากเหตุสุดวิสัย เช่น เหตุขัดข้องของผู้ให้บริการคลาวด์ อินเทอร์เน็ต ภัยธรรมชาติ หรือคำสั่งของหน่วยงานรัฐ',
                    'Provider reserves the right to suspend, restrict, or terminate any account that violates these Terms, poses a security risk, or engages in abuse, with or without prior notice. Provider shall not be liable for any delay or failure resulting from force majeure events, including third-party cloud/ISP outages, natural disasters, cyber incidents beyond reasonable control, or governmental actions.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '11. การแยกส่วนของข้อตกลง กฎหมายที่ใช้บังคับ และการแก้ไข',
                    '11. Severability, Governing Law, and Amendments',
                  )}
                </h2>
                <p>
                  {l(
                    'หากข้อกำหนดใดในข้อตกลงนี้ถูกตัดสินว่าไม่สามารถบังคับใช้ได้ ให้ถือว่าข้อกำหนดส่วนที่เหลือยังคงมีผลสมบูรณ์ทุกประการ ข้อตกลงนี้อยู่ภายใต้บังคับและการตีความตามกฎหมายแห่งราชอาณาจักรไทย และหากมีข้อพิพาทเกิดขึ้น คู่สัญญาตกลงเจรจาแก้ไขโดยสุจริตก่อน หากไม่สามารถตกลงกันได้ให้อยู่ในเขตอำนาจศาลแห่งราชอาณาจักรไทย ผู้ให้บริการอาจปรับปรุงข้อตกลงนี้ได้เป็นครั้งคราว โดยการใช้งานต่อหลังการปรับปรุงถือว่าคุณยอมรับเงื่อนไขใหม่แล้ว',
                    'If any provision of these Terms is held invalid or unenforceable, the remaining provisions shall remain in full force and effect. These Terms are governed by and construed in accordance with the laws of the Kingdom of Thailand. Parties agree to attempt good-faith resolution of any dispute first; unresolved disputes shall be subject to the exclusive jurisdiction of the courts of Thailand. Continued use of the Service after any amendment constitutes acceptance of the revised Terms.',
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
