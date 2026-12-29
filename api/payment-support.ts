import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyBearerUser } from './_firebaseAdmin.js'
import { createPaymentSupportTicket } from './_paymentSupport.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    res.status(503).json({ error: 'Support service not configured' })
    return
  }

  const user = await verifyBearerUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const body =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {})

  try {
    const result = await createPaymentSupportTicket({
      uid: user.uid,
      email: user.email,
      paymentIntentId:
        typeof body.paymentIntentId === 'string' ? body.paymentIntentId : '',
      productId: typeof body.productId === 'string' ? body.productId : '',
      productLabel:
        typeof body.productLabel === 'string' ? body.productLabel : '',
      amountThb: typeof body.amountThb === 'number' ? body.amountThb : 0,
      stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    })
    res.status(200).json({ ok: true, ticketId: result.ticketId })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to create support ticket'
    res.status(500).json({ error: message })
  }
}
