import Stripe from 'stripe'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { fulfillPromptPayOrder } from './_fulfill.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

async function readRawBody(req: VercelRequest): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return Buffer.concat(chunks)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const secretKey = process.env.STRIPE_SECRET_KEY
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secretKey || !webhookSecret || !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    res.status(503).json({ error: 'Webhook not configured' })
    return
  }

  const sig = req.headers['stripe-signature']
  if (typeof sig !== 'string') {
    res.status(400).json({ error: 'Missing stripe-signature header' })
    return
  }

  try {
    const rawBody = await readRawBody(req)
    const stripe = new Stripe(secretKey)
    const event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent
      const uid = intent.metadata?.uid
      const email = intent.metadata?.email || ''
      const productId = intent.metadata?.productId
      if (uid && productId && intent.status === 'succeeded') {
        await fulfillPromptPayOrder({
          paymentIntentId: intent.id,
          uid,
          email,
          productId,
          amountThb: Math.round(intent.amount_received / 100),
          currency: intent.currency,
          amountReceivedSatang: intent.amount_received,
        })
      }
    }

    res.status(200).json({ received: true })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Webhook signature verification failed'
    res.status(400).json({ error: message })
  }
}
