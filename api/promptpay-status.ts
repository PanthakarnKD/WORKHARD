import Stripe from 'stripe'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { verifyBearerUser } from './_firebaseAdmin.js'
import { fulfillPromptPayOrder } from './_fulfill.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey || !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    res.status(503).json({ code: 'PAYMENT_NOT_CONFIGURED' })
    return
  }

  const user = await verifyBearerUser(req)
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : ''
  if (!/^pi_[A-Za-z0-9_]+$/.test(id)) {
    res.status(400).json({ error: 'Invalid paymentIntentId' })
    return
  }

  try {
    const stripe = new Stripe(secretKey)
    const intent = await stripe.paymentIntents.retrieve(id)
    if (intent.metadata?.uid !== user.uid) {
      res.status(403).json({ error: 'Forbidden' })
      return
    }

    if (intent.status === 'succeeded') {
      const productId = intent.metadata?.productId || ''
      const amountThb = Math.round(intent.amount_received / 100)
      await fulfillPromptPayOrder({
        paymentIntentId: intent.id,
        uid: user.uid,
        email: user.email,
        productId,
        amountThb,
        currency: intent.currency,
        amountReceivedSatang: intent.amount_received,
      })
      res.status(200).json({ status: 'succeeded', fulfilled: true })
      return
    }

    if (intent.status === 'canceled') {
      res.status(200).json({ status: 'canceled', fulfilled: false })
      return
    }

    res.status(200).json({ status: 'pending', fulfilled: false })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to verify payment status'
    res.status(500).json({ error: message })
  }
}
