import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, FileText } from 'lucide-react'
import { useLocale } from './locale'
import { LEGAL_OPERATOR, TERMS_VERSION } from './lib/legalConfig'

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
                  href="https://workhard.pasework.workers.dev/"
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
                  `มีผลบังคับใช้และอัปเดตล่าสุด: 31 ธันวาคม 2569 (เวอร์ชัน ${TERMS_VERSION})`,
                  `Effective & Last Updated: December 31, 2026 (Version ${TERMS_VERSION})`,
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
                    'เราไม่มีนโยบายขาย ให้เช่า หรือแลกเปลี่ยนข้อมูลส่วนบุคคลของคุณให้แก่บุคคลภายนอกหรือเครือข่ายโฆษณา ข้อมูลของคุณจะถูกประมวลผลผ่านผู้ให้บริการโครงสร้างพื้นฐานมาตรฐานสากล (Sub-processors) ได้แก่ Google Cloud / Firebase (ระบบยืนยันตัวตนและฐานข้อมูล Firestore), Cloudflare Workers (ระบบโฮสติ้งเว็บแอปและ API), Stripe Thailand (ระบบรับชำระเงิน PromptPay), Resend (ระบบส่งอีเมลคำเชิญ) และ Sentry (ระบบตรวจจับข้อผิดพลาดของแอปพลิเคชันเพื่อแก้ไขบัค) รวมถึงแสดงข้อมูลโปรไฟล์พื้นฐาน (ชื่อเล่น, ตำแหน่ง, อวตาร, สถานะงาน, วันลา) ให้แก่เพื่อนหรือสมาชิกในห้อง Office เดียวกันที่คุณตอบรับเข้าร่วมเท่านั้น นอกจากนี้เราอาจเปิดเผยข้อมูลเท่าที่จำเป็นหากมีหมายศาลหรือคำสั่งตามกฎหมายที่มีผลบังคับใช้',
                    'We NEVER sell, rent, or trade your personal data to third parties or advertising networks. Data is processed strictly through trusted infrastructure sub-processors: Google Cloud / Firebase (Authentication & Cloud Firestore), Cloudflare Workers (web hosting & edge API), Stripe Thailand (PromptPay billing), Resend (invitation emails), and Sentry (application crash & error diagnostics). Basic profile information (nickname, position, avatar, daily status, leave dates) is visible only to accepted friends and fellow members of Offices you join. We may also disclose data only when strictly required by valid law, court order, or governmental authority.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '5. การโอนข้อมูลข้ามพรมแดน (PDPA มาตรา 28–29)',
                    '5. International Data Transfers (PDPA Sections 28–29)',
                  )}
                </h2>
                <p>
                  {l(
                    'เนื่องจากระบบใช้โครงสร้างพื้นฐานคลาวด์ของ Google Cloud, Cloudflare, Stripe, Resend และ Sentry ข้อมูลส่วนบุคคลของคุณอาจถูกส่ง โอน หรือจัดเก็บบนเซิร์ฟเวอร์ในต่างประเทศ (อาทิ สหรัฐอเมริกา สิงคโปร์ และสหภาพยุโรป) ซึ่งประเทศปลายทางบางแห่งอาจมีมาตรฐานการคุ้มครองข้อมูลส่วนบุคคลที่แตกต่างจากประเทศไทย ทั้งนี้ เราเลือกใช้เฉพาะผู้ให้บริการที่มีมาตรการรักษาความปลอดภัยและการเข้ารหัสข้อมูลทั้งระหว่างส่ง (HTTPS/TLS) และขณะจัดเก็บ (Encryption at Rest) ตามมาตรฐานสากล รวมถึงข้อสัญญามาตรฐานการประมวลผลข้อมูล (DPA / Standard Contractual Clauses)',
                    'Because the Service relies on Google Cloud, Cloudflare, Stripe, Resend, and Sentry, your personal data may be transferred to or stored on servers outside Thailand (including the United States, Singapore, and the European Union), some of which may have different data protection standards. We transfer data only to providers maintaining industry-standard encryption in transit (HTTPS/TLS), encryption at rest, and appropriate contractual safeguards (DPA / Standard Contractual Clauses).',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '6. ระยะเวลาการจัดเก็บ การลบข้อมูลอัตโนมัติ และการแจ้งเหตุละเมิดข้อมูล',
                    '6. Data Retention, Automatic Cleanup, and Breach Notification',
                  )}
                </h2>
                <p>
                  {l(
                    'เราจะจัดเก็บข้อมูลของคุณตลอดระยะเวลาที่บัญชียังเปิดใช้งานอยู่ โดยมีกลไกทำความสะอาดข้อมูลอัตโนมัติ ได้แก่ (ก) โปรเจกต์และห้องที่ถูกลบจะถูกเก็บไว้ในถังขยะชั่วคราว 7 วันก่อนถูกลบถาวร (ข) ห้องทำงานที่มีสมาชิกเพียงคนเดียวและไม่มีความเคลื่อนไหวเกิน 30 วันอาจได้รับการแจ้งเตือน (ค) ข้อมูลการชำระเงิน (workhard_payments) และบันทึกความปลอดภัย (Audit Logs) อาจถูกเก็บรักษาไว้ไม่เกิน 5 ปีตามหน้าที่ทางกฎหมายบัญชี ภาษีอากร และ พ.ร.บ. คอมพิวเตอร์ แม้ภายหลังคุณจะขอลบบัญชีแล้วก็ตาม เมื่อคุณขอลบบัญชีผ่านเมนูโปรไฟล์ ข้อมูลบัญชีและงานส่วนบุคคลจะถูกลบถาวรทันที หากเกิดเหตุละเมิดข้อมูลส่วนบุคคลที่มีความเสี่ยงกระทบสิทธิเสรีภาพของคุณ เราจะดำเนินการแจ้งต่อสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) ภายใน 72 ชั่วโมงนับแต่ทราบเหตุ และแจ้งให้คุณทราบพร้อมแนวทางเยียวยาตาม PDPA มาตรา 37 (4)',
                    'We retain your personal data while your account remains active: (a) deleted projects and rooms remain in 7-day Trash before permanent erasure; (b) solo rooms inactive for 30+ days may receive inactivity notices; (c) payment confirmation records (workhard_payments) and security audit logs may be retained for up to 5 years as required by Thai accounting, tax, and computer crime laws even after account deletion. In the event of a personal data breach posing a risk to your rights and freedoms, we will notify the PDPC within 72 hours of becoming aware and notify affected users in accordance with PDPA Section 37(4).',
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
                    '10. ความเป็นส่วนตัวของผู้เยาว์ (ตามกฎหมายไทย)',
                    '10. Minors’ Privacy (Thailand Law)',
                  )}
                </h2>
                <p>
                  {l(
                    'WORKHARD ออกแบบมาเพื่อการทำงานและบริหารทีม ภายใต้ประมวลกฎหมายแพ่งและพาณิชย์ (มาตรา 19, 21) และ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (มาตรา 20) ผู้ที่มีอายุต่ำกว่า 10 ปีจะต้องได้รับความยินยอมจากผู้ใช้อำนาจปกครองในทุกกรณี และผู้เยาว์ที่มีอายุต่ำกว่า 20 ปี (ที่ยังไม่บรรลุนิติภาวะด้วยการสมรส) จะต้องได้รับความยินยอมจากผู้ใช้อำนาจปกครองก่อนการทำธุรกรรมที่มีค่าใช้จ่าย เช่น การซื้อ Gold หรือ Gold Member หากเราทราบว่ามีการเก็บข้อมูลของผู้เยาว์โดยไม่ได้รับความยินยอมอย่างถูกต้อง เราจะดำเนินการลบข้อมูลดังกล่าวโดยเร็วที่สุด',
                    'WORKHARD is intended for workplace productivity. Under Thailand’s Civil and Commercial Code (Sections 19, 21) and PDPA (Section 20), children under 10 years old require parental consent for all consent-based processing, and minors under 20 years old (unless legally emancipated by marriage) must obtain parental/guardian consent before making paid purchases (such as Gold or Gold Member). If we learn data of a minor was collected without lawful consent, we will delete it promptly.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '11. ข้อมูลผู้ควบคุมข้อมูลส่วนบุคคลและการติดต่อ (PDPA มาตรา 23)',
                    '11. Data Controller Identity and Contact Details (PDPA Section 23)',
                  )}
                </h2>
                <p>
                  {l(
                    `ผู้ควบคุมข้อมูลส่วนบุคคล: ${LEGAL_OPERATOR.legalName} | ที่อยู่ติดต่อ: ${LEGAL_OPERATOR.address} | อีเมลสำหรับเรื่อง PDPA / สิทธิ์ข้อมูลส่วนบุคคล / ขอลบข้อมูล: ${LEGAL_OPERATOR.legalEmail} | อีเมลฝ่ายสนับสนุนลูกค้า: ${LEGAL_OPERATOR.supportEmail} (นอกจากนี้คุณสามารถกดลบบัญชีถาวรด้วยตนเองได้ทันทีที่หน้าโปรไฟล์ภายในแอป)`,
                    `Data Controller: ${LEGAL_OPERATOR.legalNameEn} | Contact Address: ${LEGAL_OPERATOR.addressEn} | Official PDPA / Privacy & Data Deletion Email: ${LEGAL_OPERATOR.legalEmail} | Customer Support Email: ${LEGAL_OPERATOR.supportEmail} (You may also permanently self-delete your account anytime inside Profile settings.)`,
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
                    'ภายใต้ขอบเขตสูงสุดที่กฎหมายแห่งราชอาณาจักรไทยอนุญาต (โดยไม่เป็นการยกเว้นความรับผิดที่เกิดจากกลฉ้อฉลหรือความประมาทเลินเล่ออย่างร้ายแรงของผู้ให้บริการตามประมวลกฎหมายแพ่งและพาณิชย์ มาตรา 373) ผู้ให้บริการจะไม่รับผิดชอบต่อความเสียหายทางอ้อม ความเสียหายสืบเนื่อง การสูญเสียกำไร หรือการหยุดชะงักของธุรกิจที่เกิดจากปัจจัยภายนอกหรือความผิดพลาดของผู้ใช้งานเอง และความรับผิดรวมสูงสุดของผู้ให้บริการต่อความเสียหายจากสัญญาสำหรับกรณีทั่วไปจะจำกัดไม่เกินค่าบริการที่ผู้ใช้ได้ชำระให้แก่เราจริงในช่วง 12 เดือนก่อนเกิดเหตุ',
                    'To the fullest extent permitted by the laws of Thailand (and without excluding liability arising from willful misconduct or gross negligence under Section 373 of the Civil and Commercial Code), Provider shall not be liable for indirect or consequential damages, lost profits, or business interruptions caused by external factors or user error. Aggregate contractual liability for ordinary claims shall not exceed actual fees paid by you to Provider during the 12 months preceding the claim.',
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
                    '7. ข้อห้ามในการใช้งาน การป้องกันการโกง สแปม และการโจมตีเซิร์ฟเวอร์',
                    '7. Prohibited Conduct, Anti-Fraud, Anti-Spam, and Server Protection',
                  )}
                </h2>
                <p>
                  {l(
                    'ห้ามมิให้ผู้ใดกระทำการโกงระบบ แก้ไขหรือดัดแปลงคำขอเพื่อปั๊มเหรียญ Gold ปลอมแปลงการชำระเงิน หรือข้ามข้อจำกัดโควต้า, ห้ามส่งคำเชิญหรือข้อความสแปม (Spam) รบกวนผู้อื่น, ห้ามใช้บอท สคริปต์อัตโนมัติ ยิงคำขอจำนวนมาก (DDoS / Flooding), เจาะระบบ หรือกระทำการใด ๆ ที่ทำให้เซิร์ฟเวอร์ ฐานข้อมูล หรือโครงสร้างพื้นฐานของ WORKHARD เสียหาย ทำงานหนักผิดปกติ หรือเกิดค่าใช้จ่ายโดยมิชอบ หากตรวจพบการกระทำดังกล่าว ผู้ให้บริการมีสิทธิ์ระงับหรือแบนบัญชีถาวรทันที และสงวนสิทธิ์ในการรวบรวมพยานหลักฐาน (Audit Logs / IP / บันทึกธุรกรรม) เพื่อเรียกค่าเสียหายทางแพ่งและดำเนินคดีอาญาตามพระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 (และฉบับแก้ไขเพิ่มเติม พ.ศ. 2560) รวมถึงกฎหมายอื่นที่เกี่ยวข้องจนถึงที่สุด',
                    'You are strictly prohibited from cheating, tampering with requests to exploit Gold coins, quotas, or payments, sending invite/message spam, running automated bots/scrapers, conducting DDoS/flooding attacks, attempting unauthorized access, or performing any act that damages, degrades, or imposes abusive load/costs on WORKHARD servers or databases. Any user detected engaging in fraud, spam, or server abuse will face immediate permanent account ban/termination, and Provider reserves the right to preserve evidence (audit logs, IP, transaction records) to pursue civil damages and criminal prosecution under Thailand’s Computer Crime Act B.E. 2550 (and Amendment No. 2 B.E. 2560) and all applicable laws.',
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '8. ระบบ Gold Coins, สมาชิก Gold Member และนโยบายการคืนเงิน (Refund Policy)',
                    '8. Gold Coins, Gold Member & Refund Policy',
                  )}
                </h2>
                <p>
                  {l(
                    'เหรียญ Gold Coins และไอเท็มแต่งตัวทั้งหมดเป็นสิทธิ์การใช้งานดิจิทัลภายในแอป ไม่มีมูลค่าเป็นเงินสดและไม่สามารถโอนข้ามบัญชีได้ การสมัคร Gold Member เป็นการชำระแบบรายครั้งผ่าน PromptPay (ไม่มีการตัดเงินต่ออายุอัตโนมัติ) โดยทั่วไปรายการดิจิทัลที่ส่งมอบเข้าบัญชีสำเร็จและถูกต้องแล้วจะไม่สามารถขอคืนเงินได้ ยกเว้นกรณีต่อไปนี้ซึ่งผู้ให้บริการยินดีตรวจสอบและคืนเงินเต็มจำนวน 100% ภายใน 7–14 วันทำการ: (ก) ระบบตัดเงินซ้ำในรายการเดียวกัน (ข) ชำระเงินสำเร็จแล้วแต่ระบบไม่สามารถเติม Gold หรือสิทธิ์ Gold Member เข้าบัญชีได้ภายใน 24 ชั่วโมง หรือ (ค) กรณีผู้ให้บริการจำเป็นต้องยุติบริการแบบชำระเงินโดยไม่ใช่ความผิดของผู้ใช้ (คืนเงินตามสัดส่วนวันคงเหลือ) ติดต่อแจ้งปัญหาหรือขอคืนเงินได้ที่ปุ่ม "ติดต่อเจ้าหน้าที่" ในหน้าเติมเงิน หรืออีเมล ' +
                      LEGAL_OPERATOR.supportEmail,
                    'Gold Coins and avatar items are virtual in-app licenses with no cash value and are non-transferable. Gold Member is a one-time PromptPay purchase (no automatic recurring billing). Completed digital deliveries are generally non-refundable, EXCEPT that Provider guarantees a 100% refund within 7–14 business days in the event of: (a) duplicate charges; (b) verified payment not credited to your account within 24 hours; or (c) pro-rata refund if Provider discontinues paid services without user fault. For billing disputes or refunds, use the in-app Support button or email ' +
                      LEGAL_OPERATOR.supportEmail,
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
                    '10. การระงับหรือยกเลิกบัญชี ช่องทางอุทธรณ์ และเหตุสุดวิสัย',
                    '10. Suspension, Appeal Channel, and Force Majeure',
                  )}
                </h2>
                <p>
                  {l(
                    `ผู้ให้บริการมีสิทธิ์ระงับหรือลบบัญชีที่ละเมิดข้อ 7 (การโกง สแปม โจมตีระบบ หรือกระทำผิดกฎหมาย) ทันทีเพื่อปกป้องความปลอดภัยของระบบและผู้ใช้อื่น หากคุณเชื่อว่าบัญชีถูกระงับโดยผิดพลาด คุณสามารถส่งคำร้องขออุทธรณ์เพื่อตรวจสอบได้ภายใน 14 วันผ่านอีเมล ${LEGAL_OPERATOR.supportEmail} และผู้ให้บริการไม่ต้องรับผิดชอบต่อความล่าช้าที่เกิดจากเหตุสุดวิสัย เช่น เหตุขัดข้องของผู้ให้บริการคลาวด์ อินเทอร์เน็ต หรือภัยธรรมชาติ`,
                    `Provider may immediately suspend or terminate accounts violating Section 7 (fraud, spam, server abuse, or unlawful conduct) to protect the platform and other users. If you believe a suspension was made in error, you may submit an appeal within 14 days via ${LEGAL_OPERATOR.supportEmail}. Provider is not liable for delays caused by force majeure events such as cloud/ISP outages or natural disasters.`,
                  )}
                </p>
              </section>

              <section>
                <h2>
                  {l(
                    '11. การแยกส่วนของข้อตกลง กฎหมายที่ใช้บังคับ และการแจ้งเปลี่ยนแปลงล่วงหน้า',
                    '11. Severability, Governing Law, and Advance Notice of Changes',
                  )}
                </h2>
                <p>
                  {l(
                    'หากข้อกำหนดใดในข้อตกลงนี้ถูกตัดสินว่าไม่สามารถบังคับใช้ได้ ให้ถือว่าข้อกำหนดส่วนที่เหลือยังคงมีผลสมบูรณ์ทุกประการ ข้อตกลงนี้อยู่ภายใต้บังคับและการตีความตามกฎหมายแห่งราชอาณาจักรไทย และหากมีข้อพิพาทเกิดขึ้น คู่สัญญาตกลงเจรจาแก้ไขโดยสุจริตก่อน หากไม่สามารถตกลงกันได้ให้อยู่ในเขตอำนาจศาลแห่งราชอาณาจักรไทย หากมีการเปลี่ยนแปลงราคาค่าบริการหรือเงื่อนไขสำคัญที่มีผลกระทบต่อสิทธิ์ของผู้ใช้งาน ผู้ให้บริการจะแจ้งให้ทราบล่วงหน้าอย่างน้อย 15–30 วันผ่านประกาศในแอปหรือทางอีเมลก่อนมีผลบังคับใช้',
                    'If any provision of these Terms is held unenforceable, the remaining provisions remain in full force. These Terms are governed by the laws of the Kingdom of Thailand, and unresolved disputes fall under the jurisdiction of the Thai courts. For any material changes to pricing or Terms affecting user rights, Provider will provide at least 15–30 days advance notice via in-app announcement or email prior to taking effect.',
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
