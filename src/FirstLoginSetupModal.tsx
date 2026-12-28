import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Briefcase, Mail, Sparkles, UserRound } from 'lucide-react'
import Modal from './Modal'
import { useAuth } from './authContext'
import { useLocalWorkspace } from './localWorkspace'
import { useLocale } from './locale'
import type { CharacterGender } from './characterStyle'

const Character3D = lazy(() => import('./Character3D'))

export default function FirstLoginSetupModal() {
  const { user } = useAuth()
  const { data, completeProfileSetup } = useLocalWorkspace()
  const { locale } = useLocale()
  const l = (th: string, en: string) => (locale === 'th' ? th : en)

  const [gender, setGender] = useState<CharacterGender>(data.gender || 'male')
  const [nickname, setNickname] = useState(
    () => data.nickname || user?.displayName || '',
  )
  const [position, setPosition] = useState(() => data.position || '')
  const [error, setError] = useState('')

  const previewOutfit = {
    ...data.outfit,
    hairStyle: gender === 'female' ? 4 : 0,
    top: gender === 'female' ? 16 : 10,
    bottom: gender === 'female' ? 16 : 10,
    shoes: gender === 'female' ? 12 : 6,
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!nickname.trim()) {
      setError(l('กรุณากรอกชื่อผู้ใช้ของคุณ', 'Please enter your display name'))
      return
    }
    completeProfileSetup({
      nickname: nickname.trim(),
      position: position.trim(),
      gender,
    })
  }

  return (
    <Modal
      title={l('ยินดีต้อนรับสู่ WORKHARD', 'Welcome to WORKHARD')}
      wide
      hideClose
      onClose={() => {}}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        {/* Email bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 12,
            background: '#f1f5f9',
            border: '1px solid #dbe4f0',
            color: '#1e293b',
            fontSize: 13.5,
            fontWeight: 600,
            wordBreak: 'break-all',
          }}
        >
          <Mail size={16} style={{ color: '#2563eb', flexShrink: 0 }} />
          <span>{user?.email || '-'}</span>
        </div>

        {/* 2-Column Layout: Left 3D Preview, Right Form */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 20,
            alignItems: 'center',
          }}
        >
          {/* Left: Live 3D Character */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 290,
              borderRadius: 18,
              background:
                'radial-gradient(circle at 50% 35%, #ffffff 0%, #e5ebf3 100%)',
              border: '1px solid #d5dfe9',
              padding: 12,
            }}
          >
            <Suspense
              fallback={
                <div style={{ color: '#64748b', fontSize: 13 }}>
                  {l('กำลังโหลดตัวละคร 3D...', 'Loading 3D avatar...')}
                </div>
              }
            >
              <Character3D gender={gender} outfit={previewOutfit} compact />
            </Suspense>
            <small style={{ color: '#64748b', marginTop: 4 }}>
              {l('ลากเพื่อหมุนดูตัวละคร 360°', 'Drag to rotate 360°')}
            </small>
          </div>

          {/* Right: Setup Form */}
          <form
            onSubmit={handleSubmit}
            style={{ display: 'grid', gap: 14 }}
          >
            <div>
              <span
                style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#334155',
                  marginBottom: 8,
                }}
              >
                {l('เลือกเพศตัวละคร', 'Select character gender')}
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  aria-pressed={gender === 'male'}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 12,
                    border:
                      gender === 'male'
                        ? '2px solid #1d4ed8'
                        : '1.5px solid #cbd5e1',
                    background: gender === 'male' ? '#eff6ff' : '#ffffff',
                    color: gender === 'male' ? '#1d4ed8' : '#475569',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ♂ {l('ชาย', 'Male')}
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  aria-pressed={gender === 'female'}
                  style={{
                    padding: '11px 12px',
                    borderRadius: 12,
                    border:
                      gender === 'female'
                        ? '2px solid #db2777'
                        : '1.5px solid #cbd5e1',
                    background: gender === 'female' ? '#fdf2f8' : '#ffffff',
                    color: gender === 'female' ? '#be185d' : '#475569',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ♀ {l('หญิง', 'Female')}
                </button>
              </div>
            </div>

            <label style={{ display: 'grid', gap: 6 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#334155',
                }}
              >
                <UserRound size={15} />
                {l('ตั้งชื่อผู้ใช้', 'Display name')}
              </span>
              <input
                type="text"
                maxLength={40}
                required
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value)
                  if (error) setError('')
                }}
                placeholder={l('ชื่อของคุณ...', 'Your name...')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: '1.5px solid #cbd5e1',
                  fontSize: 14.5,
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#334155',
                }}
              >
                <Briefcase size={15} />
                {l('ตำแหน่ง', 'Position')}
              </span>
              <input
                type="text"
                maxLength={40}
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder={l(
                  'ตำแหน่งของคุณ... (ไม่บังคับ)',
                  'Your position... (optional)',
                )}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: '1.5px solid #cbd5e1',
                  fontSize: 14.5,
                }}
              />
            </label>

            {error && (
              <p className="form-error" role="alert" style={{ margin: 0 }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="primary-action"
              style={{
                marginTop: 4,
                padding: '12px 18px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: 15,
              }}
            >
              <Sparkles size={17} aria-hidden="true" />
              {l('บันทึกและเริ่มใช้งาน', 'Save & Get Started')}
            </button>
          </form>
        </div>
      </div>
    </Modal>
  )
}
