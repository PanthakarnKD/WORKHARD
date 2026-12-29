import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyFirebaseIdToken } from './_googleAuth.js'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const authHeader = req.headers.authorization || ''
  const idToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : ''
  if (!idToken) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    await verifyFirebaseIdToken(idToken)
  } catch {
    return res.status(401).json({ error: 'Invalid auth token' })
  }

  const body = (req.body ?? {}) as Record<string, unknown>
  const toEmail =
    typeof body.toEmail === 'string' ? body.toEmail.trim().toLowerCase() : ''
  const roomName =
    typeof body.roomName === 'string' ? body.roomName.trim().slice(0, 80) : ''
  const fromName =
    typeof body.fromName === 'string'
      ? body.fromName.trim().slice(0, 50)
      : 'WORKHARD Member'
  const inviteUrl =
    typeof body.inviteUrl === 'string' ? body.inviteUrl.trim() : ''

  const allowedOrigins = new Set<string>(['https://workhard-eta.vercel.app'])
  const configuredAppUrl = process.env.APP_URL?.trim().replace(/\/+$/, '')
  if (configuredAppUrl && configuredAppUrl.startsWith('https://')) {
    allowedOrigins.add(configuredAppUrl)
  }
  if (req.headers.host) {
    allowedOrigins.add(`https://${req.headers.host}`)
  }

  let parsedInviteUrl: URL | null
  try {
    parsedInviteUrl = new URL(inviteUrl)
  } catch {
    parsedInviteUrl = null
  }

  if (
    !toEmail ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail) ||
    !roomName ||
    !parsedInviteUrl ||
    parsedInviteUrl.protocol !== 'https:' ||
    !allowedOrigins.has(parsedInviteUrl.origin) ||
    parsedInviteUrl.pathname !== '/welcome'
  ) {
    return res.status(400).json({ error: 'Invalid invite payload' })
  }

  const resendKey = process.env.RESEND_API_KEY?.trim()
  const fromAddress =
    process.env.INVITE_FROM_EMAIL?.trim() || 'WORKHARD <onboarding@resend.dev>'

  if (!resendKey) {
    return res.status(200).json({
      ok: true,
      emailSent: false,
      reason: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      inviteUrl,
    })
  }

  const safeFrom = escapeHtml(fromName)
  const safeRoom = escapeHtml(roomName)
  const safeUrl = escapeHtml(inviteUrl)

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject: `${fromName} เชิญคุณเข้าร่วมห้อง "${roomName}" บน WORKHARD`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; background: #f8fbff; border-radius: 18px; border: 1px solid #dbe6f5;">
            <h2 style="margin: 0 0 8px; color: #192842; font-size: 22px;">WORKHARD</h2>
            <p style="margin: 0 0 18px; color: #475569; font-size: 15px; line-height: 1.6;">
              <strong>${safeFrom}</strong> ได้เชิญคุณเข้าร่วมห้องทำงาน <strong>"${safeRoom}"</strong> บน WORKHARD
            </p>
            <a href="${safeUrl}" style="display: inline-block; padding: 13px 26px; background: #192842; color: #ffffff; text-decoration: none; font-weight: 700; border-radius: 12px; font-size: 15px;">
              คลิกเพื่อเข้าร่วมห้องทำงาน
            </a>
            <p style="margin: 20px 0 0; color: #64748b; font-size: 13px; line-height: 1.5;">
              เข้าสู่ระบบด้วย Google หรือลงทะเบียนด้วยอีเมลนี้ แล้วกดตอบรับคำเชิญเพื่อเข้าห้องได้ทันที
            </p>
          </div>
        `,
      }),
    })

    if (!resp.ok) {
      return res.status(200).json({
        ok: true,
        emailSent: false,
        reason: 'RESEND_REJECTED',
        inviteUrl,
      })
    }

    return res.status(200).json({ ok: true, emailSent: true, inviteUrl })
  } catch {
    return res.status(200).json({
      ok: true,
      emailSent: false,
      reason: 'NETWORK_ERROR',
      inviteUrl,
    })
  }
}
